"""BeatLife -> chocho.lol. Turns BeatLife's per-beat files into what the clips page plays.

Run it with BeatLife's own Python (it has OpenCV and Pillow):

  ../beatlife/.venv/bin/python tools/beatlife/export.py            # from the site repo root
  ../beatlife/.venv/bin/python tools/beatlife/export.py --prune    # also delete media no beat uses any more
  ../beatlife/.venv/bin/python tools/beatlife/flow.py              # then: order every beat's photos and clips so neighbours connect

It only READS BeatLife (data/analysis, data/edits, data/anime/sequences, the photo database in read-only mode).
It writes into <site repo>/clips/ :

  clips/b/<beat>.json   the beat grid (real drum hits), 64 loudness peaks, the photo order and the anime deck
  clips/b/<beat>.v2.json ... .v4.json   other takes of the same beat (anime clips + cuts, and the photos when BeatLife has a photo take); the player picks one take per play
  clips/p/<photo>.jpg   photo, 1280 px long edge          clips/t/<photo>.jpg   small copy, 420 px
  clips/a/<clip>.webp   an anime clip as one picture: up to 16 frames (10 per second), 4 across, each 240 px high
  clips/h/<clip>.webp   the same picture twice as large (480 px high, the size of the source): the player swaps to it when it has arrived
  clips/index.json      what every beat has (theme, mood, counts)
  clips/gallery.json    the selected photos for the photos page, from BeatLife's data/share/selected_photos.json
                        (theme, place, date, camera); their files are the same clips/p and clips/t copies

Safe to run again and again: media that already exists is skipped, so after the photo bank grows
(and BeatLife rebuilt its edits) a re-run only adds the new photos.
A photo that BeatLife marks private is never exported, and when BeatLife's data/share/public_pool.json exists,
neither is any photo outside it.
"""
from __future__ import annotations

import argparse
import bisect
import json
import os
import sqlite3
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent

FULL_EDGE, FULL_Q = 1280, 78
THUMB_EDGE, THUMB_Q = 420, 70
SHEET_H, SHEET_FPS, SHEET_MAX, SHEET_COLS, SHEET_Q = 240, 10, 16, 4, 45
HD, HD_Q = 2, 50           # clips/h: how many times larger, and its quality
DECK_MAX = 56            # anime clips per beat on the web; the page walks this deck in order and wraps
SNAP_16TH = 0.025        # a 1/16 between two grid points moves onto a drum hit this close (seconds), like BeatLife


def load(p: Path):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


# ---------- the grid ----------
def grid_of(a: dict) -> dict:
    g = a["grid"]
    e = [float(x) for x in g["eighths"]]
    hits = sorted(float(h[0]) for k in ("kick", "snare") for h in a.get("onsets", {}).get(k, []))
    out = []
    for i, t in enumerate(e):
        out.append(t)
        nxt = e[i + 1] if i + 1 < len(e) else t + (t - e[i - 1] if i else 0.25)
        mid = (t + nxt) / 2
        j = bisect.bisect_left(hits, mid)
        best = min((hits[k] for k in (j - 1, j) if 0 <= k < len(hits)), key=lambda h: abs(h - mid), default=None)
        if best is not None and abs(best - mid) <= SNAP_16TH and t < best < nxt:
            mid = best
        out.append(mid)
    vals = a.get("energy", {}).get("values") or [0]
    n = 64
    pk = []
    for i in range(n):
        seg = vals[int(i * len(vals) / n): max(int((i + 1) * len(vals) / n), int(i * len(vals) / n) + 1)]
        pk.append(max(seg) if seg else 0)
    m = max(pk) or 1
    return {
        "bpm": round(float(a["tempo"]["bpm"]), 1),
        "d": round(float(a["duration"]), 2),
        "g": [round(t, 3) for t in out],                         # every 1/16; every 4th entry is a beat
        "q0": int(g.get("first_downbeat_index", 0)) % int(g.get("beats_per_bar", 4)),   # the beat a bar starts on
        "pk": [round(p / m, 2) for p in pk],
    }


# ---------- photos ----------
TURN = {k: v for k, v in (load(HERE / "turn.json") if (HERE / "turn.json").exists() else {}).items() if k != "_note"}   # photos that lie on their side: id -> degrees


def photo_part(edit: dict, n_beats: int, grid16: list[float], private: set[str]) -> dict | None:
    cuts = [c for c in edit.get("cuts", []) if c.get("photo") and c["photo"] not in private
            and not edit["photos"].get(c["photo"], {}).get("private")]
    if not cuts:
        return None
    ids: list[str] = []
    pos: dict[str, int] = {}
    times = [c["t"] for c in cuts]
    q = []
    for b in range(n_beats):
        t = grid16[b * 4] + 0.012
        k = max(0, bisect.bisect_right(times, t) - 1)
        pid = cuts[k]["photo"]
        if pid not in pos:
            pos[pid] = len(ids)
            ids.append(pid)
        q.append(pos[pid])
    return {
        "theme": edit.get("theme"),
        "ids": [[i, *((edit["photos"][i]["h"], edit["photos"][i]["w"]) if TURN.get(i, 0) % 180 else (edit["photos"][i]["w"], edit["photos"][i]["h"]))] for i in ids],
        "q": q,                                                    # the photo on every beat, as BeatLife cut it
    }


def export_photo(job):
    pid, src, full, thumb = job
    from PIL import Image, ImageOps
    try:
        if src.suffix.lower() in (".heic", ".heif"):             # iPhone originals
            import pillow_heif
            pillow_heif.register_heif_opener()
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        if pid in TURN:
            im = im.rotate(TURN[pid], expand=True)
        if not full.exists():
            a = im.copy(); a.thumbnail((FULL_EDGE, FULL_EDGE), Image.LANCZOS)
            a.save(full, "JPEG", quality=FULL_Q, progressive=True, optimize=True)
        if not thumb.exists():
            b = im.copy(); b.thumbnail((THUMB_EDGE, THUMB_EDGE), Image.LANCZOS)
            b.save(thumb, "JPEG", quality=THUMB_Q, progressive=True, optimize=True)
        return pid, None
    except Exception as ex:  # noqa: BLE001
        return pid, str(ex)


# ---------- anime ----------
def deck_of(seq: dict) -> list[str]:
    """The slowest-to-fastest fixed cut that still fits the deck: its clips in order, links between neighbours kept."""
    best: list[str] = []
    for name in ("8", "4", "2", "1"):
        v = seq.get("variants", {}).get(name)
        if not v:
            continue
        order = list(dict.fromkeys(c["clip"] for c in v["cuts"] if c.get("clip")))
        if len(order) <= DECK_MAX:
            if len(order) > len(best):
                best = order
        elif not best:
            best = order[:DECK_MAX]
    if len(best) < 12:                                             # a very short beat: take what the automatic cut used too
        auto = seq.get("variants", {}).get("auto", {}).get("cuts", [])
        best = list(dict.fromkeys(best + [c["clip"] for c in auto if c.get("clip")]))[:DECK_MAX]
    return best


# the site's five cut rates (in beats) and the BeatLife variant that is the same rate
RATE_VARIANT = {"4": "4", "2": "2", "1": "1", "0.5": "1/2", "0.25": "1/4"}


def cuts_of(seq: dict, clip_files: dict) -> dict:
    """BeatLife's own cut for each rate: the second every cut starts (on the real hits) and its clip, links and story kept."""
    out = {}
    for rate, name in RATE_VARIANT.items():
        v = seq.get("variants", {}).get(name)
        if not v:
            continue
        ts, cs = [], []
        for c in v["cuts"]:
            if c.get("clip") in clip_files:
                ts.append(round(float(c["t"]), 3)); cs.append(c["clip"])
        if ts:
            out[rate] = [ts, cs]
    return out


def export_clip(job):
    cid, src, dst = job
    import cv2
    import numpy as np
    try:
        cap = cv2.VideoCapture(str(src))
        fps = cap.get(cv2.CAP_PROP_FPS) or 10.0
        need = int(SHEET_MAX / SHEET_FPS * fps) + 2
        frames = []
        while len(frames) < need:
            ok, f = cap.read()
            if not ok:
                break
            frames.append(f)
        cap.release()
        if not frames:
            return cid, None, "no frames"
        dur = len(frames) / fps
        n = max(2, min(SHEET_MAX, int(round(dur * SHEET_FPS))))
        pick = [frames[min(len(frames) - 1, int(i / SHEET_FPS * fps))] for i in range(n)]
        h, w = pick[0].shape[:2]
        W = max(2, min(SHEET_H * 2, int(round(SHEET_H * w / h / 2)) * 2))
        rows = (n + SHEET_COLS - 1) // SHEET_COLS
        sheet = np.zeros((SHEET_H * rows, W * SHEET_COLS, 3), np.uint8)
        for i, f in enumerate(pick):
            y, x = (i // SHEET_COLS) * SHEET_H, (i % SHEET_COLS) * W
            sheet[y:y + SHEET_H, x:x + W] = cv2.resize(f, (W, SHEET_H), interpolation=cv2.INTER_AREA)
        big = np.zeros((SHEET_H * HD * rows, W * HD * SHEET_COLS, 3), np.uint8)
        for i, f in enumerate(pick):
            y, x = (i // SHEET_COLS) * SHEET_H * HD, (i % SHEET_COLS) * W * HD
            big[y:y + SHEET_H * HD, x:x + W * HD] = cv2.resize(f, (W * HD, SHEET_H * HD), interpolation=cv2.INTER_AREA)
        hd = dst.parent.parent / "h" / dst.name
        for out, im, q in ((dst, sheet, SHEET_Q), (hd, big, HD_Q)):
            if out.exists():
                continue
            tmp = out.with_suffix(".part.webp")
            if not cv2.imwrite(str(tmp), im, [cv2.IMWRITE_WEBP_QUALITY, q]):
                return cid, None, "could not write"
            tmp.replace(out)
        return cid, [n, W], None
    except Exception as ex:  # noqa: BLE001
        return cid, None, str(ex)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--beatlife", default=str(SITE.parent / "beatlife"))
    ap.add_argument("--out", default=str(SITE / "clips"))
    ap.add_argument("--prune", action="store_true", help="delete photos and clips that no beat uses any more")
    ap.add_argument("--gallery-only", action="store_true", help="only the photos page: make its photos and clips/gallery.json, leave the beats' files alone (flow.py's order stays)")
    args = ap.parse_args()
    BL, OUT = Path(args.beatlife), Path(args.out)
    for d in "bptah":
        (OUT / d).mkdir(parents=True, exist_ok=True)

    tracks = load(SITE / "content/beats/beats.json")["tracks"]
    beat_ids = [os.path.splitext(t["file"])[0] for t in tracks]
    if args.gallery_only:
        if args.prune:
            print("--prune needs the beats, not with --gallery-only"); return 1
        beat_ids = []

    # the photo database, read-only (another session may be writing to it)
    con = sqlite3.connect(f"file:{BL / 'data/db/beatlife.sqlite'}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    sys.path.insert(0, str(BL / "src"))
    private: set[str] = set()
    try:
        from beatlife import db as bldb
        rules = bldb.private_rules(con)
        if rules:
            private = {r["id"] for r in con.execute("SELECT id, people, lat, lon, taken_at FROM media") if bldb.is_private(r, rules)}
    except Exception as ex:  # noqa: BLE001
        print("could not read the private rules, stopping:", ex)
        return 1

    # The vetted public pool (written by the BeatLife photo session). When it exists it is a hard gate here too:
    # a photo that is not in it never leaves this Mac, whatever an edit says. (On 2026-12-14 one edit was rebuilt
    # by another process without the gate and pointed at 245 unvetted photos.)
    pool_path = BL / "data/share/public_pool.json"
    blocked = 0
    if pool_path.exists():
        pool = load(pool_path)
        pool = set(pool if isinstance(pool, list) else pool.get("ids") or [])
        if pool:
            outside = {r["id"] for r in con.execute("SELECT id FROM media")} - pool
            blocked = len(outside)
            private |= outside
    # tools/beatlife/hold.json: photos and clips put aside by eye until he decides
    hold = load(HERE / "hold.json") if (HERE / "hold.json").exists() else {}
    private |= {i for ids in hold.get("photos", {}).values() for i in ids}
    held_clips = {i for ids in hold.get("clips", {}).values() for i in ids}
    clip_files = {p.stem: p for p in (BL / "data/anime/clips").rglob("*.mp4") if p.stem not in held_clips and not p.name.startswith("._")}
    # clips that BeatLife cropped on disk (the originals moved to clips_uncropped): the site always shows the whole picture, so it reads the original
    clip_files.update({p.stem: p for p in (BL / "data/anime/clips_uncropped").rglob("*.mp4") if p.stem in clip_files and not p.name.startswith("._")})
    meta_path = OUT / "a/meta.json"
    clip_meta: dict[str, list] = load(meta_path) if meta_path.exists() else {}

    index, want_photos, want_clips, missing = {}, {}, {}, []
    per_beat, takes, ph_takes = {}, {}, {}
    for bid in beat_ids:
        ap_ = BL / f"data/analysis/{bid}.json"
        if not ap_.exists():
            missing.append(bid)
            continue
        out = grid_of(load(ap_))
        n_beats = len(out["g"]) // 4
        ep = BL / f"data/edits/{bid}.json"
        if ep.exists():
            ph = photo_part(load(ep), n_beats, out["g"], private)
            if ph:
                out["ph"] = ph
                for pid, _, _ in ph["ids"]:
                    want_photos[pid] = None
            for n in (2, 3, 4):                                    # BeatLife's other photo takes of the same beat
                vp = BL / f"data/edits/versions/{bid}.v{n}.json"
                pv = photo_part(load(vp), n_beats, out["g"], private) if vp.exists() else None
                if pv:
                    ph_takes.setdefault(bid, {})[n] = pv
                    for pid, _, _ in pv["ids"]:
                        want_photos[pid] = None
        sp = BL / f"data/anime/sequences/{bid}.json"
        if sp.exists():
            seq = load(sp)
            deck = [c for c in deck_of(seq) if c in clip_files]
            if deck:
                out["an"] = {"mood": seq.get("mood") or seq.get("theme"), "look": seq.get("look"), "deck": deck, "v": cuts_of(seq, clip_files)}
                for v in out["an"]["v"].values():
                    for c in v[1]:
                        want_clips[c] = None
                for c in deck:
                    want_clips[c] = None
            for n in (2, 3, 4):                                    # BeatLife's other takes of the same beat
                tp = BL / f"data/anime/sequences/versions/{bid}.v{n}.json"
                if not tp.exists():
                    continue
                tv = cuts_of(load(tp), clip_files)
                if tv:
                    takes.setdefault(bid, {})[n] = tv
                    for v in tv.values():
                        for c in v[1]:
                            want_clips[c] = None
        per_beat[bid] = out

    # the selected photos for the site's photos page (written by the BeatLife photo-bank session)
    gallery = []
    gp = BL / "data/share/selected_photos.json"
    if gp.exists():
        for ph in load(gp).get("photos", []):
            if ph["id"] in private:
                continue
            want_photos[ph["id"]] = None
            gallery.append(ph)

    # photos
    rows = {r["id"]: r for r in con.execute(
        f"SELECT id, root, rel_path FROM media WHERE id IN ({','.join('?' * len(want_photos))})", list(want_photos))} if want_photos else {}
    jobs = []
    for pid in want_photos:
        full, thumb = OUT / f"p/{pid}.jpg", OUT / f"t/{pid}.jpg"
        if full.exists() and thumb.exists():
            continue
        r = rows.get(pid)
        src = Path(r["root"]) / r["rel_path"] if r else None
        proxy = BL / f"data/proxies/1600/{pid[:2]}/{pid}.jpg"
        if proxy.exists():
            src = proxy
        if src is None or not src.exists():
            print("photo file not found:", pid)
            continue
        jobs.append((pid, src, full, thumb))
    bad_photos = set()
    if jobs:
        print(f"photos to make: {len(jobs)}")
        with ThreadPoolExecutor(6) as ex:
            for pid, err in ex.map(export_photo, jobs):
                if err:
                    bad_photos.add(pid); print("photo failed:", pid, err)
    have_photos = {p.stem for p in (OUT / "p").glob("*.jpg")} & {p.stem for p in (OUT / "t").glob("*.jpg")}

    # anime clips
    jobs = [(c, clip_files[c], OUT / f"a/{c}.webp") for c in want_clips
            if not ((OUT / f"a/{c}.webp").exists() and (OUT / f"h/{c}.webp").exists() and c in clip_meta)]
    if jobs:
        print(f"anime clips to make: {len(jobs)}")
        with ThreadPoolExecutor(6) as ex:
            for cid, m, err in ex.map(export_clip, jobs):
                if err:
                    print("clip failed:", cid, err)
                else:
                    clip_meta[cid] = m
    clip_meta = {c: m for c, m in clip_meta.items() if (OUT / f"a/{c}.webp").exists()}

    def keep_ph(ph: dict) -> dict | None:
        """Only the photos that could be made; a missing one leaves the one before it on screen."""
        keep = [i for i, (pid, _, _) in enumerate(ph["ids"]) if pid in have_photos]
        if not keep:
            return None
        remap = {old: new for new, old in enumerate(keep)}
        last, q = next((remap[x] for x in ph["q"] if x in remap), 0), []
        for x in ph["q"]:
            last = remap.get(x, last)
            q.append(last)
        return {**ph, "ids": [ph["ids"][i] for i in keep], "q": q}

    # per-beat files
    for bid, out in per_beat.items():
        entry = {}
        ph = out.get("ph")
        if ph:
            ph = out["ph"] = keep_ph(ph)
            if ph:
                entry.update(theme=ph["theme"], photos=len(ph["ids"]))
            else:
                out.pop("ph")
        an = out.get("an")
        if an:
            # one clip list for the beat; every rate's cut points into it. The deck (older players) comes first.
            order = [c for c in an.pop("deck") if c in clip_meta]
            pos = {c: i for i, c in enumerate(order)}
            v_out = {}
            for rate, (ts, cs) in an.pop("v").items():
                t2, c2 = [], []
                for tt, c in zip(ts, cs):
                    if c not in clip_meta:
                        continue                                    # a clip that could not be made: the one before it stays on screen
                    if c not in pos:
                        pos[c] = len(order); order.append(c)
                    t2.append(tt); c2.append(pos[c])
                if t2:
                    v_out[rate] = [t2, c2]
            an["clips"] = [[c, *clip_meta[c]] for c in order]
            if v_out:
                an["v"] = v_out
            if an["clips"]:
                entry.update(mood=an["mood"], look=an["look"], clips=len(an["clips"]))
            else:
                out.pop("an")
        done = []
        if out.get("an"):
            for n, tv in takes.get(bid, {}).items():
                order, pos, v_out = [], {}, {}
                for rate, (ts, cs) in tv.items():
                    t2, c2 = [], []
                    for tt, c in zip(ts, cs):
                        if c not in clip_meta:
                            continue
                        if c not in pos:
                            pos[c] = len(order); order.append(c)
                        t2.append(tt); c2.append(pos[c])
                    if t2:
                        v_out[rate] = [t2, c2]
                if v_out:
                    with open(OUT / f"b/{bid}.v{n}.json", "w", encoding="utf-8") as f:
                        pv = keep_ph(ph_takes[bid][n]) if n in ph_takes.get(bid, {}) else None
                        json.dump({"clips": [[c, *clip_meta[c]] for c in order], "v": v_out, **({"ph": pv} if pv else {})}, f, ensure_ascii=False, separators=(",", ":"))
                    done.append(n)
            if done:
                out["an"]["takes"] = done                          # which extra takes exist, so the player never asks for a missing file
        index[bid] = entry
        with open(OUT / f"b/{bid}.json", "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    if not args.gallery_only:
        with open(meta_path, "w") as f:
            json.dump(clip_meta, f, separators=(",", ":"))
    from PIL import Image
    taken = {r["id"]: r["taken_at"] for r in con.execute(
        f"SELECT id, taken_at FROM media WHERE id IN ({','.join('?' * len(gallery))})", [ph["id"] for ph in gallery])} if gallery else {}
    out_gallery = []
    for ph in gallery:
        t = OUT / f"t/{ph['id']}.jpg"
        if ph["id"] not in have_photos or not t.exists():
            continue
        with Image.open(t) as im:
            tw, th = im.size
        out_gallery.append({"id": ph["id"], "w": tw, "h": th, "theme": ph.get("theme"), "place": ph.get("place"),
                            "date": ph.get("date"), "camera": ph.get("camera"), "tags": ph.get("tags") or [],
                            "rating": ph.get("rating"), "taken": str(taken[ph["id"]])[:16] if taken.get(ph["id"]) else None})
    with open(OUT / "gallery.json", "w", encoding="utf-8") as f:
        json.dump(out_gallery, f, ensure_ascii=False, separators=(",", ":"))
    if not args.gallery_only:
        with open(OUT / "index.json", "w", encoding="utf-8") as f:
            json.dump(index, f, ensure_ascii=False, indent=0)

    if args.prune:
        gone = 0
        for d, keep in (("p", want_photos), ("t", want_photos), ("a", want_clips), ("h", want_clips)):
            for p in (OUT / d).iterdir():
                if p.suffix in (".jpg", ".webp") and p.stem not in keep:
                    p.unlink(); gone += 1
        for p in (OUT / "b").glob("*.json"):
            if p.name.split(".v")[0].removesuffix(".json") not in per_beat and p.stem not in per_beat:
                p.unlink(); gone += 1
        print("pruned files:", gone)

    def size(d):
        return sum(p.stat().st_size for p in (OUT / d).iterdir()) / 1e6
    n_ph = sum(1 for e in index.values() if e.get("photos"))
    n_an = sum(1 for e in index.values() if e.get("clips"))
    print(f"beats: {len(per_beat)} (photos on {n_ph}, anime on {n_an}); not analysed: {missing or 'none'}")
    print(f"photos: {len(have_photos & set(want_photos))} files, {size('p'):.0f} MB + {size('t'):.0f} MB small")
    print(f"anime clips: {len(set(want_clips) & set(clip_meta))} files, {size('a'):.0f} MB")
    print(f"photos page: {len(out_gallery)} selected photos")
    print(f"photos outside the vetted pool, blocked: {blocked}; private or blocked photos that reached the lists: {len(private & set(want_photos))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

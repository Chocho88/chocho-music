"""Order every beat's pictures so each one has something real in common with the one before it.

  ../beatlife/.venv/bin/python tools/beatlife/flow.py            # from the site repo root, after export.py
  ../beatlife/.venv/bin/python tools/beatlife/flow.py --report   # only measure, change nothing

His ask (2026-12-20): "a real connection in composition, objects, colors, location, people, something shared that feels more organic".
BeatLife chose which photos and clips go in each beat; this only changes their order, and adds what the fast cuts and one hidden spot need.
It reads BeatLife (photo database read-only, the two CLIP files, the anime sequences) and rewrites clips/b/*.json in place.

Photos, for every take that has them (ph):
  ids   the beat's photos as one chain: each next photo is the one closest to the last in picture (CLIP), colours, objects, place and time.
        The first photo stays the one BeatLife opened with. q is untouched: the k-th photo slot simply shows the k-th photo of the chain.
  s     for each photo, three of its nearest photos from the rest of the site (never from this beat's chain, never a copy of it).
        The fast cuts (1/8, 1/16) flash these between two beats, so a fast cut is a burst around one picture instead of a jump.
        Their ids are appended after the chain; n says where the chain ends.
  tw    for each photo, the anime clip that looks most like it, [clip, frames, width]. The player shows it in one hidden spot.
Anime, for every take and every cut rate (an.v / v):
  the clips inside each part of the beat (BeatLife's own parts) are put in the order where the last frame of a clip looks most like
  the first frame of the next. The cut times, the part borders, the opening clip of every part and the set of clips stay BeatLife's.
Running it again gives the same result.
"""
from __future__ import annotations

import argparse
import glob
import json
import math
import sqlite3
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent
BL = SITE.parent / "beatlife"
CLIPS = SITE / "clips" / "b"

# how much each kind of closeness counts between two photos
W = {"clip": .55, "color": .20, "scene": .10, "place": .10, "time": .05}
SAT_N, SAT_MAX_USE, DUPE = 3, 2, .975      # satellites per photo, how often one photo may be a satellite in one beat, CLIP closeness that counts as a copy


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def save(p, d):
    tmp = Path(str(p) + ".part")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
    tmp.replace(p)


def lab(hexes):
    """sRGB hex -> CIE Lab, (k, 3)."""
    rgb = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in hexes], dtype=np.float32)
    rgb = np.where(rgb > .04045, ((rgb + .055) / 1.055) ** 2.4, rgb / 12.92)
    xyz = rgb @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]], dtype=np.float32)
    xyz /= np.array([.95047, 1., 1.08883], dtype=np.float32)
    f = np.where(xyz > .008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)


class Photos:
    """What is known about every photo the site may show."""

    def __init__(self, ids: list[str]):
        con = sqlite3.connect(f"file:{BL / 'data/db/beatlife.sqlite'}?mode=ro&immutable=1", uri=True)
        emb = np.load(BL / "data/embeddings/clip-vit-b16.f16.npy").astype(np.float32)
        rows = {r[0]: r for r in con.execute(f"select id, emb_row, colors, tags, lat, lon, taken_ts from media where id in ({','.join('?' * len(ids))})", ids)}
        self.ids = [i for i in ids if i in rows and rows[i][1] is not None]
        self.ix = {p: k for k, p in enumerate(self.ids)}
        n = len(self.ids)
        e = emb[[rows[i][1] for i in self.ids]]
        self.e = e / np.linalg.norm(e, axis=1, keepdims=True)
        self.lab = np.zeros((n, 5, 3), np.float32)
        self.ll = np.full((n, 2), np.nan, np.float32)
        self.t = np.full(n, np.nan)
        self.scene: list[set] = []
        for k, i in enumerate(self.ids):
            _, _, colors, tags, lat, lon, ts = rows[i]
            c = (json.loads(colors) if colors else []) or ["#808080"]
            c = (c * 5)[:5]
            self.lab[k] = lab(c)
            if lat is not None and lon is not None and abs(lat) > .5:      # latitude 0 is a broken GPS (the "Kenya" photos)
                self.ll[k] = (lat, lon)
            if ts:
                self.t[k] = ts
            tg = json.loads(tags) if tags else {}
            words = set()
            for key in ("scene", "setting", "time_of_day"):
                words |= {w.strip() for w in str(tg.get(key) or "").split(",") if w.strip()}
            words |= {f"c:{x}" for x in tg.get("colors") or []}
            if (tg.get("people_count") or 0) > 0:
                words.add("people")
            self.scene.append(words)

    def sim(self, a: list[int], b: list[int]) -> tuple[np.ndarray, np.ndarray]:
        """Closeness 0..1 between every photo in a and every photo in b, and their raw CLIP closeness (in blocks, to stay small in memory)."""
        if len(a) > 48:
            parts = [self.sim(a[k:k + 48], b) for k in range(0, len(a), 48)]
            return np.concatenate([x[0] for x in parts]), np.concatenate([x[1] for x in parts])
        cos = self.e[a] @ self.e[b].T
        clip = np.clip((cos - .45) / .45, 0, 1)
        A, B = self.lab[a], self.lab[b]
        d = np.linalg.norm(A[:, None, :, None, :] - B[None, :, None, :, :], axis=-1)          # (a, b, 5, 5) colour differences
        dc = (d.min(3).mean(2) + d.min(2).mean(2)) / 2
        color = np.exp(-dc / 22)
        la, lb = self.ll[a], self.ll[b]
        km = haversine(la[:, None, 0], la[:, None, 1], lb[None, :, 0], lb[None, :, 1])
        place = np.where(np.isnan(km), 0, np.select([km < .6, km < 6, km < 60], [1, .6, .25], 0))
        dt = np.abs(self.t[a][:, None] - self.t[b][None, :])
        time = np.where(np.isnan(dt), 0, np.select([dt < 900, dt < 6 * 3600, dt < 3 * 86400], [1, .5, .2], 0))
        scene = np.zeros((len(a), len(b)), np.float32)
        for i, x in enumerate(a):
            sx = self.scene[x]
            if sx:
                scene[i] = [len(sx & self.scene[y]) / len(sx | self.scene[y]) if self.scene[y] else 0 for y in b]
        s = W["clip"] * clip + W["color"] * color + W["scene"] * scene + W["place"] * place + W["time"] * time
        return s.astype(np.float32), cos


def haversine(la1, lo1, la2, lo2):
    p = math.pi / 180
    h = np.sin((la2 - la1) * p / 2) ** 2 + np.cos(la1 * p) * np.cos(la2 * p) * np.sin((lo2 - lo1) * p / 2) ** 2
    return 12742 * np.arcsin(np.sqrt(np.clip(h, 0, 1)))


def chain(S: np.ndarray, start: int = 0) -> list[int]:
    """An open path through every item that keeps neighbours close: nearest neighbour from `start`, then 2-opt moves (the start stays)."""
    n = len(S)
    if n < 3:
        return list(range(n))
    D = 1 - S
    left = np.ones(n, bool); left[start] = False
    path = [start]
    for _ in range(n - 1):
        d = np.where(left, D[path[-1]], np.inf)
        nx = int(np.argmin(d)); path.append(nx); left[nx] = False
    p = np.array(path)
    for _ in range(40):                                  # 2-opt on an open path: reverse p[i+1..j] when that shortens it
        better = False
        for i in range(0, n - 2):
            a, b = p[i], p[i + 1]
            c, d2 = p[i + 2:], np.append(p[i + 3:], -1)
            gain = D[a, b] + np.where(d2 >= 0, D[c, np.maximum(d2, 0)], 0) - D[a, c] - np.where(d2 >= 0, D[b, np.maximum(d2, 0)], 0)
            j = int(np.argmax(gain))
            if gain[j] > 1e-4:
                p[i + 1:i + 3 + j] = p[i + 1:i + 3 + j][::-1]; better = True
        if not better:
            break
    return [int(x) for x in p]


def path_score(S, order):
    return float(np.mean([S[order[k], order[k + 1]] for k in range(len(order) - 1)])) if len(order) > 1 else 0.


class Clips:
    def __init__(self):
        e = np.load(BL / "data/anime/embeddings.npy").astype(np.float32)
        self.e = e / np.linalg.norm(e, axis=2, keepdims=True)                     # (n, 3, 512): start, middle, end
        self.ix = {c: k for k, c in enumerate(load(BL / "data/anime/embeddings.json"))}

    def row(self, cid):
        k = self.ix.get(cid)
        if k is None and "-s" in cid:
            k = self.ix.get(cid.split("-s")[0])
        return k


def parts_of(beat: str, take: int) -> list[float]:
    """BeatLife's parts of a beat (intro, build, drop...): the second each starts."""
    f = BL / "data/anime/sequences" / (f"{beat}.json" if take <= 1 else f"versions/{beat}.v{take}.json")
    if not f.exists():
        f = BL / "data/anime/sequences" / f"{beat}.json"
    try:
        return sorted(float(s["t"]) for s in load(f).get("profile", {}).get("sections", []) if s.get("t") is not None)
    except (OSError, ValueError, KeyError):
        return []


def order_clips(v: dict, clips: list, C: Clips, parts: list[float]) -> tuple[float, float]:
    """Reorder the clips inside each part, keeping each part's first clip. Returns the mean end->start closeness before and after."""
    rows = [C.row(c[0]) for c in clips]
    ok = np.array([r is not None for r in rows] + [False])
    END = np.stack([C.e[r, 2] if r is not None else np.zeros(512, np.float32) for r in rows] + [np.zeros(512, np.float32)])
    START = np.stack([C.e[r, 0] if r is not None else np.zeros(512, np.float32) for r in rows] + [np.zeros(512, np.float32)])
    def links(xs, ys):
        xs, ys = np.asarray(xs), np.asarray(ys)
        L = END[xs] @ START[ys].T
        L = np.where(ok[xs][:, None] & ok[ys][None, :], L, .5)
        return L - .3 * (xs[:, None] == ys[None, :])
    def link(a, b):
        return float(links([a], [b])[0, 0])
    before, after = [], []
    for rate, (ts, cs) in v.items():
        if len(cs) < 3:
            continue
        before += list(np.diag(links(cs[:-1], cs[1:])))
        borders = [0] + [k for k in range(1, len(ts)) if any(ts[k - 1] < p <= ts[k] for p in parts)] + [len(ts)]
        out = []
        for a, b in zip(borders, borders[1:]):
            seg = cs[a:b]
            if len(seg) < 3:
                out += seg; continue
            S = links(seg, seg).astype(np.float32); np.fill_diagonal(S, -1)
            out += [seg[k] for k in chain(S, 0)]
        v[rate] = [ts, out]
        after += list(np.diag(links(out[:-1], out[1:])))
    return (float(np.mean(before)) if before else 0., float(np.mean(after)) if after else 0.)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", action="store_true", help="measure only, write nothing")
    ap.add_argument("--only", help="one beat id (its takes too), to look at")
    args = ap.parse_args()

    pool = set(load(BL / "data/share/public_pool.json").get("ids", [])) if (BL / "data/share/public_pool.json").exists() else None
    hp = (load(HERE / "hold.json") if (HERE / "hold.json").exists() else {}).get("photos", {})
    hold = {i for ids in hp.values() for i in ids} if isinstance(hp, dict) else set(hp)   # {"children": [...], ...}
    up = set()
    upf = Path.home() / ".config/chocho/r2-uploaded.txt"
    if upf.exists():
        up = {ln.split()[0][8:-4] for ln in upf.read_text().splitlines() if ln.startswith("clips/t/")}
        up_a = {ln.split()[0][8:-5] for ln in upf.read_text().splitlines() if ln.startswith("clips/a/")}
    files = sorted(Path(p) for p in glob.glob(str(CLIPS / "*.json")))
    beats = {}
    every, gifs = set(), {}
    for f in files:
        d = load(f)
        base = f.name.split(".")[0]
        take = int(f.name.split(".v")[1].split(".")[0]) if ".v" in f.name else 1
        beats[f] = (base, take, d)
        ph = d.get("ph")
        if ph:
            n = ph.get("n", len(ph["ids"]))
            every |= {x[0] for x in ph["ids"][:n]}
        an = d.get("an") or d
        for c in an.get("clips") or []:
            gifs[c[0]] = c
    if (SITE / "clips/gallery.json").exists():
        every |= {p["id"] for p in load(SITE / "clips/gallery.json")}
    if pool is not None:
        every &= pool
    every -= hold
    if up:
        every &= up
    P = Photos(sorted(every))
    C = Clips()
    gif_ids = [g for g in gifs if (not up or g in up_a) and C.row(g) is not None]
    G = np.stack([C.e[C.row(g), 1] for g in gif_ids]) if gif_ids else np.zeros((0, 512), np.float32)
    print(f"{len(P.ids)} photos may stand in a chain or a burst, {len(gif_ids)} clips may be a photo's twin")

    tot = {"ph0": [], "ph1": [], "an0": [], "an1": []}
    for f, (base, take, d) in beats.items():
        if args.only and base != args.only:
            continue
        ph = d.get("ph")
        if ph and ph.get("ids"):
            n = ph.get("n", len(ph["ids"]))
            main_ = ph["ids"][:n]
            known = [x for x in main_ if x[0] in P.ix]
            if len(known) == len(main_) and len(main_) >= 3:
                order0 = [P.ix[x[0]] for x in main_]
                S, cos = P.sim(order0, order0)
                o = chain(S, 0)
                tot["ph0"].append(path_score(S, list(range(len(o)))) if "n" not in ph else path_score(S, o)); tot["ph1"].append(path_score(S, o))
                chain_ids = [main_[k] for k in o]
                # the burst around every photo: its nearest photos outside this beat's chain
                inside = set(order0)
                others = [k for k in range(len(P.ids)) if k not in inside]
                Sx, cx = P.sim([order0[k] for k in o], others)
                Sx[cx > DUPE] = -1
                used, sats, extra, pos = {}, [], [], {}
                for r in range(len(o)):
                    pick = []
                    for j in np.argsort(-Sx[r]):
                        k = others[j]
                        if Sx[r, j] < 0 or used.get(k, 0) >= SAT_MAX_USE:
                            continue
                        if any(P.e[k] @ P.e[x] > DUPE for x in pick):
                            continue
                        pick.append(k)
                        if len(pick) == SAT_N:
                            break
                    row = []
                    for k in pick:
                        used[k] = used.get(k, 0) + 1
                        if k not in pos:
                            pos[k] = n + len(extra)
                            extra.append(P.ids[k])
                        row.append(pos[k])
                    sats.append(row)
                wh = {}
                for x in d.get("ph", {}).get("ids", []):
                    wh[x[0]] = x
                for b2 in beats.values():
                    for x in (b2[2].get("ph") or {}).get("ids", []):
                        wh.setdefault(x[0], x)
                extra_rows = [wh.get(i) for i in extra]
                # sizes of photos that are on the wall but in no beat: from the gallery
                if any(r is None for r in extra_rows):
                    gal = {p["id"]: [p["id"], p["w"], p["h"]] for p in load(SITE / "clips/gallery.json")}
                    extra_rows = [r or gal.get(i) for r, i in zip(extra_rows, extra)]
                keep = [k for k, r in enumerate(extra_rows) if r]
                remap = {n + k: n + q for q, k in enumerate(keep)}
                sats = [[remap[s] for s in row if s in remap] for row in sats]
                twins = []
                if len(G):
                    pe = P.e[[order0[k] for k in o]]
                    M = pe @ G.T
                    seen = {}
                    for r in range(len(M)):                                  # the closest clip, but one clip is the twin of at most two photos in a beat
                        for b in np.argsort(-M[r])[:12]:
                            if seen.get(int(b), 0) < 2:
                                break
                        seen[int(b)] = seen.get(int(b), 0) + 1
                        twins.append(gifs[gif_ids[int(b)]])
                ph["ids"] = chain_ids + [extra_rows[k] for k in keep]
                ph["n"] = n
                ph["s"] = sats
                if twins:
                    ph["tw"] = twins
        an = d.get("an")
        v, clips = (an.get("v"), an.get("clips")) if an else (d.get("v"), d.get("clips"))
        if v and clips:
            b0, b1 = order_clips(v, clips, C, parts_of(base, take))
            tot["an0"].append(b0); tot["an1"].append(b1)
        if not args.report and (not args.only or base == args.only):
            save(f, d)
    m = lambda k: f"{np.mean(tot[k]):.3f}" if tot[k] else "-"
    print(f"photos: neighbours alike {m('ph0')} before -> {m('ph1')} now (0..1, picture + colours + objects + place + time)")
    print(f"anime: end of a clip like the start of the next {m('an0')} before -> {m('an1')} now (CLIP)")
    print("nothing written (--report)" if args.report else f"{len(beats)} files written")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

# PROJECT.md — chocho-music

## What this is
Music portfolio site ("ChoHog") for chocho.lol. Beats, projects, productions, photos — bilingual content.

## How it works
- Content lives in `content/` (beats, pages, photos, projects), mp3s + covers in the repo root / `covers/`
- `npm run build` (runs `build.js`) generates the site into `_site/`
- Pushing to `main` triggers GitHub Actions (`.github/workflows/build.yml`) which builds and deploys automatically
- Live at **https://chocho.lol** (GitHub Pages custom domain; DNS at Porkbun — 4 A records to GitHub's IPs + www CNAME to chocho88.github.io; https enforced 2026-07-17. If the cert ever gets stuck: remove + re-add the Pages custom domain to retrigger)
- Publish app at /publish.html — token per device (fine-grained PAT, Contents R/W on this repo only)
- `site/publish.html` — in-browser publish/edit app (token-gated)

## Redesign "quiet with magic" (branch `redesign`, started 2026-12-13 — NOT live, waiting for his OK)
Brief and scope: `handoff/SPEC.md`, prototype `handoff/prototype/`. Working copy on this Mac: `~/Desktop/chocho claudet/chocho-music-redesign` (git worktree on `redesign`). `main` and the live site are untouched. **Do not push to `main` or deploy until he approves the screenshots** (this overrides the standing push approval below, for the redesign only). Nothing of the redesign is committed yet.

On trial at https://chocho.lol/new/ (2026-12-14, his choice: "כתובת נסתרת")
- He asked to have the redesign on his domain to play with it and chose the hidden address over replacing the live site. The live site at chocho.lol is still the old one, built from `main`.
- How: `.github/workflows/build.yml` (the same file on `main` and on `redesign`) builds the live site from `main`, then checks out `redesign` and builds it with `PATH_PREFIX=/new/ AUDIO_BASE=/ NOINDEX=1` into `_site/new`. `AUDIO_BASE=/` makes the trial copy play the beats from the live site and not copy them again (otherwise the two sites together pass GitHub Pages' 1 GB); `NOINDEX=1` adds a "stay out" tag for search engines. If the trial part fails, the live site is still published.
- The workflow only runs on a push to `main` (or by hand). **After pushing `redesign`, run it:** `gh workflow run gardener --ref main`. GitHub Pages may show the old copy for up to 10 minutes.
- Not linked from anywhere and not indexed, but anyone with the address can open it, and the `redesign` branch (with his photos, the anime clips and the demo videos) is in the public repo.
- When he approves the redesign for real: merge `redesign` into `main`, and take the trial steps out of the workflow.

What it is
- One page shell `site/template.html` + `site/app.js` + `site/style.css`, written by `build.js` at every route (`/`, `/player/`, `/music/`, `/built/`, `/photos/`, `/projects/`, `/about/`, `/artlist/`), so each opens directly and the app moves between them with the History API (no reload, music keeps playing). Data is inlined as `window.D`.
- Home: line logo, play dot, language switch, "i make things", and the index words. **Since 2026-12-14 (his words: "בוא נוריד את עמוד הקליפים מהעמוד הראשי, וגם את מוזיקה, במקומם תכניס נגן player"): the index is Player / נגן, Things I built, Photos, Sound projects, About.** Music and Clips are one thing now.
- **Player (`/player/`)** = the full screen XY pad. Left half anime GIF clips, right half his photos, cross-fade at the centre. **No abstract middle** (he dropped it: "תוותר על האמצע בנגן, רק גיפים ותמונות"; the WebGL shader is gone). Y = cut rate in five bands (1/16, 1/8, 1/4, 1/2, bar). Starts on the photos side at 1/4. `/player/#<beat id>` starts on that beat. Up / down arrows change the cut rate, Space = play/pause.
- **The dial (2026-12-14, his ask: switching beats was not intuitive, "more like a slider that picks songs, and an area where you see the song's progress"; he chose a mix of a radio dial and sliding names, in random order).** A black strip under the picture (so no text ever sits on a photo): beat names slide sideways, the middle one heavy; under them one tick per beat, and the playing beat's tick is open as its loudness wave, which fills as the beat plays, with the two times beside it. Drag the names or ticks (or scroll, or swipe) to tune, let go to play; tap a name or tick to jump; drag or click on the open wave to move inside the beat; left / right arrows = previous / next beat; 1 / 2 = GIFs / photos; tap the middle name = play / pause. The order is shuffled anew on every visit (`ORD` in `app.js`), a visit starts in the middle of the dial, and "next" follows the dial. The small pill is hidden while the player is open. Reaching down for the dial with the mouse does not drag the cut rate along (the spot returns to where it was a moment before the reach).
- **The floating player (2026-12-14, his ask: "נגיש מכל מקום באתר כמו חלון צף שנדבק לקצוות ולא מפריע... אבל מאפשר לשלוט באודיו").** It replaced the bottom pill. On every page except the full player: a small black window (228 px, 164 px on a phone) with the picture (the same GIFs / photos cut on the beat, small copies only), a progress line, play, the name, next. Drag it: it snaps to the nearest corner; push it over a side edge and it tucks away with a 26 px sliver left, a tap brings it back. A tap on the picture opens the full player, a tap on the name opens the beat list. Before anything was played it is only a small round play button. Default corner: bottom right, bottom left in Hebrew; the choice is remembered (`localStorage.mini`). Code: "the floating player" block in `app.js`, `.mini` in `style.css`; the drawing functions take a target (`TA`, `TP` full screen, `TM` the small canvas).
- **Photos page (2026-12-14, his ask through the BeatLife photo session: "שהתמונות כולן יופיעו בעמוד תמונות באתר שלי, כולל הפילטרים והתגיות. תמונות נבחרות").** His 63 published photos plus the selected set that BeatLife writes to `beatlife/data/share/selected_photos.json` (364 on 2026-12-14; the export copies it to `clips/gallery.json` and reuses the `clips/p`, `clips/t` files). Four quiet rows of words filter the wall: subject (BeatLife's theme or his own tags), place, camera, year; one choice per row, rows add up; the big view walks the filtered wall. Theme names in Hebrew are in `THEME_HE` in `build.js`. A bigger set (about 1,700) is coming and does not fit GitHub Pages at this size: his call, not decided.
- **Names and productions (2026-12-14, his words: "הפקות... תכניס את זה לפרויקטי סאונד (קרא לזה music and sound projects), לדברים שבניתי תקרא דברים, מה אני - מי אני").** Index words now: Player / נגן, Things / דברים, Photos / תמונות, Music & sound / מוזיקה וסאונד (he changed it again the same day: "תשנה ל music&sound, מוזיקה וסאונד"), About / מי אני. He gave no Hebrew for the projects name and no English for "Things" and "מי אני": "Things" is my reading, "About" and "פרויקטים" were left as they were. The projects page ends with "Productions / הפקות": the 13 songs from `content/beats/produced.json` as Spotify players, with the two lines of text from the old site. A long index word may wrap to two lines now.
- **Things I built (2026-12-14, his words: "Kook 1, Yotam, TLV MON. השאר מיותרים").** `content/ai/ai.json` holds only these three, in this order. Manhattan Math and The Control Dial were removed from the list (the calculator is still served at `/ai/nyc-calculator/`); "Fat in dairy" is `link` now (served, not listed). He asked for a headline per project and for suggestions from his Claude artifacts with a short script, screenshots and a hover picture: the proposal is in `handoff/built-candidates/` (not approved). A registry page can carry a hover picture (`"img"` in `content/pages.json`).
- **Demos (2026-12-14, his words: "תיצור סרטון הדרכה קצר על מה דיך ובוך עושה ואיך הוא עובד ותשים אותו, כך גם לכל שאר הדברים שהם פרטיים ולא צריכים את המידע שלי כדי להדגים אותם").** A private thing is shown in Things as a short silent video of it running on invented sample data, with timed lines beside it (the line for the moment on screen is highlighted; a click on a line jumps the video there). Files: `content/demos/<slug>/demo.mp4`, `poster.jpg`, `demo.json` (titles, one line, `steps` with seconds, in both languages); `build.js` turns each into a row in Things (the poster is the hover picture) and a page at `/<slug>/`. Three exist: `dich-boch`, `feedings`, `baby-name`. They were recorded from local copies of the artifacts with the data layer stubbed: no real names, dates, prices or list lines of his; what is simulated in each is listed in the helper's report in this session (for example Claude's reading and the research round in the dashboard, the invented surname Golan). The texts were drafted for him and he has not read them yet. "Hello world" was removed at his word the same day (also from `content/pages.json`); the artifact itself is still public on claude.ai, only he can change that.
- `PRODUCT.md` (Impeccable init, 2026-12-14): who the site is for (everyone equally), what success is (they enjoy it and stay), how he is presented ("i make things", no single title).
- The list of all 112 beats is `/music/` (page title is "Player / נגן"). It opens from the **title in the pill** on the other pages (click it again to go back); inside the player the dial does the browsing. Pointing at Player on the home page shows the first 10 beats.
- Living letters, reveal on hover / first tap, sheets that open from the touched point, lightbox, cursor, logo swap: ported from the prototype as they were.
- Hebrew fix that the prototype did not have: every letter is its own box, so each word gets its own direction (`dir` on `.wd`); otherwise "2020" or an English word inside a Hebrew line comes out reversed.
- Space plays and pauses everywhere; only while someone is moving with the keyboard (Tab / arrows) does Space press the focused button.
- Fonts self-hosted: `site/fonts/BricolageGrotesque-var.woff2`, `NotoSansHebrew-var.woff2` (copied from the BeatLife project on this Mac). The publish app keeps the old skin through `site/publish.css` (a copy of the old `style.css`); the old fonts stay for it.
- Old addresses: `/clips/` → `/player/`, `/ai/` → `/built/`, `/garden/`, `/notes/` → home, `/photos/tag/x/` → `/photos/`. `/ai/nyc-calculator/`, `/artlist/`, `/publish/` are kept.

BeatLife is the engine behind the player ("מנוע הוידאוים מהחיים")
- BeatLife (`~/Desktop/chocho claudet/beatlife`, read its PROJECT.md) analyses every beat (grid on the real drum hits), cuts his photos to it (one theme per beat, whole photo, white frame) and cuts anime clips to it (one mood / world per beat, match links).
- `tools/beatlife/export.py` (run with BeatLife's Python: `../beatlife/.venv/bin/python tools/beatlife/export.py [--prune]`) only READS BeatLife and writes `clips/`: `b/<beat>.json` (1/16 grid, loudness, the photo on every beat exactly as BeatLife cut it, the anime deck of up to 56 clips in linked order), `p/` photos 1280 px, `t/` 420 px, `a/` anime clips as WebP frame sheets (up to 16 frames, 10 fps, 240 px high), `index.json`. Media that exists is skipped, so **after the photo bank grows: `beatlife edit make --all`, then run the exporter again, then `node build.js`**. Private photos are never exported.
- `tools/beatlife/moods.json` = the anime style I gave each of the 96 beats that had none (his 16 themed beats are kept as they were). `tools/beatlife/sequence_all.sh` runs BeatLife's sequencer for them (about 45 minutes, 3 at a time). BeatLife's own config was not touched.
- State 2026-12-14: 112 of 112 beats have photos and anime. 577 photos (133 MB), 1,202 anime clips (99 MB). `clips/` is 228 MB; the built site is about 820 MB (GitHub Pages limit is 1 GB).
- At 1/4 the photo side is BeatLife's edit photo for photo. At 1/2 and bar it holds the photo that starts the half bar / bar. At 1/8 and 1/16 it adds other photos of the same beat in between (small copies only). Anime walks the deck in order at every rate; at 1/16 it is random inside a small moving window.
- Measured in Chrome: photo cuts land within one frame of the real hit (-9 to +14 ms), 60 fps on the anime side and on the home page.
- He is fine with moderately sexy GIFs (2026-12-14). BeatLife's own guard against nudity in `reveal_dance` stays.

Pages registry (`content/pages.json`)
- His own pages served at `chocho.lol/<slug>/`: `access` is `public` (listed), `link` (served, not listed, noindex; the default), `password` (encrypted at build with AES-GCM; the password comes from the env var `PAGE_PASSWORDS='{"slug":"..."}'`, never from the repo; no password = not built), `claude` (redirect to claude.ai; listed only with `"listed": true`).
- Exported pages live in `site/x/`. Inside the site they open in the viewer (address pill `chocho.lol/<slug>`).
- **Adam is not on the home page yet**: the spec says baby pages are never public unless he says so, so the three are `link` / unlisted and the word hides itself while its section is empty. To show it: set them to `public` (or `"listed": true` for the claude ones).

Pictures on another host (prepared 2026-12-14, nothing uploaded)
- He chose free external hosting for the pictures (his word to the BeatLife photo session: "Free hosting"; the option shown to him was Cloudflare R2, with the site staying on GitHub Pages). He opens the Cloudflare account himself.
- The site is ready for it: `"media_base"` in `content/site.json` (for example `"https://media.chocho.lol/"`) makes the player and the photos page load `clips/p`, `clips/t`, `clips/a` from that address, and `build.js` then leaves those three folders out of `_site` (the per-beat `clips/b/*.json` stay on the site). Empty or missing = everything from the site itself, as now.
- `tools/media/set-r2-key.sh` asks him for the R2 details with hidden input, checks them and saves them outside the project (`~/.config/chocho/r2.env`). `tools/media/upload.sh` shows what would go up; `--go` really uploads. Both need `rclone` (`brew install rclone`), which is not installed yet.
- **Uploading to a public bucket publishes his photos and the anime clips: it needs his own yes first.** Not decided: the public address (R2's own `r2.dev` address is rate limited; a custom address like media.chocho.lol needs the domain's DNS to be on Cloudflare, and chocho.lol's DNS is at Porkbun today).

Open, waiting for him
- His OK on the screenshots (`handoff/screens/`), then commit, push `redesign`, later merge to `main`.
- Publishing the 577 personal photos and the 1,113 anime GIFs (other people's films) on the public site is his call; nothing is pushed.
- iPhone / Safari is NOT tested (no Xcode on this Mac). Checked only in Chrome, desktop and iPhone-size.
- `handoff/COPY-PROPOSAL.md` is not applied. The About text still says "soon relocating to New York".
- Not built: the true shape morph between the two logos (the prototype's draw / undraw swap is in).
- QA scripts (puppeteer-core + system Chrome, against ``python3 tools/qa/serve.py`, which unlike `python3 -m http.server` can jump inside a beat): they were in the session scratchpad (`shots.mjs` = every state, desktop + iPhone, light + black, EN + HE, with the overflow audit; `func.mjs` = 65 checks; run them against `python3 tools/qa/serve.py 4181 _site` with `BASE=http://localhost:4181/`, because seeking inside a beat needs a server that answers Range requests). The preview server is `chocho-redesign` in `~/Desktop/chocho claudet/.claude/launch.json` (port 4180).

## ChoHog v2 "the mechanical garden" (2026-07-18 — LIVE on chocho.lol, shipped with user's "ship it")
- Full re-skin: thick ink borders, hard offset shadows, press-down buttons, hover lift, PostHog-style red/blue accent chips, bigger Recoleta titles, mono stamp labels
- Speed: ALL fonts self-hosted (`site/fonts/`, incl. IBM Plex Mono + Noto Sans Hebrew — no Google Fonts requests), instant navigation via `site/app.js` (hover-prefetch + fetch-swap, view transitions), lazy/async images
- `site/app.js` is the engine: instant nav, resizable grids (pinch / ⌘-scroll / sliders, persisted), drag-resizable sidebar, hover link previews (from `garden.json`), now-playing pill
- Music player is shared across pages (window.gardenAudio) — audio keeps playing while browsing; player re-adopts the live track when you return to /music/
- Obsidian features: hover preview popovers, markdown callouts (`> [!tip] Title`), backlinks panel, Garden Map page (/garden/) — draggable canvas graph of all content
- Photos: flowing masonry (thumbs regenerated with natural aspect, publish app now uploads aspect thumbs too)
- Sounds (mechanical clicks) deliberately deferred — user said later
- Hero chip = mechanical rotating sign (music/beats/notes/pictures/apps/sites/things), 1s cadence, the box resizes to each word (`.hm-word { width: max-content }` — without it every word measures as the widest one); words editable via site.json `hero_words`
- Instant nav always revalidates pages (`fetch cache:'no-cache'` + 60s session TTL) so publishes appear on the next click; etag 304s keep it instant
- Mobile: home cards are compact info rows (photos card lists real places, player card shows latest beat); all pages audited zero h-overflow at 390px
- QA: 15 + 18 headless puppeteer tests passed (qa.mjs/qa2.mjs pattern in session scratchpad); light+dark+mobile+RTL screenshotted
- NOTE for future sessions: headless Chrome CLI screenshots clamp window width to 500px and crop — use puppeteer-core with setViewport for honest mobile shots

## The beat vault (2026-07-18 late night — LIVE)
- 112 beats total: bulk-ingested 83 tracks from `~/Desktop/My Music 24/Curated Music` via `tools/ingest-beats.mjs` (wav/aiff auto-convert to m4a via afconvert; durations via mdls→afinfo fallback; year from recording tag→file birth date)
- beats.json tracks now carry optional `genre` / `mood` / `year`; music page shows them on cards/rows
- Music page: cards⇄list view toggle, sort (Shuffle default / Newest / By year / A–Z / Longest), filter select (genre/mood/year, only rendered when data exists), everything persisted in localStorage; play order follows the filtered view
- Every coverless beat gets a unique spinning shape — type/points/rotation/color hashed from filename; palette = sun/red/blue/green/ink (`--chip-green` added)
- Publish app: new **Beats** tab (name/genre/mood/year per beat, "Save all changes" = one commit); upload tab renamed "+ Beat"
- GOTCHA fixed: build.js asset copy regex must include every audio extension — m4a 404'd live until added
- 29 original beats have no year yet — fill in via publish → Beats tab

## Current state (2026-07-18, end of v2 night)
- ChoHog v2 LIVE on https://chocho.lol; `main` == `chohog-v2` (fast-forward pushes via `git push origin chohog-v2:main`)
- Working copies on this Mac: main checkout `~/Desktop/chocho claudet/chocho-music` (sitting on `player-preview-assets`) + git worktree `~/Desktop/chocho claudet/chocho-music-v2` (branch `chohog-v2`) — v2 work happens in the worktree
- Publish app tabs: Beat / Photo / Note / Covers / Titles / Edit (+ Site settings via content/site.json; hero text now ends at "I make music" — user trimmed "in Tel-Aviv")
- Content: ~29 beats, 63 photos, projects, "Building with AI" section (incl. Manhattan Math calculator)
- v2 visual review page (screenshots of every page): https://claude.ai/code/artifact/4918c3e7-21ee-4069-b041-9dbaea62b27d
- Parked: `player-preview-assets` branch — 7 tracks hosted, player preview not wired into the site yet; mechanical click sounds for v2 also parked

## Incidents & lessons
- 2026-07-18: a parallel chat session overwrote `site/style.css` with a stale pre-ChoHog copy ("AI card styles" commit) → design reverted live. Fixed by restoring ChoHog css + re-appending the .ai-* block. LESSON: multiple sessions push to main — always `git fetch` and diff against `origin/main` before pushing, especially for `site/style.css` and `build.js`.
- 2026-07-18 (night): "my publish isn't showing" — publishes WERE live; GitHub Pages sends `cache-control: max-age=600`, so the browser shows a stale copy for up to 10 min. Fix shipped: instant nav revalidates every click, publish app statuses now say "hard refresh — Cmd+Shift+R". Remaining gap: the very first address-bar load can still be stale up to 10 min (can't override from our side). Diagnose with `curl -s "https://chocho.lol/?nc=$(date +%s)"` before assuming a deploy failed.

## Decisions
- 2026-07-17: moved off the dark design baseline for this project — ChoHog uses a cream/olive light palette on purpose
- GitHub auth on this Mac goes through the `gh` CLI (logged in as Chocho88, set up 2026-07-17); `gh auth setup-git` wired it into git
- 2026-07-18: THIS PROJECT ONLY — user granted standing approval to push/deploy directly once QA passes ("stop asking for permissions", "push directly when its ready"). Still fetch + check origin/main first (see incident above). Other projects keep the global ask-before-push rule.
- 2026-07-18: QA pattern for this site = puppeteer-core + system Chrome against a local `_site` server: functional suite (instant nav, cross-page audio, sliders, previews, lightbox, RTL) + overflow audit (scrollWidth vs clientWidth at 390px on every page) + real-viewport screenshots. Headless Chrome CLI (`--screenshot`) clamps window width to 500px and silently crops — never use it for mobile shots.

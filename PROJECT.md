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

What it is
- One page shell `site/template.html` + `site/app.js` + `site/style.css`, written by `build.js` at every route (`/`, `/player/`, `/music/`, `/built/`, `/photos/`, `/projects/`, `/about/`, `/artlist/`), so each opens directly and the app moves between them with the History API (no reload, music keeps playing). Data is inlined as `window.D`.
- Home: line logo, play dot, language switch, "i make things", and the index words. **Since 2026-12-14 (his words: "בוא נוריד את עמוד הקליפים מהעמוד הראשי, וגם את מוזיקה, במקומם תכניס נגן player"): the index is Player / נגן, Things I built, Photos, Sound projects, About.** Music and Clips are one thing now.
- **Player (`/player/`)** = the full screen XY pad. Left half anime GIF clips, right half his photos, cross-fade at the centre. **No abstract middle** (he dropped it: "תוותר על האמצע בנגן, רק גיפים ותמונות"; the WebGL shader is gone). Y = cut rate in five bands (1/16, 1/8, 1/4, 1/2, bar). Starts on the photos side at 1/4. `/player/#<beat id>` starts on that beat. Arrow keys move the spot, N = next beat, Space = play/pause.
- The list of all 112 beats is `/music/` (page title is "Player / נגן"). It opens from the **title in the player pill** (click it again to go back). Pointing at Player on the home page shows the first 10 beats.
- Living letters, reveal on hover / first tap, sheets that open from the touched point, lightbox, cursor, logo swap: ported from the prototype as they were.
- Hebrew fix that the prototype did not have: every letter is its own box, so each word gets its own direction (`dir` on `.wd`); otherwise "2020" or an English word inside a Hebrew line comes out reversed.
- Space plays and pauses everywhere; only while someone is moving with the keyboard (Tab / arrows) does Space press the focused button.
- Fonts self-hosted: `site/fonts/BricolageGrotesque-var.woff2`, `NotoSansHebrew-var.woff2` (copied from the BeatLife project on this Mac). The publish app keeps the old skin through `site/publish.css` (a copy of the old `style.css`); the old fonts stay for it.
- Old addresses: `/clips/` → `/player/`, `/ai/` → `/built/`, `/garden/`, `/notes/` → home, `/photos/tag/x/` → `/photos/`. `/ai/nyc-calculator/`, `/artlist/`, `/publish/` are kept.

BeatLife is the engine behind the player ("מנוע הוידאוים מהחיים")
- BeatLife (`~/Desktop/chocho claudet/beatlife`, read its PROJECT.md) analyses every beat (grid on the real drum hits), cuts his photos to it (one theme per beat, whole photo, white frame) and cuts anime clips to it (one mood / world per beat, match links).
- `tools/beatlife/export.py` (run with BeatLife's Python: `../beatlife/.venv/bin/python tools/beatlife/export.py [--prune]`) only READS BeatLife and writes `clips/`: `b/<beat>.json` (1/16 grid, loudness, the photo on every beat exactly as BeatLife cut it, the anime deck of up to 56 clips in linked order), `p/` photos 1280 px, `t/` 420 px, `a/` anime clips as WebP frame sheets (up to 16 frames, 10 fps, 240 px high), `index.json`. Media that exists is skipped, so **after the photo bank grows: `beatlife edit make --all`, then run the exporter again, then `node build.js`**. Private photos are never exported.
- `tools/beatlife/moods.json` = the anime style I gave each of the 96 beats that had none (his 16 themed beats are kept as they were). `tools/beatlife/sequence_all.sh` runs BeatLife's sequencer for them (about 45 minutes, 3 at a time). BeatLife's own config was not touched.
- State 2026-12-14: 112 of 112 beats have photos and anime. 577 photos (133 MB), 1,113 anime clips (91 MB). `clips/` is 220 MB; the built site is about 810 MB (GitHub Pages limit is 1 GB).
- At 1/4 the photo side is BeatLife's edit photo for photo. At 1/2 and bar it holds the photo that starts the half bar / bar. At 1/8 and 1/16 it adds other photos of the same beat in between (small copies only). Anime walks the deck in order at every rate; at 1/16 it is random inside a small moving window.
- Measured in Chrome: photo cuts land within one frame of the real hit (-9 to +14 ms), 60 fps on the anime side and on the home page.
- He is fine with moderately sexy GIFs (2026-12-14). BeatLife's own guard against nudity in `reveal_dance` stays.

Pages registry (`content/pages.json`)
- His own pages served at `chocho.lol/<slug>/`: `access` is `public` (listed), `link` (served, not listed, noindex; the default), `password` (encrypted at build with AES-GCM; the password comes from the env var `PAGE_PASSWORDS='{"slug":"..."}'`, never from the repo; no password = not built), `claude` (redirect to claude.ai; listed only with `"listed": true`).
- Exported pages live in `site/x/`. Inside the site they open in the viewer (address pill `chocho.lol/<slug>`).
- **Adam is not on the home page yet**: the spec says baby pages are never public unless he says so, so the three are `link` / unlisted and the word hides itself while its section is empty. To show it: set them to `public` (or `"listed": true` for the claude ones).

Open, waiting for him
- His OK on the screenshots (`handoff/screens/`), then commit, push `redesign`, later merge to `main`.
- Publishing the 577 personal photos and the 1,113 anime GIFs (other people's films) on the public site is his call; nothing is pushed.
- iPhone / Safari is NOT tested (no Xcode on this Mac). Checked only in Chrome, desktop and iPhone-size.
- `handoff/COPY-PROPOSAL.md` is not applied. The About text still says "soon relocating to New York".
- Not built: the true shape morph between the two logos (the prototype's draw / undraw swap is in).
- QA scripts (puppeteer-core + system Chrome, against `python3 -m http.server` on `_site`): they were in the session scratchpad (`shots.mjs` = every state, desktop + iPhone, light + black, EN + HE, with the overflow audit; `func.mjs` = 54 checks). The preview server is `chocho-redesign` in `~/Desktop/chocho claudet/.claude/launch.json` (port 4180).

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

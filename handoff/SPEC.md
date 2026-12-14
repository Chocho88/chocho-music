# chocho.lol redesign - spec for Claude Code

Owner: Chocho (Isac Olmer). Repo: `Chocho88/chocho-music` (live at https://chocho.lol, GitHub Pages, deploys on push to `main`).
Working prototype of everything below: `prototype/index.html` (source with placeholders: `prototype/template.html`). Open it first. The prototype is the reference for feel; this file is the reference for scope.

## 1. Brief, in his words

- "Creativity and simplicity is the name of the game." The most beautiful personal site the internet has seen: minimal, easy on the eye, innovative.
- Chosen direction: "quiet with magic" - stays clean, every touch surprises, reacts to pointer and music.
- A portfolio and his personal life in one place: who he is and what he does. Not much detail or information on screen.
- Hebrew and English, with a toggle. Light theme is white; dark theme is TRUE BLACK (#000). He rejected dark gray.
- Never add copy he did not write (no taglines, hints, labels that describe the page).
- Photos get a thin white frame.
- Fonts: Bricolage Grotesque (Latin, variable wght 200-800, opsz) + Noto Sans Hebrew (variable 100-900). Self-host them (the repo already self-hosts fonts in `site/fonts/`).

## 2. What exists today (do not lose)

- `build.js` generates `_site/` from `content/` (beats.json with 112 tracks, photos.json with 63 photos, ai/ai.json, projects/*.md, pages/about.md, site.json). mp3/m4a at repo root, covers in `covers/`.
- `site/app.js` + `site/style.css` are the current "ChoHog v2" skin. The redesign replaces the skin and page structure, not the content pipeline or the publish app (`site/publish.html`).
- Read `PROJECT.md` before touching anything. It records incidents (a parallel session once overwrote style.css) and the QA pattern (puppeteer, 390px overflow audit, RTL).

## 3. Structure

One home page. No nav bar, no cards, no footer.

```
[line logo] [play]                                  [EN / עב]
i make things            (HE: אני עושה דברים)  - static, lowercase

Music            |  (empty until a word is pointed at;
Clips            |   then: what is inside that word)
Things I built   |
Adam             |
Photos           |
Sound projects   |
About            |
```

Sections and their content source:

| id | EN / HE | content |
|---|---|---|
| music | Music / מוזיקה | all beats from beats.json |
| clips | Clips / קליפים | the XY clips page (section 8) |
| built | Things I built / דברים שבניתי | ai.json + his Claude artifacts hosted on the site (section 9) |
| adam | Adam / אדם | the baby pages (section 9) |
| photos | Photos / תמונות | photos.json |
| projects | Sound projects / פרויקטים | projects/*.md + Artlist page |
| about | About / מה אני | pages/about.md + contact links |

## 4. Living letters (the core of the design)

Every piece of text on the site may be "living": split into per-letter spans, each letter's variable font weight driven per frame.

- weight = base + pointer proximity (gaussian, radius ~1.0x font size for the big index, ~44px for small text) + beat pulse (travels across the page, delayed by x and y) + idle ripple (home only, every ~7.5s when nothing else is happening), clamped to 800, eased with lerp 0.2.
- Index words: base 280, +520 near the pointer, focused word +260. Rows: base 300, +440. Page titles: base 640, +160. About text: base 320, +380.
- Words are wrapped in `inline-block; white-space: nowrap` so lines never break mid-word. Each element keeps a visually hidden plain copy for screen readers; the letter spans are `aria-hidden`.
- Letters enter thin and blurred and settle (staggered `--d` delay).
- Skip work when nothing is awake (no pointer, no beat, no ripple for 2.6s). Re-measure letter centers on resize, scroll, font load, and every ~24 frames while awake.
- `prefers-reduced-motion`: no ripple, no beat motion, no entry animation; proximity still works.
- Touch: letters swell under the finger while it is down.

## 5. Reveal on hover (and on iPhone)

Desktop: pointing at an index word makes it the focus. The empty side of the page fills with that section's contents as living rows (track titles, project names, baby pages, nine framed photo thumbs, the first about paragraph, a three-photo stack for clips). Focus is sticky, so the pointer can travel to the rows. Rows act directly: play a beat, open a project, open the lightbox. Clicking the word opens the full page for that section.

iPhone: there is no hover. First tap on a word focuses it and the contents unfold under the list (smooth scroll into view). Second tap on the same word opens its page. Rows are tappable right away.

A soft radial glow in the section's tint follows the pointer while a section is focused.

Open question for the owner to feel on a real iPhone: whether first-tap-reveals / second-tap-opens is right, or whether scroll position should pick the focus.

## 6. Section pages ("sheets")

Full-screen page that grows out of the point that was clicked (clip-path circle) and collapses back into its word. Same language as home: one big living title, then big living rows (clamp 26-46px), small muted meta, optional one-line description. Rows with an image show it as a framed picture that follows the pointer (desktop only). Photos page is a masonry of framed photos with a lightbox. Hash routing: `#music`, `#built`, ... (move to real paths in the repo build: `/music/`, `/built/`, ...). Escape and the back arrow close.

Music: clicking a row plays it; the playing row turns accent and gets a 2px progress line. A small glass player pill sits at the bottom (play/pause, title, time, next). Audio persists across everything.

## 7. Logo and cursor

Two logos, both vector, in `assets/logo/`:

- `chocho-line.svg` / `.json`: his 2026 logo, a single stroke - a C that runs into a sound wave. Traced as a centerline of 170 points (`tools/trace_line_logo.py`). It is drawn as one stroked path and "moves like a sound wave while keeping its shape": only the wave half moves; each point's distance from the wave's own baseline is scaled by `1 + e*(0.2*sin(t - kx) + 0.6*beat)` plus a 5px travelling sine. The C never deforms.
- `cho-block-animated.svg`: the CHO block from his "תיק ירוק" design system, with its press-in + flip animation (hover, or class `play`).

Behaviour: the line logo is the default mark. Click swaps to the CHO block (the line un-draws via stroke-dashoffset while the block rises in) and back. The block flips on its own every ~8s and once per bar while music plays. Clicking the mark also sends a ripple through all letters.

Owner asked for a real morph between the two logos; the prototype does a draw/undraw crossfade. Try a true shape morph (e.g. flubber or a gooey SVG filter) and keep it only if it looks clean.

Cursor (fine pointers only, native cursor hidden): a 40px white line with `mix-blend-mode: difference` that wiggles like a sound wave - amplitude from pointer speed and from the beat, nearly flat at rest. Over anything clickable it becomes a 46px disc. Hidden over iframes.

## 8. Clips page - the screen is an XY pad

Route `#clips` (`/clips/`). Full screen, always black behind.

- Plays his beats in RANDOM order, continuously.
- The visual always cuts in time with the beat.
- X axis (physical, not mirrored in Hebrew): pointer on the RIGHT = his photos cut on the beat. LEFT = anime GIFs, same cutting. MIDDLE = an abstract, beat-reactive shader. Zones cross-fade (smoothstep around x=0.38 and x=0.62).
- Y axis = cut rate, five bands, quarter note in the middle: top 1/16, then 1/8, 1/4, 1/2, bottom = whole bar.
- HUD: one-pixel crosshair through the pointer and the current rate as text next to it. Nothing else.
- Touch: the finger sets the position; it stays where it was released. Starts at centre (abstract, 1/4).
- Beat grid per track is precomputed (librosa `beat_track`, see `tools/prep_assets.py`): `{bpm, beats:[seconds...], pk:[64 loudness peaks]}`. Do this for all 112 beats at build time and cache it (do not re-analyse unchanged files).
- At 1/8 and 1/16 use small thumbs and no Ken Burns; slower rates use full images with a slow zoom.
- Abstract = WebGL fragment shader (domain-warped fbm, cosine palette re-seeded on every cut, pulse on the beat). Rendered at 0.75x resolution, DPR capped at 1.5.

NOT DONE in the prototype: the anime side. No GIFs were available, so the left zone shows a stand-in shader (speed lines + halftone). Replace it with real GIFs. His rules for the GIF mode:
  - Source like his TikTok anime edits: Pinterest-style searches of keyword + "anime gif", aesthetically picked. He must supply or approve the set; do not scrape and publish copyrighted clips without his say.
  - Cuts switch tightly on the beat. A GIF shorter than its slot loops; ping-pong at most.
  - Every GIF-to-GIF transition should have a match link (motion direction, shape, gaze, position in frame, near/far scale, light flash, texture, emotional state incl. deliberate contrast, action-reaction) - except at 1/16 and faster, where random is welcome.
  - He dislikes very fast photo cuts as a default (overstimulating): the default stays 1/4.

Also not done: his existing rendered clips (photo clips and GIF clips made earlier) are not in the repo. Ask him where they live.

## 9. His Claude artifacts on his own domain

He wants everything he builds in Claude reachable under a chocho.lol URL, visible to whom he chooses. Default: "anyone with the link can view".

- Self-contained artifacts are exported as HTML into the repo and served at `chocho.lol/<slug>/`. Two are already exported in `prototype/x/` (`hanukkiah`, `dairy-fat`). Inside the site they open in a full-screen viewer (close button + address pill showing `chocho.lol/<slug>`, page in an iframe).
- Add one registry file, e.g. `content/pages.json`: `[{slug, title_en, title_he, section, access}]` with `access` one of:
  - `public` - listed on the site.
  - `link` (default) - built and served, not listed, `noindex`.
  - `password` - page encrypted at build time (e.g. StatiCrypt), opened with a password.
  - `claude` - stays on claude.ai (needs its storage/sharing); `chocho.lol/<slug>` redirects there.
- Artifacts that keep shared data in Claude (the baby tracker, the shared dashboards) cannot be exported; they are `claude`.
- Baby pages are personal: default them to `link` or `password`, never `public`, unless he says so.

## 10. Copy

Current texts are copied verbatim from the repo. He asked for a proposal to shorten everything (concise, interesting, not marketing, in his voice). The proposal is in `COPY-PROPOSAL.md` and is NOT approved yet. Do not apply it until he says so. Note the current about text still says "soon relocating to New York"; he has moved.

## 11. Quality bar / acceptance

- Zero horizontal overflow at 390px, in both languages. RTL correct everywhere (index and rows align to the start side; XY page and media stay LTR).
- Light and true-black themes both designed; follows the system setting.
- 60fps on an M1 and smooth on a recent iPhone; letters engine idle when nothing moves.
- Keyboard: everything reachable, visible focus ring, Escape closes layers, Space toggles playback.
- `prefers-reduced-motion` respected.
- No copy he did not write. No emoji. No gradients except the pointer glow and the shader.
- Old URLs keep working (redirect `/music/`, `/photos/`, `/ai/...`, `/artlist/` etc. to the new routes or keep them).
- QA with the repo's existing puppeteer pattern before any push to `main`. Show him screenshots (desktop + iPhone, light + black, EN + HE) before going live: this is a full redesign, not a routine publish.

## 12. Suggested build order

1. Branch `redesign`. Port the prototype into `build.js` templates + `site/` (new `app.js`, new `style.css`), fed by the real content files. Keep the old skin on `main` until he approves.
2. Beat-grid precompute for all tracks, cached.
3. Home + reveal + sheets + player, both languages, both themes.
4. Logo + cursor.
5. XY clips page; then the anime GIF pipeline once he supplies/approves sources.
6. Pages registry + access levels + viewer; export the artifacts he lists.
7. QA, screenshots for approval, then ship.

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyone equally, no leading audience (confirmed by Chocho, 2026-12-14):

- people from music: artists and anyone looking for beats or a producer, who want to hear what he does;
- people checking who he is: possible collaborators, employers, someone who just met him;
- friends, family and himself: a home for what he makes.

They arrive from a link (his TikTok and Instagram bios point here), mostly on a phone, with no task to finish. Hebrew and English speakers are equal audiences.

## Product Purpose

chocho.lol is the personal site of Chocho (Isac Olmer). It holds his music, his photos, the things he built, his sound projects and a few words about him, in one place.

Success (confirmed 2026-12-14): the visitor enjoys it and stays. There is no business goal: not leads, not follows, not a contact form to fill. Someone listens, looks, plays with the page, and leaves with a feeling of who he is.

## Positioning

"i make things" / "אני עושה דברים" (confirmed 2026-12-14). Not one title: music, things built with AI and photography carry the same weight. The site is itself one of the things he made: the player cuts his own photos and chosen anime clips to the real drum hits of his own beats, which a template portfolio cannot copy.

## Operating Context

- One home page: his line logo, one sentence, and the index words: Player / נגן, Things / דברים, Photos / תמונות, Music & sound / מוזיקה וסאונד, About / מי אני (names confirmed 2026-12-14). Pointing at a word (or a first tap) shows what is inside it; a click opens its page.
- Player: a full screen pad, anime clips on the left half, his photos on the right half, cut speed by height; a dial under the picture to pick a beat and see its progress. Fed by BeatLife (his local "videos from life" engine). A small floating window carries the player to every other page.
- Content is his and comes from files: `content/` (beats, photos, built projects, sound projects, about, pages registry) and `clips/` (exported from BeatLife). He publishes from his phone with the publish app at `/publish/`.
- His Claude artifacts can live under `chocho.lol/<slug>/` with four access levels (public, link, password, claude).
- Static site on GitHub Pages, built by `node build.js`, deployed on push to `main`. Details, incidents and QA: `PROJECT.md`. Design scope of the 2026 redesign: `handoff/SPEC.md`.

## Capabilities and Constraints

Confirmed:
- Hebrew and English with a switch, right to left handled per word. Light theme is white, dark theme is true black, following the system.
- 112 beats, each with a photo edit and an anime deck from BeatLife. Music keeps playing while moving between pages.
- Photos page: his published photos plus the selected set from BeatLife, filtered by subject, place, camera and year.
- Old addresses keep working.
- No copy he did not write. Texts are his, or drafted for him and approved by him before they go in.
- No text is ever drawn on top of a photo.
- Baby pages (Adam) are never public unless he says so.
- GitHub Pages limit: the built site must stay under 1 GB (589 MB with the audio on 2026-12-16). Photos and anime clips live on Cloudflare R2 behind a Worker (`media_base` in `content/site.json`), not in git or the build.
- Private pages are reachable only by their link and never appear in a menu or list: hello world lives at `chocho.lol/adam812` (his decision, 2026-12-16).

Decided since 2026-12-14 (were open):
- "Adam" does not appear on the home page; the hanukkiah stays as it is.
- His photos (2,488 on the wall, 2026-12-16) and the anime clips are published. He went over the wall and took nothing off.
- About is his own new text (2026-12-15). Things: KooK, BeatLife, Yotam Olmer, TLV-MON, surrounded by idiots, and private tools shown as short demo videos on invented data.
- Bigger photo set hosted on Cloudflare R2.

Live on chocho.lol since 2026-12-16, at his word. `/new/` stays as the trial address. Still open with him: his own iPhone check. The launch list is `~/Desktop/chocho claudet/LAUNCH-CHECKLIST.md`.

## Brand Commitments

- Name: Chocho / צ'וצ'ו. Domain chocho.lol.
- Logos, his own, never redrawn: the 2026 line logo (a C that runs into a sound wave) and the CHO block (`site/logo/`).
- Fonts: Bricolage Grotesque for Latin, Noto Sans Hebrew for Hebrew, self-hosted.
- Voice: casual, short, lowercase in English, no marketing tone, no taglines or labels that describe the page.
- Photos get a thin white frame, whole, never trimmed.
- His brief for the redesign: "creativity and simplicity is the name of the game"; the chosen direction is "quiet with magic".

## Evidence on Hand

- Beats: `content/beats/beats.json` (112 tracks; audio in the repo root, a few covers in `covers/`).
- Songs he produced for other artists: `content/beats/produced.json` (Spotify playlist and 13 tracks by three artists). Shown on the Music & sound page.
- Sound projects: six write-ups in `content/projects/` (each with a video) and the Artlist page in `content/pages/artlist.md`. On the new site the six open their video directly; their texts are not shown.
- Things he built: KooK, Yotam Olmer, TLV-MON (`content/ai/ai.json`), BeatLife and the other demos (`content/demos/<slug>/`, Hebrew and English takes).
- Photos: 63 published (`content/photos/`) and 2,425 selected from BeatLife (`clips/gallery.json`, 2026-12-16).
- About text in both languages: `content/pages/about.md`.
- No testimonials, press, client list or numbers exist. Do not invent any.

## Product Principles

1. The work is the content. The page stays almost empty so the music, the photos and the things he built carry it.
2. Everything touchable answers back: letters, logo, player. Play is part of the product, not decoration.
3. One person, not one profession. No section outranks another; "i make things" covers them all.
4. His words only. When text is missing, ask him or leave it out.
5. Private stays private by default: baby pages, personal photos and anything borrowed are his call, one item at a time.

## Accessibility & Inclusion

Hebrew and English are equal. Everything reachable by keyboard with a visible focus ring, Escape closes layers, Space plays and pauses. Reduced motion is respected. No horizontal overflow at 390 px in either language.

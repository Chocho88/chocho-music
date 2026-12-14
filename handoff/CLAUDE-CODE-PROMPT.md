# Prompt to paste into Claude Code

Run this from the root of the `chocho-music` repo, with this `handoff/` folder copied into it (or next to it).

---

You are rebuilding chocho.lol, my personal site, in this repo.

Read, in this order, before writing anything:
1. `PROJECT.md` - how the repo works, past incidents, the QA pattern.
2. `handoff/SPEC.md` - the full spec. It is the scope.
3. `handoff/prototype/index.html` - a working prototype of the whole design. Its photos and audio are not in the handoff (too big); regenerate them from the repo first: `python3 handoff/tools/prep_assets.py . handoff/prototype` (needs Pillow). Then serve `handoff/prototype/` locally and use it: hover the words, click the logo, open Clips and move the pointer around, switch language, switch the system to dark. It is the reference for feel. `handoff/prototype/template.html` is the same file before data was injected and is easier to read.

Then:
- Work on a new branch `redesign`. Do not push to `main` and do not deploy until I approve screenshots. This overrides the standing push approval in PROJECT.md, for this redesign only.
- Port the prototype into the real build (`build.js` + `site/`), fed by the real content in `content/`, all 112 beats, all photos. Keep the content pipeline and the publish app working.
- Follow the build order in SPEC.md section 12 and the acceptance list in section 11.
- Logos are in `handoff/assets/logo/`. Tools I used for the beat grids and the logo trace are in `handoff/tools/` (Python; paths inside them need adjusting).
- Do not apply `handoff/COPY-PROPOSAL.md` until I say so.
- Do not add any copy I did not write. Hebrew and English both, true black dark theme, Bricolage Grotesque + Noto Sans Hebrew self-hosted.
- The anime GIF side of the clips page and my existing rendered clips need files from me. Build everything else, leave the stand-in in place, and ask me for them once.

When a stage is done, show me screenshots (desktop and iPhone width, light and black, English and Hebrew) and wait.

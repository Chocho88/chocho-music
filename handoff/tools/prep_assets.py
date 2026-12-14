"""Rebuild the prototype's media from the repo, and compute beat grids.

  python3 handoff/tools/prep_assets.py <repo_root> <out_dir>            # photos, covers, project images, the 12 prototype beats
  python3 handoff/tools/prep_assets.py <repo_root> <out_dir> --grids    # also write grids.json (bpm, beat times, 64 peaks) for those beats

Needs Pillow; --grids also needs librosa + numpy. The prototype's index.html already has its data inlined,
so after the first command it runs as is when <out_dir> is handoff/prototype.
"""
import json, os, shutil, sys
from PIL import Image
R, S = sys.argv[1], sys.argv[2]
for d in 'pfacb': os.makedirs(f'{S}/{d}', exist_ok=True)
photos = json.load(open(f'{R}/content/photos/photos.json'))
for i, p in enumerate(photos):
    im = Image.open(f"{R}/content/photos/img/{p['file']}").convert('RGB')
    full = im.copy(); full.thumbnail((1400, 1400)); full.save(f'{S}/f/{i:02d}.jpg', quality=80, progressive=True)
    th = im.copy(); th.thumbnail((520, 520)); th.save(f'{S}/p/{i:02d}.jpg', quality=78, progressive=True)
for f in ['kook', 'tlv-mon', 'control-dial', 'yotam']:
    im = Image.open(f'{R}/content/ai/img/{f}.jpg').convert('RGB'); im.thumbnail((900, 900)); im.save(f'{S}/a/{f}.jpg', quality=82)
for f in ['issa-vibe', 'enshitification', 'voyeurs4']:
    im = Image.open(f'{R}/covers/{f}.jpg').convert('RGB'); im.thumbnail((400, 400)); im.save(f'{S}/c/{f}.jpg', quality=82)
WANT = ['issa-vibe.mp3', 'enshitification.mp3', 'voyeurs4.mp3', '679-intro.mp3', 'bombo2.mp3', 'ok-ok.mp3',
        'afro-balafon.mp3', 'momentito.mp3', 'kend.mp3', 'cowbelz.mp3', 'disney-lofi.mp3', 'nokia-uk.mp3']
for f in WANT: shutil.copy(f'{R}/{f}', f'{S}/b/{f}')
if '--grids' in sys.argv:
    import librosa, numpy as np
    out = {}
    for f in WANT:
        y, sr = librosa.load(f'{R}/{f}', sr=22050, mono=True)
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time')
        pk = [float(s.max()) for s in np.array_split(np.abs(y), 64)]; m = max(pk) or 1
        out[f] = {'bpm': round(float(np.atleast_1d(tempo)[0])), 'd': round(len(y) / sr),
                  'beats': [round(float(b), 3) for b in beats], 'pk': [round(p / m, 2) for p in pk]}
    json.dump(out, open(f'{S}/grids.json', 'w'))
print('done')

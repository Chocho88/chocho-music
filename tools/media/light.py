"""python3 tools/media/light.py            the light copies of the pictures of the things, next to the originals (same name, .webp)
   python3 tools/media/light.py --wall     the phone copies of the photos: clips/p/<id>.jpg -> clips/m/<id>.webp, 800 px wide (not in git: they go to the bucket)
Only files that are missing or older than their original are made (--force: all of them). The originals are never touched. Needs Pillow."""
import glob, io, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image


def lossy(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()


def make(job):
    src, out, width, q, flat = job
    im = Image.open(src).convert('RGB')
    if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    data = lossy(im, q)
    if flat:      # pixel art and screens: exact is sometimes smaller than almost exact
        b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, method=6)
        if len(b.getvalue()) < len(data): data = b.getvalue()
    if flat and len(data) >= os.path.getsize(src): return None      # the wall is all or nothing: the site expects every one
    os.makedirs(os.path.dirname(out), exist_ok=True); open(out, 'wb').write(data); return os.path.getsize(src), len(data)


if __name__ == '__main__':
    if '--wall' in sys.argv:
        jobs = [(f, 'clips/m/' + os.path.basename(f)[:-4] + '.webp', 800, 74, False) for f in glob.glob('clips/p/*.jpg')]
    else:
        files = [f for d in ('content/ai/img', 'content/projects/img', 'content/demos/*') for f in glob.glob(d + '/*.jpg')]
        jobs = [(f, f[:-4] + '.webp', 900, 84, True) for f in files]
    jobs = [j for j in jobs if '--force' in sys.argv or not os.path.exists(j[1]) or os.path.getmtime(j[1]) < os.path.getmtime(j[0])]
    with ProcessPoolExecutor() as ex: done = list(ex.map(make, jobs, chunksize=8))
    ok = [d for d in done if d]
    print(f'{len(ok)} made, {len(done) - len(ok)} left as they are: {sum(a for a, _ in ok) / 1e6:.1f} MB -> {sum(b for _, b in ok) / 1e6:.1f} MB')

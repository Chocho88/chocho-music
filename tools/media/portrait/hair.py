# him alone for the home page, black and white, with real hair: near the outline the transparency is worked out from the picture itself
# (dark hair against a bright sky), not from a hard mask.   python hair.py <photo> <mask.png from cut.swift> <out.webp>
import sys
import cv2, numpy as np
from PIL import Image
src, mask, out = sys.argv[1:4]
im = cv2.imread(src); H, W = im.shape[:2]; m = cv2.resize(cv2.imread(mask, 0), (W, H)).astype(np.float32) / 255
f = im.astype(np.float32) / 255
k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
ys = np.where(m.max(1) > .5)[0]; top = ys.min(); head = top + int((H - top) * .40)      # the hair and the ears
hard = (m > .5).astype(np.uint8)
yy = np.mgrid[0:H, 0:W][0]
hair = np.clip((head - yy) / 60., 0, 1)[..., None][..., 0]                                  # 1 over the head, 0 from the jaw down
sure_f = cv2.erode(hard, k(20)); sure_b = 1 - cv2.dilate(hard, k(26))
def spread(mark, s=9):                                                                     # the colour of the nearest known area, carried into the unknown one
    u = np.where(mark[..., None] > 0, f, 0); w = mark.astype(np.float32); o = np.zeros_like(f); t = np.zeros((H, W), np.float32)
    for sg in (s, s * 2, s * 4, s * 8):
        c = cv2.GaussianBlur(u, (0, 0), sg); n = cv2.GaussianBlur(w, (0, 0), sg); g = np.clip(1 - t, 0, 1) * (n > 1e-3); o += c / np.maximum(n, 1e-3)[..., None] * g[..., None]; t += g
    return o / np.maximum(t, 1e-3)[..., None]
B, F = spread(sure_b, 7), spread(sure_f, 7)
d = B - F; a = ((B - f) * d).sum(2) / np.maximum((d * d).sum(2), .015)                     # how much of him is in each pixel
a = np.clip((a - .10) / .74, 0, 1); a[sure_f > 0] = 1; a[sure_b > 0] = 0
a = np.maximum(a, cv2.erode(hard, k(9)).astype(np.float32))
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
def guided(I, p, r, e):
    b = lambda x: cv2.blur(x, (r, r)); mi, mp = b(I), b(p); A = (b(I * p) - mi * mp) / (b(I * I) - mi * mi + e); return b(A) * I + b(mp - A * mi)
soft = np.clip((cv2.GaussianBlur(cv2.erode(hard, k(1)).astype(np.float32), (0, 0), 1.1) - .2) / .7, 0, 1)      # the jacket keeps a clean edge, one pixel inside the mask
a = a * hair + soft * (1 - hair)
n, lab, st, _ = cv2.connectedComponentsWithStats((a > .03).astype(np.uint8)); a[lab != 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))] = 0      # only him: no loose specks of the city
fg = np.where(a[..., None] > .02, (f - (1 - a[..., None]) * B) / np.maximum(a[..., None], .02), F); fg = np.clip(fg, 0, 1)                # the sky is taken out of the hair's own colour
gr = cv2.cvtColor((fg * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32); edge = (a < .97) & (hair > .1); lim = cv2.cvtColor((np.clip(F, 0, 1) * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY); gr[edge] = np.minimum(gr, lim * 1.15 + 8)[edge]
gr = np.clip((gr - 128) * 1.07 + 128, 0, 255)
ys, xs = np.where(a > .04); x0, x1, y0 = xs.min(), xs.max() + 1, ys.min()
o = np.dstack([gr, gr, gr, a * 255]).astype(np.uint8)[y0:, x0:x1]; Image.fromarray(o, 'RGBA').save(out, quality=90, method=6); print(o.shape)

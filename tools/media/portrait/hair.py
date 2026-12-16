# him alone for the home page, black and white, with real hair.   python hair.py <photo> <mask.png from cut.swift> <out.webp>
# The sky is strong in blue everywhere, clouds too, and his hair and skin are weak in it. So the blue channel alone says how much of him is in each pixel,
# also deep between the hairs, where the mask thinks everything is him. The last light of the sky is then taken out of the hair's own colour.
import sys
import cv2, numpy as np
from PIL import Image
src, mask, out = sys.argv[1:4]
Z = 2                                                                                      # work and save at twice the photo's size: no steps along a hair
im0 = cv2.imread(src); H0, W0 = im0.shape[:2]; H, W = H0 * Z, W0 * Z
f = np.clip(cv2.resize(im0.astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_CUBIC), 0, 1)
m = cv2.resize(cv2.resize(cv2.imread(mask, 0), (W0, H0)).astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_CUBIC)
k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
blur = lambda x, s: cv2.GaussianBlur(x.astype(np.float32), (0, 0), s)
hard = (m > .5).astype(np.uint8); ys = np.where(hard.max(1))[0]; top = ys.min(); T = H - top; yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
ramp = lambda a, b: np.clip((top + b * T - yy) / ((b - a) * T), 0, 1)                      # 1 above a, 0 below b (parts of his height in the picture)
crown, head = ramp(.12, .17), ramp(.33, .40)                                               # the loose hair on top; the whole head down to the jaw

def spread(v, mark, s):                                                                    # a value from the nearest known area, carried into the unknown one
    o = np.zeros((H, W), np.float32); t = np.zeros((H, W), np.float32)
    for sg in (s, s * 2, s * 4, s * 8):
        n = blur(mark, sg); g = np.clip(1 - t, 0, 1) * (n > 1e-3); o += blur(v * mark, sg) / np.maximum(n, 1e-3) * g; t += g
    return o / np.maximum(t, 1e-3)
b = f[..., 0]; out_ = 1 - cv2.dilate(hard, k(14 * Z)); inside = cv2.erode(hard, k(7 * Z))
Bb = spread(b, out_, 8 * Z); Fb = spread(b, inside, 5 * Z)
lo = np.clip(Fb * 1.12, .30, .46) * (1 - crown) + .33 * crown                              # this blue or less is all him
hi = np.maximum(Bb * .90, lo + .12)                                                        # this blue or more is all sky
am = np.clip((hi - b) / (hi - lo), 0, 1)
depth = cv2.distanceTransform(hard, cv2.DIST_L2, 5) / Z; away = cv2.distanceTransform(1 - hard, cv2.DIST_L2, 5) / Z
d0 = 4 + 22 * crown; am = np.maximum(am, np.clip((depth - d0) / 4, 0, 1))                  # deep inside he is whole: far in on the crown, at once along the ears
am *= np.clip((6 + 20 * crown - away) / 4, 0, 1)
soft = np.clip((blur(cv2.erode(hard, k(1 * Z)), 1.1 * Z) - .2) / .7, 0, 1)                 # the jacket keeps a clean edge, one pixel inside the mask
a = am * head + soft * (1 - head)
n, lab, st, _ = cv2.connectedComponentsWithStats((a > .06).astype(np.uint8)); a[lab != 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))] = 0      # only him: no loose specks of the city

g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY); sky = spread(g, out_, 8 * Z)
own = np.clip((g - (1 - a) * sky) / np.maximum(a, .15), 0, 1)                              # his own grey, without the sky's share
rim = 1 - cv2.erode(a, k(round(1.5 * Z)))                                                  # the pixels that touch an edge carry some sky too, even when they count as all him
near = ((rim < .03) & ((b < .33) | (depth > d0)) & (depth > 2)).astype(np.uint8)
lim = spread(g, near, 3 * Z) * crown * 1.12 + spread(g, near, 1.2 * Z) * (1 - crown)       # how light he is right beside it
cool = np.clip((b - f[..., 2] + .02) / .08, 0, 1)                                          # still bluish = light of the sky on the edge of a hair
t = np.maximum(np.clip(rim * 6, 0, 1), cool * crown * np.clip((30 - depth) / 6, 0, 1) * np.clip((b - .24) / .08, 0, 1)); t = blur(t, .5 * Z) * head
cap = np.minimum(own, lim)
gr = np.clip(((g * (1 - t) + cap * t) * 255 - 128) * 1.07 + 128, 0, 255)
ys, xs = np.where(a > .06); x0, x1, y0 = xs.min(), xs.max() + 1, ys.min()
o = np.dstack([gr, gr, gr, a * 255]).astype(np.uint8)[y0:, x0:x1]; Image.fromarray(o, 'RGBA').save(out, quality=88, method=6); print(o.shape)

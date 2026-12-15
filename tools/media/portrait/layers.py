# the two web layers of the portrait: me.webp (him alone, soft edge) and bg.jpg (the city with him filled out)
import sys, os
import cv2, numpy as np
from PIL import Image
src, mask, out = sys.argv[1], sys.argv[2], sys.argv[3]
im = cv2.imread(src); m = cv2.imread(mask, cv2.IMREAD_GRAYSCALE)
if m.shape != im.shape[:2]: m = cv2.resize(m, (im.shape[1], im.shape[0]))
W = 1200; H = round(im.shape[0] * W / im.shape[1])
im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
a = cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32) / 255; a = np.clip((a - 0.18) / 0.72, 0, 1)
rgba = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), (a * 255).astype(np.uint8)])
Image.fromarray(rgba, 'RGBA').save(out + '/me.webp', quality=88, method=6)
# the hole reaches 24 px past his outline (the layer never moves further than that on screen), filled from around it at half size
hole = cv2.dilate((m > 40).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (49, 49)))
small = cv2.resize(im, (W // 2, H // 2), interpolation=cv2.INTER_AREA); hs = cv2.resize(hole, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST)
fill = cv2.inpaint(small, hs, 7, cv2.INPAINT_NS)
fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 4)
hf = cv2.GaussianBlur(hole, (0, 0), 3).astype(np.float32)[..., None] / 255
bg = (im * (1 - hf) + fill * hf).astype(np.uint8)
cv2.imwrite(out + '/bg.jpg', bg, [cv2.IMWRITE_JPEG_QUALITY, 84])
Image.fromarray(cv2.cvtColor(bg, cv2.COLOR_BGR2RGB)).resize((800, 600)).save(out + '/bg-check.jpg', quality=85)
print(os.path.getsize(out + '/me.webp'), os.path.getsize(out + '/bg.jpg'))

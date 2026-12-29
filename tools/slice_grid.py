"""Cut a sticker sheet into pictures by finding the empty gaps between them (the grid need not be exact).

  uv run --with pillow --with numpy python tools/slice_grid.py sheet.png 3 384 name1 name2 ...
    3 = pictures per row and column, 384 = size in pixels of each saved picture
"""
import os, sys
from PIL import Image, ImageDraw
import numpy as np
ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'art')
path, n, size, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
im = Image.open(path).convert('RGBA'); W, H = im.size
for xy in [(x, y) for x in range(0, W, 5) for y in (0, H - 1)] + [(x, y) for y in range(0, H, 5) for x in (0, W - 1)]:
    px = im.getpixel(xy)
    if px[3] and min(px[:3]) > 232: ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=40)
a = np.array(im.getchannel('A')) > 0
def bands(v, n):
    L = len(v); cuts = [0]
    for k in range(1, n):
        c = k * L // n; win = range(c - L // (3 * n), c + L // (3 * n))
        cuts.append(min(win, key=lambda i: (v[max(0, i - 3):i + 4].sum(), abs(i - c))))
    return list(zip(cuts, cuts[1:] + [L]))
i = 0
for y0, y1 in bands(a.sum(1), n):
    for x0, x1 in bands(a[y0:y1].sum(0), n):
        if i >= len(names): break
        cell = im.crop((x0, y0, x1, y1)); cell = cell.crop(cell.getchannel('A').getbbox())
        side = max(cell.size) + 10
        sq = Image.new('RGBA', (side, side), (255, 255, 255, 0))
        sq.paste(cell, ((side - cell.size[0]) // 2, (side - cell.size[1]) // 2))
        sq.resize((size, size), Image.LANCZOS).save(os.path.join(ART, names[i] + '.webp'), quality=88, method=6); i += 1
print(i, 'pictures saved')

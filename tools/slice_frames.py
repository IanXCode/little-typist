"""Cut animation frames out of a sprite sheet and join them into one strip (frames side by side).

  uv run --with pillow --with numpy python tools/slice_frames.py sheet.png 4 256 name=0.0,0.1,0.2,0.3@top ...
    4 = cells per row and column, 256 = size in pixels of each frame
    name=row.col,row.col,...  the cells that make up the animation, in order
    @top keeps the head still (walkers), @bottom keeps the feet still (someone standing)

All frames of one strip share one scale, so the character does not change size between frames.
"""
import os, sys
from PIL import Image, ImageDraw
import numpy as np
ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'art')
path, n, size, specs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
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
rows = bands(a.sum(1), n)
cells = {(r, c): (x0, y0, x1, y1) for r, (y0, y1) in enumerate(rows) for c, (x0, x1) in enumerate(bands(a[y0:y1].sum(0), n))}
for spec in specs:
    name, rest = spec.split('=')
    cs, align = (rest.split('@') + ['top'])[:2]
    frames = []
    for rc in cs.split(','):
        r, c = map(int, rc.split('.'))
        cell = im.crop(cells[(r, c)]); cell = cell.crop(cell.getchannel('A').getbbox())
        al = np.array(cell.getchannel('A')) > 0
        h = al.shape[0]
        part = al[:int(h * .45)] if align == 'top' else al[int(h * .6):]
        xs = np.nonzero(part.sum(0))[0]
        frames.append((cell, (xs[0] + xs[-1]) / 2))  # anchor: middle of the head (or of the feet)
    left = max(ax for _, ax in frames); right = max(f.size[0] - ax for f, ax in frames); tall = max(f.size[1] for f, _ in frames)
    side = int(max(2 * max(left, right), tall)) + 12
    strip = Image.new('RGBA', (size * len(frames), size), (255, 255, 255, 0))
    for i, (f, ax) in enumerate(frames):
        sq = Image.new('RGBA', (side, side), (255, 255, 255, 0))
        y = 6 if align == 'top' else side - 6 - f.size[1]
        sq.paste(f, (int(side / 2 - ax), y))
        strip.paste(sq.resize((size, size), Image.LANCZOS), (i * size, 0))
    strip.save(os.path.join(ART, name + '.webp'), quality=90, method=6)
    print(name, len(frames), 'frames')

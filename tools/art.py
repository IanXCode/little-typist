"""Illustrations for Little Typist, made in batches as 5 by 5 sticker sheets.

  uv run --with pillow python tools/art.py plan            # (re)write tools/art_plan.json for words with no picture yet
  uv run --with pillow python tools/art.py prompt N        # print the image prompt for sheet N
  uv run --with pillow python tools/art.py slice N file.png  # cut sheet N into assets/art/*.webp
  uv run --with pillow python tools/art.py list            # rewrite js/artlist.js from the files in assets/art
"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'assets', 'art')
PLAN = os.path.join(ROOT, 'tools', 'art_plan.json')
G = 5
STYLE = ("Create one square image: a sticker sheet for a children's learning game. Exactly 25 separate illustrations in a strict, evenly "
         "spaced 5 by 5 grid (5 rows of 5), each one centered in its own equal square cell with clear empty white margin on every side, "
         "nothing touching or crossing into a neighbouring cell. Pure white background, no grid lines, no borders, no text, no letters, "
         "no numbers. Style: cute flat cartoon for 6 year olds, thick soft dark-purple outlines, bright pastel candy colours, simple shapes, "
         "friendly smiling faces on people and animals. People are children or adults with varied skin tones. ")

def have():
    return {f[:-5] for f in os.listdir(ART) if f.endswith('.webp')}

def write_list():
    names = sorted(have())
    with open(os.path.join(ROOT, 'js', 'artlist.js'), 'w') as f:
        f.write('/* Made by tools/art.py. The pictures that exist in assets/art. */\nconst ART_LIST = new Set(' + json.dumps(names) + ');\n')
    print(len(names), 'pictures listed')

def plan():
    words = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./js/data.js').WORDS))"], cwd=ROOT))
    done = have()
    todo = [w for w in words if w['art'] not in done]
    sheets = [todo[i:i + G * G] for i in range(0, len(todo), G * G)]
    json.dump([[{'art': w['art'], 'what': w['en'] + (' (' + w['hint'] + ')' if w.get('hint') else '')} for w in s] for s in sheets], open(PLAN, 'w'), indent=0)
    print(len(todo), 'words need a picture:', len(sheets), 'sheets')

def prompt(n):
    sheet = json.load(open(PLAN))[n]
    rows = [sheet[i:i + G] for i in range(0, len(sheet), G)]
    text = STYLE + ' '.join(f"Row {i + 1}: " + '; '.join(c['what'] for c in r) + '.' for i, r in enumerate(rows))
    if len(sheet) < G * G:
        text += ' Leave the remaining cells empty.'
    print(text)

def rows(n):
    sheet = json.load(open(PLAN))[n]
    print(' '.join(f"Row {i // G + 1}: " + '; '.join(c['what'] for c in sheet[i:i + G]) + '.' for i in range(0, len(sheet), G))
          + (' Leave the remaining cells empty.' if len(sheet) < G * G else ''))

def slice_sheet(n, path):
    from PIL import Image, ImageDraw
    sheet = json.load(open(PLAN))[n]
    im = Image.open(path).convert('RGBA')
    W, H = im.size
    for i, item in enumerate(sheet):
        r, c = divmod(i, G)
        cell = im.crop((c * W // G, r * H // G, (c + 1) * W // G, (r + 1) * H // G))
        w, h = cell.size
        edge = [(x, y) for x in range(0, w, 3) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 3) for x in (0, w - 1)]
        for xy in edge:
            px = cell.getpixel(xy)
            if px[3] and min(px[:3]) > 232:
                ImageDraw.floodfill(cell, xy, (255, 255, 255, 0), thresh=40)
        box = cell.getchannel('A').getbbox()
        if not box:
            print('EMPTY cell:', item['art']); continue
        cell = cell.crop(box)
        side = max(cell.size) + 10
        sq = Image.new('RGBA', (side, side), (255, 255, 255, 0))
        sq.paste(cell, ((side - cell.size[0]) // 2, (side - cell.size[1]) // 2))
        sq.resize((256, 256), Image.LANCZOS).save(os.path.join(ART, item['art'] + '.webp'), quality=88, method=6)
    write_list()

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'plan': plan()
    elif cmd == 'prompt': prompt(int(sys.argv[2]))
    elif cmd == 'slice': slice_sheet(int(sys.argv[2]), sys.argv[3])
    elif cmd == 'rows': rows(int(sys.argv[2]))
    elif cmd == 'list': write_list()

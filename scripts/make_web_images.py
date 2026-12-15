#!/usr/bin/env python3
"""Make a site's web images (ego/img/) from its full-size PNG archive (ego/images/).

Usage: python scripts/make_web_images.py ego/images ego/img

Covers: -cover.webp (800 px) and -cover-sm.webp (400 px, for the grid). Gatefold
covers (wider than tall) also get -cover-spread.webp (2400 px), and their front
(the left part) is cropped to the site's 8:10.9 cover shape.
Pages: 1600 px wide. Needs Pillow.
"""
import sys, glob, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
ASPECT = 8 / 10.9          # the site's cover box
def save(im, w, path, q):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(path, "WEBP", quality=q, method=6)
spreads = []
for f in sorted(glob.glob(f"{src}/wizard-*.png")):
    base = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGB")
    if base.endswith("-cover"):
        if im.width / im.height > 1.0:                       # gatefold: front is the left part
            spreads.append(base[7:10])
            save(im, 2400, f"{dst}/{base}-spread.webp", 80)
            im = im.crop((0, 0, round(im.height * ASPECT), im.height))
        save(im, 800, f"{dst}/{base}.webp", 80)
        save(im, 400, f"{dst}/{base}-sm.webp", 75)
    else:
        save(im, 1600, f"{dst}/{base}.webp", 80)
print("spreads:", " ".join(spreads))

# PNG を 256 色（透過つき）に減色して軽くする。python3 -I scripts/quantize-png.py a.png b.png ...
import sys
from PIL import Image
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA')
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)

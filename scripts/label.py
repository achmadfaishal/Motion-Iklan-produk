"""py label.py FOLDER HASIL.jpg KOLOM "a|b|c" : lembar bernomor untuk dicek."""
import glob
import sys
from PIL import Image, ImageDraw, ImageFont

f, hasil, k, teks = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].split('|')
g = [Image.open(x).convert('RGB') for x in sorted(glob.glob(f + r'\*.jpeg'))]
w, h, j, b = *g[0].size, 14, 56
o = Image.new('RGB', (k * (w + j) + j, -(-len(g) // k) * (h + b + j) + j), (22, 20, 20))
d, font = ImageDraw.Draw(o), ImageFont.truetype('arialbd.ttf', 28)
for i, im in enumerate(g):
    x, y = j + i % k * (w + j), j + i // k * (h + b + j)
    o.paste(im, (x, y))
    d.text((x + 4, y + h + 10), f'{i + 1}. {teks[i] if i < len(teks) else ""}', font=font, fill=(238, 238, 238))
o.save(hasil, quality=91)
print(o.size)

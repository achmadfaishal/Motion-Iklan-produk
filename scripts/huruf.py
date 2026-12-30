"""Ubah font TTF/OTF jadi kerangka huruf 3D untuk three.js.

  python huruf.py src/huruf.json [FONT.ttf]

Tanpa FONT, dipakai font tebal yang ada di komputer ini. Hasilnya berisi bentuk huruf font itu, jadi ikuti lisensi
font-nya dan jangan disebarkan bersama proyek kalau lisensinya tidak membolehkan (huruf.json sudah ada di .gitignore).
"""
import json
import os
import sys
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

CALON = ["C:/Windows/Fonts/bahnschrift.ttf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
         "/Library/Fonts/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
hasil = sys.argv[1]
sumber = sys.argv[2] if len(sys.argv) > 2 else next((f for f in CALON if os.path.isfile(f)), None)
if not sumber:
    raise SystemExit("tidak ada font tebal yang ketemu, sebutkan alamat file TTF-nya")
f = TTFont(sumber)
if "fvar" in f:                                    # font variabel: paling tebal sampai 700, dan ramping kalau ada
    sumbu = {x.axisTag: x for x in f["fvar"].axes}
    nilai = {t: x.defaultValue for t, x in sumbu.items()}
    if "wght" in sumbu:
        nilai["wght"] = min(700, sumbu["wght"].maxValue)
    if "wdth" in sumbu:
        nilai["wdth"] = max(75, sumbu["wdth"].minValue)
    f = instantiateVariableFont(f, nilai)
gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm


class Pena(BasePen):
    def __init__(self):
        super().__init__(gs)
        self.o = []

    def _moveTo(self, p):
        self.o += ["m", *p]

    def _lineTo(self, p):
        self.o += ["l", *p]

    def _qCurveToOne(self, c, p):
        self.o += ["q", *p, *c]

    def _curveToOne(self, a, b, p):
        self.o += ["b", *p, *a, *b]


g = {}
for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?.,-%&' ":
    if ord(c) in cmap:
        p = Pena()
        gs[cmap[ord(c)]].draw(p)
        g[c] = {"ha": gs[cmap[ord(c)]].width, "o": " ".join(str(round(x)) if not isinstance(x, str) else x for x in p.o)}
with open(hasil, "w") as o:
    json.dump({"glyphs": g, "resolution": upm, "familyName": "Huruf", "underlineThickness": 100, "boundingBox": {"xMin": 0, "yMin": -400, "xMax": upm, "yMax": upm}}, o)
print("huruf 3D dari", os.path.basename(sumber), f"({len(g)} huruf)")

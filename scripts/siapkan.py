"""Buat proyek iklan baru dari templat: salin proyek/, buat tekstur PBR, dan ubah satu font komputer ini jadi huruf 3D.

  python siapkan.py FOLDER_BARU [--font FONT.ttf]

Sesudahnya, di folder baru: npm install, lalu npx remotion studio src/index.ts
"""
import argparse
import os
import shutil
import subprocess
import sys

SINI = os.path.dirname(os.path.abspath(__file__))
p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("folder")
p.add_argument("--font")
a = p.parse_args()
tujuan = os.path.abspath(a.folder)
if os.path.exists(tujuan) and os.listdir(tujuan):
    raise SystemExit("folder tidak kosong, tidak ditimpa: " + tujuan)
shutil.copytree(os.path.join(SINI, os.pardir, "proyek"), tujuan, dirs_exist_ok=True, ignore=shutil.ignore_patterns("node_modules", "out"))
subprocess.run([sys.executable, os.path.join(SINI, "tekstur.py"), os.path.join(tujuan, "public", "tekstur")], check=True)
subprocess.run([sys.executable, os.path.join(SINI, "huruf.py"), os.path.join(tujuan, "src", "huruf.json"), *([a.font] if a.font else [])], check=True)
print("\nproyek siap:", tujuan, "\nlanjut di folder itu: npm install")

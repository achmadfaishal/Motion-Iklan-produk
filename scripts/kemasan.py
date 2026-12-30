"""Foto kemasan (PNG transparan, difoto lurus dari depan) -> kulit untuk Bungkus di mesin/Kemasan.ts.

  python kemasan.py FOTO.png PROYEK/public/kemasan
"""
import json
import os
import sys
import cv2
import numpy as np

foto, keluar = sys.argv[1:3]
os.makedirs(keluar, exist_ok=True)
a = cv2.imdecode(np.fromfile(foto, np.uint8), cv2.IMREAD_UNCHANGED)
if a is None or a.ndim < 3 or a.shape[2] != 4:
    raise SystemExit("fotonya harus PNG berlatar transparan")
A = a[..., 3] > 200
lebar = A.sum(1)
ys = np.where(lebar > lebar.max() * 0.45)[0]        # buang serpihan di atas dan bawah
y0, y1 = int(ys.min()) + 2, int(ys.max()) - 2
isi, tepi = a[..., :3].copy(), []
for y in range(y0, y1 + 1):
    x = np.where(A[y])[0]
    l, r = int(x.min()) + 3, int(x.max()) - 3
    tepi.append((l, r))
    isi[y, :l], isi[y, r:] = isi[y, l], isi[y, r]    # warna tepi diteruskan keluar supaya tidak ada garis putih
L = np.array(tepi, np.float32)
X0, X1 = max(0, int(L[:, 0].min()) - 6), min(a.shape[1], int(L[:, 1].max()) + 6)
L = np.stack([cv2.GaussianBlur(L[:, i:i + 1], (1, 25), 0)[:, 0] for i in (0, 1)], 1)
kulit = isi[y0:y1 + 1, X0:X1]
k = max(1.0, 2400 / kulit.shape[0])
kulit = cv2.resize(kulit, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
kulit = cv2.addWeighted(kulit, 1.35, cv2.GaussianBlur(kulit, (0, 0), 2), -0.35, 0)
cv2.imencode(".jpg", kulit, [cv2.IMWRITE_JPEG_QUALITY, 96])[1].tofile(os.path.join(keluar, "bungkus.jpg"))
W, H = X1 - X0, y1 - y0 + 1
pilih = np.linspace(0, len(L) - 1, 160).round().astype(int)
with open(os.path.join(keluar, "tepi.json"), "w") as f:
    json.dump({"rasio": W / H, "kiri": [round(float((L[i, 0] - X0) / W), 5) for i in pilih], "kanan": [round(float((L[i, 1] - X0) / W), 5) for i in pilih]}, f)
# Kerutan plastik: lipatan tajam dari derau halus.
rng, z = np.random.default_rng(7), np.zeros((1024, 768), np.float32)
for _ in range(5):
    s = sum(0.5 ** o * cv2.resize(rng.random((4 * 2 ** o + 3, 3 * 2 ** o + 3)).astype(np.float32), (768, 1024), interpolation=cv2.INTER_CUBIC) for o in range(4))
    s = (s - s.min()) / (s.max() - s.min())
    z += 1 - np.abs(s - 0.5) * 2 ** 1.6
z = cv2.GaussianBlur((z - z.min()) / (z.max() - z.min()), (0, 0), 2)
cv2.imencode(".jpg", (z * 255).astype(np.uint8))[1].tofile(os.path.join(keluar, "kerut.jpg"))
print(f"kemasan siap: {kulit.shape[1]}x{kulit.shape[0]}, rasio {W / H:.3f}")

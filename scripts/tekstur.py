"""Tekstur PBR buatan sendiri, sambung di semua sisi: warna (_a), normal (_n), AO+kasar+tinggi (_o) -> FOLDER.

  python tekstur.py FOLDER [nama ...]
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
from scipy.spatial import cKDTree

PUB = os.path.abspath(sys.argv[1])
os.makedirs(PUB, exist_ok=True)
S = 1024
fx = np.fft.fftfreq(S) * S
K = np.sqrt(fx[None] ** 2 + fx[:, None] ** 2)
XY = np.stack(np.meshgrid(np.arange(S), np.arange(S)), -1).reshape(-1, 2).astype(np.float32)


def rata(x, a=0.5, b=99.5):
    p, q = np.percentile(x, [a, b])
    return np.clip((x - p) / (q - p), 0, 1).astype(np.float32)


def derau(benih, lo, hi, miring=1.6, regang=(1, 1)):
    r = np.random.default_rng(benih)
    k = np.sqrt((fx[None] * regang[0]) ** 2 + (fx[:, None] * regang[1]) ** 2)
    f = np.fft.fft2(r.standard_normal((S, S))) * np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** miring, 0)
    return rata(np.fft.ifft2(f).real)


def sel(benih, n, goyang=0.0):
    """Sel Voronoi: jarak ke pusat (0 pusat, 1 tepi), garis tepi, nomor sel."""
    r = np.random.default_rng(benih)
    t = cKDTree(r.random((n, 2)) * S, boxsize=S)
    p = XY.copy()
    if goyang:
        p += goyang * (np.stack([derau(benih + 1, 4, 60), derau(benih + 2, 4, 60)], -1).reshape(-1, 2) - 0.5)
    d, i = t.query(np.mod(p, S - 1e-3), k=2, workers=2)
    d1, d2 = d[:, 0].reshape(S, S), d[:, 1].reshape(S, S)
    return (d1 / (d1 + d2) * 2).astype(np.float32), ((d2 - d1) / np.sqrt(S * S / n)).astype(np.float32), i[:, 0].reshape(S, S), r


def kabur(x, s):
    p = int(s * 3) + 2
    return cv2.GaussianBlur(np.pad(x, p, mode='wrap'), (0, 0), s)[p:-p, p:-p]


def simpan(nama, tinggi, warna, kasar, kuat, ao=2.2):
    """warna: pengali di sekitar 1. kasar: 0..1. kuat: tinggi relief dalam piksel."""
    h = tinggi * kuat
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    n = np.stack([-dx, dy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    cv2.imwrite(os.path.join(PUB, f'{nama}_n.png'), ((n[..., ::-1] * 0.5 + 0.5) * 255).round().astype(np.uint8))
    celah = np.clip(1 - ao * np.clip(kabur(tinggi, 7) - tinggi, 0, 1) - ao * 0.6 * np.clip(kabur(tinggi, 24) - tinggi, 0, 1), 0.12, 1)
    cv2.imwrite(os.path.join(PUB, f'{nama}_o.jpg'), (np.stack([tinggi, np.clip(kasar, 0.02, 1), celah], -1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    if warna.ndim == 2:
        warna = np.repeat(warna[..., None], 3, -1)
    cv2.imwrite(os.path.join(PUB, f'{nama}_a.jpg'), (np.clip(warna[..., ::-1] * 0.5, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(nama)


def campur(a, b, k):
    return np.asarray(a) * (1 - k[..., None]) + np.asarray(b) * k[..., None]


def kulit():
    # kulit roti: keriput halus dan pori kecil
    a, b, c = derau(1, 3, 24), derau(2, 20, 120, 1.2), derau(3, 90, 420, 0.7)
    kerut = 1 - np.abs(derau(4, 6, 60, 1.3) - 0.5) * 2
    _, _, _, r = sel(5, 40)
    d1, _, _, _ = sel(6, 900)
    pori = np.clip(1 - d1 / 0.22, 0, 1) * (derau(7, 4, 30) > 0.6)
    t = 0.35 * a + 0.25 * kerut ** 3 + 0.22 * b + 0.18 * c - 0.35 * pori
    simpan('kulit', rata(t), 0.88 + 0.22 * a + 0.1 * (b - 0.5) - 0.06 * pori, 0.42 + 0.3 * (b - 0.5) + 0.25 * pori, 9, 1.4)


def remah():
    # bagian dalam roti: pori besar kecil
    t = 0.45 * derau(11, 4, 40) + 0.2 * derau(12, 60, 300, 0.8)
    lubang = np.zeros((S, S), np.float32)
    for b, n, k in ((13, 260, 0.5), (14, 900, 0.55), (15, 3600, 0.6)):
        d, _, i, r = sel(b, n, 16)
        besar = (0.35 + 0.65 * r.random(n))[i] * k
        lubang = np.maximum(lubang, np.clip(1 - d / besar, 0, 1) ** 0.6 * (0.5 + 0.5 * k))
    t = rata(t - 0.75 * lubang)
    gosong = np.clip(derau(16, 2, 14) - 0.52, 0, 1) * 2.2 * np.clip(t * 1.4, 0, 1)
    w = campur([1.12, 1.08, 1.0], [0.74, 0.62, 0.48], np.clip(lubang * 0.9, 0, 1))
    simpan('remah', t, campur(w, [0.86, 0.6, 0.34], np.clip(gosong, 0, 1)), 0.86 + 0.1 * derau(17, 30, 200), 22, 2.4)


def daging():
    # daging giling: butiran besar kecil, celah gelap, lemak berkilau
    t = np.zeros((S, S), np.float32)
    warna = np.ones((S, S, 3), np.float32)
    for b, n, amp in ((21, 220, 0.52), (22, 800, 0.3), (23, 3400, 0.18)):
        d, tp, i, r = sel(b, n, 34)
        t += amp * (np.clip(1 - d ** 2, 0, 1) ** 0.7) * (0.55 + 0.45 * r.random(n))[i]
        if n < 1000:
            q = r.random(n)[i]
            pal = np.array([[1.0, 0.9, 0.84], [1.2, 0.98, 0.9], [0.78, 0.66, 0.6], [1.3, 1.14, 1.0], [1.06, 0.72, 0.64]], np.float32)
            warna *= 0.35 + 0.65 * pal[(r.integers(0, 5, n))[i]] if n < 500 else (0.86 + 0.28 * q)[..., None]
    f = derau(24, 60, 400, 0.8)
    t = rata(t + 0.1 * f)
    celah = np.clip((0.46 - t) / 0.4, 0, 1)
    warna = campur(warna, [0.2, 0.12, 0.09], celah)
    hangus = np.clip(derau(25, 2, 18) - 0.6, 0, 1) * 2.4 * np.clip(t * 1.5 - 0.4, 0, 1)
    warna = campur(warna, [0.24, 0.15, 0.1], np.clip(hangus, 0, 0.85))
    basah = derau(26, 3, 30)
    simpan('daging', t, warna * (0.88 + 0.24 * f[..., None]), 0.62 - 0.42 * np.clip(basah * 1.5 - 0.5, 0, 1) + 0.18 * (f - 0.5), 34, 2.8)


def daun():
    d, tp, i, r = sel(31, 420, 40)
    d2, tp2, _, _ = sel(32, 3000, 20)
    urat = np.clip(1 - tp / 0.13, 0, 1)
    urat2 = np.clip(1 - tp2 / 0.12, 0, 1)
    f = derau(33, 40, 300, 1)
    t = rata(0.6 * np.sqrt(np.clip(1 - d, 0, 1)) + 0.12 * np.sqrt(np.clip(1 - d2, 0, 1)) + 0.1 * f + 0.1 * urat)
    w = campur([0.94, 0.96, 0.88], [1.35, 1.24, 1.15], np.clip(urat * 0.75 + urat2 * 0.25, 0, 1)) * (0.86 + 0.28 * derau(34, 3, 40)[..., None])
    simpan('daun', t, w, 0.36 + 0.2 * f, 10, 0.5)


def besi():
    a, b = derau(41, 4, 60), derau(42, 60, 420, 0.7)
    gores = np.maximum(derau(43, 20, 480, 0.6, (1, 14)), derau(44, 20, 480, 0.6, (14, 1)) * 0.8) ** 5
    kerak = np.clip(derau(45, 6, 90, 1.1) - 0.58, 0, 1) * 2.4
    w = campur([0.95, 0.93, 0.9], [0.55, 0.36, 0.25], np.clip(kerak, 0, 1)) + 0.5 * gores[..., None]
    simpan('besi', rata(0.4 * a + 0.2 * b + 0.8 * kerak - 0.3 * gores), w, 0.4 + 0.25 * b + 0.35 * kerak - 0.2 * gores, 8, 1.6)


def batu():
    a, b, c = derau(51, 2, 20), derau(52, 30, 300, 0.9), derau(53, 3, 50, 1.2, (1, 3))
    gores = np.maximum(derau(54, 30, 500, 0.5, (1, 26)), derau(55, 30, 500, 0.5, (26, 1))) ** 9
    retak = np.clip(1 - np.abs(derau(56, 3, 60, 1.5) - 0.5) / 0.012, 0, 1) * (derau(57, 2, 9) > 0.62)
    simpan('batu', rata(0.5 * a + 0.12 * b - 0.4 * retak - 0.1 * gores), (0.8 + 0.4 * a + 0.12 * b - 0.4 * retak)[..., None] * np.array([1.0, 0.97, 0.94]), 0.2 + 0.34 * c * a + 0.1 * b + 0.3 * retak + 0.12 * gores, 3, 0.8)


def asap():
    yy, xx = np.mgrid[0:512, 0:512].astype(np.float32) / 256 - 1
    r2 = xx ** 2 + yy ** 2
    for i in range(3):
        f = cv2.resize(derau(61 + i, 2, 90, 1.7), (512, 512), interpolation=cv2.INTER_AREA)
        o = np.full((512, 512, 4), 255, np.float32)
        o[..., 3] = np.clip(1 - r2, 0, 1) ** 2 * np.clip((f - 0.22) * 2.1, 0, 1) * 255
        cv2.imwrite(os.path.join(PUB, f'asap{i}.png'), o.astype(np.uint8))
    print('asap')


SEMUA = dict(kulit=kulit, remah=remah, daging=daging, daun=daun, besi=besi, batu=batu, asap=asap)
with ThreadPoolExecutor(3) as ex:
    list(ex.map(lambda n: SEMUA[n](), sys.argv[2:] or SEMUA))

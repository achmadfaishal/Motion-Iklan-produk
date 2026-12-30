"""Campur lagu dan efek suara menurut ketukan -> WAV stereo 48 kHz, lalu laporkan efek yang ketutup lagu.

  python campur.py suara.json campuran.wav

suara.json (alamat file dihitung dari folder suara.json):
{"bpm": 105, "ketuk": 33,
 "lagu": {"file": "lagu.mp3", "mulai": 85.74, "keras": 0.6, "naik_turun": [[0, 1], [7.4, 1], [7.7, 0.42], [10.97, 1], [32.2, 1], [32.6, 0]]},
 "efek": [{"file": "sfx/besi.wav", "ketuk": 8, "geser": 0.0, "db": -1, "pan": 0, "nada": 0, "puncak": true, "potong": [0, 0.4], "pudar": 0.02}]}
naik_turun = [ketukan, pengali]. puncak = titik paling keras efek itu yang ditaruh di waktunya. geser dan potong dalam detik.
Lagu boleh kosong (hapus "lagu").
"""
import json
import os
import sys
import wave
import av
import numpy as np

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SR = 48000
F = os.path.abspath(sys.argv[1])
J = json.load(open(F, encoding="utf-8"))
K = 60 / J["bpm"]
N = round(round(J["ketuk"] * K * 60) / 60 * SR)


def baca(f, ch):
    f = os.path.join(os.path.dirname(F), f)
    if not os.path.isfile(f):
        raise SystemExit("file tidak ada: " + f)
    r = av.AudioResampler("fltp", ch, SR)
    return np.concatenate([g.to_ndarray() for x in [*av.open(f).decode(audio=0), None] for g in r.resample(x)], 1)


t, lagu = np.arange(N) / SR, np.zeros((2, N))
if J.get("lagu"):
    L = J["lagu"]
    i = round(L.get("mulai", 0) * SR)
    x = baca(L["file"], "stereo")[:, i:i + N] * L.get("keras", 0.6)
    lagu[:, :x.shape[1]] = x
    q = L.get("naik_turun") or [[0, 1]]
    lagu *= np.interp(t / K, [p[0] for p in q], [p[1] for p in q])
    lagu[:, :240] *= np.linspace(0, 1, 240)
efek = np.zeros((2, N + 5 * SR))
for e in J.get("efek", []):
    x = baca(e["file"], "mono")[0]
    if e.get("potong"):
        x = x[int(e["potong"][0] * SR):int(e["potong"][1] * SR)]
    if e.get("nada"):
        x = np.interp(np.arange(0, len(x) - 1, 2 ** (e["nada"] / 12)), np.arange(len(x)), x)
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (e.get("db", -6) / 20)
    n = min(len(x), int(e.get("pudar", 0.02) * SR))
    x[len(x) - n:] *= np.linspace(1, 0, n)
    i = round((e["ketuk"] * K + e.get("geser", 0)) * SR) - (int(np.abs(x).argmax()) if e.get("puncak") else 0)
    x, i = x[max(0, -i):], max(0, i)
    x = x[:efek.shape[1] - i]
    a = (e.get("pan", 0) + 1) * np.pi / 4
    efek[:, i:i + len(x)] += x * np.array([[np.cos(a)], [np.sin(a)]]) * 1.4142
efek = efek[:, :N]
# Pembatas puncak yang melihat 4 ms ke depan.
x, batas, w = lagu + efek, 10 ** (-1.2 / 20), int(0.004 * SR)
g = np.minimum(1, batas / np.maximum(np.abs(x).max(0), 1e-9))
g = np.array([g[max(0, i * 48 - w):(i + 1) * 48 + w].min() for i in range(N // 48 + 1)])
for i in range(1, len(g)):
    g[i] = min(g[i], g[i - 1] + (1 - g[i - 1]) * 0.012)
x = np.clip(x * np.interp(np.arange(N), np.arange(len(g)) * 48, g), -batas, batas)
x[:, -960:] *= np.linspace(1, 0, 960)
with wave.open(sys.argv[2], "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((x.T * 32767).astype("<i2").tobytes())
db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-6)
print(f"{N / SR:.3f} s, puncak {np.abs(x).max():.3f}, pembatas paling dalam {20 * np.log10(g.min()):.1f} dB")
if g.min() < 0.5:
    print("PERHATIAN: pembatasnya kerja terlalu keras, kecilkan lagu atau efek")
for e in sorted(J.get("efek", []), key=lambda e: e["ketuk"] * K + e.get("geser", 0)):
    i = int((e["ketuk"] * K + e.get("geser", 0)) * SR)
    s = slice(max(0, i - 960), i + 5760)
    b = db(efek[:, s]) - db(lagu[:, s])
    print(f"{i / SR:6.2f} {os.path.basename(e['file']):18s} beda dengan lagu {b:+6.1f} dB" + ("   mungkin ketutup" if b < -9 else ""))

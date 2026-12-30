# Ukur tempo, letak ketukan, dan keras-pelannya tiap bar lagu.
import sys
import av
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
c = av.open(sys.argv[1])
r = av.AudioResampler("fltp", "stereo", SR)
a = np.concatenate([g.to_ndarray() for f in c.decode(audio=0) for g in r.resample(f)], 1)
m = a.mean(0)
print("durasi", round(len(m) / SR, 2), "puncak", round(float(np.abs(a).max()), 3))
H = 240  # 5 ms
n = len(m) // H


def selubung(lo, hi):
    s = butter(4, [lo, hi], "bandpass", fs=SR, output="sos")
    x = sosfilt(s, m)[: n * H].reshape(n, H)
    e = np.log1p(1000 * np.sqrt((x ** 2).mean(1)))
    return np.maximum(0, np.diff(e, prepend=e[0]))


low, mid, high = selubung(30, 160), selubung(200, 2500), selubung(4000, 14000)
o = low / low.std() + 0.6 * mid / mid.std() + 0.5 * high / high.std()
o = np.convolve(o, np.hanning(7) / np.hanning(7).sum(), "same")
baik = []
t = np.arange(n) * 0.005
for bpm in np.arange(80, 180, 0.1):
    T = 60 / bpm
    ph = np.exp(-2j * np.pi * t / T)
    z = (o * ph).sum()
    z2 = (o * ph ** 2).sum()
    baik.append((abs(z) + 0.5 * abs(z2), bpm, (-np.angle(z) / (2 * np.pi)) % 1 * T))
baik.sort(reverse=True)
print("calon tempo", [(round(b, 1), round(s / baik[0][0], 2), round(f, 3)) for s, b, f in baik[:3]], [round(b, 1) for s, b, f in baik[:60:6]])
if len(sys.argv) > 2:
    bpm = float(sys.argv[2])
    T = 60 / bpm
    kis = np.arange(0, T, 0.005)
    sk = [sum(o[int(k / 0.005)::1][(np.arange(0, t[-1] - k, T) / 0.005).astype(int)]) for k in kis]
    f0 = kis[int(np.argmax(sk))]
    print("bpm", bpm, "ketukan pertama", round(f0, 3), "s; ketuk", round(T, 4))
    e = np.sqrt(np.convolve(m ** 2, np.ones(2400) / 2400, "same"))
    K = int((t[-1] - f0) / T)
    print("ketuk: detik  rms dB  bass  hentak")
    for k in range(0, K, 4):
        b = []
        for i in range(k, min(K, k + 4)):
            s0 = int((f0 + i * T) * SR)
            seg = m[s0: s0 + int(T * SR)]
            j = int((f0 + i * T) / 0.005)
            b.append(f"{20*np.log10(np.sqrt((seg**2).mean())+1e-6):5.0f}/{low[max(0,j-4):j+6].max()/low.std():4.1f}")
        print(f"{k:3d} {f0 + k * T:6.2f}  " + "  ".join(b))

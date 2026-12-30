"""py cek_video.py VIDEO LEMBAR.jpg : ukuran, fps, frame kembar/kosong, loncatan, dan lembar per detik."""
import sys, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
P, LEMBAR = sys.argv[1:3]
c = cv2.VideoCapture(P); W, H, F, N = [c.get(i) for i in (3, 4, 5, 7)]; N = int(N)
print(int(W), 'x', int(H), F, 'fps', N, 'frame', round(N / F, 2), 'dtk')
def bagian(ab):
    a, b = ab; c = cv2.VideoCapture(P); c.set(1, max(0, a - 1)); prev = None; R = []; T = []
    for k in range(max(0, a - 1), b):
        ok, im = c.read()
        if not ok: R.append((k, None, None)); break
        s = cv2.resize(im, (480, 270), interpolation=cv2.INTER_AREA)
        if k >= a:
            R.append((k, 0 if prev is None else float(np.abs(s.astype(int) - prev).mean()), float(s.std())))
            if k % int(F) == int(F) // 2: T.append((k, s))
        prev = s.astype(int)
    return R, T
pot = np.linspace(0, N, 5).astype(int)
with ThreadPoolExecutor(4) as p: H4 = list(p.map(bagian, zip(pot[:-1], pot[1:])))
R = sorted(sum((h[0] for h in H4), [])); T = sorted(sum((h[1] for h in H4), []), key=lambda x: x[0])
print('terbaca', len(R), 'gagal', [k for k, d, _ in R if d is None])
diam = 0; mulai = 0; ada = []
for k, d, _ in R + [(N, 9, 1)]:
    if d is not None and d < .004: diam += 1
    else:
        if diam > F * 1.2: ada.append((round((k - diam) / F, 2), round(diam / F, 2)))
        diam = 0
print('diam > 1,2 dtk (mulai, lama):', ada)
print('polos:', [round(k / F, 2) for k, _, s in R if s is not None and s < 1.5][:12])
D = np.array([d or 0 for _, d, _ in R]); med = np.array([np.median(D[max(0, i - 3):i + 4]) for i in range(len(D))])
print('loncatan:', [(round(i / F, 2), round(D[i], 1)) for i in range(1, len(D)) if D[i] > 3 * med[i] + 4][:12])
g = [cv2.putText(s.copy(), '%.1f' % (k / F), (6, 20), 0, .6, (0, 0, 255), 2) for k, s in T]
while len(g) % 6: g.append(np.zeros_like(g[0]))
cv2.imwrite(LEMBAR, np.vstack([np.hstack(g[i:i + 6]) for i in range(0, len(g), 6)]))

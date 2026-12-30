"""Tempel suara ke video tanpa mengubah gambarnya, dan (kalau diminta) buat versi upload yang lebih kecil.

  python gabung.py GAMBAR.mp4 SUARA.wav HASIL.mp4 [--upload HASIL_upload.mp4] [--crf 19]
"""
import argparse
import os
from fractions import Fraction
import av

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
for x in ("gambar", "suara", "hasil"):
    p.add_argument(x)
p.add_argument("--upload")
p.add_argument("--crf", type=int, default=19)
a = p.parse_args()


def tulis(keluar, kecil):
    if os.path.exists(keluar):
        raise SystemExit("sudah ada, tidak ditimpa: " + keluar)
    g, s = av.open(a.gambar), av.open(a.suara)
    v = g.streams.video[0]
    v.thread_type = "AUTO"
    o = av.open(keluar, "w", options={"movflags": "+faststart"})
    if kecil:
        ov = o.add_stream("libx264", rate=Fraction(v.average_rate.numerator, v.average_rate.denominator))
        c = ov.codec_context
        c.width, c.height, c.pix_fmt = v.codec_context.width, v.codec_context.height, "yuv420p"
        c.options = {"preset": "fast", "crf": str(a.crf)}
        c.colorspace = c.color_range = c.color_primaries = c.color_trc = 1
    else:
        ov = o.add_stream_from_template(v)
    oa = o.add_stream("aac", rate=48000)
    oa.codec_context.layout, oa.codec_context.bit_rate = "stereo", 320000
    if kecil:
        for f in g.decode(v):
            f.pict_type = 0
            for q in ov.encode(f):
                o.mux(q)
        for q in ov.encode():
            o.mux(q)
    else:
        for q in g.demux(v):
            if q.dts is not None:
                q.stream = ov
                o.mux(q)
    r, n = av.AudioResampler("fltp", "stereo", 48000), 0
    for f in [*s.decode(audio=0), None]:
        for x in r.resample(f):
            x.pts, n = n, n + x.samples
            for q in oa.encode(x):
                o.mux(q)
    for q in oa.encode():
        o.mux(q)
    o.close()
    print(f"{keluar}: {os.path.getsize(keluar) / 1e6:.0f} MB")


tulis(a.hasil, False)
if a.upload:
    tulis(a.upload, True)

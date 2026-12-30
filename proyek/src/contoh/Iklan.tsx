import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Mesh, ShaderMaterial } from "three";
import { DETIK, KETUK, URUTAN, letakLapis, muatSemua } from "./Adegan";
import { Adegan, Juru, jepit } from "../mesin/Alat";

export const FPS = 60;
export const FRAME = Math.round(DETIK * FPS);
const HURUF = "Bahnschrift, 'Arial Narrow', sans-serif";
const KUNING = "#ffc21f";
const masukE = Easing.bezier(0.12, 0.85, 0.2, 1);
const keluarE = Easing.bezier(0.6, 0, 0.9, 0.4);

const Tiga = ({ nama, t, sampel, kecil }: { nama: string; t: number; sampel: number; kecil: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const [width, height] = [W * kecil, H * kecil];
  const [alat, setAlat] = useState<{ j: Juru; isi: Record<string, Adegan> } | null>(null);
  const [tunggu] = useState(() => delayRender("adegan 3D", { timeoutInMilliseconds: 110000 }));
  useEffect(() => {
    muatSemua().then(() => setAlat({ j: new Juru(ref.current!, width, height), isi: {} }));
  }, [width, height]);
  useLayoutEffect(() => {
    if (!alat) return;
    if (!alat.isi[nama]) {
      const a = (alat.isi[nama] = URUTAN.find((x) => x.nama === nama)!.bikin(alat.j));
      // Latar gradasi menghitung dari piksel, jadi harus tahu ukuran kanvasnya.
      a.scene.traverse((x) => ((x as Mesh).material as ShaderMaterial)?.uniforms?.res?.value.set(width, height));
    }
    alat.j.gambar(alat.isi[nama], t, sampel, fps, frame);
    continueRender(tunggu);
  }, [alat, nama, t, sampel, fps, frame, tunggu]);
  return <canvas ref={ref} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

// Teks naik dari balik garis, huruf demi huruf.
const Naik = ({ teks, t, mulai, ukuran, warna = "#fff", jeda = 0.02, tebal = 700 }: { teks: string; t: number; mulai: number; ukuran: number; warna?: string; jeda?: number; tebal?: number }) => (
  <span style={{ display: "inline-flex", overflow: "hidden", padding: `${ukuran * 0.06}px ${ukuran * 0.05}px`, margin: `0 ${-ukuran * 0.05}px`, fontFamily: HURUF, fontStretch: "75%", fontWeight: tebal, fontSize: ukuran, lineHeight: 1, color: warna, whiteSpace: "pre" }}>
    {[...teks].map((c, i) => {
      const p = masukE(jepit((t - mulai - i * jeda) / 0.34));
      return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - p) * 112}%) rotate(${(1 - p) * 8}deg)`, transformOrigin: "0 100%" }}>{c}</span>;
    })}
  </span>
);

// Nama bahan: garis tumbuh dari lapisannya ke kiri, lalu katanya naik.
const BAHAN: [lapis: number, teks: string, kunci?: string][] = [[1, "SELADA"], [2, "TOMAT"], [3, "BAWANG"], [4, "DAGING ", "ASAP"], [5, "PATTY ", "BAKAR"], [6, "KEJU ", "LELEH"], [7, "ROTI WIJEN"]];
const Nama = ({ t }: { t: number }) => {
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill>
      {BAHAN.map(([l, teks, kunci], n) => {
        const mulai = KETUK * (1.25 + n * 0.5);
        const p = masukE(jepit((t - mulai) / 0.32));
        const k = keluarE(jepit((t - KETUK * 5.05 - n * 0.018) / 0.18));
        if (p <= 0 || k >= 1) return null;
        const a = letakLapis(t, l);
        const x1 = a.x * W - 14;
        const x0 = 84;
        return (
          <div key={l} style={{ position: "absolute", left: x0, top: a.y * H, opacity: 1 - k, transform: `translateX(${-k * 60}px)`, filter: "drop-shadow(0 4px 14px rgba(0,0,0,.85))" }}>
            <div style={{ position: "absolute", left: 0, bottom: 8, whiteSpace: "nowrap" }}>
              <Naik teks={teks} t={t} mulai={mulai + 0.1} ukuran={66} />
              {kunci ? <Naik teks={kunci} t={t} mulai={mulai + 0.18} ukuran={66} warna={KUNING} /> : null}
            </div>
            <div style={{ position: "absolute", left: (x1 - x0) * (1 - p), top: 0, width: (x1 - x0) * p, height: 4, borderRadius: 2, background: "#fff" }} />
            <div style={{ position: "absolute", left: x1 - x0 - 8, top: -6, width: 16, height: 16, borderRadius: 8, background: KUNING, transform: `scale(${p})` }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// Judul dua baris di atas adegan: pengantar putih, kata kunci kuning, keluar sebelum adegan ganti.
type IsiJudul = { kecil: string; kunci: string; mulai: number; jeda: number; akhir: number; atas: number; ukuran: number; gelap?: number };
const JUDUL: Record<string, IsiJudul> = {
  muter: { kecil: "Ini baru", kunci: "BURGER", mulai: 0.12, jeda: KETUK * 0.5, akhir: KETUK * 3, atas: 210, ukuran: 270 },
  panggang: { kecil: "Dengerin", kunci: "DESISNYA", mulai: KETUK * 1.25, jeda: KETUK * 0.5, akhir: KETUK * 3 + 0.02, atas: 230, ukuran: 250, gelap: 0.55 },
  ledak: { kecil: "Rasanya", kunci: "MELEDAK", mulai: 0.1, jeda: KETUK * 0.5, akhir: KETUK * 3, atas: 170, ukuran: 270, gelap: 0.5 },
};
const Judul = ({ nama, t }: { nama: string; t: number }) => {
  const d = JUDUL[nama];
  if (!d) return null;
  const k = keluarE(jepit((t - d.akhir + 0.17) / 0.15));
  const m = masukE(jepit((t - d.mulai) / 0.3)) * (1 - k);
  return (
    <AbsoluteFill>
      {d.gelap ? <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(10,4,0,${d.gelap}) 0%, rgba(10,4,0,${d.gelap * 0.75}) 22%, rgba(10,4,0,0) 40%)`, opacity: m }} /> : null}
      <div style={{ position: "absolute", top: d.atas, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: 1 - k, transform: `translateY(${-k * 70}px) scale(${1 + 0.02 * t})`, filter: "drop-shadow(0 8px 30px rgba(20,6,0,.8)) drop-shadow(0 2px 6px rgba(20,6,0,.7))" }}>
        <Naik teks={d.kecil} t={t} mulai={d.mulai} ukuran={d.ukuran * 0.56} warna="#fff6ea" />
        <Naik teks={d.kunci} t={t} mulai={d.mulai + d.jeda} ukuran={d.ukuran} warna={KUNING} />
      </div>
    </AbsoluteFill>
  );
};
const Penutup = ({ t }: { t: number }) => (
  <AbsoluteFill style={{ alignItems: "center", filter: "drop-shadow(0 6px 26px rgba(0,0,0,.8))" }}>
    <div style={{ position: "absolute", top: 2010, whiteSpace: "nowrap" }}>
      <Naik teks="Udah " t={t} mulai={KETUK - 0.05} ukuran={150} />
      <Naik teks="LAPER " t={t} mulai={KETUK * 1.5 - 0.05} ukuran={150} warna={KUNING} />
      <Naik teks="belum?" t={t} mulai={KETUK * 2 - 0.05} ukuran={150} />
    </div>
    <div style={{ position: "absolute", top: 2210, fontFamily: HURUF, fontSize: 42, color: "#d9cdc2", opacity: jepit((t - KETUK * 2) / 0.4) }}>Contoh iklan, bukan produk sungguhan</div>
  </AbsoluteFill>
);

export const Iklan = ({ sampel, kecil = 1 }: { sampel: number; kecil?: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const T = frame / fps;
  let i = 0;
  while (i < URUTAN.length - 1 && T >= URUTAN[i + 1].mulai - 1e-6) i++;
  const u = URUTAN[i];
  const t = T - u.mulai;
  const kilat = { muter: 0.5, pisah: 0.35, ledak: 0.6 }[u.nama] ?? 0;
  const nyala = kilat ? interpolate(t, [0, 0.13], [kilat, 0], { extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill style={{ background: "#0a0706" }}>
      <Tiga nama={u.nama} t={t} sampel={sampel} kecil={kecil} />
      {u.nama === "pisah" ? <Nama t={t} /> : null}
      <Judul nama={u.nama} t={t} />
      {u.nama === "penutup" ? <Penutup t={t} /> : null}
      {nyala > 0 ? <AbsoluteFill style={{ background: "#ff9a3a", opacity: nyala, mixBlendMode: "screen" }} /> : null}
    </AbsoluteFill>
  );
};

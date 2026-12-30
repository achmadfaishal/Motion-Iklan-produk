import { Easing, staticFile } from "remotion";
import * as THREE from "three";
import { Adegan, Butir, Juru, acak, buatPanggung, campur, halus, jepit, kata3D } from "../mesin/Alat";
import { api, percik } from "../mesin/Api";
import { muatPeta } from "../mesin/Bahan";
import { lantai } from "../mesin/Lantai";
import { logo3D } from "../mesin/Logo";
import { Burger, susun } from "./Burger";
import { panggangan } from "./Panggang";

// Semua waktu dihitung dalam ketukan lagu 105 BPM. Di lagu contohnya, ketukan 7-11 kosong (panggangan) dan ketukan 11 nge-drop (burger kepisah).
export const KETUK = 60 / 105;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mendarat = Easing.bezier(0.12, 0.85, 0.2, 1);
const lembut = Easing.bezier(0.45, 0, 0.2, 1);
const ruas = (t: number, a: number, d: number) => jepit((t - a) / d);

// ---------- bahan bersama ----------
let ASAP: THREE.Texture[] = [];
let LOGO = "";
export const muatSemua = async () => {
  const l = new THREE.TextureLoader();
  const [, a, s] = await Promise.all([muatPeta(["kulit", "remah", "daging", "daun", "besi", "batu"]), Promise.all([0, 1, 2].map((i) => l.loadAsync(staticFile(`tekstur/asap${i}.png`)))), fetch(staticFile("contoh/logo.svg")).then((r) => r.text())]);
  ASAP = a;
  LOGO = s;
};
let B: Burger | null = null;
const pinjam = (scene: THREE.Scene) => {
  B ??= new Burger();
  if (B.g.parent !== scene) scene.add(B.g);
  B.g.scale.setScalar(1);
  B.g.position.set(0, 0, 0);
  B.g.rotation.set(0, 0, 0);
  B.lapis.forEach((l) => {
    l.visible = true;
    l.scale.setScalar(1);
    l.position.set(0, 0, 0);
  });
  return B;
};

// Panggung gelap: api keemasan di belakang, percikan, lantai batu yang memantul.
const dunia = (j: Juru, o: { api?: number; rapat?: number; tengah?: string; tanpaLantai?: boolean; percik?: number } = {}) => {
  const p = buatPanggung(j.env, { tengah: o.tengah ?? "#3a332d", antara: "#1d1815", tepi: "#090706", pusat: [0.5, 0.55], jari: 0.8, terang: 0.62 });
  const l = o.tanpaLantai ? null : lantai(j.W, j.H);
  if (l) p.scene.add(l);
  const k = o.api ?? 1;
  const la = [[-1.9, -4.6, 3.4, 4.2, 1.3], [1.7, -4.9, 3.8, 5, 4.1], [0, -5.4, 6.4, 5.6, 7.7], [-3.2, -5.6, 3.6, 4, 2.9], [3.3, -5.6, 3.6, 4.2, 5.3]].map(([x, z, w, h, s]) => {
    const m = api(w * k, h * k, s, 0.8, o.rapat ?? 1.9);
    m.position.set(x * k, 0, z);
    m.userData.h = h * k;
    p.scene.add(m);
    return m;
  });
  const pc = percik(o.percik ?? 80, 8, { x: 2.6, z: [-4, 1.4], tinggi: 6.4, r: [0.006, 0.02] });
  p.scene.add(pc);
  p.lampu.position.set(-3.4, 5.2, 4.2);
  p.lampu.intensity = 3.7;
  p.lampu.color.set("#fffaf2");
  const tepi = new THREE.DirectionalLight("#ffa040", 2.2);
  tepi.position.set(3.6, 1.6, -4.2);
  const tepi2 = new THREE.DirectionalLight("#ff8a2a", 1.4);
  tepi2.position.set(-3.8, 0.8, -3.6);
  p.scene.add(tepi, tepi2);
  const atur = (t: number, nyala: number, dasar: number) => {
    if (l) l.position.y = dasar - 0.012;
    la.forEach((m, i) => {
      m.visible = nyala > 0.01;
      m.position.y = dasar + m.userData.h / 2 - 0.35;
      m.userData.set(t + i, nyala * (0.94 + 0.08 * Math.sin(t * 6 + i * 2)));
    });
    pc.position.y = dasar;
    pc.userData.set(t + 3);
    const kd = 1 + 0.08 * Math.sin(t * 19) * Math.sin(t * 7.3);
    tepi.intensity = 2.2 * (0.3 + 0.7 * Math.min(1.4, nyala)) * kd;
    tepi2.intensity = 1.4 * (0.3 + 0.7 * Math.min(1.4, nyala)) * kd;
  };
  return { ...p, atur, la };
};

// Remah roti dan bumbu yang terlempar lalu melambat.
const remahan = (scene: THREE.Scene, n: number, benih: number, sebar: [number, number, number]) => {
  const q = acak(benih);
  const bt = new Butir(n, benih, "bumbu", ["#e9b45f", "#c9822f", "#f4d493", "#a85a1c", "#7a3a12"]);
  const d = Array.from({ length: n }, () => {
    const a = q() * 6.283;
    const r = 0.6 + q() * 0.9;
    return { v: V(Math.cos(a) * r * sebar[0], (q() * 1.5 - 0.5) * sebar[1], Math.sin(a) * r * sebar[2]), s: 0.007 + q() * q() * 0.03, f: q() * 6 };
  });
  scene.add(bt.mesh);
  return (t: number, pusat: THREE.Vector3) => {
    const h = t <= 0 ? 0 : 1 - Math.exp(-t * 3.4) + t * 0.1;
    d.forEach((k, i) => bt.taruh(i, pusat.x + k.v.x * (0.55 + h * 0.9), pusat.y + k.v.y * h - 0.16 * t * t, pusat.z + k.v.z * (0.55 + h * 0.9), h > 0 ? k.s * jepit(h * 6) : 0, t * 3 + k.f));
    bt.selesai();
  };
};
// Asap tipis yang naik dari burger.
const asapan = (scene: THREE.Scene, n: number, benih: number) => {
  const q = acak(benih);
  const d = Array.from({ length: n }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ASAP[i % 3], color: "#cbbfb4", transparent: true, opacity: 0, depthWrite: false }));
    s.renderOrder = 6;
    scene.add(s);
    const a = q() * 6.283;
    return { s, x: Math.cos(a) * (0.6 + q() * 0.7), z: Math.sin(a) * 0.9, y: q(), v: 0.55 + q() * 0.5, u: 0.7 + q() * 0.8, f: q() * 6.28 };
  });
  return (t: number, kuat: number, dasar: number) => {
    for (const k of d) {
      const y = (k.y + t * k.v * 0.42) % 1;
      k.s.position.set(k.x * (1 + y * 0.6) + 0.18 * Math.sin(y * 5 + k.f), dasar + 0.5 + y * 2.9, k.z);
      k.s.scale.setScalar(k.u * (0.6 + y * 1.5));
      k.s.material.rotation = k.f + t * 0.35;
      k.s.material.opacity = 0.17 * kuat * jepit(y / 0.2) * jepit((1 - y) / 0.6);
    }
  };
};

type Bikin = (j: Juru) => Adegan;

// 0. Hook: DAGING / DIBAKAR / API. Kamera mengejar tiap kata, lalu hurufnya pecah.
const PAS = 2 * Math.tan(Math.PI / 12) * 0.5625;
const hook: Bikin = (j) => {
  const p = dunia(j, { tanpaLantai: true, api: 1.25, percik: 160 });
  const lebar = 2.5;
  const buat = (teks: string, maks: number, depan: string, samping: string, nyala: number) => {
    const u = Math.min(maks, lebar / kata3D(teks, 1, depan, samping).lebar);
    return kata3D(teks, u, depan, samping, nyala);
  };
  const isi = [buat("DAGING", 1.3, "#fff1de", "#5c2208", 0.08), buat("DIBAKAR", 1.3, "#ffc60a", "#8a3a04", 0.26), buat("API", 1.3, "#fff1de", "#5c2208", 0.08)];
  const celah = 0.2;
  const tinggi = isi.reduce((s, k) => s + k.tinggi, 0) + celah * 2;
  const q = acak(3);
  let atas = tinggi / 2;
  const kata = isi.map((k, i) => {
    const y = atas - k.tinggi;
    atas = y - celah;
    k.g.position.set(-k.lebar / 2, y, 0);
    p.scene.add(k.g);
    return { ...k, y, cy: y + k.tinggi / 2, b: i * KETUK + 0.02, lempar: k.huruf.map(() => ({ z: 1.4 + q() * 3.6, r: V(q() - 0.5, q() - 0.5, q() - 0.5).multiplyScalar(6) })) };
  });
  const remah = remahan(p.scene, 420, 12, [2.2, 2.6, 2]);
  const pantul = Easing.bezier(0.2, 1.45, 0.4, 1);
  const kejar = Easing.bezier(0.7, 0, 0.12, 1);
  const titik = [
    ...kata.map((k, i) => ({ t: k.b, y: k.cy, z: Math.max(k.lebar, i === 2 ? lebar * 1.04 : 0) / 0.84 / PAS, sx: [-1.5, 1.6, -0.9][i], sy: [0.4, 0.2, -0.7][i], rl: [0.06, -0.07, 0.05][i] })),
    { t: KETUK * 3, y: 0, z: lebar / 0.8 / PAS, sx: 0, sy: 0.1, rl: 0 },
  ];
  const PECAH = KETUK * 4 - 0.2;
  return {
    ...p,
    bloom: 0.12,
    set: (t) => {
      const c = ruas(t, PECAH, 0.2);
      const e = c * c * (0.4 + 0.6 * c);
      for (const k of kata)
        k.huruf.forEach((h, i) => {
          const w = t - k.b - i * 0.02 + 0.08;
          const m = pantul(jepit(w / 0.34));
          const l = k.lempar[i];
          h.g.visible = w > 0;
          h.g.position.set(h.x + (k.g.position.x + h.x) * 1.8 * e, (1 - m) * -0.8 * k.tinggi + k.cy * 1.8 * e, (1 - m) * 0.9 + l.z * e);
          h.g.rotation.set((1 - m) * -1.3 + l.r.x * e, l.r.y * e, (1 - m) * 0.2 + l.r.z * e * 0.5);
          h.g.scale.setScalar(Math.max(0.001, jepit(w / 0.12)));
        });
      p.atur(t, 0.5 + 0.5 * halus(KETUK * 3.2, KETUK * 4, t), -2.6);
      remah(t - 0.03, V(0, 0.2, -2.2));
      let a = { ...titik[0] };
      for (let i = 1; i < titik.length; i++) {
        const b = titik[i];
        const g = kejar(ruas(t, b.t - 0.16, 0.4));
        a = { t: 0, y: campur(a.y, b.y, g), z: campur(a.z, b.z, g), sx: campur(a.sx, b.sx, g), sy: campur(a.sy, b.sy, g), rl: campur(a.rl, b.rl, g) };
      }
      const z = a.z * (1 - 0.016 * t) - e * 1.4;
      p.kamera.position.set(a.sx, a.y + a.sy, z);
      p.kamera.up.set(Math.sin(a.rl), Math.cos(a.rl), 0);
      p.kamera.lookAt(0, a.y, 0);
      return { fokus: p.kamera.position.distanceTo(V(0, a.y, 0.1)), bukaan: 0.05 };
    },
  };
};

// 1. Burger utuh muter ke depan.
const muter: Bikin = (j) => {
  const p = dunia(j);
  const remah = remahan(p.scene, 300, 5, [2.1, 1.5, 2]);
  return {
    ...p,
    bloom: 0.1,
    set: (t) => {
      const b = pinjam(p.scene);
      const e = mendarat(ruas(t, -0.04, 1.05));
      const { bawah } = b.set(() => 0);
      const jatuh = 1 - mendarat(ruas(t, -0.02, 0.4));
      b.g.position.y = jatuh * 1.1;
      b.g.rotation.set(jatuh * 0.16, campur(-3.6, 0.3, e) + 0.12 * Math.max(0, t - 0.6), 0);
      p.atur(t, 0.95, bawah);
      remah(t + 0.02, V(0, 0, 0));
      const z = campur(10, 9, e) - t * 0.12;
      p.kamera.position.set(0.25 * Math.sin(t * 0.8), 1.05, z);
      p.kamera.lookAt(0, -0.02, 0);
      return { fokus: z - 0.85, bukaan: 0.05 };
    },
  };
};

// 3. Bongkar pasang 360 derajat. Fungsi keadaannya murni supaya teks nama bahan bisa menempel di lapisannya.
const DASAR = -2.35;
const TUTUP = 3.02;
export const BENTUR = KETUK * 8;
const pisahDi = (t: number) => (i: number) => {
  const buka = mendarat(ruas(t, 0.0 + (7 - i) * 0.012, 0.7));
  const s = TUTUP + (i - 1) * 0.15;
  const p = ruas(t, s, i === 7 ? BENTUR - s : 0.62);
  return buka * (1 - (i === 7 ? Math.pow(p, 2.2) : lembut(p)));
};
const susunDi = (t: number) => {
  const f = pisahDi(t);
  const s = susun(f);
  const rata = [1, 2, 3, 4, 5, 6, 7].reduce((a, i) => a + f(i), 0) / 7;
  const apung = 0.1 * rata * (1 + 0.5 * Math.sin(t * 2));
  return { f, y: s.y.map((v) => v - s.y[0] + DASAR + apung), geser: DASAR + apung - s.y[0], rata };
};
const kameraPisah = (t: number, rata: number, k: THREE.PerspectiveCamera) => {
  const e = halus(0, 1, rata);
  const x = -0.62 * e;
  const y = campur(DASAR + 1.1, DASAR + 2.42, e);
  const z = campur(9.1, 13, e) - t * 0.05;
  k.position.set(x + 0.1 * Math.sin(t * 0.7), y + campur(1, 0.75, e), z);
  k.up.set(0, 1, 0);
  k.lookAt(x, y, 0);
  return z;
};
const bantu = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 100);
// Letak lapisan i di layar (0..1) pada detik t adegan ini.
export const letakLapis = (t: number, i: number) => {
  const s = susunDi(t);
  kameraPisah(t, s.rata, bantu);
  bantu.updateMatrixWorld(true);
  const tebal = [0.22, 0.05, 0.08, 0.06, 0.08, 0.2, 0.0, 0.3][i];
  const v = V(-1.02, s.y[i] + tebal, 0).project(bantu);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
};
const pisah: Bikin = (j) => {
  const p = dunia(j, { percik: 120 });
  const remah = remahan(p.scene, 360, 21, [2.2, 2.6, 2]);
  const remah2 = remahan(p.scene, 160, 33, [2.4, 0.8, 2]);
  const asap = asapan(p.scene, 14, 9);
  return {
    ...p,
    bloom: 0.1,
    set: (t) => {
      const b = pinjam(p.scene);
      const s = susunDi(t);
      b.set(s.f);
      const st = Math.max(0, t - BENTUR);
      const pencet = st > 0 ? 0.06 * Math.exp(-st * 9) * Math.cos(st * 22) : 0;
      b.g.scale.set(1 + pencet * 0.5, 1 - pencet, 1 + pencet * 0.5);
      b.g.position.y = s.geser - pencet * 0.8;
      b.g.rotation.y = 0.3 + Math.PI * 2 * Easing.bezier(0.3, 0.15, 0.35, 1)(ruas(t, 0, BENTUR + 0.1));
      p.atur(t, 1.05 * halus(KETUK * 1.6, KETUK * 3.4, t) + 0.35 * Math.exp(-st * 4) * (st > 0 ? 1 : 0), DASAR);
      remah(t, V(0, DASAR + 1.9, 0));
      remah2(st, V(0, DASAR + 1.1, 0));
      asap(t, halus(0.02, 0.35, st), DASAR + 0.4);
      const z = kameraPisah(t, s.rata, p.kamera);
      return { fokus: z - 0.7, bukaan: 0.05 };
    },
  };
};

// 4. Tiga kata 3D, satu per ketukan, masing-masing ditemani bahannya.
const kataRasa: Bikin = (j) => {
  const p = dunia(j, { tanpaLantai: true, api: 1.15, percik: 120 });
  const baris = [
    { teks: "LELEH", lapis: 6, sisi: -1, warna: "#fff1de", sampingan: "#5c2208", nyala: 0.08, miring: [0.42, 0.1] },
    { teks: "JUICY", lapis: 5, sisi: 1, warna: "#ffc60a", sampingan: "#8a3a04", nyala: 0.26, miring: [0.5, -0.14] },
    { teks: "SMOKY", lapis: 4, sisi: -1, warna: "#fff1de", sampingan: "#5c2208", nyala: 0.08, miring: [0.55, 0.16] },
  ].map((k, i) => {
    const w = kata3D(k.teks, 1.52 / kata3D(k.teks, 1, k.warna, k.sampingan).lebar, k.warna, k.sampingan, k.nyala);
    p.scene.add(w.g);
    return { ...k, w, y: 1.5 - i * 1.5, b: i * KETUK };
  });
  const remah = remahan(p.scene, 260, 27, [2.2, 2.4, 1.4]);
  const pantul = Easing.bezier(0.2, 1.4, 0.4, 1);
  return {
    ...p,
    bloom: 0.11,
    set: (t) => {
      const b = pinjam(p.scene);
      b.lapis.forEach((l) => (l.visible = false));
      let hentak = 0;
      for (const k of baris) {
        const h = t - k.b;
        k.w.huruf.forEach((x, i) => {
          const m = pantul(jepit((h - i * 0.022 + 0.07) / 0.34));
          x.g.visible = h - i * 0.022 + 0.07 > 0;
          x.g.position.set(x.x, (1 - m) * -0.6, (1 - m) * 0.8);
          x.g.rotation.set((1 - m) * -1.4, 0, (1 - m) * 0.25);
        });
        const xk = k.sisi * 0.56;
        k.w.g.position.set(xk - k.w.lebar / 2, k.y - k.w.tinggi / 2, 0);
        k.w.g.rotation.y = 0.05 * Math.sin(t * 1.2 + k.y);
        const l = b.lapis[k.lapis];
        const m = pantul(jepit((h + 0.05) / 0.45));
        l.visible = h > -0.05;
        l.scale.setScalar(k.lapis === 4 ? 0.43 : 0.5);
        l.position.set(-k.sisi * (0.81 + (1 - m) * 1.9), k.y - 0.06 + 0.03 * Math.sin(t * 2.2 + k.y), 0);
        l.rotation.set(k.miring[0], (1 - m) * -k.sisi * 3 + t * 0.9 + k.y, k.miring[1]);
        if (h > 0) hentak += Math.exp(-h * 9);
      }
      p.atur(t, 0.62 + 0.25 * hentak, -2.9);
      remah(t - 0.02, V(0, 0, -1.6));
      const z = 10.4 - t * 0.28 - 0.16 * hentak;
      p.kamera.position.set(0.25 * Math.sin(t * 0.9), 0.15, z);
      p.kamera.lookAt(0, 0, 0);
      return { fokus: z - 0.15, bukaan: 0.045 };
    },
  };
};

// 5. Ledakan api: burger menembus dari tengah ke arah kamera.
const ledak: Bikin = (j) => {
  const p = dunia(j, { tanpaLantai: true, tengah: "#5a2408", percik: 60 });
  p.la.forEach((m) => (m.visible = false));
  const q = acak(44);
  const lidah = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * 6.283 + (q() - 0.5) * 0.25;
    const h = 3 + q() * 1.5;
    const m = api(2.3, h, 2 + i * 1.7, 0.95, 1.5);
    const g = new THREE.Group();
    m.position.y = h / 2;
    g.add(m);
    g.rotation.z = a;
    g.position.z = -1.6 - (i % 3) * 0.35;
    p.scene.add(g);
    return { m, g, a };
  });
  const N = 2600;
  const bt = new Butir(N, 61);
  const wb = ["#ff8a1c", "#ffb13a", "#ff5a0c", "#ffd27a", "#c9822f"];
  const arah = Array.from({ length: N }, (_, i) => {
    const a = q() * 6.283;
    const z = q() * 2 - 0.8;
    bt.mesh.setColorAt(i, new THREE.Color(wb[Math.floor(q() * 5)]));
    return { v: V(Math.cos(a), Math.sin(a), z * 0.8).normalize(), r: 0.7 + Math.pow(q(), 0.7) * 2.6, s: 0.004 + q() * q() * q() * 0.026 };
  });
  (bt.mesh.material as THREE.MeshStandardMaterial).emissive.set("#c8500a");
  (bt.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
  bt.mesh.castShadow = false;
  p.scene.add(bt.mesh);
  // Tetes saus tomat yang terlempar, memanjang searah lemparannya.
  const saus = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#c0140a", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#5a0602", emissiveIntensity: 0.35 }), 46);
  const ds = Array.from({ length: 46 }, () => {
    const a = q() * 6.283;
    return { v: V(Math.cos(a), Math.sin(a), q() * 1.1).normalize(), r: 1.1 + q() * 1.9, s: 0.016 + q() * q() * 0.06 };
  });
  saus.frustumCulled = false;
  saus.castShadow = true;
  p.scene.add(saus);
  const o = new THREE.Object3D();
  const inti = new THREE.PointLight("#ff9a3a", 0, 14, 1.4);
  inti.position.set(0, 1.6, -2.8);
  p.scene.add(inti);
  return {
    ...p,
    bloom: 0.16,
    set: (t) => {
      const b = pinjam(p.scene);
      b.set(() => 0);
      const e = mendarat(ruas(t, 0, 0.75));
      const s = campur(0.16, 1, e);
      b.g.scale.setScalar(s);
      b.g.position.set(0, 0.05 * Math.sin(t * 2) - 0.42 * e, campur(-5, 0, e) + t * 0.12);
      b.g.rotation.set(campur(0.9, 0.12, e), campur(-4.4, 0.35, e) + t * 0.16, campur(-0.5, -0.07, e));
      p.atur(t, 0, -3);
      const l = 1 - Math.exp(-(t + 0.02) * 5);
      lidah.forEach(({ m, g, a }, i) => {
        m.userData.set(t * 1.6, (0.35 + 0.95 * l) * Math.exp(-Math.max(0, t - 0.5) * 0.55));
        g.rotation.z = a + t * 0.14 * (i % 2 ? 1 : -1);
        g.scale.setScalar(0.5 + 0.75 * l);
      });
      arah.forEach((k, i) => {
        const r = k.r * (l + t * 0.12);
        bt.lesat(i, k.v, r, k.s, k.s * (1.5 + 6 * Math.exp(-t * 5)), 1.3);
      });
      bt.selesai();
      ds.forEach((k, i) => {
        const r = k.r * (l * 0.95 + t * 0.1);
        o.position.set(k.v.x * r, k.v.y * r * 1.3 - 0.25 * t * t, k.v.z * r);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), k.v);
        o.scale.set(k.s, k.s * (1.15 + 2.4 * Math.exp(-t * 4)), k.s);
        o.updateMatrix();
        saus.setMatrixAt(i, o.matrix);
      });
      saus.instanceMatrix.needsUpdate = true;
      inti.intensity = 16 * Math.exp(-t * 3) + 3;
      const z = 8.4 - t * 0.3;
      p.kamera.position.set(0.3 * Math.sin(t), 0.5, z);
      p.kamera.lookAt(0, 0, 0);
      return { fokus: z - 0.8, bukaan: 0.05 };
    },
  };
};

// 6. Logo 3D di atas lantai mengilap, cahaya menyapu.
const logo: Bikin = (j) => {
  const p = dunia(j, { tengah: "#4a2a16" });
  const { g, tinggi } = logo3D(LOGO, 1.72);
  p.scene.add(g);
  const remah = remahan(p.scene, 200, 71, [2, 1.6, 1.6]);
  const sapu = new THREE.PointLight("#fff2dc", 0, 9, 1.6);
  p.scene.add(sapu);
  return {
    ...p,
    bloom: 0.1,
    set: (t) => {
      const e = Easing.bezier(0.2, 1.25, 0.35, 1)(ruas(t, -0.03, 0.55));
      const dasar = -tinggi / 2 - 0.12;
      g.position.y = (1 - e) * 1.7;
      g.rotation.set((1 - e) * -0.5, campur(-1.9, -0.16, mendarat(ruas(t, -0.03, 0.75))) + t * 0.16, 0);
      p.atur(t, 0.8, dasar);
      remah(t - 0.18, V(0, dasar + 0.3, 0));
      p.scene.environmentRotation.set(0, campur(-1, 0.9, lembut(ruas(t, 0.3, 1.3))), 0);
      const s = ruas(t, 0.45, 0.8);
      sapu.position.set(campur(-2.4, 2.6, s), 0.7, 1.9);
      sapu.intensity = 16 * Math.sin(Math.PI * s);
      const z = 7.4 - t * 0.38;
      p.kamera.position.set(0, 0.62, z);
      p.kamera.lookAt(0, -0.1, 0);
      return { fokus: z - 0.15, bukaan: 0.05 };
    },
  };
};

// 7. Penutup: burger di lantai, logo kecil di atasnya, satu kalimat di bawah.
const penutup: Bikin = (j) => {
  const p = dunia(j);
  const { g } = logo3D(LOGO, 0.98);
  p.scene.add(g);
  const asap = asapan(p.scene, 12, 15);
  const remah = remahan(p.scene, 200, 91, [2, 1.2, 1.8]);
  return {
    ...p,
    bloom: 0.1,
    set: (t) => {
      const b = pinjam(p.scene);
      const e = mendarat(ruas(t, -0.03, 0.7));
      const dasar = -1.32;
      const { bawah } = b.set(() => 0);
      b.g.position.y = dasar - bawah + (1 - e) * 0.7;
      b.g.rotation.y = campur(-1.5, 0.25, e) + t * 0.14;
      const l = Easing.bezier(0.2, 1.3, 0.35, 1)(ruas(t, KETUK * 0.5 - 0.05, 0.45));
      g.visible = l > 0.001;
      g.scale.setScalar(Math.max(0.001, l));
      g.position.set(0, 1.68 + 0.02 * Math.sin(t * 2), 0.1);
      g.rotation.y = (1 - l) * -1.4 + 0.1 * Math.sin(t * 1.3);
      p.atur(t, 0.9, dasar);
      asap(t, 0.75, dasar + 0.7);
      remah(t - 0.1, V(0, dasar + 0.4, 0));
      const z = 10.6 - t * 0.12;
      p.kamera.position.set(0, 0.35, z);
      p.kamera.lookAt(0, -0.28, 0);
      return { fokus: z - 0.7, bukaan: 0.05 };
    },
  };
};

export const URUTAN: { nama: string; mulai: number; bikin: Bikin }[] = (
  [
    ["hook", 0, hook],
    ["muter", 4, muter],
    ["panggang", 7, panggangan],
    ["pisah", 11, pisah],
    ["kata", 20, kataRasa],
    ["ledak", 23, ledak],
    ["logo", 26, logo],
    ["penutup", 29, penutup],
  ] as [string, number, Bikin][]
).map(([nama, k, bikin]) => ({ nama, mulai: k * KETUK, bikin }));
export const DETIK = 33 * KETUK;

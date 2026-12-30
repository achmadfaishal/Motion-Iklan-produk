import { Easing } from "remotion";
import * as THREE from "three";
import { Adegan, Juru, buatPanggung, campur, halus, jepit } from "../mesin/Alat";
import { api, percik } from "../mesin/Api";
import { bahan, fbm, kisi, w3 } from "../mesin/Bahan";
import { buatPatty } from "./Burger";

const arang = () => {
  const g = kisi(260, 120, (u, v, o) => {
    const a = -u * 6.283185;
    const r = v * 4.6;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const n = 1 - Math.abs(fbm(x * 1.7, 2, z * 1.7, 3) - 0.44) * 4;
    o.set(x, 0.5 * fbm(x * 2.4, 0, z * 2.4, 4) + 0.12 * n - 0.4, z);
  });
  return new THREE.Mesh(g, bahan({
    kunci: "arang", roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide,
    kode: `float a=fb(p*2.2),b=fb(p*7.),c=sel(p*2.6);float r=smoothstep(.42,.75,c)+.7*smoothstep(.5,.72,a);
     w=mix(${w3("#1a1210")},${w3("#5a4d46")},smoothstep(.45,.75,b));h=.05*b;float g=clamp(r-.25+.9*(b-.5),0.,1.);
     ny=mix(vec3(.3,.014,0.),vec3(1.1,.23,.008),g*g)*g*.8;ks=.95;`,
  }));
};

// Patty jatuh ke panggangan, api menyambar. Patty menyentuh besi di detik MENDARAT.
export const MENDARAT = 0.571;
const MENTAL = 1.714;
export const panggangan = (j: Juru): Adegan => {
  const p = buatPanggung(j.env, { tengah: "#7a2a08", antara: "#2a0d05", tepi: "#090302", pusat: [0.5, 0.4], jari: 0.7, terang: 0.42 });
  const ar = arang();
  ar.position.y = -0.75;
  p.scene.add(ar);
  const besi = bahan({ kunci: "besi", color: "#3a332f", metalness: 0.82, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, peta: [{ nama: "besi", skala: 1.1, warna: 0.9, relief: 0.8, kasar: 0.9 }], kode: "ks=.4;" });
  for (let i = -11; i <= 11; i++) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 8, 6, 18), besi);
    b.rotation.x = Math.PI / 2;
    b.position.set(i * 0.31, -0.052, 0);
    b.castShadow = b.receiveShadow = true;
    p.scene.add(b);
  }
  for (const z of [-2.3, 2.3]) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 8, 6, 18), besi);
    b.rotation.z = Math.PI / 2;
    b.position.set(0, -0.16, z);
    p.scene.add(b);
  }
  const patty = new THREE.Group();
  patty.add(buatPatty());
  patty.rotation.y = 1.25;
  p.scene.add(patty);
  const la = [
    { x: -1.15, z: -1.25, l: 2.6, h: 2.5, b: 1.3 }, { x: 0.95, z: -1.45, l: 2.9, h: 2.9, b: 4.1 }, { x: 0, z: -2, l: 5, h: 2.3, b: 7.7 },
    { x: -1.75, z: 0.1, l: 1.8, h: 1.9, b: 2.9 }, { x: 1.75, z: 0.2, l: 1.8, h: 2, b: 5.3 }, { x: 0, z: -3, l: 7, h: 2.8, b: 9.1 },
    { x: -1.1, z: 1.25, l: 1.5, h: 0.95, b: 11.3 }, { x: 1.15, z: 1.3, l: 1.6, h: 0.85, b: 13.7 },
  ].map((k) => {
    const m = api(k.l, k.h, k.b, k.z > 1 ? 0.75 : 1);
    m.position.set(k.x, -0.45 + k.h / 2, k.z);
    p.scene.add(m);
    return m;
  });
  const pc = percik(120, 8, { x: 2.6, z: [-3, 1.6], tinggi: 4.6, r: [0.006, 0.02] });
  pc.position.y = -0.4;
  p.scene.add(pc);
  const l1 = new THREE.PointLight("#ff6a1c", 5, 9, 1.8);
  l1.position.set(-0.8, 0.35, -1.7);
  const l2 = new THREE.PointLight("#ff8a30", 6, 7, 1.8);
  l2.position.set(1.7, 0.2, 1);
  p.scene.add(l1, l2);
  p.lampu.position.set(-2.6, 5, 3.4);
  p.lampu.intensity = 2.1;
  const jatuh = Easing.bezier(0.5, 0, 0.9, 0.55);
  return {
    ...p,
    bloom: 0.13,
    set: (t) => {
      const e = jatuh(jepit(t / MENDARAT));
      const s = Math.max(0, t - MENDARAT);
      patty.position.y = t < MENDARAT ? campur(3.1, 0.005, e) : 0.005 + 0.045 * Math.abs(Math.sin(s * 15)) * Math.exp(-s * 9);
      const m = Math.max(0, t - MENTAL);
      patty.position.y += m > 0 ? 7.2 * m - 1.5 * m * m : 0;
      patty.rotation.x = -m * 7.5;
      patty.rotation.z = (1 - e) * 0.24;
      const nyala = 0.6 * halus(0, 0.1, m) * Math.exp(-m * 2.5) + 0.5 + 0.85 * halus(0, 0.12, s) * Math.exp(-s * 1.1) + 0.28 * halus(0, 0.4, s);
      la.forEach((m, i) => m.userData.set(t, nyala * (0.9 + 0.12 * Math.sin(t * 7 + i * 2))));
      pc.userData.set(t * 1.5);
      const kd = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 9.1);
      l1.intensity = 5.5 * nyala * kd;
      l2.intensity = 3.6 * nyala * (1.7 - kd);
      const r = 7.6 - t * 0.45;
      const a = -0.22 + t * 0.12;
      p.kamera.position.set(Math.sin(a) * r, 2.5, Math.cos(a) * r);
      p.kamera.lookAt(0, 0.55 + 1.6 * halus(0.02, 0.6, m), 0);
      return { fokus: r - 0.75, bukaan: 0.06 };
    },
  };
};

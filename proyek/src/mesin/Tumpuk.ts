import * as THREE from "three";
import { acak, jepit } from "./Alat";

// Menumpuk benda pipih (keripik, daun, koin) satu per satu di atas peta ketinggian, jadi tidak ada yang saling menembus.
// geo = beberapa bentuk benda yang rebah di bidang xy, buat(i) = mesh untuk geo[i % geo.length].
export const tumpuk = (geo: THREE.BufferGeometry[], buat: (i: number) => THREE.Mesh, n: number, benih: number, o: { jari: number; sebar: (q: () => number, i: number) => [number, number]; dasar: (x: number, z: number) => number; miring: number; luas: number; coba?: number }) => {
  const q = acak(benih);
  const G = 150;
  const sel = (o.luas * 2) / G;
  const peta = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) peta[j * G + i] = o.dasar((i + 0.5) * sel - o.luas, (j + 0.5) * sel - o.luas);
  const hasil: THREE.Mesh[] = [];
  const v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 0, 1);
  for (let c = 0; c < n; c++) {
    let baik: { y: number; x: number; z: number; quat: THREE.Quaternion; id: number; nilai: number } | null = null;
    for (let k = 0; k < (o.coba ?? 5); k++) {
      const [x, z] = o.sebar(q, c);
      const id = Math.floor(q() * 1000);
      const ambil = (dx: number, dz: number) => {
        const i = Math.floor((x + dx + o.luas) / sel);
        const j = Math.floor((z + dz + o.luas) / sel);
        return i < 0 || j < 0 || i >= G || j >= G ? 0 : peta[j * G + i];
      };
      const d = o.jari * 0.6;
      const nor = new THREE.Vector3(ambil(-d, 0) - ambil(d, 0), 2 * d, ambil(0, -d) - ambil(0, d)).normalize();
      nor.x = jepit(nor.x, -0.5, 0.5) + (q() - 0.5) * o.miring;
      nor.z = jepit(nor.z, -0.5, 0.5) + (q() - 0.5) * o.miring;
      nor.normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, nor).multiply(new THREE.Quaternion().setFromAxisAngle(up, q() * 6.28));
      if (q() > 0.5) quat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI));
      const p = geo[id % geo.length].attributes.position;
      const ys: number[] = [];
      let rongga = 0;
      let hit = 0;
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i).multiplyScalar(o.jari).applyQuaternion(quat);
        const a = ambil(v.x, v.z);
        ys.push(a - v.y);
        rongga += a - v.y;
        hit++;
      }
      ys.sort((m, n) => m - n);
      const y = ys[Math.floor(ys.length * 0.975)];
      const nilai = y + (y - rongga / hit) * 1.6;
      if (!baik || nilai < baik.nilai) baik = { y, x, z, quat, id, nilai };
    }
    const b = baik!;
    const m = buat(b.id);
    m.scale.setScalar(o.jari);
    m.quaternion.copy(b.quat);
    m.position.set(b.x, b.y + 0.004, b.z);
    const p = geo[b.id % geo.length].attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).multiplyScalar(o.jari).applyQuaternion(b.quat).add(m.position);
      const i0 = Math.floor((v.x + o.luas) / sel);
      const j0 = Math.floor((v.z + o.luas) / sel);
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const [ii, jj] = [i0 + di, j0 + dj];
          if (ii >= 0 && jj >= 0 && ii < G && jj < G) peta[jj * G + ii] = Math.max(peta[jj * G + ii], v.y);
        }
    }
    hasil.push(m);
  }
  return hasil;
};

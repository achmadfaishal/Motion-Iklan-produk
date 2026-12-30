import { staticFile } from "remotion";
import * as THREE from "three";
import { campur, halus, jepit } from "./Alat";

// Kemasan plastik 3D dari satu foto. Siapkan bahannya dengan scripts/kemasan.py, lalu:
//   const { tex, tepi } = await muatKemasan("kemasan"); const b = new Bungkus(tex, tepi);
//   b.set(buka 0..1, sobek 0..2)
export type Tepi = { rasio: number; kiri: number[]; kanan: number[] };
export const muatKemasan = async (folder: string) => {
  const l = new THREE.TextureLoader();
  const [bungkus, kerut, tepi] = await Promise.all([l.loadAsync(staticFile(`${folder}/bungkus.jpg`)), l.loadAsync(staticFile(`${folder}/kerut.jpg`)), fetch(staticFile(`${folder}/tepi.json`)).then((r) => r.json() as Promise<Tepi>)]);
  bungkus.colorSpace = THREE.SRGBColorSpace;
  for (const t of [bungkus, kerut]) {
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return { tex: { bungkus, kerut }, tepi };
};

// ---------- bungkus: foto asli dijadikan kulit bantal plastik, bisa disobek dari atas ----------
const BX = 96;
const BY = 150;
const SOBEK = 0.088;
const tepiDi = (arr: number[], v: number) => {
  const f = jepit(v) * (arr.length - 1);
  const i = Math.min(arr.length - 2, Math.floor(f));
  return campur(arr[i], arr[i + 1], f - i);
};
const gerigi = (u: number) => 0.0045 * Math.sin(u * 91) + 0.006 * Math.sin(u * 37 + 1) + 0.003 * Math.sin(u * 211) + 0.01 * Math.sin(u * 7 + 2);

export class Bungkus {
  g = new THREE.Group();
  private depan: THREE.BufferGeometry;
  private belakang: THREE.BufferGeometry;
  private strip: THREE.BufferGeometry[] = [];
  private stripG = new THREE.Group();
  private u = { sobek: { value: 0 } };
  private kunci = "";
  constructor(tex: { bungkus: THREE.Texture; kerut: THREE.Texture }, private tepi: Tepi, punggungWarna = "#4a2110") {
    this.depan = this.kisi(BY, 0, 1, 1);
    this.belakang = this.kisi(BY, 0, 1, -1);
    const kulit = new THREE.MeshPhysicalMaterial({ map: tex.bungkus, emissiveMap: tex.bungkus, emissive: "#ffffff", emissiveIntensity: 0.3, bumpMap: tex.kerut, bumpScale: 2, roughness: 0.42, metalness: 0, clearcoat: 0.32, clearcoatRoughness: 0.24, envMapIntensity: 0.6 });
    const punggung = new THREE.MeshPhysicalMaterial({ color: punggungWarna, bumpMap: tex.kerut, bumpScale: 2.2, roughness: 0.36, metalness: 0.1, clearcoat: 0.55, clearcoatRoughness: 0.22 });
    const perak = new THREE.MeshStandardMaterial({ color: "#e6e0d6", bumpMap: tex.kerut, bumpScale: 4, roughness: 0.38, metalness: 0.55, emissive: "#8f867a", emissiveIntensity: 0.22, side: THREE.BackSide });
    const badan = [kulit, punggung, perak].map((m) => this.potong(m.clone(), 1));
    const atas = [kulit, punggung, perak].map((m) => this.potong(m.clone(), -1));
    const pasang = (induk: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material) => {
      const x = new THREE.Mesh(geo, m);
      x.castShadow = m.side !== THREE.BackSide;
      x.receiveShadow = true;
      x.frustumCulled = false;
      induk.add(x);
    };
    pasang(this.g, this.depan, badan[0]);
    pasang(this.g, this.belakang, badan[1]);
    pasang(this.g, this.depan, badan[2]);
    pasang(this.g, this.belakang, badan[2]);
    this.strip = [this.kisi(22, 0, 0.125, 1), this.kisi(22, 0, 0.125, -1)];
    pasang(this.stripG, this.strip[0], atas[0]);
    pasang(this.stripG, this.strip[1], atas[1]);
    pasang(this.stripG, this.strip[0], atas[2]);
    pasang(this.stripG, this.strip[1], atas[2]);
    this.g.add(this.stripG);
    this.set(0, 0);
  }
  private potong<T extends THREE.Material>(m: T, sisi: 1 | -1) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uSobek = this.u.sobek;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 koor;varying vec2 vKoor;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKoor=koor;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vKoor;uniform float uSobek;")
        .replace(
          "#include <map_fragment>",
          `float grs=${SOBEK}+.0045*sin(vKoor.x*91.)+.006*sin(vKoor.x*37.+1.)+.003*sin(vKoor.x*211.)+.01*sin(vKoor.x*7.+2.);
           if(uSobek>0.&&(vKoor.y-grs)*float(${sisi})<0.)discard;
           #include <map_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `sobek${sisi}`;
    return m;
  }
  private kisi(ny: number, v0: number, v1: number, sisi: 1 | -1) {
    const g = new THREE.BufferGeometry();
    const N = (BX + 1) * (ny + 1);
    const uv = new Float32Array(N * 2);
    const ko = new Float32Array(N * 2);
    const idx: number[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= BX; i++) {
        const n = j * (BX + 1) + i;
        const u = i / BX;
        const v = campur(v0, v1, j / ny);
        ko.set([u, v], n * 2);
        uv.set([campur(tepiDi(this.tepi.kiri, v), tepiDi(this.tepi.kanan, v), u), 1 - v], n * 2);
        if (i < BX && j < ny) {
          const [a, b, c, d] = [n, n + 1, n + BX + 1, n + BX + 2];
          if (sisi > 0) idx.push(a, c, d, a, d, b);
          else idx.push(a, d, c, a, b, d);
        }
      }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("koor", new THREE.BufferAttribute(ko, 2));
    g.setIndex(idx);
    g.userData.sisi = sisi;
    return g;
  }
  private titik(u: number, v: number, sisi: number, buka: number, o: THREE.Vector3) {
    const imx = campur(tepiDi(this.tepi.kiri, v), tepiDi(this.tepi.kanan, v), u);
    const segel = halus(0.052, 0.3, v) * halus(0.052, 0.3, 1 - v);
    const c = 2 * u - 1;
    const kubah = Math.pow(Math.max(0, 1 - c * c), 0.62);
    let z = 0.3 * Math.pow(segel, 0.72) * kubah + 0.004;
    // Kerutan vertikal dekat jahitan atas dan bawah, lalu lekuk besar yang tidak rata.
    const dekat = halus(0.05, 0.085, Math.min(v, 1 - v)) * (1 - halus(0.1, 0.24, Math.min(v, 1 - v)));
    z += dekat * 0.013 * (Math.sin(u * 47 + v * 9) + 0.6 * Math.sin(u * 83 + 2)) * Math.min(1, kubah * 1.6);
    z += segel * kubah * (0.014 * Math.sin(u * 7 + v * 5 + sisi) + 0.01 * Math.sin(u * 13 - v * 11) + 0.007 * Math.sin(v * 23 + u * 4));
    if (buka > 0) {
      const at = (1 - halus(0.02, 0.46, v)) * buka;
      z += at * (sisi > 0 ? 0.33 : 0.24) * Math.pow(Math.max(0, 1 - c * c), 0.75) + at * 0.018 * Math.sin(u * 19 + sisi * 2);
    }
    const x = (imx - 0.5) * this.tepi.rasio * 2;
    o.set(x * (1 - (buka * 0.1 * (1 - halus(0, 0.45, v)))), (0.5 - v) * 2, z * sisi);
  }
  private isi(g: THREE.BufferGeometry, buka: number, ubah?: (p: THREE.Vector3, u: number, v: number) => void) {
    const p = g.attributes.position as THREE.BufferAttribute;
    const k = g.attributes.koor;
    const o = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [k.getX(i), k.getY(i)];
      this.titik(u, v, g.userData.sisi, buka, o);
      ubah?.(o, u, v);
      p.setXYZ(i, o.x, o.y, o.z);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }
  // buka: mulut terbuka 0-1. sobek: seberapa jauh strip atas sudah lepas (0 utuh, 1 lepas semua, >1 terbang).
  set(buka: number, sobek: number) {
    const kunci = `${buka.toFixed(4)}|${sobek.toFixed(4)}`;
    if (kunci === this.kunci) return;
    this.kunci = kunci;
    this.isi(this.depan, buka);
    this.isi(this.belakang, buka);
    this.u.sobek.value = sobek;
    this.stripG.visible = sobek > 0 && sobek < 1.9;
    if (!this.stripG.visible) return;
    const lepas = Math.max(0, sobek - 1);
    for (const g of this.strip)
      this.isi(g, sobek > 0 ? buka * 0.25 : 0, (p, u, v) => {
        // Sobekan jalan dari kanan ke kiri. Bagian yang sudah lepas melengkung naik ke depan.
        const f = 1 - Math.min(1, sobek);
        const d = Math.max(0, u - f) * 1.5;
        if (d > 0) {
          const x0 = (campur(tepiDi(this.tepi.kiri, v), tepiDi(this.tepi.kanan, v), f) - 0.5) * this.tepi.rasio * 2;
          const l = p.x - x0;
          const s = Math.min(2.1, d * 1.9);
          const R = l / Math.max(0.001, s);
          p.x = x0 + R * Math.sin(s) * 0.96;
          const naik = R * (1 - Math.cos(s));
          p.y += naik * 0.72;
          p.z += naik * 0.62;
        }
        p.x -= lepas * 1.6;
        p.y += lepas * 1.9 - lepas * lepas * 0.6;
        p.z += lepas * 1.4;
      });
  }
}

export const garisSobek = (u: number) => SOBEK + gerigi(u);

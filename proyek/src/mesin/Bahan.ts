import { staticFile } from "remotion";
import * as THREE from "three";
import { campur, halus } from "./Alat";

// Bahan PBR (triplanar, jadi tidak butuh UV) dan pembuat bentuk dari rumus.
// ---------- derau untuk bentuk ----------
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const derau = (x: number, y: number, z: number) => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (a: number) => a * a * (3 - 2 * a);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const g = (a: number, b: number, c: number) => hash(i + a, j + b, k + c);
  return campur(
    campur(campur(g(0, 0, 0), g(1, 0, 0), u), campur(g(0, 1, 0), g(1, 1, 0), u), v),
    campur(campur(g(0, 0, 1), g(1, 0, 1), u), campur(g(0, 1, 1), g(1, 1, 1), u), v),
    w,
  );
};
export const fbm = (x: number, y: number, z: number, n = 4) => {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < n; i++) {
    s += a * derau(x, y, z);
    [x, y, z, a] = [x * 2.03 + 7.1, y * 2.03 + 3.7, z * 2.03 + 1.3, a * 0.5];
  }
  return s;
};
// Butiran: 1 di pusat gumpalan, 0 di celahnya.
export const butiran = (x: number, y: number, z: number) => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let [d1, d2] = [9, 9];
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (let c = -1; c <= 1; c++) {
        const [p, q, r] = [i + a, j + b, k + c];
        const d = Math.hypot(p + hash(p, q, r) - x, q + hash(p + 19, q, r) - y, r + hash(p, q + 37, r) - z);
        if (d < d1) [d1, d2] = [d, d1];
        else if (d < d2) d2 = d;
      }
  return halus(0, 0.42, d2 - d1);
};

// ---------- tekstur PBR ----------
type Peta = { a: THREE.Texture; n: THREE.Texture; o: THREE.Texture };
const PETA: Record<string, Peta> = {};
export const muatPeta = async (nama: string[], folder = "tekstur") => {
  const l = new THREE.TextureLoader();
  await Promise.all(
    nama.map(async (n) => {
      const [a, m, o] = await Promise.all([`${n}_a.jpg`, `${n}_n.png`, `${n}_o.jpg`].map((f) => l.loadAsync(staticFile(`${folder}/${f}`))));
      for (const t of [a, m, o]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
      }
      PETA[n] = { a, n: m, o };
    }),
  );
};

// ---------- bahan: warna besar dihitung dari posisi benda, detailnya dari tekstur PBR (triplanar) ----------
export const w3 = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(5)},${c.g.toFixed(5)},${c.b.toFixed(5)})`;
};
const DERAU = `
varying vec3 vP;varying vec3 vN0;uniform mat3 normalMatrix;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*dr(p);p=p*2.03+vec3(7.1,3.7,1.3);a*=.5;}return s;}
float sel(vec3 x){vec3 i=floor(x),f=fract(x);float d=1.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c);vec3 r=g+vec3(hs(i+g),hs(i+g+19.),hs(i+g+37.))-f;d=min(d,dot(r,r));}return sqrt(d);}
struct Pbr{vec3 a;vec3 n;vec3 o;};
Pbr tri(sampler2D ta,sampler2D tn,sampler2D to,vec3 p,vec3 nn){vec3 b=pow(abs(nn),vec3(5.));b/=b.x+b.y+b.z;Pbr r;
 r.a=2.*(texture2D(ta,p.zy).rgb*b.x+texture2D(ta,p.xz).rgb*b.y+texture2D(ta,p.xy).rgb*b.z);
 r.o=texture2D(to,p.zy).rgb*b.x+texture2D(to,p.xz).rgb*b.y+texture2D(to,p.xy).rgb*b.z;
 vec2 x=texture2D(tn,p.zy).xy*2.-1.,y=texture2D(tn,p.xz).xy*2.-1.,z=texture2D(tn,p.xy).xy*2.-1.;
 r.n=vec3(0.,x.y,x.x)*b.x+vec3(y.x,0.,y.y)*b.y+vec3(z.x,z.y,0.)*b.z;return r;}
`;
type PakaiPeta = { nama: string; skala: number; warna?: number; relief?: number; kasar?: number; celah?: number };
type Bahan = THREE.MeshPhysicalMaterialParameters & { kode: string; tembus?: number; kunci: string; peta?: PakaiPeta[]; akhir?: string; seragam?: Record<string, THREE.IUniform> };
// kode mengisi w (warna), h (tonjolan), ks (kasar), ny (nyala), b0/b1 (seberapa kuat peta pertama dan kedua).
export const bahan = ({ kode, tembus = 0, kunci, peta = [], akhir = "", seragam = {}, ...p }: Bahan) => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.5, ...p });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, seragam);
    peta.forEach((q, i) => {
      s.uniforms[`a${i}`] = { value: PETA[q.nama].a };
      s.uniforms[`n${i}`] = { value: PETA[q.nama].n };
      s.uniforms[`o${i}`] = { value: PETA[q.nama].o };
    });
    const deklarasi = peta.map((_, i) => `uniform sampler2D a${i},n${i},o${i};`).join("");
    const f = (x = 1) => x.toFixed(3);
    const ambil = peta
      .map((q, i) => `if(b${i}>.003){Pbr q=tri(a${i},n${i},o${i},p*${f(q.skala)}+${f(i * 0.37)},nn);w*=mix(vec3(1.),q.a,${f(q.warna)}*b${i});ks+=(q.o.g-.45)*${f(q.kasar)}*b${i};aoP*=mix(1.,q.o.r,${f(q.celah)}*b${i});nP+=q.n*${f(q.relief)}*b${i};}`)
      .join("\n");
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;varying vec3 vN0;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position;vN0=normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${DERAU}${deklarasi}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\nvec3 p=vP,nn=normalize(vN0),nP=vec3(0.);vec3 w=diffuseColor.rgb;float h=0.,ks=roughness,aoP=1.,b0=1.,b1=0.;vec3 ny=vec3(0.);{${kode}}\n${ambil}\ndiffuseColor.rgb=w*mix(1.,aoP,.75);`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(ks,.05,1.);")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {normal=normalize(normalize(normalMatrix*normalize(nn+nP))*faceDirection);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;
        vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-g);}`,
      )
      .replace("#include <clearcoat_normal_fragment_begin>", "#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.55));\n#endif")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=w*${tembus.toFixed(3)}*aoP+ny;`)
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=aoP;reflectedLight.indirectSpecular*=aoP*aoP;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=aoP;\n#endif")
      .replace("#include <opaque_fragment>", `${akhir}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `bahan-${kunci}`;
  return m;
};

// ---------- pembuat permukaan ----------
type Titik = (u: number, v: number, o: THREE.Vector3) => void;
export const kisi = (nu: number, nv: number, f: Titik, sambung = true) => {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  const idx: number[] = [];
  const o = new THREE.Vector3();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      f(sambung ? (i % nu) / nu : i / nu, j / nv, o);
      pos.set([o.x, o.y, o.z], (j * (nu + 1) + i) * 3);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (sambung) {
    // Jahitan u=0 dan u=1 memakai normal yang sama.
    const n = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const [a, b] = [j * (nu + 1), j * (nu + 1) + nu];
      const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z);
      n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
};
// Profil (jari-jari, tinggi) diputar. tonjol = seberapa jauh permukaan didorong sepanjang arah luarnya.
export const putar = (profil: [number, number][], nu: number, nv: number, tonjol?: (p: THREE.Vector3, a: number, naik: number) => number, ubah?: (p: THREE.Vector3, a: number) => void) => {
  const c = new THREE.CatmullRomCurve3(profil.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "catmullrom", 0.35);
  const t = c.getSpacedPoints(nv);
  return kisi(nu, nv, (u, v, o) => {
    const i = Math.round(v * nv);
    const [q, q0, q1] = [t[i], t[Math.max(0, i - 1)], t[Math.min(nv, i + 1)]];
    const a = u * Math.PI * 2;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const r = Math.max(0, q.x);
    o.set(ca * r, q.y, sa * r);
    if (tonjol) {
      let [nr, ny] = [-(q1.y - q0.y), q1.x - q0.x];
      const l = Math.hypot(nr, ny) || 1;
      [nr, ny] = [nr / l, ny / l];
      const d = tonjol(o, a, ny) * Math.min(1, r / 0.05 + 0.3);
      o.set(ca * Math.max(0, r + nr * d), q.y + ny * d, sa * Math.max(0, r + nr * d));
    }
    ubah?.(o, a);
  });
};
export const jala = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const x = new THREE.Mesh(g, m);
  x.castShadow = x.receiveShadow = true;
  return x;
};

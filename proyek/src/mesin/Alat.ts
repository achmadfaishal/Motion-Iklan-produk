// Mesin bersama: angka, huruf 3D, panggung, dan juru kamera (fokus lensa, blur gerak, bayangan lembut).
import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { TexturePass } from "three/examples/jsm/postprocessing/TexturePass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import huruf from "../huruf.json";

// ---------- angka ----------
export const jepit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const campur = (a: number, b: number, p: number) => a + (b - a) * p;
export const halus = (a: number, b: number, x: number) => {
  const p = jepit((x - a) / (b - a));
  return p * p * (3 - 2 * p);
};
export const acak = (benih: number) => {
  let s = benih >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---------- huruf 3D ----------
const FONT = new Font(huruf as unknown as ConstructorParameters<typeof Font>[0]);
// Satu kata huruf 3D. Tiap huruf punya grup sendiri supaya bisa digerakkan satu-satu.
export const kata3D = (teks: string, ukuran: number, depan: string, samping: string, nyala = 0) => {
  const g = new THREE.Group();
  const data = FONT.data as unknown as { glyphs: Record<string, { ha: number }>; resolution: number };
  const m = [
    new THREE.MeshPhysicalMaterial({ color: depan, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.25, emissive: depan, emissiveIntensity: nyala }),
    new THREE.MeshPhysicalMaterial({ color: samping, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 }),
  ];
  let x = 0;
  const huruf: { g: THREE.Group; x: number }[] = [];
  for (const c of teks) {
    const maju = ((data.glyphs[c]?.ha ?? 500) / data.resolution) * ukuran;
    const geo = new TextGeometry(c, { font: FONT, size: ukuran, depth: ukuran * 0.16, curveSegments: 10, bevelEnabled: true, bevelThickness: ukuran * 0.014, bevelSize: ukuran * 0.009, bevelSegments: 3 });
    geo.translate(-maju / 2, 0, -ukuran * 0.08);
    const h = new THREE.Group();
    const msh = new THREE.Mesh(geo, m);
    msh.castShadow = msh.receiveShadow = true;
    h.add(msh);
    h.position.x = x + maju / 2;
    huruf.push({ g: h, x: x + maju / 2 });
    g.add(h);
    x += maju + ukuran * 0.012;
  }
  return { g, huruf, lebar: x - ukuran * 0.012, tinggi: ukuran * 0.72 };
};
// ---------- adegan ----------
export type Lensa = { fokus: number; bukaan: number };
export type Adegan = { scene: THREE.Scene; kamera: THREE.PerspectiveCamera; lampu: THREE.DirectionalLight; set: (t: number) => Lensa; bloom?: number };

const latarMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, pusat: { value: new THREE.Vector2(0.5, 0.5) }, jari: { value: 0.6 }, res: { value: new THREE.Vector2(1080, 1920) } },
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform vec3 a,b,c;uniform vec2 pusat,res;uniform float jari;
      void main(){vec2 p=(gl_FragCoord.xy/res-pusat)*vec2(res.x/res.y,1.);float r=length(p)/jari;
      vec3 w=mix(a,b,smoothstep(0.,.62,r));w=mix(w,c,smoothstep(.45,1.35,r));gl_FragColor=vec4(w,1.);}`,
  });

export const buatPanggung = (env: THREE.Texture, w: { tengah: string; antara: string; tepi: string; pusat?: [number, number]; jari?: number; terang?: number }) => {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = w.terang ?? 0.8;
  const m = latarMat();
  m.uniforms.a.value.set(w.tengah);
  m.uniforms.b.value.set(w.antara);
  m.uniforms.c.value.set(w.tepi);
  if (w.pusat) m.uniforms.pusat.value.set(...w.pusat);
  m.uniforms.jari.value = w.jari ?? 0.6;
  const latar = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), m);
  latar.renderOrder = -100;
  latar.frustumCulled = false;
  scene.add(latar);
  const kamera = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 100);
  const lampu = new THREE.DirectionalLight("#fff4e2", 2.1);
  lampu.position.set(-3.5, 5, 5);
  lampu.castShadow = true;
  lampu.shadow.mapSize.set(2048, 2048);
  lampu.shadow.bias = -0.0006;
  lampu.shadow.normalBias = 0.012;
  const k = lampu.shadow.camera;
  k.left = k.bottom = -4.2;
  k.right = k.top = 4.2;
  k.near = 0.5;
  k.far = 22;
  scene.add(lampu, lampu.target);
  return { scene, kamera, lampu };
};

// Lampu studio hangat: dua softbox tinggi putih, satu panel emas di belakang.
export const buatEnv = (r: THREE.WebGLRenderer) => {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#1d0f08");
  const panel = (x: number, y: number, z: number, w: number, h: number, warna: string, kuat: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(kuat), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(-5, 1.5, 1.2, 1.2, 7, "#fff4e4", 6);
  panel(5, 0.8, 0.6, 1.0, 7, "#ffd9a0", 6);
  panel(0, 6, 0.5, 7, 2.2, "#fff0da", 3.2);
  panel(0, 1, 7, 5, 5, "#fff0dc", 0.8);
  panel(3, 1, -5, 4, 5, "#ff9a2e", 3);
  panel(0, -5, 0, 8, 5, "#5a2a10", 1.4);
  const p = new THREE.PMREMGenerator(r);
  const t = p.fromScene(s, 0.012).texture;
  p.dispose();
  return t;
};

// ---------- juru kamera: banyak sampel per frame = fokus lensa, blur gerak, tepi halus, bayangan lembut ----------
export class Juru {
  r: THREE.WebGLRenderer;
  env: THREE.Texture;
  private satu: THREE.WebGLRenderTarget;
  private jumlah: THREE.WebGLRenderTarget;
  private tambah: FullScreenQuad;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private akhir: ShaderPass;
  constructor(canvas: HTMLCanvasElement, public W: number, public H: number, hangat = 1) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.toneMappingExposure = 1;
    this.env = buatEnv(this.r);
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.satu = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true });
    this.jumlah = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false });
    this.tambah = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { map: { value: this.satu.texture }, k: { value: 1 } },
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "uniform sampler2D map;uniform float k;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(24.))*k,k);}",
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
        depthTest: false, depthWrite: false, transparent: true,
      }),
    );
    this.composer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(W, H, o));
    this.composer.addPass(new TexturePass(this.jumlah.texture));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.1, 0.55, 1.15);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.akhir = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, benih: { value: 0 }, hangat: { value: hangat } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D tDiffuse;uniform float benih,hangat;varying vec2 v;
        float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031+benih);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));float g=1.-smoothstep(.05,.62,l);c.g*=1.-.17*g*hangat;c.b*=1.-.05*g*hangat;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.06);vec2 q=v-.5;c*=1.-smoothstep(.35,.85,length(q*vec2(.9,1.)))*.45;
        c+=(h(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c,1.);}`,
    });
    this.composer.addPass(this.akhir);
  }
  gambar(a: Adegan, t: number, n: number, fps: number, frame: number) {
    const { r, W, H } = this;
    const asal = a.lampu.position.clone();
    const auto = r.autoClear;
    r.setRenderTarget(this.jumlah);
    r.setClearColor(0, 0);
    r.clear();
    const mat = this.tambah.material as THREE.ShaderMaterial;
    mat.uniforms.k.value = 1 / n;
    const emas = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const { fokus, bukaan } = a.set(t + ((i + 0.5) / n - 0.5) * (0.5 / fps));
      const c = a.kamera;
      c.updateMatrixWorld(true);
      c.updateProjectionMatrix();
      // Urutan titik lensa diacak supaya tidak searah dengan urutan waktu.
      const j = (i * 7) % n;
      const rad = Math.sqrt((j + 0.5) / n);
      const dx = Math.cos(j * emas) * rad * bukaan;
      const dy = Math.sin(j * emas) * rad * bukaan;
      const e = c.projectionMatrix.elements;
      const geser = new THREE.Vector3(dx, dy, 0).applyQuaternion(c.quaternion);
      c.position.add(geser);
      c.updateMatrixWorld(true);
      e[8] += (-e[0] * dx) / fokus + ((((i * 0.7548776662) % 1) - 0.5) * 2) / W;
      e[9] += (-e[5] * dy) / fokus + ((((i * 0.5698402910) % 1) - 0.5) * 2) / H;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      const l = Math.sqrt((((i * 5) % n) + 0.5) / n) * 0.55;
      a.lampu.position.set(asal.x + Math.cos(i * emas) * l, asal.y + Math.sin(i * emas) * l, asal.z);
      r.setRenderTarget(this.satu);
      r.autoClear = true;
      r.render(a.scene, c);
      r.setRenderTarget(this.jumlah);
      r.autoClear = false;
      this.tambah.render(r);
      c.position.sub(geser);
    }
    a.lampu.position.copy(asal);
    r.autoClear = auto;
    r.setRenderTarget(null);
    this.bloom.strength = a.bloom ?? 0.08;
    this.akhir.uniforms.benih.value = (frame % 97) / 97;
    this.composer.render();
  }
}

// ---------- butiran: remah, bumbu, percikan ----------
export class Butir {
  mesh: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  constructor(n: number, benih: number, jenis: "bumbu" | "lada" = "bumbu", warna?: string[]) {
    const g = new THREE.IcosahedronGeometry(1, jenis === "lada" ? 4 : 1);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = jenis === "lada" ? 1 - 0.13 * Math.abs(Math.sin(v.x * 7 + Math.sin(v.y * 6) * 1.4) * Math.sin(v.z * 7 + v.y * 5)) : 1 + 0.32 * Math.sin(v.x * 4 + v.y * 5) * Math.cos(v.z * 4.4);
      p.setXYZ(i, v.x * k, v.y * k * (jenis === "lada" ? 1 : 0.72), v.z * k);
    }
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: jenis === "lada" ? 0.62 : 0.8, flatShading: jenis !== "lada" }), n);
    const q = acak(benih);
    const w = warna ?? (jenis === "lada" ? ["#2a1710", "#1c0f0a", "#3a2114"] : ["#c9581a", "#a83a0e", "#e0912c", "#7c2408", "#3a1a0c", "#f0b64a"]);
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, new THREE.Color(w[Math.floor(q() * w.length)]));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  taruh(i: number, x: number, y: number, z: number, s: number, putar = 0) {
    this.o.position.set(x, y, z);
    this.o.rotation.set(putar + i, putar * 0.7 + i * 2, i * 3);
    this.o.scale.setScalar(s);
    this.o.updateMatrix();
    this.mesh.setMatrixAt(i, this.o.matrix);
  }
  // Serpihan memanjang searah lemparannya.
  lesat(i: number, a: THREE.Vector3, jarak: number, lebar: number, panjang: number, sy = 1) {
    this.o.position.set(a.x * jarak, a.y * jarak * sy, a.z * jarak);
    this.o.quaternion.setFromUnitVectors(this.o.up, new THREE.Vector3(a.x, a.y * sy, a.z).normalize());
    this.o.scale.set(lebar, panjang, lebar);
    this.o.updateMatrix();
    this.mesh.setMatrixAt(i, this.o.matrix);
  }
  selesai() {
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

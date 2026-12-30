import * as THREE from "three";
import { acak, campur, halus, jepit } from "../mesin/Alat";
import { bahan, butiran, fbm, jala, kisi, putar, w3 } from "../mesin/Bahan";

// Burger 3D dari nol. Satu satuan = jari-jari roti. Tiap lapisan dibuat dengan alasnya di y = 0.

// ---------- roti ----------
const REMAH = `vec3 rm=mix(${w3("#fbe9c2")},${w3("#ecc584")},smoothstep(.3,.75,fb(p*4.)));`;
const kulitRoti = (atas: boolean) =>
  bahan({
    kunci: atas ? "rotiatas" : "rotibawah", roughness: 0.4, clearcoat: atas ? 0.85 : 0.12, clearcoatRoughness: 0.16, envMapIntensity: 0.9, tembus: 0.03,
    peta: [{ nama: "kulit", skala: atas ? 1.1 : 2.1, relief: atas ? 0.16 : 0.75, warna: atas ? 0.4 : 0.6, kasar: 0.35, celah: atas ? 0.12 : 0.45 }, { nama: "remah", skala: 1.25, relief: 0.95, warna: 0.8, kasar: 0.3 }],
    kode: atas
      ? `float f1=fb(p*2.1+2.),f2=fb(vec3(atan(p.z,p.x)*7.,p.y*5.,1.));${REMAH}
         float ti=p.y+(f1-.47)*.2+(f2-.47)*.07;
         vec3 kl=mix(${w3("#ecc98f")},${w3("#d8964a")},smoothstep(.0,.13,ti));kl=mix(kl,${w3("#a84c14")},smoothstep(.1,.3,ti));kl=mix(kl,${w3("#5c1c07")},smoothstep(.26,.62,ti));
         float potong=smoothstep(.55,.8,-nn.y)*step(p.y,.05);float pinggir=smoothstep(.1,-.02,p.y)*(1.-potong);
         w=mix(kl,rm,max(potong,pinggir*.55));b1=max(potong,pinggir*.8);b0=1.-b1;ny=w*.09*b1;ks=mix(mix(.52,.26,smoothstep(.08,.34,ti)),.9,b1);`
      : `float f1=fb(p*3.1+2.);${REMAH}float atas=smoothstep(.6,.85,nn.y);
         vec3 kl=mix(${w3("#eab469")},${w3("#c67f33")},smoothstep(.3,.66,f1));kl=mix(kl,${w3("#f2d29a")},smoothstep(.27,.43,p.y)*.75);kl=mix(kl,${w3("#a35a1d")},smoothstep(.12,.0,p.y)*.7);
         float r=length(p.xz);rm=mix(rm,${w3("#b9742f")},smoothstep(.86,.99,r)*.6);
         w=mix(kl,rm,atas);b1=mix(.45,1.,atas);b0=1.-atas;ny=w*.07*atas;ks=mix(.72,.92,atas);`,
  });
const R_ATAS = 1.05;
const T_ATAS = 0.68;
const kubah = (r: number) => T_ATAS * Math.pow(Math.max(0, 1 - Math.pow(r / R_ATAS, 2.5)), 0.53);
// Benjol besar, keriput tegak di pinggir, dan beberapa lekuk dalam.
const LEKUK = [0.9, 2.35, 3.7, 5.2, 5.75];
const benjol = (x: number, y: number, z: number) => {
  const a = Math.atan2(z, x);
  const pita = halus(0.62, 0.12, y) * halus(-0.05, 0.06, y);
  const kr = 1 - Math.abs(fbm(Math.cos(a) * 9 + 3, y * 2.2, Math.sin(a) * 9, 3) - 0.44) * 5;
  let l = 0;
  LEKUK.forEach((k, i) => {
    const d = Math.atan2(Math.sin(a - k - 0.12 * Math.sin(y * 7 + i)), Math.cos(a - k - 0.12 * Math.sin(y * 7 + i)));
    l += Math.exp(-(d * d) / 0.0022) * (0.5 + 0.5 * ((i * 0.618) % 1));
  });
  return 0.055 * (fbm(x * 1.3 + 5, y * 1.3, z * 1.3, 3) - 0.44) + pita * (0.012 * jepit(kr) - 0.03 * l);
};
const wijenGeo = () => {
  const s = new THREE.SphereGeometry(1, 18, 12);
  const q = s.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i);
    const k = 1 - 0.5 * halus(-0.3, 1, x);
    q.setXYZ(i, x * 1.15, q.getY(i) * 0.5 * k + 0.05 * Math.sin(x * 4), q.getZ(i) * 0.62 * k);
  }
  s.computeVertexNormals();
  return s;
};
const taburWijen = (n: number, benih: number, warna: string[], sudah: [number, number][], ukuran: number) => {
  const m = new THREE.InstancedMesh(wijenGeo(), new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 }), n);
  const a = acak(benih);
  const o = new THREE.Object3D();
  const v = new THREE.Vector3();
  let c = 0;
  for (let k = 0; k < 9000 && c < n; k++) {
    const r = Math.sqrt(a()) * 0.97;
    if (a() < halus(0.6, 1, r) * 0.85) continue;
    const t = a() * 6.283;
    const [x, z] = [Math.cos(t) * r, Math.sin(t) * r];
    if (sudah.some(([i, j]) => Math.hypot(i - x, j - z) < 0.05)) continue;
    sudah.push([x, z]);
    const e = 0.004;
    const dy = (kubah(r + e) - kubah(r - e)) / (2 * e);
    v.set(-dy * Math.cos(t), 1, -dy * Math.sin(t)).normalize();
    o.position.set(x, kubah(r), z).addScaledVector(v, benjol(x, kubah(r), z) + 0.004);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a() * 6.283));
    if (a() > 0.8) o.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0.4).normalize(), 0.5));
    o.scale.setScalar(ukuran * (0.85 + a() * 0.35));
    o.updateMatrix();
    m.setMatrixAt(c, o.matrix);
    m.setColorAt(c, new THREE.Color(warna[Math.floor(a() * warna.length)]));
    c++;
  }
  m.count = c;
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
};
const rotiAtas = () => {
  const g = new THREE.Group();
  const pr: [number, number][] = [[0, T_ATAS]];
  for (let i = 1; i <= 30; i++) {
    const r = R_ATAS * Math.sin((i / 30) * Math.PI * 0.5);
    pr.push([r, kubah(r)]);
  }
  pr.push([R_ATAS + 0.004, -0.03], [R_ATAS - 0.02, -0.062], [R_ATAS - 0.07, -0.074], [0.75, -0.062], [0.35, -0.055], [0, -0.055]);
  g.add(jala(putar(pr, 460, 210, (p, _a, ny) => (p.y > -0.02 ? benjol(p.x, p.y, p.z) : 0) + (p.y < 0.03 ? 0.034 * (fbm(p.x * 9, p.y * 9, p.z * 9, 4) - 0.46) * (ny < -0.5 ? 1.2 : 0.8) : 0)), kulitRoti(true)));
  const sudah: [number, number][] = [];
  g.add(taburWijen(130, 7, ["#f6e3b6", "#efd49a", "#faecc8", "#e6c183"], sudah, 0.027), taburWijen(105, 19, ["#17110e", "#231a15", "#0f0b09", "#33261d"], sudah, 0.026));
  return g;
};
const T_BAWAH = 0.43;
const rotiBawah = () => {
  const T = T_BAWAH;
  const pr: [number, number][] = [[0, T], [0.4, T], [0.8, T], [0.95, T - 0.002], [0.995, T - 0.02], [1.012, T - 0.07], [1.03, 0.24], [1.025, 0.13], [0.985, 0.045], [0.91, 0.01], [0.6, 0], [0.3, 0], [0, 0]];
  return jala(putar(pr, 420, 190, (p, _a, ny) => {
    const sisi = 1 - Math.abs(ny);
    const kasar = fbm(p.x * 8, p.y * 11, p.z * 8, 4) - 0.46;
    const retak = Math.pow(1 - Math.min(1, Math.abs(fbm(p.x * 3 + 4, p.y * 6, p.z * 3, 3) - 0.44) * 9), 2);
    return 0.035 * (fbm(p.x * 1.6 + 9, p.y * 1.6, p.z * 1.6, 3) - 0.44) + kasar * (ny > 0.6 ? 0.02 : 0.017) - sisi * 0.012 * retak;
  }), kulitRoti(false));
};

// ---------- patty: gumpalan daging giling yang benar-benar menonjol ----------
const T_PATTY = 0.4;
export const buatPatty = () => {
  const T = T_PATTY;
  const pr: [number, number][] = [[0, T], [0.4, T], [0.74, T - 0.004], [0.9, T - 0.03], [0.985, T - 0.1], [1.01, T / 2], [0.985, 0.1], [0.9, 0.03], [0.74, 0.004], [0.4, 0], [0, 0]];
  const g = putar(pr, 620, 260, (p, a, ny) => {
    const sisi = 1 - Math.abs(ny) * 0.55;
    const b1 = butiran(p.x * 8.5, p.y * 9.5, p.z * 8.5);
    const b2 = butiran(p.x * 17 + 5, p.y * 17, p.z * 17);
    const besar = 0.03 * Math.sin(a * 3 + 1) + 0.022 * Math.sin(a * 5 + 2) + 0.11 * (fbm(p.x * 2.6, p.y * 3, p.z * 2.6 + 8, 3) - 0.46);
    const retak = Math.pow(1 - Math.min(1, Math.abs(fbm(Math.cos(a) * 2.4, p.y * 1.4 + 3, Math.sin(a) * 2.4, 3) - 0.44) * 11), 2);
    return besar * (1 - Math.abs(ny)) + sisi * (0.06 * b1 + 0.024 * b2 - 0.045) - 0.05 * retak * (1 - Math.abs(ny));
  });
  return jala(g, bahan({
    kunci: "patty", clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 1, tembus: 0.015,
    peta: [{ nama: "daging", skala: 0.85, warna: 0.95, relief: 0.95, kasar: 0.9 }],
    kode: `float a=fb(p*4.),b=fb(p*13.+3.),dt=smoothstep(.1,.17,abs(p.y-.2))*(1.-smoothstep(.84,.97,length(p.xz)));
     w=mix(${w3("#8a5a45")},${w3("#b98a70")},smoothstep(.32,.66,a));w=mix(w,${w3("#a3594c")},smoothstep(.52,.72,b)*.5*(1.-dt));w=mix(w,${w3("#5f3320")},dt*.62);
     float q=p.x*.94+p.z*.34+.03*(fb(p*4.)-.45);float g=abs(fract(q/.34+.5)-.5)*.34;float gr=(1.-smoothstep(.036,.064,g+.02*(b-.45)))*dt;
     w=mix(w,${w3("#0d0402")},gr*.94);h=-.018*gr;ks=mix(.5,.36,dt)-.06*gr;`,
  }));
};

// ---------- lembaran yang melayu di pinggir: keju ----------
const keju = () => {
  const R = 0.93;
  const B = 0.1;
  const panjang = (a: number) => {
    const c = Math.cos(a + 0.35);
    const s = Math.sin(a + 0.35);
    return 1.02 / Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(s), 7), 1 / 7) + 0.035 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9);
  };
  const T = 0.058;
  const g = kisi(560, 150, (u, v, p) => {
    const a = u * 6.283185;
    const L = panjang(a);
    const atas = v < 0.5;
    const f = atas ? v * 2 : (1 - v) * 2;
    const s = L * (1 - Math.pow(1 - f, 1.4));
    const sudut = 1.32 + 0.12 * Math.sin(a * 3);
    let [r, y, nr, ny] = [s, 0, 0, 1];
    if (s > R - 0.04) {
      const w = Math.min(sudut, (s - R + 0.04) / B);
      r = R - 0.04 + B * Math.sin(w);
      y = -B * (1 - Math.cos(w));
      const sisa = Math.max(0, s - R + 0.04 - sudut * B);
      r += sisa * Math.cos(sudut);
      y -= sisa * Math.sin(sudut);
      [nr, ny] = [Math.sin(w), Math.cos(w)];
      r += 0.035 * Math.sin(a * 11 + s * 5) * halus(0, 0.2, sisa);
    }
    y += 0.022 * (fbm(Math.cos(a) * s * 3, 1, Math.sin(a) * s * 3 + 4, 3) - 0.44) * 2;
    const e = jepit((L - s) / 0.045);
    const k = (atas ? 1 : 0) * T * Math.sqrt(1 - (1 - e) * (1 - e)) * (1 + 0.5 * Math.exp(-Math.pow((L - s - 0.05) / 0.05, 2)));
    p.set(Math.cos(a) * (r + nr * k), y + ny * k, Math.sin(a) * (r + nr * k));
  });
  return jala(g, bahan({
    kunci: "keju", roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, tembus: 0.16, envMapIntensity: 0.8, peta: [{ nama: "kulit", skala: 0.4, relief: 0.04, warna: 0, kasar: 0.1, celah: 0 }],
    kode: `float a=fb(p*2.4);w=mix(${w3("#f59a0c")},${w3("#ffb21c")},smoothstep(.3,.65,a));h=.006*a;ks=.32;`,
  }));
};

// ---------- irisan daging asap: pita bergelombang dengan lemak dan daging ----------
const irisan = () => {
  const g = new THREE.Group();
  const m = bahan({
    kunci: "asap", side: THREE.DoubleSide, clearcoat: 0.8, clearcoatRoughness: 0.18, tembus: 0.035,
    peta: [{ nama: "kulit", skala: 0.9, warna: 0.5, relief: 0.55, kasar: 0.7, celah: 0.35 }],
    seragam: {},
    kode: `float x=vS.x,y=vS.y+.09*(fb(vec3(vS.x*5.,vS.y*2.,vS.z))-.45)*2.;float f=fb(vec3(x*16.,y*5.,vS.z)),l=fb(vec3(x*2.5,y*4.5,vS.z+4.));
     float lm=smoothstep(.12,.2,abs(y-.36+.1*(l-.45)))*smoothstep(.07,.13,abs(y-.72+.12*(l-.45)));lm=1.-lm;
     vec3 dg=mix(${w3("#8e2a14")},${w3("#4e1108")},smoothstep(.35,.65,f));vec3 lk=mix(${w3("#d98f5e")},${w3("#b35a2c")},smoothstep(.35,.7,f));
     w=mix(dg,lk,lm*.85);float pg=smoothstep(.12,.0,min(vS.y,1.-vS.y))+smoothstep(.05,.0,min(x,1.-x));w=mix(w,${w3("#2c0a04")},clamp(pg,0.,1.)*.75);h=.012*f+.012*lm;ks=.3+.25*f;`,
  });
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lama(s, r);
    s.vertexShader = s.vertexShader.replace("varying vec3 vP;", "varying vec3 vP;attribute vec3 pita;varying vec3 vS;").replace("vP=position;", "vP=position;vS=pita;");
    s.fragmentShader = s.fragmentShader.replace("varying vec3 vP;", "varying vec3 vP;varying vec3 vS;");
  };
  // [arah, geser samping, tinggi, benih]
  const letak: [number, number, number, number][] = [[0.2, -0.36, 0.02, 1], [-0.24, 0.34, 0.05, 2.7], [0.05, 0.02, 0.15, 4.4]];
  letak.forEach(([arah, samping, naik, b]) => {
    const [NU, NV] = [340, 44];
    const P = 2.36;
    const isi = (u: number, v: number, o: THREE.Vector3, sisi: number) => {
      const x = (u - 0.5) * P;
      const l = v - 0.5;
      const ujung = Math.pow(Math.abs(u - 0.5) * 2, 2.2);
      const lebar = 0.4 * (1 + 0.14 * Math.sin(u * 9 + b) + 0.06 * Math.sin(u * 23 + b * 2)) * (1 - 0.25 * Math.pow(Math.abs(u - 0.5) * 2, 9));
      const A = campur(0.02, 0.05, ujung);
      const gel = Math.sin(u * 17 + b * 2 + l * 1.6) * A + Math.sin(u * 31 + b) * A * 0.4 + Math.abs(l) * 2 * Math.sin(u * 43 + b * 3 + (l > 0 ? 2 : 0)) * 0.028;
      const puntir = 0.3 * ujung * Math.sin(u * 5 + b);
      const y = naik + gel + l * lebar * Math.sin(puntir) + 0.05 * (1 - 4 * l * l) + ujung * 0.045 + sisi * 0.016;
      const z = samping + 0.05 * Math.sin(u * 7 + b) + l * lebar * Math.cos(puntir);
      o.set(x * Math.cos(arah) - z * Math.sin(arah), y, x * Math.sin(arah) + z * Math.cos(arah));
    };
    // Atas dan bawah disambung jadi satu lembar bertebal.
    const geo = kisi(NU, NV * 2, (u, v, o) => (v <= 0.5 ? isi(u, v * 2, o, 1) : isi(u, 2 - v * 2, o, -1)), false);
    const pt = new Float32Array((NU + 1) * (NV * 2 + 1) * 3);
    for (let j = 0; j <= NV * 2; j++) for (let i = 0; i <= NU; i++) pt.set([i / NU, j <= NV ? j / NV : 2 - j / NV, b], (j * (NU + 1) + i) * 3);
    geo.setAttribute("pita", new THREE.BufferAttribute(pt, 3));
    g.add(jala(geo, m));
  });
  return g;
};

// ---------- sayuran ----------
const R_TOMAT = 0.62;
const ruang = (a: number) => Math.abs((((a * 7) / 6.28318 + 0.1 * Math.sin(a * 2 + 1) + 0.5) % 1 + 1) % 1 - 0.5) * 2;
const tomat = () => {
  const g = new THREE.Group();
  const m = bahan({
    kunci: "tomat", clearcoat: 0.95, clearcoatRoughness: 0.08, tembus: 0.08, peta: [{ nama: "kulit", skala: 1.4, warna: 0, relief: 0.07, kasar: 0.1, celah: 0 }],
    kode: `float r=length(p.xz)/${R_TOMAT.toFixed(2)},a=atan(p.z,p.x);float f=fb(p*9.),dt=smoothstep(.55,.85,abs(nn.y));
     float s=abs(fract(a*7./6.28318+.1*sin(a*2.+1.)+.5)-.5)*2.;float rg=smoothstep(.27,.36,r+.05*f)*(1.-smoothstep(.76,.83,r+.05*f));float kt=smoothstep(.24,.42,s*(.35+.75*r))*rg;
     vec3 dg=mix(${w3("#ee6a48")},${w3("#dd3a20")},smoothstep(.2,1.,r)+.5*(f-.45));dg=mix(${w3("#f6b393")},dg,smoothstep(.02,.24,r));
     vec3 gl=mix(${w3("#b81f0b")},${w3("#de7a2c")},smoothstep(.35,.7,f));vec3 q=mix(dg,gl,kt*.9);
     float sr=abs(fract(a*26./6.28318+f*.6)-.5);q=mix(q,${w3("#f49a78")},(1.-smoothstep(.0,.16,sr))*.35*(1.-kt)*smoothstep(.2,.4,r));
     w=mix(mix(${w3("#c41d0e")},${w3("#e4401c")},f),q,dt*(1.-smoothstep(.93,.97,r)));h=.004*f;ks=mix(.16,.26,dt)-.12*kt;`,
  });
  const T = 0.115;
  const R = R_TOMAT;
  const pr: [number, number][] = [[0, T], [R * 0.3, T], [R * 0.6, T], [R * 0.86, T], [R * 0.955, T * 0.96], [R, T * 0.72], [R * 1.006, T * 0.5], [R, T * 0.28], [R * 0.955, T * 0.04], [R * 0.8, 0], [R * 0.45, 0], [0, 0]];
  const letak: [number, number, number, number, number][] = [[-0.45, 0.14, 0, 0.4, 0], [0.45, 0.12, 0.062, 2.1, -0.1], [0.02, -0.56, -0.004, 4, 0]];
  const bijiMat = new THREE.MeshPhysicalMaterial({ color: "#eebf72", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: "#a8541e", emissiveIntensity: 0.16 });
  const q = acak(31);
  const o = new THREE.Object3D();
  letak.forEach(([x, z, y, putaran, miring], i) => {
    const potong = new THREE.Group();
    const biji = new THREE.InstancedMesh(wijenGeo(), bijiMat, 54);
    let c = 0;
    const k = jala(putar(pr, 300, 130, (p, a, ny) => {
      const r = Math.hypot(p.x, p.z) / R;
      const cekung = halus(0.24, 0.42, ruang(a) * (0.35 + 0.75 * r)) * halus(0.27, 0.36, r) * (1 - halus(0.76, 0.83, r));
      return ny > 0.7 ? 0.006 * (fbm(p.x * 14, 0, p.z * 14, 3) - 0.44) - 0.022 * cekung : 0;
    }, (p, a) => {
      const l = 1 + 0.025 * Math.sin(a * 2 + i) + 0.018 * Math.sin(a * 5 + i * 2);
      p.x *= l;
      p.z *= l;
    }), m);
    potong.position.set(x, y, z);
    potong.rotation.set(0, putaran, 0);
    const induk = new THREE.Group();
    induk.rotation.z = miring;
    induk.position.copy(potong.position);
    potong.position.set(0, 0, 0);
    potong.add(k);
    induk.add(potong);
    g.add(induk);
    for (let n = 0, coba = 0; n < 54 && coba < 900; coba++) {
      const a = q() * 6.283;
      const r = 0.38 + q() * 0.36;
      if (ruang(a) * (0.35 + 0.75 * r) < 0.42) continue;
      o.position.set(Math.cos(a) * r * R, T - 0.017, Math.sin(a) * r * R);
      o.rotation.set((q() - 0.5) * 0.4, -a + (q() - 0.5) * 0.8, 0);
      o.scale.setScalar(0.021 + q() * 0.006);
      o.updateMatrix();
      biji.setMatrixAt(c++, o.matrix);
      n++;
    }
    biji.count = c;
    biji.receiveShadow = true;
    biji.frustumCulled = false;
    potong.add(biji);
  });
  return g;
};
const bawang = () => {
  const g = new THREE.Group();
  const cincin = (R: number, tebal: number, b: number) => {
    const T = 0.085;
    const geo = kisi(300, 34, (u, v, o) => {
      const a = u * 6.283185;
      const w = v * 6.283185;
      const k = R * (1 + 0.045 * Math.sin(a * 2 + b) + 0.025 * Math.sin(a * 3 + b * 3));
      const c = Math.sign(Math.cos(w)) * Math.pow(Math.abs(Math.cos(w)), 0.55) * tebal;
      const y = T / 2 + Math.sign(Math.sin(w)) * Math.pow(Math.abs(Math.sin(w)), 0.55) * (T / 2) + 0.012 * Math.sin(a * 2 + b);
      o.set(Math.cos(a) * (k - c), y, Math.sin(a) * (k - c));
    });
    return jala(geo, bahan({
      kunci: `bawang${R.toFixed(2)}`, clearcoat: 0.9, clearcoatRoughness: 0.1, tembus: 0.12, peta: [{ nama: "kulit", skala: 1.4, warna: 0, relief: 0.05, kasar: 0.1, celah: 0 }],
      kode: `float r=length(p.xz),a=atan(p.z,p.x);float k=${R.toFixed(3)}*(1.+.045*sin(a*2.+${b.toFixed(2)})+.025*sin(a*3.+${(b * 3).toFixed(2)}));float d=(r-k)/${tebal.toFixed(3)};
       float f=fb(vec3(a*3.,p.y*30.,r*20.));float dt=smoothstep(.5,.85,abs(nn.y));
       vec3 q=mix(${w3("#f6ecee")},${w3("#e3c3d6")},smoothstep(-.7,.6,d));float ls=abs(fract(d*1.4+.3)-.5);q=mix(q,${w3("#b86a98")},(1.-smoothstep(.02,.1,ls))*.7);
       q=mix(q,${w3("#7d1f58")},smoothstep(.62,.86,d));vec3 sm=mix(${w3("#6d1750")},${w3("#a4457f")},f);vec3 dl=${w3("#ecd6e0")};
       w=mix(d>0.?sm:dl,q,dt);h=.002*f;ks=.22;`,
    }));
  };
  // [x, z, y, jari, tebal]
  ([[-0.43, 0.2, 0, 0.5, 0.062], [0.42, 0.1, 0.05, 0.52, 0.062], [-0.02, -0.52, -0.004, 0.42, 0.055], [-0.41, 0.22, 0.002, 0.3, 0.045]] as const).forEach(([x, z, y, R, t], i) => {
    const k = cincin(R, t, i * 2.1 + 0.4);
    k.position.set(x, y, z);
    k.rotation.z = i === 1 ? -0.09 : 0;
    g.add(k);
  });
  return g;
};
// Selada keriting: gelombang di atas gelombang, makin rapat ke pinggir.
const selada = () => {
  const g = new THREE.Group();
  const m = bahan({
    kunci: "selada", side: THREE.DoubleSide, clearcoat: 0.55, clearcoatRoughness: 0.2, tembus: 0.15, peta: [{ nama: "daun", skala: 0.95, warna: 0.6, relief: 0.6, kasar: 0.4 }],
    kode: `float r=vS.x,a=vS.y;float f=fb(p*4.),f2=fb(p*13.);
     vec3 q=mix(${w3("#d3de8c")},${w3("#a9c93f")},smoothstep(.5,.86,r+.2*(f-.45)));q=mix(q,${w3("#74a81c")},smoothstep(.8,.97,r+.14*(f-.45)));q=mix(q,${w3("#4c8010")},smoothstep(.94,1.02,r+.1*(f2-.45))*.6);
     float v1=abs(fract(a*2.23+.2*sin(r*5.+a*3.))-.5);float ur=1.-smoothstep(.0,.045/(.3+r),v1);w=mix(q,${w3("#e6eebc")},ur*.45*(1.-smoothstep(.85,1.,r)));w*=.86+.3*f2;h=.012*ur;ks=.3;`,
  });
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lama(s, r);
    s.vertexShader = s.vertexShader.replace("varying vec3 vP;", "varying vec3 vP;attribute vec3 pita;varying vec3 vS;").replace("vP=position;", "vP=position;vS=pita;");
    s.fragmentShader = s.fragmentShader.replace("varying vec3 vP;", "varying vec3 vP;varying vec3 vS;");
  };
  for (let l = 0; l < 2; l++) {
    const s = l * 2.7 + 1;
    const [NU, NV] = [1500, 110];
    const geo = kisi(NU, NV, (u, v, o) => {
      const a = u * 6.283185;
      const R = 1.2 + 0.06 * Math.sin(a * 3 + s) + 0.05 * Math.sin(a * 7 + s * 2) - l * 0.09;
      const q = Math.pow(v, 0.82);
      const e1 = Math.pow(halus(0.5, 1, q), 1.2);
      const e2 = Math.pow(halus(0.66, 1, q), 1.5);
      const e3 = Math.pow(halus(0.8, 1, q), 1.6);
      const f1 = a * 9 + s + 1.1 * Math.sin(a * 2 + s) + 0.6 * Math.sin(a * 5);
      const f2 = a * 27 + s * 2 + 1.4 * Math.sin(a * 6 + s) + q * 3;
      const f3 = a * 74 + s * 3 + 1.8 * Math.sin(a * 13 + s) + q * 5;
      const y = 0.045 + l * 0.055 + e1 * 0.075 * Math.sin(f1) + e2 * 0.07 * Math.sin(f2) + e3 * 0.034 * Math.sin(f3) - 0.075 * Math.pow(q, 6) + 0.024 * (fbm(Math.cos(a) * q * 5, l, Math.sin(a) * q * 5, 3) - 0.44);
      const r = q * R + e1 * 0.05 * Math.cos(f1 + 0.9) + e2 * 0.04 * Math.cos(f2 + 0.5) + e3 * 0.022 * Math.cos(f3);
      const w = a + (e2 * 0.03 * Math.sin(f2 + 1.7) + e3 * 0.014 * Math.sin(f3 + 1.2)) / Math.max(0.4, r);
      o.set(Math.cos(w) * r, y, Math.sin(w) * r);
    });
    const pt = new Float32Array((NU + 1) * (NV + 1) * 3);
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) pt.set([Math.pow(j / NV, 0.82), (i / NU) * 6.283185, l], (j * (NU + 1) + i) * 3);
    geo.setAttribute("pita", new THREE.BufferAttribute(pt, 3));
    g.add(jala(geo, m));
  }
  return g;
};

// Titik air: ditempel di permukaan yang menghadap ke atas atau ke luar.
const titikAir = (g: THREE.Object3D, n: number, benih: number, r: [number, number], syarat: (p: THREE.Vector3, v: THREE.Vector3) => boolean) => {
  const q = acak(benih);
  const isi: THREE.Mesh[] = [];
  g.updateMatrixWorld(true);
  g.traverse((x) => {
    if ((x as THREE.Mesh).isMesh && !(x as THREE.InstancedMesh).isInstancedMesh) isi.push(x as THREE.Mesh);
  });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.8, depthWrite: false }), n);
  const o = new THREE.Object3D();
  const [p, v] = [new THREE.Vector3(), new THREE.Vector3()];
  let c = 0;
  for (let k = 0; k < n * 60 && c < n; k++) {
    const x = isi[Math.floor(q() * isi.length)];
    const i = Math.floor(q() * x.geometry.attributes.position.count);
    p.fromBufferAttribute(x.geometry.attributes.position as THREE.BufferAttribute, i).applyMatrix4(x.matrixWorld);
    v.fromBufferAttribute(x.geometry.attributes.normal as THREE.BufferAttribute, i).transformDirection(x.matrixWorld);
    if (!syarat(p, v)) continue;
    const s = campur(r[0], r[1], Math.pow(q(), 2.2));
    o.position.copy(p).addScaledVector(v, s * 0.22);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    o.scale.set(s, s * 0.6, s);
    o.updateMatrix();
    m.setMatrixAt(c++, o.matrix);
  }
  m.count = c;
  m.frustumCulled = false;
  m.renderOrder = 2;
  g.add(m);
  return g;
};

// ---------- burger utuh ----------
export const LAPIS = ["roti bawah", "selada", "tomat", "bawang", "daging asap", "patty", "keju", "roti atas"] as const;
// Tinggi alas tiap lapisan waktu ditumpuk, jarak tambahannya waktu terpisah, dan kemiringannya.
const TUMPUK = [0, 0.435, 0.535, 0.685, 0.835, 0.985, 1.375, 1.455];
const CELAH = [0, 0.72, 0.52, 0.5, 0.72, 0.7, 0.66, 0.85];
const MIRING: [number, number][] = [[-0.05, 0.1], [0.05, 0.03], [0.02, 0.07], [0.03, 0.08], [0.02, -0.04], [0.05, -0.05], [0.03, -0.07], [0.02, -0.1]];
export const TINGGI = 1.455 + T_ATAS;

// Tinggi tiap lapisan kalau pisah(i) = 0 menumpuk sampai 1 terpisah penuh. Pusat susunan di y = 0.
export const susun = (pisah: (i: number) => number, jarak = 0.62) => {
  let naik = 0;
  const y = TUMPUK.map((d, i) => {
    naik += CELAH[i] * jarak * pisah(i);
    return d + naik;
  });
  const tengah = (y[0] + y[y.length - 1] + T_ATAS) / 2;
  return { bawah: y[0] - tengah, y: y.map((v) => v - tengah) };
};

export class Burger {
  g = new THREE.Group();
  lapis: THREE.Group[];
  constructor() {
    const isi: THREE.Object3D[] = [
      rotiBawah(),
      titikAir(selada(), 130, 5, [0.006, 0.02], (p, v) => v.y > 0.25 && Math.hypot(p.x, p.z) > 0.8),
      titikAir(tomat(), 46, 8, [0.006, 0.017], (_p, v) => Math.abs(v.y) < 0.6),
      bawang(), irisan(), buatPatty(), keju(), rotiAtas(),
    ];
    this.lapis = isi.map((x) => {
      const l = new THREE.Group();
      l.add(x);
      this.g.add(l);
      return l;
    });
    this.set(() => 0);
  }
  set(pisah: (i: number) => number, jarak = 0.62) {
    const s = susun(pisah, jarak);
    this.lapis.forEach((l, i) => {
      l.position.y = s.y[i];
      l.rotation.set(MIRING[i][0] * pisah(i), 0, MIRING[i][1] * pisah(i));
    });
    return s;
  }
}

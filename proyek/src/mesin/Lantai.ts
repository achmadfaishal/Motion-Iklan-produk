import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { bahan } from "./Bahan";

// Lantai batu mengilap dengan pantulan datar sungguhan: adegan digambar sekali lagi dari kamera cermin.
// Buramnya pantulan ikut kasar-halusnya batu, diacak per sampel sehingga halus sesudah semua sampel digabung.
export const lantai = (W: number, H: number, o: { kuat?: number; dekat?: number; jauh?: number } = {}) => {
  const geo = new THREE.CircleGeometry(11, 96);
  const c = new Reflector(geo, { textureWidth: Math.round(W * 0.6), textureHeight: Math.round(H * 0.6), clipBias: 0.001, multisample: 0 });
  const matriks = (c.material as THREE.ShaderMaterial).uniforms.textureMatrix.value as THREE.Matrix4;
  const benih = { value: 0 };
  const m = bahan({
    kunci: "lantai", color: "#0d0a09", transparent: true, roughness: 0.4, envMapIntensity: 0.12, peta: [{ nama: "batu", skala: 0.34, warna: 0.8, relief: 0.35, kasar: 1.2 }],
    seragam: { tPantul: { value: c.getRenderTarget().texture }, mPantul: { value: matriks }, benih, kuat: { value: o.kuat ?? 1 }, batas: { value: new THREE.Vector2(o.dekat ?? 2.2, o.jauh ?? 8) } },
    kode: "w=diffuseColor.rgb;ks=.34;",
    akhir: `{vec2 uv=vR.xy/vR.w;float kb=clamp(ks,.06,1.);vec2 rd=fract(sin(vec2(dot(gl_FragCoord.xy,vec2(12.9898,78.233)),dot(gl_FragCoord.xy,vec2(39.346,11.135)))+benih*vec2(7.13,3.71))*43758.5453);
     float ja=rd.x*6.28318,jr=sqrt(rd.y);vec2 gs=vec2(cos(ja)*.55,sin(ja))*jr*kb*kb*.085+nP.xy*.02;
     vec3 pt=texture2D(tPantul,uv+gs).rgb;float cv=max(0.,dot(normalize(vViewPosition),normal));float F=.2+.8*pow(1.-cv,4.);
     outgoingLight+=min(pt,vec3(3.))*F*kuat*(1.-.35*kb);diffuseColor.a*=1.-smoothstep(batas.x,batas.y,length(vP.xy));}`,
  });
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lama(s, r);
    s.vertexShader = s.vertexShader.replace("varying vec3 vP;", "varying vec3 vP;uniform mat4 mPantul;varying vec4 vR;").replace("vP=position;", "vP=position;vR=mPantul*vec4(position,1.);");
    s.fragmentShader = s.fragmentShader.replace("varying vec3 vP;", "varying vec3 vP;varying vec4 vR;uniform sampler2D tPantul;uniform float benih,kuat;uniform vec2 batas;");
  };
  c.material = m;
  c.rotation.x = -Math.PI / 2;
  c.receiveShadow = true;
  c.renderOrder = -5;
  const asli = c.onBeforeRender;
  c.onBeforeRender = (r, s, k, g, mt, gr) => {
    // Latar gradasi dihitung per piksel layar, jadi tidak ikut dipantulkan.
    const latar = s.children.find((x) => x.renderOrder === -100);
    if (latar) latar.visible = false;
    asli.call(c, r, s, k, g, mt, gr);
    if (latar) latar.visible = true;
    benih.value = (benih.value + 1) % 509;
  };
  return c;
};

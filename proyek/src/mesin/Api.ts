import * as THREE from "three";
import { acak, campur, jepit } from "./Alat";

// Lidah api: satu bidang tegak, bentuknya dari derau yang naik.
export const api = (lebar: number, tinggi: number, benih: number, kuat = 1, rapat = 1) => {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, b: { value: benih }, r: { value: lebar / tinggi }, k: { value: kuat }, besar: { value: 1 }, rp: { value: rapat } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float t,b,r,k,besar,rp;
      float hs(vec2 p){p=fract(p*vec2(123.34,456.21)+b);p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float dr(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*dr(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
      void main(){vec2 p=vec2(v.x*r,v.y)*rp;float y=v.y/max(.02,besar);
       vec2 q=vec2(p.x*3.2,p.y*2.-t*2.1);float a=fb(q+vec2(0.,b));vec2 q2=q+vec2(1.5*(a-.5),.4*a);float n=fb(q2*1.7);
       float lidah=.38+.75*dr(vec2(p.x*2.6+b*3.,t*.9));
       float s=lidah-y*.95+(n-.5)*1.25*(.35+y);float tp=smoothstep(0.,.16,v.x)*smoothstep(1.,.84,v.x)*smoothstep(1.,.8,v.y)*smoothstep(0.,.2,v.y);
       float f=smoothstep(0.,.42,s)*tp;float pn=smoothstep(.22,.95,s)*tp;
       vec3 c=mix(vec3(.22,.012,.0),vec3(.5,.105,.002),smoothstep(0.,.55,f));c=mix(c,vec3(.72,.33,.02),pn*pn);
       gl_FragColor=vec4(c*f*f*k,f);}`,
  });
  const x = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), m);
  x.renderOrder = 4;
  x.userData.set = (t: number, besar: number) => {
    m.uniforms.t.value = t + benih;
    m.uniforms.besar.value = besar;
  };
  return x;
};

// Percikan api yang naik meliuk.
export const percik = (n: number, benih: number, kotak: { x: number; z: [number, number]; tinggi: number; r: [number, number] }) => {
  const q = acak(benih);
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n);
  const w = ["#ff7a1a", "#ff9d2e", "#ff5a0c", "#ffc05a"];
  const d = Array.from({ length: n }, (_, i) => {
    m.setColorAt(i, new THREE.Color(w[Math.floor(q() * 4)]).multiplyScalar(1.4 + q() * 2.6));
    return { x: (q() - 0.5) * 2 * kotak.x, z: campur(kotak.z[0], kotak.z[1], q()), y: q(), v: 0.5 + q() * 0.9, f: q() * 6.28, r: campur(kotak.r[0], kotak.r[1], q() * q()) };
  });
  m.frustumCulled = false;
  const o = new THREE.Object3D();
  m.userData.set = (t: number) => {
    d.forEach((k, i) => {
      const y = (k.y * kotak.tinggi + t * k.v) % kotak.tinggi;
      o.position.set(k.x + 0.16 * Math.sin(y * 2.4 + k.f), y, k.z + 0.1 * Math.cos(y * 2 + k.f));
      o.scale.set(k.r, k.r * 1.7, k.r).multiplyScalar(jepit((kotak.tinggi - y) / 0.8) * jepit(y / 0.15));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
};

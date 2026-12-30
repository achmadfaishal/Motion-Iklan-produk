import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

// Logo SVG jadi benda 3D: jalur pertama jadi alas, sisanya timbul di atasnya. Teks di SVG harus sudah jadi path.
export const logo3D = (svg: string, lebar: number) => {
  const [, , VW, VH] = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 512 512").trim().split(/[\s,]+/).map(Number);
  const k = 569 / VW;
  const g = new THREE.Group();
  const s = lebar / VW;
  new SVGLoader().parse(svg).paths.forEach((p, n) => {
    const dasar = n === 0;
    const m = new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 0.9, emissive: p.color, emissiveIntensity: 0.06 });
    for (const bentuk of p.toShapes()) {
      const geo = new THREE.ExtrudeGeometry(bentuk, { depth: (dasar ? 46 : 22) / k, curveSegments: 24, bevelEnabled: true, bevelThickness: 2.4 / k, bevelSize: 1.4 / k, bevelOffset: -1.4 / k, bevelSegments: 4 });
      geo.translate(-VW / 2, -VH / 2, dasar ? 0 : 47 / k);
      geo.scale(s, -s, s);
      // Sumbu y SVG terbalik, jadi urutan titik tiap segitiga ikut dibalik.
      const a = geo.attributes.position;
      for (let i = 0; i < a.count; i += 3) {
        const [x, y, z] = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)];
        a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
        a.setXYZ(i + 2, x, y, z);
      }
      geo.deleteAttribute("normal");
      geo.computeVertexNormals();
      const x = new THREE.Mesh(geo, m);
      x.castShadow = x.receiveShadow = true;
      g.add(x);
    }
  });
  return { g, tinggi: VH * s };
};

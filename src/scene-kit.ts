import * as THREE from 'three';
import { WALL_D } from './track';
import type { Ctx } from './world';

/** 景色づくりの共通部品 */
export function kit({ track, b, lit, rnd, L, cx, cz, groundY, scene, onUpdate }: Ctx) {
  /** 道ぞいに、道を向けて置く。side: 右が+1 */
  const along = (f: number, side: number, off: number) => {
    const p = track.at(L * f, side * (WALL_D + off)), g = groundY(p.x, p.z), h = p.h + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const o of [b, lit]) o.origin(p.x, g.y - 0.1, p.z, h);
    return { ...p, y: g.y, h };
  };
  /** 道から min〜max m 離れた場所にばらまく。put が false を返したら数えない */
  const scatter = (n: number, min: number, max: number, put: (x: number, y: number, z: number, i: number) => boolean | void, size = 460) => {
    for (let i = 0, tries = 0; i < n && tries < n * 25; tries++) {
      const x = cx + (rnd() - 0.5) * size, z = cz + (rnd() - 0.5) * size, g = groundY(x, z);
      if (g.d < min || g.d > max || put(x, g.y, z, i) === false) continue;
      i++;
    }
  };
  /** 立ちのぼる湯気 */
  const steam = (x: number, y: number, z: number, r: number, n = 4) => {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), m = new THREE.Mesh(PUFF, mat); scene.add(m);
      const a = rnd() * 6, q = rnd() * r * 0.6;
      onUpdate((t) => { const k = (t * 0.16 + i / n) % 1; m.position.set(x + Math.cos(a) * q + Math.sin(t * 0.5 + i) * 0.5, y + k * r * 2.4, z + Math.sin(a) * q); m.scale.setScalar(r * (0.3 + k * 0.55)); mat.opacity = Math.sin(k * Math.PI) * 0.34; });
    }
  };
  return { along, scatter, steam };
}
const PUFF = new THREE.SphereGeometry(1, 12, 9);

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
export interface Place { p?: V3; r?: V3; s?: V3 | number }

/** 色つきの部品を集めて1つのメッシュにまとめる（描画回数を減らすため） */
export class Builder {
  /** low: 数の多い背景用に、球などを粗い形で作る */
  constructor(private low = false) {}
  private parts: THREE.BufferGeometry[] = [];
  private base = new THREE.Matrix4();

  /** 以降に足す部品の基準位置 */
  origin(x = 0, y = 0, z = 0, ry = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }

  add(geo: THREE.BufferGeometry, color: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1 }: Place = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
    g.applyMatrix4(m.premultiply(this.base));
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }
  ball(color: string, p: V3, s: V3 | number, r?: V3) { return this.add(this.low ? LOW.ball : G.ball, color, { p, s, r }); }
  box(color: string, p: V3, s: V3, r?: V3) { return this.add(G.box, color, { p, s, r }); }
  cyl(color: string, p: V3, s: V3, r?: V3) { return this.add(this.low ? LOW.cyl : G.cyl, color, { p, s, r }); }
  cone(color: string, p: V3, s: V3, r?: V3) { return this.add(this.low ? LOW.cone : G.cone, color, { p, s, r }); }

  geometry() { const g = this.parts.length ? mergeGeometries(this.parts) : new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)); this.parts = []; return g; }
  mesh(mat: THREE.Material, shadow = true) {
    const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m;
  }
}

/** 半径1（直径ではない）を基準にした共通形状 */
export const G = {
  ball: new THREE.SphereGeometry(1, 20, 14),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 14),
  blob: new THREE.IcosahedronGeometry(1, 1),
};

const LOW = {
  ball: new THREE.SphereGeometry(1, 10, 7), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 8),
};

export const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
export const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.05 });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

/** 骨の形 */
export function bone(b: Builder, color: string, p: V3, len: number, t: number) {
  b.cyl(color, p, [t, len, t], [0, 0, Math.PI / 2]);
  for (const x of [-1, 1]) for (const y of [-1, 1]) b.ball(color, [p[0] + x * len / 2, p[1] + y * t * 0.8, p[2]], t * 1.25);
}

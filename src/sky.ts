import * as THREE from 'three';
import { Builder, matte } from './build';
import { GLIDE_H, GLIDE_RAMP, RING_R, THERMAL_W, WALL_D } from './track';
import type { Ctx } from './world';

const HALO = new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });

/** 滑空の道具立て：滑空台の飾り、空の輪、上昇気流 */
export function addSky({ track, scene, b, lit, onUpdate }: Ctx) {
  for (const g of track.glides) {
    // 台の上の矢じり模様と、両わきのふきながし
    for (let i = 0; i < 3; i++) {
      const s = g.s - GLIDE_RAMP + 3.4 + i * 4, p = track.at(s), a = Math.atan(GLIDE_H / GLIDE_RAMP), y = GLIDE_H * (s - g.s + GLIDE_RAMP) / GLIDE_RAMP + 0.06;
      lit.origin(p.x, p.y, p.z, p.h); for (const x of [-1, 1]) lit.box('#e4452f', [x * 2.3, y, 0], [5.4, 0.08, 1.1], [-a, x * 0.62, 0]);
    }
    for (const x of [-1, 1]) for (const [k, o] of [GLIDE_RAMP + 6, 1].entries()) {
      const p = track.at(g.s - o, x * (WALL_D + 1.4)), h = 9 + k * 3; b.origin(p.x, p.y, p.z).cyl('#fff3dc', [0, h / 2, 0], [0.16, h, 0.16]).ball('#f2c14e', [0, h, 0], 0.4);
      const f = new Builder(true); for (let j = 0; j < 5; j++) f.cyl(j % 2 ? '#fffaf0' : ['#e4452f', '#2f9ad0'][k], [0, 0, 0.7 + j * 1.05], [0.72 - j * 0.09, 1.06, 0.72 - j * 0.09], [Math.PI / 2, 0, 0]);
      const m = f.mesh(matte); m.position.set(p.x, p.y + h - 0.6, p.z); scene.add(m); onUpdate((t) => { m.rotation.set(Math.sin(t * 3 + o) * 0.14 - 0.06, p.h + Math.sin(t * 1.7 + x) * 0.2, 0); });
    }
  }
  // 空の輪（骨の飾りつき）
  const ring = new Builder(); ring.add(new THREE.TorusGeometry(RING_R, 0.26, 8, 40), '#ffd84d'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, x = Math.cos(a) * RING_R, y = Math.sin(a) * RING_R; ring.cyl('#fffaf0', [x, y, 0], [0.24, 1.1, 0.24], [0, 0, a]); for (const u of [-0.6, 0.6]) for (const v of [-0.2, 0.2]) ring.ball('#fffaf0', [x - Math.sin(a) * u + Math.cos(a) * v, y + Math.cos(a) * u + Math.sin(a) * v, 0], 0.3); }
  const geo = ring.geometry(), disc = new THREE.CircleGeometry(RING_R, 32), mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  track.rings.forEach((r, i) => { const m = new THREE.Group(); m.add(new THREE.Mesh(geo, mat), new THREE.Mesh(disc, HALO)); m.position.set(r.x, r.y, r.z); m.rotation.y = track.at(r.s).h; m.rotation.order = 'YXZ'; scene.add(m); onUpdate((t) => { m.rotation.z = t * 0.7 + i; m.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.03); }); });
  // 上昇気流：光のすじが立ちのぼる
  for (const z of track.thermals) {
    const n = 34, len = z.s1 - z.s0, mid = (z.d0 + z.d1) / 2, H = 30, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), n), c = track.at(z.s0 + len / 2, mid);
    const at = Array.from({ length: n }, (_, i) => track.at(z.s0 + len * ((i * 0.618) % 1), mid + Math.sin(i * 2.4) * THERMAL_W * 0.95)); for (let i = 0; i < n; i++) beams.setColorAt(i, new THREE.Color(['#8affc8', '#a8f4ff', '#d8a8ff'][i % 3])); beams.frustumCulled = false; scene.add(beams);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.82, H, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#8affd8', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })); shell.scale.set(THERMAL_W, 1, len / 2); shell.position.set(c.x, c.y + H / 2, c.z); shell.rotation.y = c.h; scene.add(shell);
    onUpdate((t) => { at.forEach((p, i) => { const k = (t * 0.55 + i * 0.137) % 1, h = 3.4 * Math.sin(k * Math.PI) + 0.01; M.compose(new THREE.Vector3(p.x, p.y + k * H, p.z), q.setFromAxisAngle(up, 0), new THREE.Vector3(0.1, h, 0.1)); beams.setMatrixAt(i, M); }); beams.instanceMatrix.needsUpdate = true; });
  }
}

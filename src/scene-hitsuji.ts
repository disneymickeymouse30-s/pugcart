import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead, makeSheep } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** ひつじが丘：風車、赤い納屋、干し草、花畑、草を食べる羊、気球、巨大な羊に乗ったヒゲ爺 */
export function hitsuji(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { facing, scatter, fall } = kit(ctx);
  fall(['#ffffff', '#fff6c8'], 130, 0.5);
  const clear = (x: number, z: number) => Math.hypot(x + 74, z - 60) > 24;

  // 風車
  const sail = new Builder(); sail.ball('#8a5c38', [0, 0, 0.5], 0.8); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a), y = Math.sin(a); sail.box('#8a5c38', [x * 4.4, y * 4.4, 0.4], [8.6, 0.3, 0.2], [0, 0, a]).box('#fffaf0', [x * 5 - y * 0.9, y * 5 + x * 0.9, 0.4], [6.6, 1.6, 0.08], [0, 0, a]); for (let k = 0; k < 4; k++) sail.box('#c9a27a', [x * (2.6 + k * 1.6) - y * 0.9, y * (2.6 + k * 1.6) + x * 0.9, 0.48], [0.12, 1.6, 0.06], [0, 0, a]); }
  const sg = sail.geometry();
  for (const [i, [f, s]] of ([[0.035, 1], [0.12, 1], [0.2, 1], [0.3, 1], [0.43, -1], [0.52, 1], [0.62, 1], [0.73, 1], [0.85, 1], [0.95, -1]] as [number, number][]).entries()) {
    const p = track.at(L * f, s * 27); if (Math.abs(track.project(p.x, p.z).d) < 22) continue; const y = groundY(p.x, p.z).y, h = p.h + (s > 0 ? -0.7 : 0.7) + Math.PI;
    for (const o of [b, lit]) o.origin(p.x, y - 0.3, p.z, h); b.add(new THREE.CylinderGeometry(2.5, 3.9, 11, 10), '#fff3dc', { p: [0, 5.5, 0] }).cone(['#d8503c', '#4a86b8', '#e0a03c'][i % 3], [0, 12.6, 0], [3.3, 3.6, 3.3]).box('#8a5c38', [0, 1.6, 3.45], [1.8, 3.2, 0.5]).cyl('#8f9aa0', [0, 0.4, 0], [4.2, 0.9, 4.2]); lit.box('#fff0a8', [0, 6.6, 2.95], [1.2, 1.2, 0.3]);
    const m = new THREE.Mesh(sg, matte); m.castShadow = true; m.position.set(p.x + Math.sin(h) * 3.5, y + 11, p.z + Math.cos(h) * 3.5); m.rotation.order = 'YXZ'; m.rotation.y = h; scene.add(m); onUpdate((t) => { m.rotation.z = t * (0.7 + (i % 3) * 0.15) + i; });
  }
  // 赤い納屋とサイロ
  for (const [f, s] of [[0.08, -1], [0.26, -1], [0.38, 1], [0.49, -1], [0.58, 1], [0.69, -1], [0.79, 1], [0.89, -1]] as [number, number][]) {
    const p = track.at(L * f, s * 26); if (Math.abs(track.project(p.x, p.z).d) < 22) continue; facing(f, s, 14.5);
    b.box('#c8412f', [0, 2.8, 0], [11, 5.8, 8]).add(new THREE.CylinderGeometry(4.6, 4.6, 12, 6).rotateZ(Math.PI / 2), '#6a4a44', { p: [0, 5.4, 0], s: [1, 0.72, 1.02] }).box('#fffaf0', [0, 2.2, -4.06], [4.4, 4.2, 0.12]).box('#c8412f', [0, 2.2, -4.12], [3.8, 3.7, 0.1]).box('#fffaf0', [0, 2.2, -4.2], [0.3, 5, 0.08], [0, 0, 0.8]).box('#fffaf0', [0, 2.2, -4.2], [0.3, 5, 0.08], [0, 0, -0.8]).cyl('#c9d2d6', [8, 5, 1], [2.3, 10.4, 2.3]).ball('#9fb0b8', [8, 10.2, 1], [2.3, 1.7, 2.3]);
  }
  // 木、花、干し草
  scatter(100, 22, 160, (x, y, z, i) => { if (!clear(x, z)) return false; const s = 1 + rnd(); b.origin(x, y - 0.2, z, rnd() * 6).cyl('#7a5a40', [0, 1.4 * s, 0], [0.35 * s, 3 * s, 0.35 * s]).ball(i % 2 ? '#5aa04a' : '#6cb454', [0, 4 * s, 0], [2.1 * s, 2 * s, 2.1 * s]).ball('#7cc460', [0.9 * s, 4.7 * s, 0.5 * s], 1.2 * s); if (i % 4 === 0) for (let k = 0; k < 6; k++) b.ball('#e4452f', [Math.cos(k * 1.1) * 1.9 * s, (3.6 + (k % 3) * 0.7) * s, Math.sin(k * 1.1) * 1.9 * s], 0.28 * s); });
  const petal = ['#ffffff', '#ffd84d', '#ff9fc4', '#b48ce8', '#ff8a5a'];
  scatter(520, 14, 60, (x, y, z, i) => { b.origin(x, y, z, i); const h = 0.5 + rnd() * 0.4; b.box('#5aa04a', [0, h / 2, 0], [0.08, h, 0.08]).cone(petal[i % 5], [0, h, 0], [0.4, 0.3, 0.4], [Math.PI, 0, 0]).box('#ffc94a', [0, h + 0.16, 0], [0.2, 0.08, 0.2]); });
  scatter(60, 17, 90, (x, y, z, i) => { if (!clear(x, z)) return false; b.origin(x, y, z, rnd() * 6).cyl('#e8c45a', [0, 1.3, 0], [1.4, 2.2, 1.4], [0, 0, Math.PI / 2]).cyl('#c99a3c', [0, 1.3, 0], [0.8, 2.26, 0.8], [0, 0, Math.PI / 2]); if (i % 3 === 0) b.cyl('#e8c45a', [0, 3.6, 0], [1.3, 2.1, 1.3], [0, 0, Math.PI / 2]); });
  // 草を食べる羊
  const N = 90, flock = new THREE.InstancedMesh(makeSheep().geometry, matte, N), M = new THREE.Matrix4(), E = new THREE.Euler(); flock.castShadow = true; flock.frustumCulled = false; scene.add(flock);
  scatter(N, 18, 70, (x, y, z, i) => { if (!clear(x, z)) return false; const s = 0.85 + rnd() * 0.35; flock.setMatrixAt(i, M.makeRotationFromEuler(E.set(i % 3 ? 0.14 : 0, rnd() * 6, 0)).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)); });
  // 羊が渡る場所：柵の切れ目と「ひつじ注意」の黄色い札
  for (const h of track.herds) for (const x of [-1, 1]) { const p = track.at(h.s - 15, x * 13), q = groundY(p.x, p.z); b.origin(p.x, q.y, p.z, p.h + Math.PI); b.cyl('#8f9aa0', [0, 1.6, 0], [0.12, 3.6, 0.12]).box('#33201f', [0, 3.9, 0], [2.3, 2.3, 0.12], [0, 0, Math.PI / 4]).box('#ffd23d', [0, 3.9, 0.02], [2.05, 2.05, 0.14], [0, 0, Math.PI / 4]).ball('#fffaf0', [0, 3.95, 0.12], [0.72, 0.48, 0.1]).ball('#33201f', [0.66, 4.1, 0.16], [0.26, 0.24, 0.1]); for (const z of [-0.35, 0.35]) b.box('#33201f', [z, 3.4, 0.14], [0.13, 0.45, 0.06]); }

  // 気球
  RACERS.slice(0, 7).forEach((r, n) => {
    const g = new THREE.Group(), k = new Builder(), c = ['#e4452f', '#ffc94a', '#4a9ad0', '#7cc460', '#ff9fc4', '#b48ce8', '#ff9a4d'][n]; for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(6, 4, 12, i * Math.PI / 6, Math.PI / 6), i % 2 ? '#fffaf0' : c, { p: [0, 0, 0], s: [1, 1.12, 1] });
    k.add(new THREE.CylinderGeometry(3.2, 1.3, 3, 12), c, { p: [0, -6.6, 0] }).box('#a8784c', [0, -11, 0], [2.8, 2, 2.8]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl('#7a5a40', [x * 1.2, -9, z * 1.2], [0.07, 3, 0.07]);
    const h = dogHead(r); h.scale.setScalar(2.4); h.position.y = -10.6; g.add(k.mesh(matte, false), h); scene.add(g); const a = n * 0.9; onUpdate((t) => { const u = a + t * 0.012; g.position.set(cx + Math.cos(u) * (70 + n * 14), 42 + (n % 3) * 9 + Math.sin(t * 0.5 + n) * 2, cz + Math.sin(u) * (60 + n * 12)); g.rotation.y = t * 0.12 + n; });
  });
  // 羊の形の雲
  const wool = new Builder(true); for (let i = 0; i < 9; i++) wool.ball('#ffffff', [Math.cos(i * 0.7) * 7, Math.sin(i * 0.7) * 2.6, 0], [4.4, 3.4, 3]); wool.ball('#ffffff', [0, 0, 0], [8, 4, 3.4]).ball('#c4d8e4', [10.5, 1, 1], [2.6, 2.4, 2]); for (const x of [-4, -1.5, 2, 4.5]) wool.box('#c4d8e4', [x, -5, 0], [1, 3, 1]);
  const wg = wool.geometry(), wm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, fog: false, depthWrite: false }); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(wg, wm), a = i * 0.7; m.scale.setScalar(1.5 + (i % 3) * 0.5); scene.add(m); onUpdate((t) => { const u = a + t * 0.006, R = 250; m.position.set(cx + Math.cos(u) * R, 105 + (i % 4) * 14, cz + Math.sin(u) * R); m.rotation.y = -u - Math.PI / 2; }); }

  // 名物：巨大な羊と、その背で昼寝の番をするヒゲ爺
  const gx = -74, gz = 60, gy = groundY(gx, gz).y, g = new THREE.Group(), big = makeSheep(); big.scale.setScalar(6.4); g.add(big); const r = RACERS[6], k = new Builder(); k.ball(r.look.coat, [0, 15.4, -2], [2.6, 3, 2.4]).ball(r.look.chest, [0, 15.2, -1], [1.9, 2.3, 1.8]).cyl('#a8784c', [3.4, 17, 0], [0.18, 10, 0.18]).add(new THREE.TorusGeometry(1, 0.18, 6, 14, Math.PI * 1.2), '#a8784c', { p: [2.4, 22, 0] }).ball('#f2c14e', [0, 7.6, 10.6], 1.1); const h = dogHead(r); h.scale.setScalar(3.6); h.position.set(0, 17.4, -1.6); bone(k, '#e4452f', [0, 8.6, 10.8], 3, 0.4); g.add(k.mesh(matte), h); g.position.set(gx, gy, gz); scene.add(g);
  onUpdate((t) => { g.rotation.y = 1.4 + Math.sin(t * 0.18) * 0.9; big.scale.y = 6.4 + Math.sin(t * 1.3) * 0.14; h.rotation.z = Math.sin(t * 0.9) * 0.14; });
}

import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

const CORAL = ['#ff7f88', '#ffb05f', '#c77fe0', '#ff9fc4', '#ffd766'];

/** 目玉の飾りのまわりは空けておく */
const clear = (x: number, z: number) => Math.hypot(x - 246, z - 90) > 17 && Math.hypot(x - 54, z - 26) > 17;

/** さんごの海底：さんご、昆布、魚の群れ、くらげ、泳ぐくじら、沈没船、竜宮 */
export function kaitei(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { along, scatter, fall } = kit(ctx);
  fall(['#ffffff', '#d9fbff'], 260, -3.2, false);

  // さんご
  const coral = (i: number, s: number) => {
    const c = CORAL[i % 5];
    if (i % 3 === 0) for (let k = 0; k < 6; k++) { const a = k * 1.05, h = (1.6 + (k % 3) * 0.7) * s; b.cyl(c, [Math.cos(a) * 0.55 * s, h / 2, Math.sin(a) * 0.55 * s], [0.24 * s, h, 0.24 * s], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]).ball(c, [Math.cos(a) * 0.95 * s, h, Math.sin(a) * 0.95 * s], 0.34 * s); }
    else if (i % 3 === 1) b.ball(c, [0, 0.5 * s, 0], [1.5 * s, 1.1 * s, 1.5 * s]).ball(c, [1.2 * s, 0.3 * s, 0.4 * s], [0.9 * s, 0.7 * s, 0.9 * s]).cone('#fff3dc', [0, 1.7 * s, 0], [0.22 * s, 0.7 * s, 0.22 * s]);
    else for (let k = 0; k < 3; k++) b.cyl(c, [(k - 1) * 0.5 * s, (0.8 + k * 0.6) * s, 0], [(1.6 - k * 0.25) * s, 0.2 * s, (1.6 - k * 0.25) * s]).cyl(c, [(k - 1) * 0.3 * s, (0.5 + k * 0.5) * s, 0], [0.2 * s, 0.9 * s, 0.2 * s]);
  };
  for (let i = 0; i < 76; i++) { along((i + rnd() * 0.7) / 76, i % 2 ? 1 : -1, 3.4 + rnd() * 3.5); coral(i, 0.7 + rnd() * 0.6); }
  scatter(130, 22, 110, (x, y, z, i) => { if (!clear(x, z)) return; b.origin(x, y, z, rnd() * 6); coral(i, 1.2 + rnd() * 1.6); });
  // 岩
  scatter(60, 20, 140, (x, y, z, i) => { const s = 1 + rnd() * 2.6; if (clear(x, z)) b.origin(x, y, z, rnd() * 6).add(G.blob, i % 2 ? '#5f9aa0' : '#7aa79c', { p: [0, 0.6 * s, 0], s: [1.8 * s, 1.5 * s, 1.5 * s] }); });

  // ゆれる昆布（パーツごとにまとめて動かす）
  for (let n = 0; n < 12; n++) {
    const p = track.at(L * (n + 0.5) / 12, (n % 2 ? 1 : -1) * 25), y = groundY(p.x, p.z).y, k = new Builder(true);
    for (let i = 0; i < 9; i++) { const x = (rnd() - 0.5) * 12, z = (rnd() - 0.5) * 9, h = 6 + rnd() * 6; for (let j = 0; j < 5; j++) k.box(j % 2 ? '#3f8f5f' : '#4fa568', [x + (j % 2 ? 0.25 : -0.25), h * (j + 0.5) / 5, z], [0.85, h / 5 + 0.2, 0.1], [0, i, j % 2 ? 0.2 : -0.2]); }
    const m = k.mesh(matte); m.position.set(p.x, y - 0.3, p.z); scene.add(m); onUpdate((t) => { m.rotation.z = Math.sin(t * 0.9 + n) * 0.07; m.rotation.x = Math.cos(t * 0.7 + n) * 0.06; });
  }

  // 魚の群れ
  const fish = (c: string, c2: string) => { const k = new Builder(true); k.ball(c, [0, 0, 0], [0.24, 0.42, 0.72]).cone(c2, [0, 0, -0.92], [0.12, 0.6, 0.45], [Math.PI / 2, 0, 0]).box(c2, [0, 0, 0.12], [0.5, 0.62, 0.14]).ball('#241813', [0.2, 0.1, 0.45], 0.07).ball('#241813', [-0.2, 0.1, 0.45], 0.07); return k.geometry(); };
  [['#ff9a4d', '#fff3dc'], ['#ffd84d', '#3f6fc0'], ['#ff7fa8', '#fff3dc'], ['#7fe0d0', '#2f8f9a'], ['#f2f6ff', '#e4452f']].forEach(([c, d], n) => {
    const N = 22, m = new THREE.InstancedMesh(fish(c, d), matte, N), q = track.at(L * (0.1 + n * 0.19), n % 2 ? 10 : -10), off = Array.from({ length: N }, () => [rnd() * 1.1, (rnd() - 0.5) * 3.4, (rnd() - 0.5) * 7]), M = new THREE.Matrix4(), E = new THREE.Euler(); m.frustumCulled = false; scene.add(m);
    onUpdate((t) => { off.forEach(([a, y, r], i) => { const u = t * 0.36 * (n % 2 ? 1 : -1) + a, R = 20 + r; M.makeRotationFromEuler(E.set(0, -u + (n % 2 ? 0 : Math.PI), Math.sin(t * 8 + i) * 0.1)).setPosition(q.x + Math.cos(u) * R, q.y + 6.5 + y + Math.sin(t + i) * 0.3, q.z + Math.sin(u) * R); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; });
  });

  // くらげ
  const jelly = ['#ffb8e0', '#c4b0ff', '#aef4ff'].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false }));
  const jg = (() => { const k = new Builder(true); k.add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', { s: [1.5, 1.2, 1.5] }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.cyl('#ffffff', [Math.cos(a) * 0.85, -1.3, Math.sin(a) * 0.85], [0.07, 2.6, 0.07]); } return k.geometry(); })();
  scatter(26, 6, 60, (x, y, z, i) => { const m = new THREE.Mesh(jg, jelly[i % 3]), s = 0.8 + rnd() * 1.1; scene.add(m); onUpdate((t) => { const q = Math.sin(t * 1.5 + i); m.position.set(x + Math.sin(t * 0.2 + i) * 3, y + 10 + (i % 5) * 1.6 + q * 0.7, z); m.scale.set(s * (1 + q * 0.12), s * (1 - q * 0.12), s * (1 + q * 0.12)); }); });

  // 名物：頭上を泳ぐ大きなくじら
  const w = new Builder(); w.ball('#3f6f9f', [0, 0, 0], [5.4, 4.7, 12]).ball('#e6f2f4', [0, -1.5, 1.4], [4.7, 3.7, 10.4]).cone('#3f6f9f', [0, 0.6, -13], [2.7, 9, 2.2], [-Math.PI / 2, 0, 0]); for (const x of [-1, 1]) w.ball('#241813', [x * 4.4, 0.3, 7.6], 0.5).ball('#ffffff', [x * 4.65, 0.5, 7.8], 0.17).ball('#3f6f9f', [x * 7, -1.8, 1.6], [4, 0.4, 1.7], [0, -x * 0.5, -x * 0.35]); for (let i = -3; i <= 3; i++) w.box('#b9d2da', [i * 1.05, -3.9, 5.4], [0.14, 0.5, 9]);
  const whale = new THREE.Group(), tail = new Builder(); for (const x of [-1, 1]) tail.ball('#3f6f9f', [x * 2.7, 0, -1.4], [3.2, 0.42, 1.6], [0, x * 0.6, 0]); const tm = tail.mesh(matte); tm.position.set(0, 0.8, -16.6); whale.add(w.mesh(matte), tm); scene.add(whale);
  onUpdate((t) => { const a = t * 0.07 + 1; whale.position.set(cx + Math.cos(a) * 84, 27 + Math.sin(t * 0.4) * 2, cz + Math.sin(a) * 72); whale.rotation.y = -a; whale.rotation.x = Math.sin(t * 0.8) * 0.05; tm.rotation.x = Math.sin(t * 1.4) * 0.4; });

  // 沈没船
  const sx = 246, sz = 90, sy = groundY(sx, sz).y; b.origin(sx, sy - 1.1, sz, 0.7); const T = 0.2;
  b.add(new THREE.CylinderGeometry(4.8, 3, 20, 12, 1, false, 0, Math.PI), '#7a5540', { p: [0, 3.6, 0], r: [Math.PI / 2, -Math.PI / 2 + T, 0], s: [1, 1, 1] }).box('#9a7050', [0, 3.7, 0], [9, 0.5, 19], [0, 0, T]).box('#8a6248', [0.8, 6, -7.6], [8, 4.4, 4.4], [0, 0, T]).cyl('#6b4a38', [-1.4, 9.6, 1.6], [0.36, 13, 0.36], [0, 0, T]).box('#efe2c4', [-1.7, 11, 1.8], [6.4, 4.4, 0.16], [0, 0, T]); bone(b, '#c9503f', [-1.7, 11, 2], 2.8, 0.36);
  for (let i = 0; i < 3; i++) lit.origin(sx, sy - 1.1, sz, 0.7).ball('#fff0a8', [-1 + i * 1.8, 6.5, -5.3], [0.45, 0.45, 0.2]);

  // 名物：竜宮。乙姫すがたのさきちこ
  const px = 54, pz = 26, py = groundY(px, pz).y; b.origin(px, py, pz, -Math.PI / 2); lit.origin(px, py, pz, -Math.PI / 2); b.box('#f4ead0', [0, 0.6, 0], [20, 2.6, 15]);
  for (let i = 0; i < 2; i++) { const W = 14 - i * 5, y = 1.8 + i * 5.4; for (const x of [-1, -0.35, 0.35, 1]) for (const z of [-1, 1]) b.cyl('#e0523f', [x * W * 0.47, y + 2, z * W * 0.32], [0.42, 4.2, 0.42]); b.box('#fff3dc', [0, y + 2, 0], [W * 0.86, 3.8, W * 0.56]); lit.box('#ffe7a0', [0, y + 1.9, W * 0.285], [W * 0.5, 2.4, 0.08]).box('#ffe7a0', [0, y + 1.9, -W * 0.285], [W * 0.5, 2.4, 0.08]); b.add(new THREE.CylinderGeometry(0.35, 1, 1, 4).rotateY(Math.PI / 4), '#2f9a98', { p: [0, y + 5.2, 0], s: [W * 0.86, 2.4, W * 0.64] }); for (const x of [-1, 1]) b.ball('#f2c14e', [x * W * 0.3, y + 6.5, 0], 0.5); }
  const hd = dogHead(RACERS[4]); hd.scale.setScalar(3.6); hd.position.set(px, py + 14.9, pz); scene.add(hd); onUpdate((t) => { hd.rotation.y = Math.sin(t * 0.3) * 2.4; });

  // あこや貝と真珠
  for (let i = 0; i < 10; i++) { along(0.07 + i * 0.095, i % 2 ? 1 : -1, 6); b.ball('#d9a0c4', [0, 0.4, 0], [1.9, 0.5, 1.6]).ball('#e6b4d2', [0, 1.6, -1.1], [1.9, 1.5, 0.45], [-0.35, 0, 0]); lit.ball('#fffaf0', [0, 1.1, 0.1], 0.6); }
}

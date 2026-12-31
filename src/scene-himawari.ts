import * as THREE from 'three';
import { Builder, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** ひまわり台地：一面のひまわり、風車、干し草、わた雲、犬の気球、さきちの顔の大ひまわり */
export function himawari(ctx: Ctx) {
  const { track, scene, b, rnd, L, groundY, onUpdate } = ctx, { scatter } = kit(ctx);
  const spots: [number, number, number][] = [[127, 179, 30], [95, -78, 34], [295, 41, 22]], clear = (x: number, z: number) => spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r);

  // ひまわり畑（数が多いのでまとめて描く）
  const f = new Builder(true), disc = (r: number, n: number) => new THREE.CircleGeometry(r, n), up = { p: [0, 2.35, 0.1], r: [-0.35, 0, 0] } as const;
  f.add(new THREE.CylinderGeometry(0.07, 0.1, 2.3, 4, 1, true), '#5a9a3a', { p: [0, 1.15, 0] }); for (const x of [-1, 1]) f.add(disc(0.4, 5).scale(1, 0.55, 1), '#6cb048', { p: [x * 0.4, 1 + x * 0.2, 0.05], r: [-0.7, 0, x * 0.4] });
  f.add(PETALS, '#ffc81e', { p: [...up.p], r: [...up.r] }).add(disc(0.56, 9), '#ffe15a', { p: [0, 2.36, 0.13], r: [...up.r] }).add(disc(0.36, 9), '#6a3f24', { p: [0, 2.365, 0.16], r: [...up.r] }).add(disc(0.8, 9).rotateX(Math.PI), '#5a9a3a', { p: [0, 2.35, 0.08], r: [...up.r] });
  const N = 3600, field = new THREE.InstancedMesh(f.geometry(), matte, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); let n = 0;
  scatter(N, 14.5, 85, (x, y, z) => { if (!clear(x, z) || Math.sin(x * 0.055) + Math.cos(z * 0.06) < -0.35) return false; const s = 1 + rnd() * 0.6; field.setMatrixAt(n++, M.compose(new THREE.Vector3(x, y - 0.1, z), Q.setFromAxisAngle(Y, -0.6 + rnd() * 0.5), new THREE.Vector3(s, s, s))); });
  field.count = n; field.frustumCulled = false; scene.add(field);
  // 木立と干し草
  scatter(120, 24, 150, (x, y, z, i) => { if (!clear(x, z)) return false; const s = 1 + rnd() * 0.9; b.origin(x, y - 0.2, z, rnd() * 6); if (i % 3) b.cyl('#7a5a40', [0, 1.4 * s, 0], [0.34 * s, 3 * s, 0.34 * s]).ball(i % 2 ? '#5ea04a' : '#72b454', [0, 4 * s, 0], [2.2 * s, 2 * s, 2.2 * s]).ball('#82c25e', [0.9 * s, 4.9 * s, 0.4 * s], 1.3 * s); else b.cyl('#e2bd62', [0, 1.3, 0], [1.4, 2.2, 1.4], [0, 0, Math.PI / 2]).cyl('#c99a48', [0, 1.3, 0], [0.8, 2.24, 0.8], [0, 0, Math.PI / 2]); });
  // 赤い屋根の家
  scatter(16, 32, 100, (x, y, z) => { if (!clear(x, z)) return false; b.origin(x, y - 0.3, z, rnd() * 6).box('#fff3dc', [0, 2.2, 0], [9, 4.6, 7]).add(ROOF, '#d8573c', { p: [0, 5.8, 0], s: [7.2, 3, 5.8] }).box('#8a5a40', [0, 1.5, 3.55], [1.8, 3, 0.15]).box('#7fc4e0', [-2.8, 2.6, 3.55], [1.5, 1.5, 0.12]).box('#7fc4e0', [2.8, 2.6, 3.55], [1.5, 1.5, 0.12]); });
  // 風車
  let w = 0; scatter(9, 34, 80, (x, y, z) => {
    if (!clear(x, z)) return false; const h = rnd() * 6, i = w++; b.origin(x, y - 0.5, z, h).add(new THREE.CylinderGeometry(2.6, 4.2, 15, 10), '#fff6e6', { p: [0, 7.5, 0] }).cone(['#d8573c', '#3f8fc4', '#e8a83a'][i % 3], [0, 17, 0], [3.4, 4, 3.4]).box('#8a5a40', [0, 1.8, 4], [2, 3.6, 0.6]);
    const k = new Builder(true); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2; k.box('#8a5a40', [Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0], [9, 0.3, 0.2], [0, 0, a]).box('#fffaf0', [Math.cos(a) * 5.4 - Math.sin(a) * 0.9, Math.sin(a) * 5.4 + Math.cos(a) * 0.9, 0.05], [6.6, 1.7, 0.1], [0, 0, a]); }
    const m = k.mesh(matte), g = new THREE.Group(); g.add(m); g.position.set(x + Math.sin(h) * 3.9, y + 14, z + Math.cos(h) * 3.9); g.rotation.y = h; scene.add(g); onUpdate((t) => { m.rotation.z = t * 0.8 + i; });
  });
  // わた雲：飛ぶ高さのあたりに浮かべる
  const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#c8dcf0', emissiveIntensity: 0.45, transparent: true, opacity: 0.93 });
  for (let i = 0; i < 26; i++) { const s = L * i / 26, side = i % 2 ? 1 : -1, p = track.at(s, side * (34 + rnd() * 30)); if (Math.abs(track.project(p.x, p.z).d) < 30) continue; const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(G.ball, cm); m.position.set((j - 2) * 2.7, (j % 2) * 1.1, (j % 3) - 1); m.scale.set(2.9, 2 + (j % 2) * 0.8, 2.3); g.add(m); } const y = p.y + 13 + rnd() * 14; scene.add(g); onUpdate((t) => { g.position.set(p.x + Math.sin(t * 0.08 + i) * 5, y + Math.sin(t * 0.4 + i) * 0.6, p.z); }); }

  // 犬の気球
  const balloon = (idx: number, x: number, z: number, high: number, s: number) => {
    const r = RACERS[idx], g = new THREE.Group(), k = new Builder(); k.ball(r.color, [0, 0, 0], [6, 6.6, 6]).cone(r.color, [0, -6, 0], [3.6, 5, 3.6], [Math.PI, 0, 0]).box('#b07a48', [0, -11.4, 0], [2.6, 2, 2.6]).box('#8a5a34', [0, -10.3, 0], [3, 0.3, 3]);
    for (let j = 0; j < 8; j++) { const a = j * 0.785; k.ball(j % 2 ? r.accent : '#fffaf0', [Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4], [1.75, 5.6, 1.75]); } for (const u of [-1, 1]) for (const v of [-1, 1]) k.cyl('#7a5a40', [u * 1.2, -9, v * 1.2], [0.07, 3, 0.07]);
    const h = dogHead(r); h.scale.setScalar(1.7); h.position.set(0, -10, 0); g.add(k.mesh(matte), h); g.scale.setScalar(s); scene.add(g); const y = groundY(x, z).y + high; onUpdate((t) => { g.position.set(x + Math.sin(t * 0.13 + idx) * 6, y + Math.sin(t * 0.5 + idx) * 1.6, z + Math.cos(t * 0.11 + idx) * 6); g.rotation.y = t * 0.12 + idx; });
  };
  [0.13, 0.2, 0.33, 0.56, 0.75, 0.82].forEach((q, i) => { const p = track.at(L * q, (i % 2 ? 1 : -1) * 34); if (Math.abs(track.project(p.x, p.z).d) > 26) balloon([1, 2, 3, 5, 6, 7][i], p.x, p.z, 27 + (i % 3) * 5, 1); });

  // 名物：さきちとさきちこの、ふたり乗りの大気球
  { const [x, z] = spots[1], g = new THREE.Group(), k = new Builder(); for (const s of [-1, 1]) k.ball('#ff6a7a', [s * 5.6, 5, 0], [8, 8, 6]); k.add(new THREE.ConeGeometry(12, 17, 28).scale(1, 1, 0.5), '#ff6a7a', { p: [0, -7.4, 0], r: [Math.PI, 0, 0] }).box('#b07a48', [0, -22, 0], [9, 4.4, 5]).box('#8a5a34', [0, -19.7, 0], [9.6, 0.6, 5.6]); for (const u of [-1, 1]) for (const v of [-1, 1]) k.cyl('#fff3dc', [u * 3.6, -17, v * 1.8], [0.12, 6, 0.12]);
    g.add(k.mesh(matte)); [0, 4].forEach((i, j) => { const h = dogHead(RACERS[i]); h.scale.setScalar(3.4); h.position.set(j ? 2.3 : -2.3, -18.8, 0.6); g.add(h); }); scene.add(g); const y = groundY(x, z).y + 34; onUpdate((t) => { g.position.set(x, y + Math.sin(t * 0.5) * 2, z); g.rotation.y = Math.sin(t * 0.16) * 1.6 + 1.5; }); }
  // 名物：さきちの顔の大ひまわり
  { const [x, z] = spots[0], y = groundY(x, z).y, g = new THREE.Group(), k = new Builder(); b.origin(x, y, z).cyl('#4f9038', [0, 13, 0], [1.3, 27, 1.3]).ball('#62a848', [6, 9, 0], [7, 0.9, 3.4], [0, 0, 0.4]).ball('#62a848', [-6, 13, 0], [7, 0.9, 3.4], [0, 0, -0.4]);
    for (let i = 0; i < 18; i++) { const a = i * 0.349; k.ball(i % 2 ? '#ffc81e' : '#ffdf4a', [Math.cos(a) * 11, Math.sin(a) * 11, i % 2 ? 0 : -0.5], [5, 2.1, 0.7], [0, 0, a]); } k.cyl('#7a4a28', [0, 0, 0], [8.6, 1.6, 8.6], [Math.PI / 2, 0, 0]); const h = dogHead(RACERS[0]); h.scale.setScalar(8.6); h.position.set(0, -4.6, 1); g.add(k.mesh(matte), h); g.position.set(x, y + 29, z); scene.add(g); onUpdate((t) => { g.rotation.set(0.1, Math.sin(t * 0.2) * 1.5 + 0.6, Math.sin(t * 0.9) * 0.05); }); }
  // 名物：じょうろで水をまくドスコイ
  { const [x, z] = spots[2], y = groundY(x, z).y, r = RACERS[3], g = new THREE.Group(), k = new Builder(), h = dogHead(r); h.scale.setScalar(4.6); h.position.set(0, 7, 0.4); k.ball(r.look.coat, [0, 4, 0], [3.8, 4, 3.4]).ball(r.look.chest, [0, 3.8, 1.2], [2.8, 3.1, 2.6]).box('#3f7fc0', [0, 2.6, 0.2], [6.6, 3, 6]).ball(r.look.coat, [3.6, 5, 2.4], [1.1, 1.1, 2.2]).cyl('#4fb0a0', [3.8, 5.4, 6], [1.5, 2.4, 1.5]).cyl('#4fb0a0', [3.8, 5.8, 8.4], [0.3, 3.4, 0.3], [1, 0, 0]).cone('#4fb0a0', [3.8, 6.9, 10], [0.9, 1, 0.9], [-2.1, 0, 0]); for (const u of [-1, 1]) k.ball(r.look.coat, [u * 1.9, 0.8, 1], [1.4, 0.9, 1.9]); const drops = new Builder(true); for (let i = 0; i < 16; i++) drops.ball('#a8e4ff', [3.8 + Math.sin(i * 2.4) * (0.4 + i * 0.07), 6.4 - i * 0.36, 10.4 + i * 0.13], 0.16); const dm = drops.mesh(matte, false); g.add(k.mesh(matte), h, dm); g.position.set(x, y, z); scene.add(g); onUpdate((t) => { g.rotation.y = -1.6 + Math.sin(t * 0.6) * 0.8; dm.position.y = -(t * 3 % 0.36); h.rotation.z = Math.sin(t * 1.5) * 0.1; }); }
}
const ROOF = new THREE.CylinderGeometry(0.4, 1, 1, 4).rotateY(Math.PI / 4);
const PETALS = new THREE.RingGeometry(0.4, 0.86, 22, 1); { const p = PETALS.attributes.position; for (let i = 23; i < 46; i++) if (i % 2) p.setXY(i, p.getX(i) * 0.72, p.getY(i) * 0.72); PETALS.computeVertexNormals(); }

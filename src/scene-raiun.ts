import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** 雷さまの雲海：わき立つ雲、太鼓、金の社、虹、雷さま姿のドスコイ */
export function raiun(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { along, scatter } = kit(ctx);

  // もくもく雲
  const puff = ['#ffffff', '#f3ebfb', '#e6d9f4', '#ffeadc'];
  scatter(230, 28, 170, (x, y, z, i) => { const s = 1.4 + rnd() * 2.6; if (Math.hypot(x + 208, z - 90) < 27) return; b.origin(x, y - 0.6, z, rnd() * 6).ball(puff[i % 4], [0, 0.6 * s, 0], [2.5 * s, 1.5 * s, 2 * s]).ball(puff[(i + 1) % 4], [1.8 * s, 0.4 * s, 0.4 * s], [1.6 * s, 1 * s, 1.5 * s]).ball(puff[i % 4], [-1.8 * s, 0.4 * s, -0.3 * s], [1.7 * s, 1.1 * s, 1.5 * s]); });
  for (let i = 0; i < 90; i++) { along((i + rnd() * 0.6) / 90, i % 2 ? 1 : -1, 2.6 + rnd() * 2); const s = 0.6 + rnd() * 0.6; b.ball(puff[i % 4], [0, 0.3, 0], [1.7 * s, 1 * s, 1.4 * s]).ball(puff[(i + 2) % 4], [1.2 * s, 0.2, 0.2], [1.1 * s, 0.7 * s, 1 * s]); }

  // 虹の橋
  ['#f2766b', '#f6a85a', '#f7dc6a', '#8fce7c', '#74b7e6', '#a08fd8'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(190 - i * 6, 3.1, 6, 70, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, fog: false, depthWrite: false })); m.position.set(cx + 120, -10, cz + 320); scene.add(m); });

  // 雷太鼓。順番に光って鳴るように見せる
  const ring = new Builder(); ring.cyl('#8e2f28', [0, 0, 0], [1.7, 1.7, 1.7], [Math.PI / 2, 0, 0]).cyl('#fff3dc', [0, 0, 0], [1.5, 1.84, 1.5], [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(1.65, 0.15, 6, 24), '#f2c14e', { p: [0, 0, 0.86] }).add(new THREE.TorusGeometry(1.65, 0.15, 6, 24), '#f2c14e', { p: [0, 0, -0.86] });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; for (const z of [-0.96, 0.96]) ring.ball('#33201f', [Math.cos(a) * 0.55, Math.sin(a) * 0.55, z], [0.46, 0.46, 0.08], [0, 0, a]); }
  const drum = ring.geometry();
  for (let i = 0; i < 22; i++) { const p = along(0.02 + i * 0.0445, i % 2 ? 1 : -1, 5.4); b.box('#a82f25', [-1.5, 1, 0], [0.3, 2.6, 0.5]).box('#a82f25', [1.5, 1, 0], [0.3, 2.6, 0.5]).ball('#ffffff', [0, 0, 0], [2.7, 0.9, 1.6]); const m = new THREE.Mesh(drum, matte); m.castShadow = true; m.position.set(p.x, p.y + 2.6, p.z); m.rotation.y = p.h; scene.add(m); onUpdate((t) => { m.scale.setScalar(1 + Math.max(0, Math.sin(t * 5 - i * 0.7)) ** 8 * 0.14); }); }

  // 金の社と赤い柱
  for (const [f, s] of [[0.035, -1], [0.18, 1], [0.29, 1], [0.4, -1], [0.5, 1], [0.62, -1], [0.74, 1], [0.86, 1], [0.97, -1]] as [number, number][]) {
    along(f, s, 14); b.ball('#ffffff', [0, 0, 0], [9.5, 2.4, 7.5]).box('#f4ead0', [0, 2.2, 0], [10, 0.8, 7.6]).box('#f2c14e', [0, 4.6, 0], [7.6, 4, 5.2]); for (const x of [-1, -0.33, 0.33, 1]) b.cyl('#c23a2c', [x * 4.3, 4.6, 3.1], [0.3, 4.2, 0.3]); lit.box('#fff0b8', [0, 4.4, 2.64], [4.6, 2.6, 0.06]);
    b.add(ROOF, '#5a4a9a', { p: [0, 7.9, 0], s: [8, 2.6, 6.2] }).box('#6f5fb4', [0, 6.7, 0], [11, 0.35, 8.4]); bone(b, '#f2c14e', [0, 9.5, 0], 3, 0.3);
  }

  // 雲の上の灯り
  for (let s = 6; s < L; s += 20) for (const x of [-1, 1]) { const p = track.at(s, x * 13.5); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); b.cyl('#f2c14e', [0, 0.8, 0], [0.13, 1.9, 0.13]); lit.ball(x > 0 ? '#ffe9a0' : '#d9c2ff', [0, 1.95, 0], 0.36); }

  // 名物：雷さま姿の大きなドスコイ。背中に太鼓の輪
  const gx = -208, gz = 90, gy = groundY(gx, gz).y, r = RACERS[3], g = new THREE.Group(), k = new Builder(), h = dogHead(r); h.scale.setScalar(6.4); h.position.set(0, 13.2, 1);
  for (const [x, z, q] of [[0, 0, 9], [-7, 1, 6], [7, 1, 6], [0, 6, 6], [-4, -5, 6], [5, -5, 6]]) k.ball('#ffffff', [x, 0.6, z], [q, q * 0.5, q * 0.8]);
  k.ball(r.look.coat, [0, 8, 0], [5.4, 6, 4.6]).ball(r.look.chest, [0, 7.6, 1.5], [4, 4.6, 3.6]).cyl('#f2c14e', [0, 4.4, 0.2], [5.3, 2, 4.6]); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.box('#33201f', [Math.cos(a) * 5.2, 4.4, 0.2 + Math.sin(a) * 4.5], [0.7, 1.4, 0.4], [0, -a + Math.PI / 2, 0.3]); }
  for (const x of [-1, 1]) k.cone('#f2c14e', [x * 1.9, 20.4, 1], [0.95, 3.4, 0.95], [0, 0, -x * 0.25]).ball(r.look.coat, [x * 6.4, 10, 2.6], [1.7, 1.7, 3.4], [0.4, 0, 0]).cyl('#c9a06a', [x * 6.4, 13.2, 5.4], [0.34, 6, 0.34], [0.7, 0, 0]).ball('#fff3dc', [x * 6.4, 15.4, 7.3], 0.9);
  g.add(h, k.mesh(matte)); const hoop = new THREE.Group(); hoop.add(new THREE.Mesh(new THREE.TorusGeometry(11, 0.35, 8, 40), new THREE.MeshStandardMaterial({ color: '#f2c14e' }))); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, m = new THREE.Mesh(drum, matte); m.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0); m.scale.setScalar(1.15); hoop.add(m); } hoop.position.set(0, 12, -5); g.add(hoop);
  g.position.set(gx, gy, gz); scene.add(g); onUpdate((t) => { hoop.rotation.z = t * 0.25; g.rotation.y = Math.PI + Math.sin(t * 0.2) * 1.2; g.position.y = gy + Math.sin(t * 0.7) * 0.7; });

  // ただよう雲
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  const cg = (() => { const q = new Builder(true); q.ball('#fff', [0, 0, 0], [7, 2, 4]).ball('#fff', [5, -0.3, 1], [4.4, 1.4, 3]).ball('#fff', [-5, -0.3, -1], [4.6, 1.5, 3]); return q.geometry(); })();
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(cg, mat), a = i * 0.45, R = 60 + (i % 5) * 32, y = 34 + (i % 4) * 7; scene.add(m); onUpdate((t) => { const u = a + t * 0.02; m.position.set(cx + Math.cos(u) * R, y, cz + Math.sin(u) * R); }); }
}
const ROOF = new THREE.CylinderGeometry(0.35, 1, 1, 4).rotateY(Math.PI / 4);

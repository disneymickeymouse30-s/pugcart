import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { TUNNEL_D } from './track';
import { canvasTex, DISPLAY, type Ctx } from './world';

export const SAKURA_TEXT = '花より団子駅さくら';

/** さくら鉄道：桜並木、菜の花、線路とトンネル、駅、かやぶきの家、犬のぼり、花見の宴 */
export function sakura(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { facing, along, scatter, fall } = kit(ctx);
  fall(['#ffc2d6', '#ffe0ea', '#ff9fc0'], 620, 1.5);
  const spots: [number, number, number][] = [[-70, 112, 27], [-190, 118, 27], [-208, -92, 20]];
  const onRail = (x: number, z: number) => track.rails.some((r) => { const p = track.at(r.s), dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.tx + dz * p.tz) < 9 && Math.abs(dz * p.tx - dx * p.tz) < TUNNEL_D + 16; });
  const clear = (x: number, z: number) => !onRail(x, z) && spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r);

  const pink = ['#ffb7cf', '#ffc9dc', '#ff9fc0', '#ffdbe6'];
  const tree = (s: number, i: number) => { b.cyl('#6a4a48', [0, 1.7 * s, 0], [0.36 * s, 3.8 * s, 0.36 * s]).cyl('#6a4a48', [0.7 * s, 3.4 * s, 0], [0.2 * s, 2 * s, 0.2 * s], [0, 0, -0.8]).ball(pink[i % 4], [0, 5 * s, 0], [2.5 * s, 1.8 * s, 2.5 * s]).ball(pink[(i + 1) % 4], [1.7 * s, 4.4 * s, 0.6 * s], [1.7 * s, 1.2 * s, 1.7 * s]).ball(pink[(i + 2) % 4], [-1.6 * s, 4.5 * s, -0.5 * s], [1.8 * s, 1.3 * s, 1.7 * s]); };
  // 道ぞいの桜並木と、野の桜
  for (let i = 0; i < 90; i++) { const sd = i % 2 ? 1 : -1, off = 5.5 + rnd() * 2, p = track.at(L * i / 90, sd * (11.5 + off)); if (onRail(p.x, p.z) || Math.abs(track.project(p.x, p.z).d) < 15) continue; along(i / 90, sd, off); tree(1 + rnd() * 0.35, i); }
  scatter(100, 26, 150, (x, y, z, i) => { if (!clear(x, z)) return false; b.origin(x, y - 0.2, z, rnd() * 6); const s = 1 + rnd() * 0.8; if (i % 4) tree(s, i); else b.cyl('#7a5a40', [0, 1.4 * s, 0], [0.32 * s, 3 * s, 0.32 * s]).ball('#6cae58', [0, 4 * s, 0], [2 * s, 2.2 * s, 2 * s]); });
  // 菜の花
  scatter(620, 14, 48, (x, y, z) => { if (onRail(x, z)) return false; b.origin(x, y, z, rnd() * 6); const h = 0.7 + rnd() * 0.5; b.box('#7ab84a', [0, h / 2, 0], [0.12, h, 0.12]).ball('#ffe03d', [0, h + 0.1, 0], [0.34, 0.24, 0.34]); });

  // 線路、土手、トンネルの山
  for (const r of track.rails) {
    const p = track.at(r.s); b.origin(p.x, p.y, p.z, p.h);
    b.box('#a8937c', [0, -0.75, 0], [TUNNEL_D * 2 + 6, 1.3, 5.4]); for (const z of [-0.95, 0.95]) b.box('#8f9aa8', [0, 0.05, z], [TUNNEL_D * 2 + 4, 0.14, 0.2]);
    for (let x = -TUNNEL_D; x <= TUNNEL_D; x += 1.7) if (Math.abs(x) > 12) b.box('#7a5a48', [x, -0.04, 0], [0.6, 0.16, 3.4]); for (const z of [-2.4, 2.4]) b.box('#ffd23d', [0, 0.03, z], [15, 0.06, 0.3]); b.box('#c9b49a', [0, 0.02, 0], [23, 0.05, 4.2]);
    for (const x of [-1, 1]) {
      const X = x * (TUNNEL_D + 8.5); b.ball('#7ab254', [X, 0, 0], [10.5, 11, 13]).ball('#8cc062', [X + x * 5, 0, 7], [9, 7, 8]).ball('#8cc062', [X + x * 4, 0, -8], [9, 8, 8]);
      b.add(new THREE.TorusGeometry(3.4, 0.75, 6, 16, Math.PI), '#c9b8a4', { p: [x * (TUNNEL_D - 1.8), 2.2, 0], r: [0, Math.PI / 2, 0] }).box('#c9b8a4', [x * (TUNNEL_D - 1.8), 1, -3.4], [1.5, 2.6, 1.5]).box('#c9b8a4', [x * (TUNNEL_D - 1.8), 1, 3.4], [1.5, 2.6, 1.5]).box('#2a2028', [x * (TUNNEL_D - 1.5), 2.6, 0], [0.4, 5.6, 6]);
    }
  }
  // 駅
  const st = canvasTex(512, 128, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#e86a4a'; g.fillRect(0, 104, 512, 24); g.fillStyle = '#33201f'; g.font = `62px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('花より団子駅', 256, 54, 480); }), sm = new THREE.MeshBasicMaterial({ map: st });
  for (const [f, s] of [[0.03, 1], [0.27, -1], [0.38, 1], [0.52, -1], [0.7, 1], [0.88, -1]] as [number, number][]) { const p = track.at(L * f, s * 21); if (!clear(p.x, p.z) || Math.abs(track.project(p.x, p.z).d) < 18) continue; const q = facing(f, s, 9.5); b.box('#c9b8a4', [0, 0.4, 1], [15, 1, 6]).box('#e8d2b0', [0, 2.8, 2], [9, 4, 3.6]).box('#a8483c', [0, 5.4, 0.6], [16, 0.4, 7.4], [0.12, 0, 0]).box('#8a6248', [3, 1.4, -0.6], [4, 0.3, 1]); for (const x of [-6.8, 6.8]) b.cyl('#8a6248', [x, 2.8, -1.4], [0.2, 4.8, 0.2]); lit.box('#fff0b8', [-2.4, 3, 0.16], [2.4, 1.6, 0.06]).box('#fff0b8', [2.4, 3, 0.16], [2.4, 1.6, 0.06]); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), sm); m.position.set(q.x - Math.sin(q.h) * 3, q.y + 6.2, q.z - Math.cos(q.h) * 3); m.rotation.y = q.h + Math.PI; scene.add(m); }
  // かやぶきの家
  scatter(20, 30, 100, (x, y, z) => { if (!clear(x, z) || !clear(x + 8, z) || !clear(x - 8, z)) return false; b.origin(x, y - 0.3, z, rnd() * 6).box('#f0dcc0', [0, 1.9, 0], [9, 4, 7]).add(ROOF, '#a8845a', { p: [0, 6.2, 0], s: [7.6, 5, 6.2] }).box('#7a5a40', [0, 8.8, 0], [4, 0.6, 1]).box('#7a5a40', [0, 1.6, 3.55], [2, 3, 0.15]); });

  // 犬のぼり
  RACERS.slice(0, 6).forEach((r, n) => {
    const f = 0.13 + n * 0.145, p = track.at(L * f, (n % 2 ? 1 : -1) * 21); if (!clear(p.x, p.z)) return; const y = groundY(p.x, p.z).y; b.origin(p.x, y, p.z).cyl('#c9a27a', [0, 8, 0], [0.18, 17, 0.18]).ball('#f2c14e', [0, 16.8, 0], 0.5);
    [r.look.coat, '#e86a4a', '#4a9ad0'].forEach((c, i) => { const k = new Builder(true); for (let j = 0; j < 4; j++) k.cyl(j % 2 ? '#fff6e8' : c, [1.2 + j * 1.25, 0, 0], [0.85 - j * 0.08, 1.25, 0.85 - j * 0.08], [0, 0, Math.PI / 2]); const m = k.mesh(matte), g = new THREE.Group(); g.add(m); if (!i) { const h = dogHead(r); h.scale.setScalar(1.6); h.rotation.y = -Math.PI / 2; h.position.set(0.5, -0.7, 0); g.add(h); } g.position.set(p.x, y + 15 - i * 2.3, p.z); scene.add(g); onUpdate((t) => { g.rotation.set(0, Math.sin(t * 0.5 + n) * 0.5, Math.sin(t * 2.2 + i + n) * 0.12 - 0.08); }); });
  });

  // 名物：花見の宴。巨大な桜の下で、ドスコイが三色だんごをほおばる
  const [gx, gz] = spots[0], gy = groundY(gx, gz).y, g = new THREE.Group(), k = new Builder(), r = RACERS[3], h = dogHead(r); h.scale.setScalar(5.6); h.position.set(0, 9, 1);
  k.box('#4a86c8', [0, 0.3, 3], [30, 0.5, 20]).ball(r.look.coat, [0, 5, 0], [4.6, 4.8, 4]).ball(r.look.chest, [0, 4.8, 1.6], [3.4, 3.7, 3]).cyl('#e4452f', [0, 3.4, 0.2], [4.7, 1.6, 4.2]);
  for (const x of [-1, 1]) k.ball(r.look.coat, [x * 2.6, 1.3, 3.6], [1.5, 1.2, 2.2]); k.ball(r.look.coat, [4.8, 6.6, 2.6], [1.4, 1.4, 2.8], [-0.5, 0, 0]).cyl('#d8b48a', [4.8, 9, 5], [0.2, 10, 0.2], [0.35, 0, 0]);
  ['#ff9fc0', '#fffaf0', '#8cc062'].forEach((c, i) => k.ball(c, [4.8, 12.8 - i * 2.2, 6.4 - i * 0.8], 1.35)); for (const x of [-9, -6]) k.box('#33201f', [x, 1.2, 6], [2.6, 1.4, 2.6]).box('#e4452f', [x, 2, 6], [2.2, 0.3, 2.2]).ball('#f2c14e', [x, 2.3, 6], [0.7, 0.4, 0.7]);
  k.cyl('#6a4a48', [-6, 9, -8], [2, 20, 2]).cyl('#6a4a48', [-1, 17, -8], [1, 12, 1], [0, 0, -0.9]); [[-6, 22, -8, 9], [3, 21, -7, 8], [-14, 19, -8, 7], [-4, 26, -9, 7], [9, 18, -8, 5]].forEach(([x, y, z, q], i) => k.ball(pink[i % 4], [x, y, z], [q, q * 0.66, q * 0.8]));
  g.add(k.mesh(matte), h); g.position.set(gx, gy, gz); g.rotation.y = 1.5; scene.add(g); onUpdate((t) => { h.rotation.z = Math.sin(t * 1.4) * 0.12; h.rotation.x = Math.sin(t * 2.8) * 0.05; });
  // 名物：ベレー帽のブブが、桜を描く
  const [ax, az] = spots[2], ay = groundY(ax, az).y, q = RACERS[1], a = new THREE.Group(), w = new Builder(), ah = dogHead(q); ah.scale.setScalar(4); ah.position.set(-4, 6.4, 0); ah.rotation.y = 0.7;
  w.ball(q.look.coat, [-4, 3.6, 0], [3.1, 3.6, 2.8]).ball(q.look.chest, [-3.2, 3.4, 0.9], [2.2, 2.7, 2.1]).ball(q.look.coat, [-1.2, 4.8, 1], [2.2, 0.9, 0.9], [0, 0, 0.4]).cyl('#c9a27a', [0.6, 5.8, 1.1], [0.14, 2.4, 0.14], [0, 0, -1.1]).box('#fffaf0', [5, 5.6, 0], [0.4, 7, 9], [0, 0, 0.12]).ball('#ffb7cf', [4.7, 6.6, 0], [0.3, 1.9, 2.6], [0, 0, 0.12]).box('#6a4a48', [4.75, 4.2, 0], [0.2, 2.6, 0.5], [0, 0, 0.12]); for (const z of [-3, 3]) w.cyl('#8a6248', [5.6, 3.6, z], [0.2, 8, 0.2], [0, 0, 0.15]);
  a.add(w.mesh(matte), ah); a.position.set(ax, ay, az); a.rotation.y = 0.4; scene.add(a); bone(b.origin(ax, ay, az), '#fff3dc', [0, 0.5, 7], 4, 0.5);
  // 大桜
  const [tx, tz] = spots[1]; b.origin(tx, groundY(tx, tz).y - 0.4, tz); b.cyl('#6a4a48', [0, 8, 0], [2.6, 18, 2.6]).cone('#6a4a48', [0, 2, 0], [5, 7, 5]); for (let i = 0; i < 9; i++) { const u = i * 0.7; b.ball(pink[i % 4], [Math.cos(u) * 9, 19 + (i % 3) * 3, Math.sin(u) * 9], [7, 4.6, 7]); } b.ball('#ffc9dc', [0, 26, 0], [10, 6, 10]);
}
const ROOF = new THREE.CylinderGeometry(0.4, 1, 1, 4).rotateY(Math.PI / 4);

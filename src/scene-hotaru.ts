import * as THREE from 'three';
import { Builder, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** ほたるの森：大木、光る花、小川、木の上の家、いびきをかいて眠る大きなさきち */
export function hotaru(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { along, scatter, fall } = kit(ctx);
  fall(['#e9ff8a', '#c8ff7a', '#fff7b0'], 45, -0.35);

  // 大木
  const leaf = ['#2f6f4c', '#3a8052', '#27614a', '#4a9058'];
  scatter(170, 19, 150, (x, y, z, i) => {
    const s = 1 + rnd() * 1.1; if (Math.hypot(x - 46, z - 62) < 24) return; b.origin(x, y - 0.4, z, rnd() * 6).cyl('#5a4436', [0, 3.4 * s, 0], [0.55 * s, 7.4 * s, 0.55 * s]).cone('#5a4436', [0, 0.6 * s, 0], [1.2 * s, 2.2 * s, 1.2 * s]);
    b.ball(leaf[i % 4], [0, 8 * s, 0], [3.2 * s, 2.3 * s, 3.2 * s]).ball(leaf[(i + 1) % 4], [1.9 * s, 6.8 * s, 0.8 * s], [2 * s, 1.4 * s, 2 * s]).ball(leaf[(i + 2) % 4], [-1.8 * s, 7 * s, -0.8 * s], [2.1 * s, 1.5 * s, 2 * s]);
  });
  // しだと草
  scatter(230, 15, 60, (x, y, z, i) => { b.origin(x, y, z, rnd() * 6); for (let k = 0; k < 5; k++) { const a = k * 1.26; b.cone(i % 2 ? '#5fae5c' : '#4a9a58', [Math.cos(a) * 0.5, 0.45, Math.sin(a) * 0.5], [0.16, 1.5, 0.16], [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]); } });
  // 光るつりがね草
  const bell = ['#8fe8ff', '#ffc2ea', '#fff2a0'];
  for (let i = 0; i < 64; i++) {
    along((i + rnd() * 0.6) / 64, i % 2 ? 1 : -1, 3 + rnd() * 4); const h = 1.7 + rnd() * 1.3;
    b.cyl('#4a9a58', [0, h / 2, 0], [0.08, h, 0.08]).cyl('#4a9a58', [0.35, h, 0], [0.06, 0.8, 0.06], [0, 0, Math.PI / 2]); lit.cone(bell[i % 3], [0.72, h - 0.36, 0], [0.42, 0.75, 0.42]).ball('#ffffff', [0.72, h - 0.78, 0], 0.13);
  }
  // 小川：道のくぼみに沿った水面と、丸木の柵
  for (const f of [0.13, 0.38, 0.5, 0.78]) for (const s of [-1, 1]) {
    const p = track.at(L * f, s * 24), y = groundY(p.x, p.z).y, m = new THREE.Mesh(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2).scale(9, 1, 5.5), WATER); m.position.set(p.x, y + 0.5, p.z); m.rotation.y = p.h; scene.add(m);
    for (const o of [b, lit]) o.origin(p.x, y, p.z, p.h); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; b.ball(i % 2 ? '#5f7470' : '#728783', [Math.cos(a) * 9, 0.3, Math.sin(a) * 5.5], [1.1, 0.7, 1]); }
    for (let i = 0; i < 5; i++) { const x = (rnd() - 0.5) * 11, z = (rnd() - 0.5) * 6; b.cyl('#4fa05c', [x, 0.56, z], [0.8, 0.06, 0.8]); if (i % 2) lit.ball('#ffd0ee', [x, 0.78, z], [0.34, 0.26, 0.34]); }
  }
  // 木の上の家
  for (const [f, s] of [[0.03, 1], [0.2, 1], [0.33, 1], [0.54, -1], [0.66, 1], [0.82, -1], [0.96, 1]] as [number, number][]) {
    along(f, s, 10); b.cyl('#6b5040', [0, 5, 0], [1.9, 11, 1.9]).cone('#6b5040', [0, 1, 0], [3.4, 4, 3.4]).cyl('#8f6c4c', [0, 7, 0], [4.6, 0.4, 4.6]).cyl('#c9a274', [0, 9, 0], [3, 3.8, 3]).cone('#b5503f', [0, 12.6, 0], [4.5, 3.8, 4.5]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.cyl('#8f6c4c', [Math.cos(a) * 4.3, 7.7, Math.sin(a) * 4.3], [0.1, 1.2, 0.1]); }
    lit.box('#ffe09a', [0, 9, 2.86], [1.3, 1.9, 0.4]).ball('#ffe09a', [-2, 9.4, 2.1], [0.5, 0.5, 0.4]).ball('#ffe09a', [2, 9.4, 2.1], [0.5, 0.5, 0.4]); for (let i = 0; i < 7; i++) b.box('#8f6c4c', [2.3, 0.6 + i * 0.95, 1.7], [1.1, 0.12, 0.3]);
  }
  // 道ぞいのちょうちん
  for (let s = 8; s < L; s += 24) for (const x of [-1, 1]) { const p = track.at(s, x * 13.6); for (const o of [b, lit]) o.origin(p.x, p.y - 0.2, p.z, p.h); b.cyl('#7a5a3f', [0, 1.5, 0], [0.12, 3.2, 0.12]); lit.ball('#ffc56b', [0, 3.2, 0], [0.42, 0.52, 0.42]); }

  // 名物：いびき世界一。眠る大きなさきちと鼻ちょうちん
  const gx = 46, gz = 62, gy = groundY(gx, gz).y, r = RACERS[0], g = new THREE.Group(), k = new Builder(), h = dogHead(r); h.scale.setScalar(6.6); h.position.set(0, 3.2, 7.4); h.rotation.set(0.12, 0, 0.16);
  k.ball(r.look.coat, [0, 4, -2], [7, 5.6, 8.6]).ball('#4aa07a', [0, 5.2, -4], [7.4, 5.4, 7.4]).box('#fff3dc', [0, 0.6, 8], [15, 1.6, 9]); for (const x of [-1, 1]) k.ball(r.look.coat, [x * 5, 1.6, 6], [1.8, 1.4, 3]).ball('#f2c14e', [x * 3.6, 9, -3.5], [1.1, 0.6, 1.1]);
  // 閉じたまぶた（頭の子にして、目をすっぽり覆う）
  const lid = new Builder(), e = 0.142 * r.look.eye;
  for (const x of [-1, 1]) { const ex = x * 0.285 * r.look.headW; lid.ball('#5a4238', [ex, 0.455, 0.35], [e * 1.28, e * 1.24, e * 1.46]).add(new THREE.TorusGeometry(e * 0.66, e * 0.1, 6, 14, Math.PI * 0.8), '#e9c9a0', { p: [ex, 0.455 + e * 0.3, 0.35 + e * 1.36], r: [0.1, x * 0.12, Math.PI * 1.1] }); }
  h.add(lid.mesh(matte));
  const body = k.mesh(matte); g.add(h, body); g.position.set(gx, gy, gz); g.rotation.y = -1.75; scene.add(g);
  const bubble = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#d9f6ff', transparent: true, opacity: 0.55, roughness: 0.05 })); g.add(bubble);
  onUpdate((t) => { const q = Math.sin(t * 1.1) * 0.5 + 0.5; body.scale.y = 1 + q * 0.035; bubble.scale.setScalar(0.5 + q * 1.9); bubble.position.set(1.6 + q * 1.4, 5.2 + q * 0.5, 14.6 + q * 1.5); });
}
const WATER = new THREE.MeshBasicMaterial({ color: '#3f93a6' });

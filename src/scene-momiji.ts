import * as THREE from 'three';
import { matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

const LEAF = ['#d8432f', '#e8743a', '#f0a63c', '#c9342c', '#e9c04a'];
const TILE = '#4a4857', TILE2 = '#5c5a6c', RED = '#b03427', WALL = '#f6ecd8';

/** もみじの古都：散る紅葉、五重塔、町家と土塀、竹林、狛犬、金の犬の池 */
export function momiji(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { along, scatter, fall } = kit(ctx);
  fall(LEAF);

  // もみじ
  scatter(190, 20, 150, (x, y, z, i) => {
    const s = 0.85 + rnd() * 0.8, c = LEAF[i % 5], c2 = LEAF[(i + 1) % 5]; b.origin(x, y - 0.3, z, rnd() * 6).cyl('#6b4536', [0, 1.7 * s, 0], [0.26 * s, 3.8 * s, 0.26 * s], [0, 0, 0.08]);
    b.ball(c, [0, 4.6 * s, 0], [2.3 * s, 1.5 * s, 2.3 * s]).ball(c2, [1.4 * s, 3.8 * s, 0.6 * s], [1.5 * s, 1 * s, 1.5 * s]).ball(c, [-1.3 * s, 3.9 * s, -0.7 * s], [1.6 * s, 1.1 * s, 1.5 * s]);
    b.cyl(c2, [0, 0.36, 0], [2.2 * s, 0.05, 2.2 * s]);
  });

  /** 反りのある瓦屋根 */
  const roof = (y: number, w: number, d: number, h: number) => { b.add(HIP, TILE, { p: [0, y + h / 2, 0], s: [w * 0.71, h, d * 0.71] }).box(TILE2, [0, y, 0], [w, 0.3, d]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(TILE2, [x * w * 0.48, y + 0.28, z * d * 0.48], [1, 0.3, 1], [z * -0.3, 0, x * 0.3]); };

  // 町家
  for (const [f, s] of [[0.02, -1], [0.04, 1], [0.06, -1], [0.085, 1], [0.3, 1], [0.47, -1], [0.65, 1], [0.7, -1], [0.745, 1], [0.93, -1], [0.95, 1], [0.975, -1]] as [number, number][]) {
    along(f, s, 12); b.box('#8d8478', [0, 0, 0], [10.6, 1.4, 7.4]).box(WALL, [0, 2.6, 0], [9.6, 4.2, 6.4]);
    for (let i = -6; i <= 6; i++) b.box('#5f3a2c', [i * 0.74, 1.9, 3.26], [0.16, 2.8, 0.1]); b.box('#5f3a2c', [0, 3.5, 3.28], [9.6, 0.3, 0.14]);
    lit.box('#ffdf9c', [0, 1.9, 3.23], [8.6, 2.5, 0.04]); roof(4.9, 11.6, 8.6, 2.4);
    b.cyl('#d8412f', [3.9, 2.4, 3.9], [0.42, 1.3, 0.42]).cyl('#33201f', [3.9, 3.1, 3.9], [0.3, 0.14, 0.3]);
  }

  // 白い土塀
  for (let s = 0; s < L; s += 7) {
    const i = Math.round(s / 7); if (i % 9 > 5) continue; const side = Math.floor(i / 9) % 2 ? 1 : -1, p = track.at(s, side * 15.6); if (groundY(p.x, p.z).d < 13.5) continue;
    b.origin(p.x, p.y - 0.8, p.z, p.h).box(WALL, [0, 1.1, 0], [0.6, 2.4, 7.2]).box('#c9a06a', [0, 0.4, 0], [0.7, 0.8, 7.2]).box(TILE, [0, 2.5, 0], [1.6, 0.35, 7.3]).box(TILE2, [0, 2.8, 0], [0.7, 0.35, 7.3]);
  }

  // 竹林
  scatter(170, 19, 60, (x, y, z) => {
    if (Math.sin(x * 0.035) + Math.cos(z * 0.04) < 0.7) return false;
    const h = 9 + rnd() * 5, t = (rnd() - 0.5) * 0.16; b.origin(x, y - 0.3, z, rnd() * 6).cyl('#7fae55', [0, h / 2, 0], [0.2, h, 0.2], [0, 0, t]);
    for (let k = 0; k < 3; k++) b.cone(k % 2 ? '#8fbf5c' : '#6d9c48', [-Math.sin(t) * h * 0.45, h * (0.72 + k * 0.13), 0], [1.1, 1.5, 1.1]);
  });

  // 石灯籠
  for (let s = 10; s < L; s += 32) for (const x of [-1, 1]) { const p = track.at(s, x * 13.7); for (const o of [b, lit]) o.origin(p.x, p.y - 0.2, p.z, p.h); b.cyl('#a7a39b', [0, 0.7, 0], [0.26, 1.5, 0.26]).box('#a7a39b', [0, 1.5, 0], [1, 0.2, 1]).cone('#8f8b84', [0, 2.65, 0], [0.95, 0.65, 0.95]); lit.box('#ffcf7a', [0, 1.95, 0], [0.62, 0.72, 0.62]); }

  // 狛犬ならぬ「こまパグ」。スタートと門の前に一対
  const stone = [1, 5].map((i) => dogHead(RACERS[i], '#b5b0a6').geometry), pug = dogHead(RACERS[0], '#b5b0a6').geometry;
  for (const [n, f] of [0.012, ...track.gates.map((g) => g.s / L - 0.016)].entries()) for (const side of [-1, 1]) {
    const p = along(f, side, 4.2); b.box('#8f8b84', [0, 0.8, 0], [2.2, 2, 2.2]).ball('#b5b0a6', [0, 2.6, -0.1], [0.85, 1.1, 0.8]); for (const x of [-0.45, 0.45]) b.cyl('#b5b0a6', [x, 2.3, 0.6], [0.22, 1.2, 0.22]);
    b.add(new THREE.TorusGeometry(0.72, 0.16, 6, 14), '#d8412f', { p: [0, 3.2, 0.1], r: [Math.PI / 2 - 0.2, 0, 0] });
    const h = new THREE.Mesh(side > 0 || n % 2 ? pug : stone[n % 2], matte); h.scale.setScalar(1.7); h.position.set(p.x, p.y + 3.5, p.z); h.rotation.y = p.h; h.castShadow = true; scene.add(h);
  }

  // 名物：五重塔。てっぺんに金の犬
  const tx = -36, tz = 92, ty = groundY(tx, tz).y; b.origin(tx, ty, tz, 0.3); lit.origin(tx, ty, tz, 0.3); b.box('#a7a39b', [0, 0.4, 0], [14, 2, 14]);
  for (let i = 0; i < 5; i++) {
    const w = 9 - i * 1.1, y = 1.4 + i * 4.5; b.box(WALL, [0, y + 1.5, 0], [w, 3.1, w]); for (const x of [-1, -0.33, 0.33, 1]) for (const z of [-1, 1]) b.box(RED, [x * w * 0.49, y + 1.5, z * w * 0.49], [0.36, 3.2, 0.36]).box(RED, [z * w * 0.49, y + 1.5, x * w * 0.49], [0.36, 3.2, 0.36]);
    b.box(RED, [0, y + 0.3, 0], [w + 1.6, 0.26, w + 1.6]); for (const z of [-1, 1]) lit.box('#ffd98f', [0, y + 1.7, z * (w / 2 + 0.03)], [w * 0.26, 1.7, 0.05]); roof(y + 3.3, w + 5, w + 5, 1.7);
  }
  b.cyl('#d8a53a', [0, 26.6, 0], [0.16, 5.6, 0.16]); for (let i = 0; i < 5; i++) b.cyl('#e8b84a', [0, 25.6 + i * 0.6, 0], [0.75 - i * 0.08, 0.14, 0.75 - i * 0.08]);
  const top = dogHead(RACERS[0], '#f2c14e'); top.scale.setScalar(2); top.position.set(tx, ty + 29.6, tz); scene.add(top); onUpdate((t) => { top.rotation.y = t * 0.5; });

  // 名物：金の犬の舎と池
  const gx = -118, gz = -58, gy = groundY(gx, gz).y;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2).scale(17, 1, 12), new THREE.MeshBasicMaterial({ color: '#7fb9b0' })); pond.position.set(gx, gy + 0.35, gz); scene.add(pond);
  b.origin(gx, gy, gz); for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2; b.ball(i % 2 ? '#8f8b84' : '#a7a39b', [Math.cos(a) * 17, 0.2, Math.sin(a) * 12], [1.5, 0.8, 1.3]); }
  for (let i = 0; i < 40; i++) b.cyl(LEAF[i % 5], [(rnd() - 0.5) * 26, 0.38, (rnd() - 0.5) * 16], [0.3, 0.04, 0.22]);
  for (let i = 0; i < 2; i++) { const w = 9 - i * 2.6, y = 0.6 + i * 4; b.box('#e9b640', [0, y + 1.6, 0], [w, 3, w * 0.8]).box('#c48f2a', [0, y + 0.2, 0], [w + 2, 0.3, w * 0.8 + 2]); lit.box('#fff0b8', [0, y + 1.7, w * 0.4 + 0.03], [w * 0.7, 1.6, 0.05]).box('#fff0b8', [0, y + 1.7, -w * 0.4 - 0.03], [w * 0.7, 1.6, 0.05]); roof(y + 3.4, w + 4, w * 0.8 + 4, 1.5); }
  const gold = dogHead(RACERS[0], '#f2c14e'); gold.scale.setScalar(1.7); gold.position.set(gx, gy + 10.6, gz); scene.add(gold); onUpdate((t) => { gold.rotation.y = Math.sin(t * 0.3) * 2; });
}
const HIP = new THREE.CylinderGeometry(0.32, 1, 1, 4).rotateY(Math.PI / 4);

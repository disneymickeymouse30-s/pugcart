import * as THREE from 'three';
import { Builder, G, shiny } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { WALL_D } from './track';
import { canvasTex, DISPLAY, type Ctx } from './world';

const NEON = ['いびき屋', '夜食', '肉球湯', '鼻歌', '毛づくろい', '満腹'];
const NEON_C = ['#ff7f9a', '#6ff0dc', '#ffcf6b', '#a9b4ff', '#ff9a5c', '#9cf07f'];
export const OKUJO_TEXT = NEON.join('');
const BASE = -34, EDGE = WALL_D + 5;

/** 夜の屋上庭園：ビル街の上の庭、パグ模様の月、犬の気球 */
export function okujo({ track, scene, b, lit, rnd, cx, cz, L, onUpdate }: Ctx) {
  // 窓の明かり（24m×26m分）
  const win = canvasTex(512, 512, (g) => {
    g.fillStyle = '#2a2e5e'; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
      const r = rnd(); g.fillStyle = r < 0.3 ? '#ffd98a' : r < 0.42 ? '#ffb27a' : r < 0.5 ? '#a8d8ff' : '#1b2048';
      g.fillRect(x * 64 + 12, y * 64 + 13, 40, 36); g.fillStyle = '#2a2e5e'; g.fillRect(x * 64 + 30, y * 64 + 13, 4, 36);
    }
  });
  win.wrapS = win.wrapT = THREE.RepeatWrapping;
  const pos: number[] = [], uv: number[] = [];
  const wall = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, u: number, len: number, base = BASE) => {
    const v = (y: number) => y / 26, a = u / 24, e = (u + len) / 24;
    pos.push(x0, base, z0, x1, base, z1, x1, y1, z1, x0, base, z0, x1, y1, z1, x0, y0, z0);
    uv.push(a, v(base), e, v(base), e, v(y1), a, v(base), e, v(y1), a, v(y0));
  };

  // コースを支えるビルの外壁
  for (const s of [-1, 1]) for (let i = 0; i < track.n; i += 2) {
    const a = track.at(i / track.n * L, s * EDGE), c = track.at((i + 2) / track.n * L, s * EDGE);
    wall(a.x, a.z, a.y, c.x, c.z, c.y, i / track.n * Math.round(L / 24) * 24, 2 / track.n * L);
  }

  // まわりのビル
  const roofs = ['#4a4a78', '#5a4f7c', '#3f4a70'], blocks: [number, number, number][] = [];
  for (let tries = 0; blocks.length < 95 && tries < 4000; tries++) {
    const x = cx + (rnd() - 0.5) * 520, z = cz + (rnd() - 0.5) * 480, w = 9 + rnd() * 9, r = w * 1.45, p = track.project(x, z);
    const d = Math.hypot(x - track.at(p.s).x, z - track.at(p.s).z);
    if (d < EDGE + r || blocks.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + r)) continue;
    blocks.push([x, z, r]);
    const y = d < 50 ? p.y - 4 - rnd() * 14 : -6 + rnd() * 34;
    for (const [ax, az, bx, bz] of [[-w, w, w, w], [w, w, w, -w], [w, -w, -w, -w], [-w, -w, -w, w]]) wall(x + ax, z + az, y, x + bx, z + bz, y, blocks.length * 6, w * 2);
    b.origin(x, y, z).box(roofs[blocks.length % 3], [0, -0.2, 0], [w * 2 + 0.6, 0.5, w * 2 + 0.6]);
    const kind = blocks.length % 4;
    if (kind === 0) { // 給水タンク
      b.cyl('#c9b7a8', [0, 4, 0], [2.4, 3.6, 2.4]).cone('#a5676a', [0, 6.6, 0], [2.7, 1.6, 2.7]);
      for (const q of [-1, 1]) for (const k of [-1, 1]) b.cyl('#6a6688', [q * 1.5, 1.1, k * 1.5], [0.14, 2.4, 0.14]);
    } else if (kind === 1) { // 庭
      b.box('#4f8a68', [0, 0.2, 0], [w * 1.7, 0.4, w * 1.7]);
      for (let k = 0; k < 4; k++) { const tx = (rnd() - 0.5) * w * 1.3, tz = (rnd() - 0.5) * w * 1.3; b.cyl('#6a4a48', [tx, 1.2, tz], [0.2, 2.2, 0.2]).add(G.blob, k % 2 ? '#5fa878' : '#d98aa5', { p: [tx, 3.2, tz], s: 1.6 }); }
    } else { b.box('#8d8aa8', [w * 0.3, 1.1, 0], [3, 2.2, 2.2]).cyl('#a9a6c4', [-w * 0.4, 3.5, 0], [0.09, 7, 0.09]); lit.origin(x, y, z).ball('#ff6a6a', [-w * 0.4, 7, 0], 0.28); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: win, side: THREE.DoubleSide })));

  // 下の道を流れる車の灯り
  for (let i = 0; i < 260; i++) lit.origin(cx + (Math.floor(rnd() * 12) - 5.5) * 44, BASE + 0.6, cz + (rnd() - 0.5) * 520).box(i % 2 ? '#fff0b8' : '#ff6a5a', [0, 0, 0], [0.9, 0.5, 1.8]);

  // 花壇と小さな木
  const flower = ['#ff9ab8', '#ffd76b', '#c7a5ff', '#fff3dc'];
  let n = 0;
  for (const s of [-1, 1]) for (let q = 4; q < L; q += 7.5, n++) {
    const p = track.at(q, s * (WALL_D + 3)); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h);
    if (n % 5 === 4) { // 自動販売機
      b.box(NEON_C[n % 6], [s * 0.6, 1.3, 0], [1.3, 2.6, 1.6]); lit.box('#f4fbff', [s * 0.6 - s * 0.67, 1.7, 0], [0.06, 1.2, 1.3]);
      for (let k = 0; k < 4; k++) b.box(flower[k], [s * 0.6 - s * 0.72, 1.7, -0.45 + k * 0.3], [0.08, 0.6, 0.16]);
      continue;
    }
    b.box('#a5785a', [0, 0.35, 0], [1.6, 0.7, 5.4]).box('#3f7a55', [0, 0.85, 0], [1.4, 0.5, 5.2]);
    for (let k = 0; k < 7; k++) b.add(G.blob, flower[(n + k) % 4], { p: [(k % 2 - 0.5) * 0.7, 1.2, -2.2 + k * 0.72], s: 0.26 });
    if (n % 3 === 0) { b.cyl('#6a4a48', [0, 2, 0], [0.16, 2.4, 0.16]).add(G.blob, '#5fa878', { p: [0, 3.8, 0], s: [1.4, 1.5, 1.4] }); }
    else lit.ball('#ffe7a8', [0, 1.9, 0], 0.3), b.cyl('#4a4668', [0, 1.4, 0], [0.06, 1, 0.06]);
  }

  // 頭上の電球
  for (const [f0, f1] of [[-0.05, 0.07], [0.28, 0.36], [0.58, 0.68], [0.76, 0.82]]) for (let q = L * f0; q < L * f1; q += 15) {
    const p = track.at(q); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h);
    for (const x of [-1, 1]) b.cyl('#ece6f5', [x * 12.6, 3.4, 0], [0.12, 7, 0.12]);
    for (let i = -8; i <= 8; i++) lit.ball(NEON_C[(i + 16) % 6], [i * 1.55, 5.7 + (i / 8) ** 2 * 1.1, 0], 0.21);
    for (let i = -8; i < 8; i++) { const y = 5.95 + (i / 8) ** 2 * 1.1, y2 = 5.95 + ((i + 1) / 8) ** 2 * 1.1; b.box('#4a4668', [(i + 0.5) * 1.55, (y + y2) / 2, 0], [1.58, 0.05, 0.05], [0, 0, Math.atan2(y2 - y, 1.55)]); }
  }

  // ネオン看板
  NEON.forEach((t, i) => {
    const p = track.at(L * (0.1 + i * 0.15), (i % 2 ? 1 : -1) * (EDGE - 0.6)), h = p.h + Math.PI;
    const tex = canvasTex(512, 180, (c) => {
      c.fillStyle = '#1b1c44'; c.fillRect(0, 0, 512, 180); c.strokeStyle = NEON_C[i]; c.lineWidth = 9; c.strokeRect(14, 14, 484, 152);
      c.fillStyle = NEON_C[i]; c.shadowColor = NEON_C[i]; c.shadowBlur = 22; c.font = `${Math.min(100, 430 / t.length)}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, 94);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 2.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); m.position.set(p.x, p.y + 6.6, p.z); m.rotation.y = h; scene.add(m);
    b.origin(p.x, p.y, p.z, p.h).cyl('#4a4668', [0, 2.7, 0.1], [0.18, 5.4, 0.18]);
  });

  // パグ模様の月
  const moon = new THREE.Mesh(new THREE.CircleGeometry(62, 48), new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false, map: canvasTex(512, 512, (c) => {
    c.fillStyle = '#fff4cf'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#e8d5a2';
    const e = (x: number, y: number, a: number, d: number, r = 0) => { c.beginPath(); c.ellipse(x, y, a, d, r, 0, 7); c.fill(); };
    e(256, 330, 92, 66); e(150, 235, 48, 44); e(362, 235, 48, 44); e(92, 130, 42, 62, 0.7); e(420, 130, 42, 62, -0.7);
    c.strokeStyle = '#e8d5a2'; c.lineWidth = 11; c.lineCap = 'round'; for (const y of [120, 152, 184]) { c.beginPath(); c.arc(256, y + 90, 100, -2.1, -1.04); c.stroke(); }
    c.fillStyle = '#cdb67e'; e(256, 288, 28, 17); e(154, 238, 20, 20); e(358, 238, 20, 20);
  }) }));
  moon.position.set(cx - 150, 165, cz + 470); moon.lookAt(cx * 0.3, 10, 0); scene.add(moon);

  // 名物：犬の気球
  const spots: [number, number, number, number][] = [[-38, 46, 1, 6.5], [-120, 40, 0, 7.5], [-190, 20, 3, 6], [-60, -78, 4, 5.5]];
  for (const [x, z, who, s] of spots) {
    const m = new THREE.Group(), h = dogHead(RACERS[who]); h.scale.setScalar(s); h.position.y = 2; m.add(h);
    const bb = new Builder(); for (const q of [-1, 1]) for (const k of [-1, 1]) bb.cyl('#ece6f5', [q * 1.1, 0.2, k * 1.1], [0.06, 5, 0.06]);
    bb.box('#a5785a', [0, -2.9, 0], [2.8, 1.8, 2.8]).box('#ffcf6b', [0, -2, 0], [3, 0.3, 3]); m.add(bb.mesh(shiny)); scene.add(m);
    const y = 24 + s, off = who * 1.7;
    onUpdate((t) => { m.position.set(x, y + Math.sin(t * 0.5 + off) * 1.6, z); m.rotation.y = Math.PI + Math.sin(t * 0.22 + off) * 0.9; m.rotation.z = Math.sin(t * 0.6 + off) * 0.04; });
  }
}

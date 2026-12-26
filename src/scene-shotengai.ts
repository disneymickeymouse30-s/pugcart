import * as THREE from 'three';
import { G } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { WALL_D } from './track';
import { canvasTex, DISPLAY, type Ctx } from './world';

const SIGNS = ['骨つき屋', '肉球堂', 'いびき寝具', 'おやつの鼻平', '喫茶ぶさかわ', 'シワのばし', '湯ノ下', 'ぺちゃ鮮魚', '散歩用品', 'わんこそば', 'よだれ拭き', '耳そうじ'];
export const SHOP_TEXT = SIGNS.join('');
const SIGN_BG = ['#e4452f', '#2f6f8f', '#f3b13a', '#3c7d5a', '#7a4a86', '#c2542a'];

/** 夕やけ商店街：店、提灯、紅葉、大パグ像 */
export function shotengai({ track, scene, b, lit, rnd, groundY, cx, cz, L, town }: Ctx) {
  // ── 商店街 ──
  const atlas = canvasTex(1024, 1024, (g) => {
    SIGNS.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 170;
      g.fillStyle = SIGN_BG[i % 6]; g.fillRect(x, y, 512, 170);
      g.strokeStyle = '#fff3dc'; g.lineWidth = 7; g.strokeRect(x + 12, y + 12, 488, 146);
      g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.min(92, 440 / t.length)}px ${DISPLAY}`; g.fillText(t, x + 256, y + 90);
    });
  });
  const walls = ['#e9cfa8', '#d99a7a', '#b9c0a0', '#e6b98f', '#c9a2a0', '#d8c7b4'];
  const planes: THREE.BufferGeometry[] = [];
  let n = 0;
  for (const x of [-1, 1]) for (let s = -L * 0.122; s < L * 0.095; s += 9.6) {
    const p = track.at(s + 4.8, x * (WALL_D + 5.6)), h = p.h + (x > 0 ? Math.PI / 2 : -Math.PI / 2);
    // 店の正面（+z）がコースを向く
    const H = 6 + Math.floor(rnd() * 3) * 1.4, wall = walls[n % 6], i = n % 12;
    for (const o of [b, lit]) o.origin(p.x, p.y - 0.6, p.z, h);
    b.box(wall, [0, H / 2, -2.6], [9, H, 7]);
    b.box('#5a4038', [0, H + 0.15, -2.4], [9.4, 0.35, 7.8]);
    if (n % 3 === 1) b.add(G.cone, '#5f6f7c', { p: [0, H + 1.2, -2.5], s: [6.9, 2.2, 5.8], r: [0, Math.PI / 4, 0] });
    lit.box('#ffd88e', [0, 1.75, 0.92], [7.2, 2.4, 0.1]);
    for (const q of [-3.6, -1.2, 1.2, 3.6]) b.box('#6a4531', [q, 1.75, 0.98], [0.16, 2.5, 0.12]);
    b.box('#6a4531', [0, 0.5, 1.02], [7.4, 0.5, 0.16]);
    for (let q = 0; q < 9; q++) b.box(q % 2 ? '#fff3dc' : SIGN_BG[(i + 1) % 6], [-3.6 + q * 0.9, 3.15, 1.6], [0.9, 0.1, 1.7], [0.42, 0, 0]);
    for (const q of [-2.6, 0, 2.6]) { (rnd() < 0.65 ? lit : b).box(rnd() < 0.5 ? '#ffcf78' : '#8a6a78', [q, H - 1.15, 0.92], [1.5, 1.25, 0.1]); }
    for (let q = 0; q < 3; q++) b.box(['#c9753a', '#e8b23a', '#7a9a4a'][(q + n) % 3], [-2.6 + q * 1.3, 0.95, 1.9], [1, 0.7, 0.9]);
    const pl = new THREE.PlaneGeometry(6.2, 1.7), uv = pl.attributes.uv, u0 = (i % 2) / 2, v0 = 1 - (Math.floor(i / 2) + 1) * 170 / 1024;
    for (let q = 0; q < 4; q++) uv.setXY(q, u0 + uv.getX(q) / 2, v0 + uv.getY(q) * 170 / 1024);
    pl.translate(0, 4.35, 1.05).rotateY(h).translate(p.x, p.y - 0.6, p.z); planes.push(pl);
    n++;
  }
  const signMat = new THREE.MeshBasicMaterial({ map: atlas });
  for (const p of planes) scene.add(new THREE.Mesh(p, signMat));

  // 提灯の列
  for (let s = -L * 0.115; s < L * 0.09; s += 14) {
    const p = track.at(s); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h);
    for (const x of [-1, 1]) b.cyl('#6a4531', [x * 12.4, 3.6, 0], [0.13, 7.4, 0.13]);
    for (let i = -5; i <= 5; i++) {
      const y = 5.9 + (i / 5) ** 2 * 1.1;
      lit.ball(i % 2 ? '#ffb469' : '#ff6a48', [i * 2.1, y, 0], [0.4, 0.5, 0.4]);
      b.cyl('#3a2a28', [i * 2.1, y + 0.52, 0], [0.18, 0.08, 0.18]).cyl('#3a2a28', [i * 2.1, y - 0.5, 0], [0.18, 0.08, 0.18]);
      if (i < 5) { const y2 = 5.9 + ((i + 1) / 5) ** 2 * 1.1; b.box('#3a2a28', [(i + 0.5) * 2.1, (y + y2) / 2 + 0.58, 0], [2.14, 0.04, 0.04], [0, 0, Math.atan2(y2 - y, 2.1)]); }
    }
  }

  // ── 木と電柱 ──
  const leaf = ['#d9702f', '#c84a2c', '#e29a35', '#8f9a3d', '#b8582e'];
  for (let i = 0, tries = 0; i < 230 && tries < 3000; tries++) {
    const x = cx + (rnd() - 0.5) * 420, z = cz + (rnd() - 0.5) * 440, g = groundY(x, z);
    if (g.d < WALL_D + 7 || Math.hypot(x - 52, z - 32) < 24) continue;
    const pr = track.project(x, z); if (town(pr.s) && g.d < WALL_D + 15) continue;
    i++; const s = 0.8 + rnd() * 0.8, c = leaf[Math.floor(rnd() * 5)];
    b.origin(x, g.y - 0.3, z, rnd() * 6).cyl('#6a4531', [0, 1.6 * s, 0], [0.28 * s, 3.4 * s, 0.28 * s]);
    b.add(G.blob, c, { p: [0, 4.3 * s, 0], s: [2.2 * s, 1.9 * s, 2.2 * s] });
    b.add(G.blob, c, { p: [1.2 * s, 3.5 * s, 0.4], s: 1.35 * s }).add(G.blob, leaf[(i + 1) % 5], { p: [-0.9 * s, 3.7 * s, -0.7], s: 1.4 * s });
  }
  for (let s = L * 0.12; s < L * 0.86; s += 26) {
    const p = track.at(s, -(WALL_D + 3)); b.origin(p.x, p.y - 0.6, p.z, p.h);
    b.cyl('#8a7a70', [0, 4.5, 0], [0.17, 9.4, 0.17]).box('#6a5a50', [0, 8.3, 0], [2.4, 0.16, 0.16]);
    for (const x of [-1, 0, 1]) b.cyl('#efe8dc', [x, 8.5, 0], [0.09, 0.26, 0.09]);
    lit.origin(p.x, p.y, p.z, p.h).ball('#ffe2a0', [1.1, 6.2, 0], 0.26);
  }

  // ── 名物：大パグ像 ──
  const gy = groundY(52, 32).y;
  b.origin(52, gy - 1, 32).cyl('#8d8078', [0, 1.5, 0], [9, 4, 9]).cyl('#a3968c', [0, 3.8, 0], [7.4, 1, 7.4]);
  const big = new THREE.Group(); const bh = dogHead(RACERS[0], '#d9a441'); bh.scale.setScalar(14); big.add(bh);
  big.position.set(52, gy + 1.8, 32); big.rotation.y = Math.atan2(-52, -80); scene.add(big);
}

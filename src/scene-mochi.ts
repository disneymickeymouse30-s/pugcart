import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, DISPLAY, type Ctx } from './world';

const SIGNS = ['初売り', '福ぶくろ', 'おぞうに', 'たこ焼', 'わんこ神社', 'おみくじ', '甘酒', '鼻ぺちゃ堂'];
export const MOCHI_TEXT = SIGNS.join('') + '謹賀新年';

/** もちつき横丁：雪の残る門前町。初日の出、紅白の幕、門松、だるま、連だこ、大うすと鏡もち */
export function mochi(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { facing, scatter, steam, fall } = kit(ctx);
  fall(['#ffffff', '#ffd3da', '#ffe9b0'], 160, 1.1);
  const clear = (x: number, z: number) => Math.hypot(x - 77, z - 5) > 26 && Math.hypot(x - 251, z + 13) > 26;

  // 紅白の幕をかけた町家
  const wall = ['#f4e6cc', '#e8d2b0', '#d9bfa0'], roofC = ['#4f5a74', '#5f4a52', '#466066'];
  const sign = (text: string, i: number) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (g) => {
    g.fillStyle = i % 2 ? '#fff6e0' : '#c93a2c'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#f2c14e'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 116);
    g.fillStyle = i % 2 ? '#8e2f28' : '#fff6e0'; g.font = `76px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 460);
  }) });
  const mats = SIGNS.map(sign), sg = new THREE.PlaneGeometry(5.6, 1.4);
  for (let i = 0; i < 58; i++) {
    const side = i % 2 ? 1 : -1, off = 7.5, p = track.at(L * (i + 0.5) / 58, side * 19); if (Math.abs(track.project(p.x, p.z).d) < 17.5) continue;
    const q = facing((i + 0.5) / 58, side, off), w = 9 + rnd() * 2, h = 5 + rnd() * 1.6;
    b.box(wall[i % 3], [0, h / 2, 1.5], [w, h, 7]).box('#7a5a44', [0, 0.5, -2.05], [w + 0.2, 1, 0.2]).box(roofC[i % 3], [0, h + 0.9, -0.6], [w + 1.2, 0.35, 5], [-0.42, 0, 0]).box(roofC[i % 3], [0, h + 0.9, 3.7], [w + 1.2, 0.35, 5], [0.42, 0, 0]).box('#ffffff', [0, h + 1.75, 1.5], [w + 1, 0.35, 1.8]);
    for (let k = 0; k < 8; k++) b.box(k % 2 ? '#fffaf0' : '#e4452f', [(k - 3.5) * w / 8, h - 0.75, -2.2], [w / 8, 1.3, 0.1]);
    lit.box('#ffe6a4', [-w * 0.24, 1.9, -2.06], [w * 0.36, 2.2, 0.06]).box('#ffe6a4', [w * 0.24, 1.9, -2.06], [w * 0.36, 2.2, 0.06]); b.box('#7a5a44', [0, 1.9, -2.1], [0.3, 2.4, 0.12]);
    const m = new THREE.Mesh(sg, mats[i % 8]), c = Math.cos(q.h), s = Math.sin(q.h); m.position.set(q.x - s * 2.3, q.y + h + 0.5, q.z - c * 2.3); m.rotation.y = q.h + Math.PI; scene.add(m);
  }
  // 門松とだるま
  for (let i = 0; i < 44; i++) {
    facing((i + 0.02) / 44, i % 2 ? 1 : -1, 2.6);
    if (i % 3) { b.cyl('#b08a5a', [0, 0.6, 0], [0.85, 1.2, 0.85]).cyl('#e4452f', [0, 0.7, 0], [0.88, 0.2, 0.88]); [[-0.35, 2.4, 0.2], [0.35, 2.7, 0.2], [0, 3.1, -0.2]].forEach(([x, h, z]) => { b.cyl('#6fae5a', [x, 0.8 + h / 2, z], [0.24, h, 0.24]).cyl('#e6f0c0', [x, 0.82 + h, z], [0.2, 0.06, 0.2], [0.6, 0, 0]); }); for (let k = 0; k < 6; k++) b.ball('#3f7a4a', [Math.cos(k * 1.05) * 0.75, 1.4, Math.sin(k * 1.05) * 0.75], [0.35, 0.45, 0.35]); }
    else { b.ball('#d8392c', [0, 1.05, 0], [1.15, 1.15, 1.05]).ball('#fff3dc', [0, 1.2, -0.62], [0.72, 0.62, 0.5]).box('#f2c14e', [0, 0.45, -0.98], [0.7, 0.14, 0.12]); for (const x of [-1, 1]) b.ball('#33201f', [x * 0.28, 1.35, -1.06], [0.13, 0.15, 0.08]).box('#33201f', [x * 0.3, 1.62, -1.02], [0.42, 0.12, 0.1], [0, 0, x * 0.3]); b.ball('#33201f', [0, 1.1, -1.12], [0.17, 0.11, 0.08]); }
  }
  // 松と、雪をかぶった丸い木
  scatter(120, 34, 150, (x, y, z, i) => {
    if (!clear(x, z)) return false; const s = 1 + rnd() * 0.9; b.origin(x, y - 0.2, z, rnd() * 6).cyl('#6f4e3c', [0, 1.6 * s, 0], [0.35 * s, 3.4 * s, 0.35 * s]);
    if (i % 2) for (let k = 0; k < 3; k++) b.ball('#4a7f56', [(k - 1) * 1.1 * s, (3 + k * 1) * s, 0], [1.9 * s, 0.7 * s, 1.5 * s]).ball('#ffffff', [(k - 1) * 1.1 * s, (3.35 + k * 1) * s, 0], [1.5 * s, 0.45 * s, 1.15 * s]);
    else b.ball('#6a9a68', [0, 4.2 * s, 0], [2 * s, 1.9 * s, 2 * s]).ball('#ffffff', [0, 5 * s, 0], [1.6 * s, 1.2 * s, 1.6 * s]);
  });

  // 雪をいただく遠くの山
  const far = new Builder(); far.add(new THREE.CylinderGeometry(24, 190, 150, 28, 1), '#7f8cc0', { p: [cx - 330, 56, cz + 330] }).add(new THREE.CylinderGeometry(23, 82, 54, 28, 1), '#ffffff', { p: [cx - 330, 106, cz + 330] });
  const fm = far.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false); fm.frustumCulled = false; scene.add(fm);

  // 連だこ：犬の顔の凧
  RACERS.forEach((r, n) => {
    const g = new THREE.Group(), k = new Builder(); k.box(n % 2 ? '#fff6e0' : '#e4452f', [0, 0, 0], [6.4, 7.4, 0.2]).box('#7a5a44', [0, 0, -0.2], [0.18, 8, 0.18]).box('#7a5a44', [0, 0, -0.2], [7, 0.18, 0.18], [0, 0, 0.7]); for (const x of [-1, 1]) for (let i = 0; i < 5; i++) k.box(i % 2 ? '#f2c14e' : '#e4452f', [x * 2.4 + Math.sin(i) * 0.4, -4.4 - i * 1.5, 0], [0.7, 1.5, 0.08], [0, 0, Math.sin(i * 1.4) * 0.3]);
    const h = dogHead(r); h.scale.setScalar(4.2); h.position.set(0, -1.8, 0); g.add(k.mesh(matte, false), h); h.castShadow = false; scene.add(g); const p = track.at(L * (0.06 + n * 0.122), n % 2 ? 34 : -34), y0 = p.y + 25 + (n % 3) * 5;
    onUpdate((t) => { g.position.set(p.x + Math.sin(t * 0.4 + n) * 4, y0 + Math.sin(t * 0.8 + n * 2) * 2, p.z + Math.cos(t * 0.35 + n) * 4); g.rotation.set(-0.15, p.h + Math.PI + Math.sin(t * 0.5 + n) * 0.35, Math.sin(t * 1.1 + n) * 0.14); });
  });

  // 名物：大うすで、ジャブがつき、もなかが返す
  const gx = 77, gz = 5, gy = groundY(gx, gz).y, g = new THREE.Group(), k = new Builder(); g.position.set(gx, gy, gz); g.rotation.y = -Math.PI / 2; scene.add(g);
  k.box('#e4452f', [0, 0.3, 0], [34, 1.2, 20]).box('#fffaf0', [0, 0.95, 0], [33, 0.3, 19]).cyl('#a8784c', [0, 3.6, 0], [4.6, 5.6, 4.6]).cyl('#8a5c38', [0, 6.3, 0], [4.9, 0.7, 4.9]).cyl('#8a5c38', [0, 1.8, 0], [5, 0.9, 5]);
  g.add(k.mesh(matte));
  const dog = (i: number, x: number, ry: number) => { const r = RACERS[i], q = new THREE.Group(), w = new Builder(); w.ball(r.look.coat, [0, 4.4, 0], [3.3, 4, 3]).ball(r.look.chest, [0, 4.2, 1.2], [2.4, 3, 2.2]).cyl('#3f6fc0', [0, 5.2, 0], [3.4, 1.4, 3.1]); for (const s of [-1, 1]) w.ball(r.look.coat, [s * 1.8, 1.4, 1.2], [1.3, 1, 1.9]); const h = dogHead(r); h.scale.setScalar(4.6); h.position.set(0, 7.2, 0.6); const band = new Builder(); band.add(new THREE.TorusGeometry(0.5, 0.05, 6, 24).rotateX(Math.PI / 2), '#ffffff', { p: [0, 0.74, 0], s: [1.02, 1, 0.9] }); h.add(band.mesh(matte)); q.add(w.mesh(matte), h); q.position.set(x, 1, 0); q.rotation.y = ry; g.add(q); return q; };
  dog(7, -10.5, 0.9); const turn = dog(5, 9.6, -0.9);
  const cake = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.35 })); cake.position.set(0, 6.5, 0); g.add(cake);
  const kine = new THREE.Group(), kb = new Builder(); kb.cyl('#c89a68', [5.4, 0, 0], [0.42, 11, 0.42], [0, 0, Math.PI / 2]).cyl('#b0794a', [10.4, -0.6, 0], [1.5, 5, 1.5]).cyl('#e4452f', [10.4, -1.6, 0], [1.54, 0.6, 1.54]); kine.add(kb.mesh(matte)); kine.position.set(-10.4, 9.8, 1.6); kine.rotation.y = 0.12; g.add(kine);
  onUpdate((t) => { const q = (t * 0.85) % 1, up = q < 0.62 ? Math.sin(q / 0.62 * Math.PI / 2) : Math.max(0, 1 - ((q - 0.62) / 0.16) ** 2); kine.rotation.z = -0.08 + up * 1.05; const sq = q > 0.78 ? Math.sin((q - 0.78) / 0.22 * Math.PI) : 0; cake.scale.set(3.6 + sq * 0.5, 1.7 - sq * 0.8, 3.6 + sq * 0.5); turn.rotation.x = q > 0.2 && q < 0.6 ? Math.sin((q - 0.2) / 0.4 * Math.PI) * 0.22 : 0; });
  steam(gx, gy + 8, gz, 5, 5);

  // 名物：巨大な鏡もち
  const px = 251, pz = -13, py = groundY(px, pz).y; b.origin(px, py, pz, 0.6); b.box('#c98a5a', [0, 2, 0], [13, 4.4, 13]).box('#e0a878', [0, 4.6, 0], [18, 0.9, 18]).box('#ffffff', [0, 5.1, 0], [15, 0.2, 15], [0, Math.PI / 4, 0]).ball('#fffdf6', [0, 8, 0], [8, 3.6, 8]).ball('#fffdf6', [0, 13, 0], [5.8, 2.9, 5.8]).ball('#ff9a3c', [0, 17.4, 0], [2.7, 2.4, 2.7]).cyl('#5a8f4a', [0, 19.8, 0], [0.3, 0.8, 0.3]).ball('#5fa850', [1.2, 20, 0], [1.4, 0.2, 0.7], [0, 0, 0.3]); bone(b, '#e4452f', [0, 7.4, 8.2], 5, 0.6); bone(b, '#e4452f', [0, 7.4, -8.2], 5, 0.6);

  // 道の上の提灯かざり
  for (let i = 0; i < 9; i++) { const s = L * (0.075 + i * 0.105), p = track.at(s); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); for (const x of [-1, 1]) b.cyl('#c93a2c', [x * 12.8, 4.2, 0], [0.24, 9, 0.24]); b.box('#c93a2c', [0, 8.5, 0], [26, 0.24, 0.24]); for (let j = -5; j <= 5; j++) { lit.ball(j % 2 ? '#ffd98a' : '#ff7a5a', [j * 2.2, 7.6, 0], [0.62, 0.8, 0.62]); b.cyl('#33201f', [j * 2.2, 8.4, 0], [0.3, 0.16, 0.3]); } }
}

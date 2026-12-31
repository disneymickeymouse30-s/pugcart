import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, DISPLAY, type Ctx } from './world';

const STOPS = ['鼻ぺちゃ坂', 'しっぽ横丁', '肉球市場', 'ひるね公園', '骨ばし港'], SHOPS = ['パン', '魚', '帽子', '床屋', '喫茶', '花'];
export const RODEN_TEXT = STOPS.join('') + SHOPS.join('') + '前';

/** ガタゴト路面電車：坂の港町、洋館と商店、架線、停留所、海と灯台、観覧車 */
export function roden(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { facing, scatter } = kit(ctx);
  const spots: [number, number, number][] = [[136, -30, 34], [34, -156, 26], [160, 176, 22]], clear = (x: number, z: number, m = 0) => spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r + m) && z > -172;
  // 道に埋まった線路と、架線
  for (let i = 0, n = Math.round(L / 3); i < n; i++) {
    const s = L * i / n, len = L / n + 0.12;
    for (const x of [-0.8, 0.8]) { const p = track.at(s, -4 + x), q = track.at(s + 1.5, -4 + x); b.origin(p.x, p.y, p.z, p.h).box('#5c6068', [0, 0.07, 0], [0.22, 0.12, len], [-Math.atan2(q.y - p.y, 1.5), 0, 0]); }
    if (i % 9) continue;
    const p = track.at(s); b.origin(p.x, p.y, p.z, p.h).cyl('#3f6b5c', [14.2, 4, 0], [0.2, 9.6, 0.2]).box('#3f6b5c', [9, 7.6, 0], [10.6, 0.18, 0.18]).box('#3f6b5c', [11.6, 7, 0], [5.4, 0.12, 0.12], [0, 0, 0.25]).ball('#ffd23d', [14.2, 9, 0], 0.32);
  }
  { const pos: number[] = []; for (let i = 0; i < 280; i++) for (const k of [i, i + 1]) { const p = track.at(L * k / 280, -4); pos.push(p.x, p.y + 7.3, p.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a4450' }))); }

  // 家並み
  const wall = ['#f6d9a8', '#f2b8a0', '#bfe0d8', '#fff3dc', '#a8cbe4', '#f0c6d2'], roof = ['#c8553d', '#3f7f8c', '#8a4a5a', '#4a6a9a'];
  const house = (w: number, h: number, i: number) => {
    b.box(wall[i % 6], [0, h / 2 - 1, 0], [w, h + 2, 7]).box('#fffaf0', [0, h, 0], [w + 0.6, 0.4, 7.6]); if (i % 3) b.add(GABLE, roof[i % 4], { p: [0, h + 1.5, 0], s: [w * 0.75, 2.8, 5.8] }); else b.box(roof[i % 4], [0, h + 0.9, 0], [w * 0.92, 1.5, 6.4]).box('#fffaf0', [w * 0.25, h + 2.3, 1], [1.2, 2, 1.2]);
    for (let y = 3.9; y < h - 1; y += 2.9) for (let x = -w / 2 + 1.6; x < w / 2 - 0.8; x += 2.5) { b.box('#fffaf0', [x, y + 0.6, -3.52], [1.6, 1.9, 0.12]); (((x * 7 + y * 3 + i) | 0) % 3 ? b : lit).box(((x * 7 + y * 3 + i) | 0) % 3 ? '#5f93b4' : '#fff0b8', [x, y + 0.6, -3.6], [1.2, 1.5, 0.08]); }
  };
  const shopMat = SHOPS.map((t, i) => new THREE.MeshBasicMaterial({ map: canvasTex(256, 80, (g) => { g.fillStyle = ['#c8553d', '#2f6f8c', '#3f7f5c'][i % 3]; g.fillRect(0, 0, 256, 80); g.fillStyle = '#fff3dc'; g.font = `54px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 43, 230); }) }));
  let n = 0; for (let i = 0; i < 124; i++) {
    const s = i % 2 ? 1 : -1, w = 7.5 + (i * 7 % 4), p = track.at(L * i / 124, s * 21.5); if (Math.abs(track.project(p.x, p.z).d) < 20.5 || !clear(p.x, p.z, 4) || STOPS.some((_, k) => Math.abs(i / 124 - 0.035 - k * 0.2) < 0.012 && s < 0)) continue;
    const q = facing(i / 124, s, 10.5), h = 6 + (i * 5 % 3) * 2.6; house(w, h, n); b.box('#7a4a38', [w * 0.28, 1.2, -3.55], [1.7, 2.6, 0.12]);
    for (let k = 0; k < 5; k++) b.box(k % 2 ? '#fffaf0' : roof[n % 4], [(k - 2) * w * 0.19, 3, -4.2], [w * 0.19, 0.14, 1.7], [-0.35, 0, 0]);
    const m = new THREE.Mesh(SIGN, shopMat[n % 6]); m.position.set(q.x - Math.sin(q.h) * 3.62 - Math.cos(q.h) * w * 0.18, q.y + 1.7, q.z - Math.cos(q.h) * 3.62 + Math.sin(q.h) * w * 0.18); m.rotation.y = q.h + Math.PI; scene.add(m); n++;
  }
  scatter(150, 33, 170, (x, y, z, i) => { if (!clear(x, z, 6)) return false; b.origin(x, y, z, Math.round(rnd() * 4) * 1.57 + 0.2); if (i % 4) house(8 + rnd() * 4, 5.5 + rnd() * 5, i); else b.cyl('#7a5a40', [0, 1.4, 0], [0.35, 3.4, 0.35]).ball('#5fa85a', [0, 4.6, 0], [2.6, 2.8, 2.6]).ball('#7cbc62', [1.2, 5.6, 0.6], 1.7); }, 540);

  // 停留所と、電車を待つ犬
  STOPS.forEach((t, i) => {
    const f = 0.035 + i * 0.2, q = facing(f, -1, 5.4); b.box('#d8cdbb', [0, 0.5, 0], [12, 1, 3.6]).box('#3f6b5c', [0, 4.7, 0.5], [9, 0.3, 4]).box('#8a6248', [1.5, 1.6, 1], [4.6, 0.3, 1]); for (const x of [-4, 4]) b.cyl('#3f6b5c', [x, 2.8, 1.4], [0.14, 4, 0.14]);
    const m = new THREE.Mesh(STOP, new THREE.MeshBasicMaterial({ map: canvasTex(512, 112, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#3f8f6c'; g.fillRect(0, 88, 512, 24); g.fillStyle = '#33201f'; g.font = `56px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${t}前`, 256, 46, 470); }) })); m.position.set(q.x - Math.sin(q.h) * 1.6, q.y + 5.7, q.z - Math.cos(q.h) * 1.6); m.rotation.y = q.h + Math.PI; scene.add(m);
    for (const k of [0, 1]) { const r = RACERS[(i * 2 + k + 1) % 8], h = dogHead(r), g = new THREE.Group(), c = new Builder(); h.scale.setScalar(1.5); h.position.y = 1.5; c.ball(r.look.coat, [0, 0.9, 0], [0.75, 0.95, 0.65]); g.add(c.mesh(matte), h); const o = k * 2.4 - 0.2; g.position.set(q.x + Math.cos(q.h) * o, q.y + 0.9, q.z - Math.sin(q.h) * o); scene.add(g); onUpdate((s) => { const a = track.at(L * f); g.rotation.y = Math.atan2(a.x - g.position.x, a.z - g.position.z) + Math.sin(s * 0.6 + i + k) * 0.7; g.position.y = q.y + 0.9 + Math.max(0, Math.sin(s * 5 + i * 2 + k * 3)) * 0.25; }); }
  });

  // 海、灯台、船、かもめ
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 460).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3fa0c4', roughness: 0.25 })); sea.position.set(170, 0.6, -404); scene.add(sea);
  const foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.7 }), 110), M = new THREE.Matrix4(), fp = Array.from({ length: 110 }, () => [170 + (rnd() - 0.5) * 520, -225 - rnd() * 230, 3 + rnd() * 7, rnd() * 6]); foam.frustumCulled = false; scene.add(foam); onUpdate((t) => { fp.forEach(([x, z, w, a], i) => foam.setMatrixAt(i, M.makeScale(w * (0.6 + 0.4 * Math.sin(t + a)), 1, 1).setPosition(x + Math.sin(t * 0.3 + a) * 3, 0.68, z))); foam.instanceMatrix.needsUpdate = true; });
  b.origin(300, 0, -236).ball('#8a8478', [0, 0, 0], [13, 4, 11]); for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#e4452f' : '#fffaf0', [0, 5 + i * 4, 0], [3.6 - i * 0.28, 4, 3.6 - i * 0.28]); b.cyl('#33424e', [0, 27.4, 0], [3, 0.5, 3]).cone('#e4452f', [0, 32.4, 0], [2.6, 2.6, 2.6]); lit.origin(300, 0, -236).cyl('#fff0a8', [0, 29.4, 0], [1.7, 3.6, 1.7]);
  // 名物：タグボートの船長ドスコイ
  { const g = new THREE.Group(), k = new Builder(), r = RACERS[3], h = dogHead(r); k.ball('#c8553d', [0, 0.4, 0], [8, 4, 17]).box('#fffaf0', [0, 3.6, 0], [13, 0.8, 24]).box('#fffaf0', [0, 7, -3], [8, 6.4, 9]).box('#3f7f8c', [0, 10.6, -3], [9.4, 0.8, 10.6]).cyl('#e4b23a', [0, 13, -8], [1.7, 7, 1.7]).cyl('#33424e', [0, 16.6, -8], [1.8, 1, 1.8]); for (const x of [-1, 1]) for (let i = 0; i < 5; i++) k.add(TIRE, '#33343c', { p: [x * 7.2, 2.6, -8 + i * 4], r: [0, Math.PI / 2, 0] }); k.ball(r.look.coat, [0, 5, 7], [3.4, 3.6, 3]).cyl('#fffaf0', [0, 14.9, 6.6], [2.4, 1, 2.4]).cyl('#24406a', [0, 14.2, 7.2], [2.7, 0.5, 2.9]); h.scale.setScalar(5); h.position.set(0, 7.4, 7); g.add(k.mesh(matte), h); scene.add(g); onUpdate((t) => { const a = t * 0.07; g.position.set(140 + Math.cos(a) * 110, 1 + Math.sin(t * 0.9) * 0.4, -262 + Math.sin(a) * 26); g.rotation.set(0, Math.atan2(-Math.sin(a) * 110, Math.cos(a) * 26), Math.sin(t * 0.8) * 0.05); }); }
  // 名物：犬の顔のゴンドラが回る観覧車
  { const [x, z] = spots[0], y = groundY(x, z).y, g = new THREE.Group(), k = new Builder(true), R = 27; for (const u of [-2.2, 2.2]) { k.add(new THREE.TorusGeometry(R, 0.5, 6, 48), '#fffaf0', { p: [0, 0, u] }).add(new THREE.TorusGeometry(R * 0.6, 0.3, 6, 36), '#e86a4a', { p: [0, 0, u] }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.cyl(i % 2 ? '#e86a4a' : '#fffaf0', [Math.cos(a) * R / 2, Math.sin(a) * R / 2, u], [0.24, R, 0.24], [0, 0, a - Math.PI / 2]); } } k.cyl('#e4b23a', [0, 0, 0], [2.6, 6.4, 2.6], [Math.PI / 2, 0, 0]); g.add(k.mesh(matte)); const H = R + 6, root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = 0.5; g.position.y = H; root.add(g);
    const legs = new Builder(true); for (const u of [-5, 5]) for (const s of [-1, 1]) legs.cyl('#3f7f8c', [s * 8, H / 2, u], [0.8, H + 4, 0.8], [0, 0, s * 0.46]); legs.cyl('#d8cdbb', [0, 0.2, 0], [20, 1.6, 14]); root.add(legs.mesh(matte));
    const cars = RACERS.map((r) => { const c = new THREE.Group(), h = dogHead(r), q = new Builder(); h.scale.setScalar(3.2); h.position.y = -3.6; q.cyl(r.color, [0, -4.4, 0], [2.6, 2.4, 2.6]).cyl('#fffaf0', [0, -3.2, 0], [2.75, 0.4, 2.75]).cyl('#fffaf0', [0, 0.4, 0], [2.8, 0.4, 2.8]); for (const s of [-1, 1]) q.cyl('#fffaf0', [s * 2.5, -1.4, 0], [0.12, 3.8, 0.12]); c.add(q.mesh(matte), h); root.add(c); return c; }); scene.add(root); onUpdate((t) => { g.rotation.z = t * 0.13; cars.forEach((c, i) => { const a = t * 0.13 + i * Math.PI / 4; c.position.set(Math.cos(a) * R, H + Math.sin(a) * R, 0); c.rotation.z = Math.sin(t * 1.3 + i) * 0.06; }); }); }
  // 名物：丘のベンチで駅弁を分けあう、さきちとさきちこ
  { const [x, z] = spots[2], y = groundY(x, z).y, g = new THREE.Group(), k = new Builder(); k.ball('#7cbc62', [0, -3, 0], [20, 6, 16]).box('#8a6248', [0, 5.2, -1], [17, 0.8, 4.6]).box('#8a6248', [0, 9.4, -3.6], [17, 3, 0.7], [0.1, 0, 0]).box('#c8553d', [0, 6.1, 1], [5.4, 1.1, 3.6]).box('#fffaf0', [-1.1, 6.7, 1], [2.6, 0.3, 3]).box('#14301f', [-1.1, 6.9, 1], [2.3, 0.14, 1.2]).ball('#e4452f', [1.4, 6.8, 0.3], 0.5).ball('#ffd23d', [1.4, 6.8, 1.5], 0.55); for (const s of [-7, 7]) k.box('#33424e', [s, 4, -1], [0.7, 3.4, 3.6]);
    const hs = [0, 4].map((i, n) => { const r = RACERS[i], h = dogHead(r), s = n ? 5 : -5; h.scale.setScalar(4.6); h.position.set(s, 11.4, -0.6); h.rotation.y = -Math.sign(s) * 0.45; k.ball(r.look.coat, [s, 8.6, -0.8], [2.6, 3.4, 2.4]).add(new THREE.TorusGeometry(2, 0.5, 8, 20), r.look.scarf ?? r.color, { p: [s, 11.2, -0.6], r: [Math.PI / 2, 0, 0] }); g.add(h); return h; }); g.add(k.mesh(matte)); g.position.set(x, y, z); g.rotation.y = Math.PI; scene.add(g); onUpdate((t) => hs.forEach((h, i) => { h.rotation.x = Math.max(0, Math.sin(t * 1.5 + i * 2)) * 0.25; h.rotation.z = (i ? 1 : -1) * Math.sin(t * 0.8) * 0.08; })); }
  // 名物：海辺の大きな骨の時計台
  { const [x, z] = spots[1], y = groundY(x, z).y; b.origin(x, y, z, 0.4).box('#f6d9a8', [0, 11, 0], [9, 24, 9]).box('#fffaf0', [0, 23.4, 0], [10.4, 1, 10.4]).add(GABLE, '#3f7f8c', { p: [0, 27, 0], s: [8, 7, 8] }).box('#c8553d', [0, 2, 0], [10, 5, 10]); bone(b, '#fff6e2', [0, 32, 0], 6, 0.9); const face = canvasTex(256, 256, (g) => { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#c8553d'; g.lineWidth = 14; g.stroke(); g.fillStyle = '#33201f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(128 + Math.sin(i * 0.5236) * 96, 128 - Math.cos(i * 0.5236) * 96, i % 3 ? 5 : 10, 0, 7); g.fill(); } g.beginPath(); g.ellipse(128, 150, 26, 20, 0, 0, 7); g.fill(); }), fm = new THREE.MeshBasicMaterial({ map: face, transparent: true }), hm = new THREE.MeshBasicMaterial({ color: '#33201f' });
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), f = new THREE.Mesh(new THREE.CircleGeometry(3.6, 30), fm), hs = [2.8, 2].map((l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, l, 0.1).translate(0, l / 2, 0), hm); m.position.z = 0.12; return m; }); g.add(f, ...hs); const a = 0.4 + i * Math.PI / 2; g.position.set(x + Math.sin(a) * 4.62, y + 18, z + Math.cos(a) * 4.62); g.rotation.y = a; scene.add(g); onUpdate((t) => { hs[0].rotation.z = -t * 0.5; hs[1].rotation.z = -t * 0.5 / 12 - 1; }); } }
  const gull = new THREE.BufferGeometry(); gull.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.6, 0, 0, -0.6, -2.4, 0.7, -0.4, 0, 0, 0.6, 2.4, 0.7, -0.4, 0, 0, -0.6], 3)); const gm = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(gull, gm); scene.add(m); onUpdate((t) => { const a = t * 0.25 + i * 1.7, R = 30 + i * 5; m.position.set(60 + (i % 4) * 70 + Math.cos(a) * R, 26 + (i % 5) * 3, -190 + Math.sin(a) * R * 0.6); m.rotation.y = -a; m.scale.y = Math.sin(t * 7 + i); }); }
}
const GABLE = new THREE.CylinderGeometry(0.02, 1, 1, 4).rotateY(Math.PI / 4), SIGN = new THREE.PlaneGeometry(3.2, 1), STOP = new THREE.PlaneGeometry(7.4, 1.6), TIRE = new THREE.TorusGeometry(1, 0.42, 6, 14);

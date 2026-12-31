import * as THREE from 'three';
import { Builder, bone, matte, shiny } from './build';
import { spaceKit } from './space-kit';
import type { Ctx } from './world';

/** わんわん宇宙ステーション：青い地球、回る輪の基地、太陽光パネル、シャトル、宇宙服の犬たち */
export function station(ctx: Ctx) {
  const { scene, b, lit, rnd, cx, cz, onUpdate } = ctx, { beside, astro, rocks, planet, galaxy, lamps } = spaceKit(ctx);
  const blobs = (g: CanvasRenderingContext2D, c: string, n: number, r: number) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = rnd() * 1024, y = 60 + rnd() * 392; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(x + (rnd() - 0.5) * r * 2.6, y + (rnd() - 0.5) * r * 1.3, r * (0.4 + rnd() * 0.5), r * (0.3 + rnd() * 0.4), 0, 0, 7); g.fill(); } } };
  // 行く手に大きく浮かぶ地球
  planet(cx + 110, -120, cz + 440, 225, (g) => { g.fillStyle = '#2f7fd0'; g.fillRect(0, 0, 1024, 512); blobs(g, '#58b06a', 16, 40); blobs(g, '#d8c480', 6, 18); g.globalAlpha = 0.8; blobs(g, '#ffffff', 34, 20); }, 0.012);
  const air = new THREE.Mesh(new THREE.SphereGeometry(234, 48, 32), new THREE.MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.16, fog: false, depthWrite: false })); air.position.set(cx + 110, -120, cz + 440); scene.add(air);
  planet(cx - 260, 150, cz + 330, 24, (g) => { g.fillStyle = '#e8e2d0'; g.fillRect(0, 0, 1024, 512); blobs(g, '#c8c0ae', 26, 16); });
  galaxy(cx + 330, 190, cz - 250, 70, '#fff0c8', '#8a7aff', 0.9);
  lamps(12, ['#ffb84a', '#6fe4ff']);

  // 道ぞいの居住棟とパネル
  for (let i = 0; i < 30; i++) {
    const s = i % 2 ? 1 : -1, p = beside(i / 30, s, 13 + (i % 3) * 3, 1 + (i % 4) * 2.4, 22); if (!p) continue; for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); const c = ['#ff8f5a', '#5fd3e6', '#ffd23d'][i % 3];
    if (i % 3 === 0) { b.box('#c8ccdc', [0, 0, 0], [0.5, 0.5, 13]); for (const z of [-4.4, 4.4]) { b.box('#f4f4fb', [0, 0, z], [7.6, 0.25, 3.6], [0, 0, 0.5]); for (let x = -3; x <= 3; x++) b.box(x % 2 ? '#2f4aa8' : '#4668cc', [x * 1.02 * 0.88, x * 1.02 * 0.48 + 0.16, z], [0.9, 0.12, 3.2], [0, 0, 0.5]); } }
    else { b.cyl('#f4f4fb', [0, 0, 0], [2.7, 10, 2.7], [Math.PI / 2, 0, 0]).cyl(c, [0, 0, 3], [2.8, 1.2, 2.8], [Math.PI / 2, 0, 0]).cyl(c, [0, 0, -3], [2.8, 1.2, 2.8], [Math.PI / 2, 0, 0]).ball('#c8ccdc', [0, 0, 5], [2.4, 2.4, 1.6]).ball('#c8ccdc', [0, 0, -5], [2.4, 2.4, 1.6]).cyl('#c8ccdc', [0, 3.6, 0], [0.12, 3, 0.12]); for (const x of [-1, 1]) for (const z of [-1.3, 0, 1.3]) lit.ball('#fff0b0', [x * 2.55, 0.5, z], [0.3, 0.5, 0.42]); lit.ball(c, [0, 5.2, 0], 0.36); }
  }
  rocks(60, ['#8a88a4', '#a4a0b8', '#6e6c88'], 34, 90, (x, z) => Math.hypot(x + 95, z + 4) > 45 && Math.hypot(x + 215, z - 187) > 45);

  // 名物：回る輪の大基地（犬の耳つき）
  { const g = new THREE.Group(), k = new Builder(), l = new Builder(); k.add(new THREE.TorusGeometry(30, 3.4, 14, 60), '#f4f4fb').ball('#f4f4fb', [0, 0, 0], [8, 8, 7]).add(new THREE.TorusGeometry(30, 3.55, 6, 60).scale(1, 1, 0.3), '#ff8f5a'); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.cyl('#c8ccdc', [Math.cos(a) * 17, Math.sin(a) * 17, 0], [1.1, 24, 1.1], [0, 0, a - Math.PI / 2]); } for (let i = 0; i < 40; i++) { const a = i * 0.157; l.ball(i % 2 ? '#fff0b0' : '#8af0ff', [Math.cos(a) * 30, Math.sin(a) * 30, 3.3], [0.8, 0.8, 0.4]).ball('#fff0b0', [Math.cos(a) * 30, Math.sin(a) * 30, -3.3], [0.8, 0.8, 0.4]); } g.add(k.mesh(matte), l.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false));
    const h = new THREE.Group(), d = astro(0, 7); d.position.set(0, 0, 8); const e = astro(4, 7); e.position.set(0, 0, -8); e.rotation.y = Math.PI; h.add(g, d, e); h.position.set(-95, 26, -4); scene.add(h); onUpdate((t) => { g.rotation.z = t * 0.16; h.rotation.y = t * 0.1; }); }
  // 名物：命づなで手をつないで泳ぐ、さきちとさきちこ
  { const a = astro(0, 5), c = astro(4, 5), g = new THREE.Group(), k = new Builder(); bone(k, '#fff3dc', [0, 13, 0], 9, 1.1); k.add(new THREE.TorusGeometry(9, 0.16, 6, 40, Math.PI), '#ffd23d', { p: [0, 3, -2] }); a.position.set(-5.4, 2, 0); c.position.set(5.4, 2, 0); a.rotation.z = -0.3; c.rotation.z = 0.3; g.add(a, c, k.mesh(matte)); scene.add(g); onUpdate((t) => { g.position.set(-215, 26 + Math.sin(t * 0.6) * 2.4, 187); g.rotation.set(0, Math.sin(t * 0.25) * 0.8 + Math.PI, Math.sin(t * 0.5) * 0.15); }); }
  // 名物：ブブの操縦するスペースシャトル
  { const g = new THREE.Group(), k = new Builder(); k.cyl('#f4f4fb', [0, 0, 0], [4, 20, 4], [Math.PI / 2, 0, 0]).ball('#f4f4fb', [0, 0, 10], [4, 3.8, 6]).ball('#2f3350', [0, 1.6, 12], [2.8, 1.6, 2.8]).box('#ff8f5a', [0, -1.6, -4], [18, 0.7, 8]).box('#ff8f5a', [0, 5.6, -8], [0.7, 7, 5], [-0.4, 0, 0]); for (const x of [-1.9, 1.9]) k.cone('#5a5c78', [x, 0, -11.6], [1.8, 3.4, 1.8], [Math.PI / 2, 0, 0]); const f = new Builder(true); for (const x of [-1.9, 1.9]) f.cone('#6fe4ff', [x, 0, -16], [1.3, 8, 1.3], [-Math.PI / 2, 0, 0]); const fl = f.mesh(new THREE.MeshBasicMaterial({ color: '#8af0ff', transparent: true, opacity: 0.75 }), false), d = astro(1, 3.4); d.position.set(0, 5, 4); g.add(k.mesh(shiny), fl, d); scene.add(g); onUpdate((t) => { const a = t * 0.11; g.position.set(cx + Math.cos(a) * 175, 52 + Math.sin(t * 0.4) * 5, cz + Math.sin(a) * 135); g.rotation.set(0, -a, -0.25); fl.scale.z = 0.8 + Math.sin(t * 30) * 0.2; }); }
  // 道のそばを漂う宇宙服の犬
  [[0.12, 2], [0.3, 3], [0.44, 5], [0.58, 6], [0.72, 7], [0.93, 1]].forEach(([f, i], n) => { const s = n % 2 ? 1 : -1, p = beside(f, s, 7, 6, 17); if (!p) return; const g = astro(i, 2.4); onUpdate((t) => { g.position.set(p.x, p.y + Math.sin(t * 0.7 + n) * 1.4, p.z); g.rotation.set(Math.sin(t * 0.4 + n) * 0.4, p.h + Math.PI - s * 0.7 + Math.sin(t * 0.3 + n) * 0.5, Math.sin(t * 0.33 + n * 2) * 0.6); }); });
}

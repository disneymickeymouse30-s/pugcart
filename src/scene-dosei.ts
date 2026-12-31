import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { spaceKit } from './space-kit';
import { canvasTex, type Ctx } from './world';

/** 土星の輪っか：まんなかに居眠りする犬の土星、光る氷の輪、小惑星、衛星、綱引きや温泉につかる犬 */
export function dosei(ctx: Ctx) {
  const { scene, b, rnd, onUpdate } = ctx, { beside, astro, rocks, planet, galaxy, lamps } = spaceKit(ctx), X = -149.5;
  // 氷の輪
  const ringTex = canvasTex(1024, 32, (g) => { for (let x = 0; x < 1024; x += 4) { const a = 0.25 + 0.5 * Math.abs(Math.sin(x * 0.03) * Math.sin(x * 0.011 + 1)) + rnd() * 0.15; g.fillStyle = `rgba(${225 + rnd() * 30 | 0},${190 + rnd() * 40 | 0},${140 + rnd() * 60 | 0},${a})`; g.fillRect(x, 0, 4, 32); } });
  const rg = new THREE.RingGeometry(56, 235, 120, 1), rp = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < rp.count; i++) uv.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 56) / 179, 0.5);
  const ring = new THREE.Mesh(rg.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })); ring.position.set(X, 1, 0); scene.add(ring); onUpdate((t) => { ring.rotation.y = t * 0.02; });
  // 名物：居眠りする犬の土星
  { const g = new THREE.Group(), m = planet(0, 0, 0, 40, (c) => { const cs = ['#f0cc8a', '#e6b872', '#f6dca6', '#dca45e', '#f2d090']; for (let y = 0, i = 0; y < 512; i++) { const h = 22 + (i * 37 % 5) * 9; c.fillStyle = cs[i % 5]; c.fillRect(0, y, 1024, h); y += h; } c.fillStyle = '#ffffff30'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rnd() * 1024, rnd() * 512, 60 + rnd() * 90, 5, 0, 0, 7); c.fill(); } }), k = new Builder(); scene.remove(m);
    k.ball('#4a332c', [0, -6, 36], [15, 10, 8]).ball('#4a332c', [-8, -11, 36], [9.5, 8, 7]).ball('#4a332c', [8, -11, 36], [9.5, 8, 7]).ball('#1a1010', [0, 0, 43], [5.4, 3.4, 3]).ball('#ee7f8d', [2.5, -19, 38], [4, 6, 2], [-0.2, 0, 0]); for (const x of [-1, 1]) { k.ball('#4a332c', [x * 33, 27, 4], [12, 7, 15], [0, 0, -x * 0.8]).add(new THREE.TorusGeometry(5.6, 0.9, 8, 20, Math.PI), '#33211c', { p: [x * 17, 8, 37.4], r: [0, x * 0.4, Math.PI] }); for (let i = 0; i < 2; i++) k.add(new THREE.TorusGeometry(9 + i * 4, 0.7, 6, 20, 1.5), '#c08a4a', { p: [x * 2, 12 + i * 5, 38.6 - i * 2.4], r: [-0.3 - i * 0.1, x * 0.1, x > 0 ? 0.6 : 1.04] }); }
    g.add(m, k.mesh(matte)); g.position.set(X, 18, 0); scene.add(g); const zs = [0, 1, 2].map(() => { const t = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, (c) => { c.font = '900 110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = '#33201f'; c.strokeText('Z', 64, 68); c.fillStyle = '#fff3dc'; c.fillText('Z', 64, 68); }) })); scene.add(t); return t; });
    onUpdate((t) => { const s = 1 + Math.sin(t * 1.1) * 0.02; g.scale.setScalar(s); g.rotation.y = t * 0.09; g.rotation.z = Math.sin(t * 0.55) * 0.05; const a = g.rotation.y; zs.forEach((z, i) => { const q = (t * 0.22 + i / 3) % 1; z.position.set(X + Math.sin(a + 0.4) * (42 + q * 16), 34 + q * 34, Math.cos(a + 0.4) * (42 + q * 16)); z.scale.setScalar(4 + q * 9); z.material.opacity = Math.sin(q * Math.PI); }); }); }
  // 衛星と遠くの銀河
  planet(130, 90, 190, 20, (g) => { g.fillStyle = '#c8d8f0'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#9ab4dc'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * 1024, rnd() * 512, 8 + rnd() * 30, 0, 7); g.fill(); } });
  planet(-430, 70, -170, 26, (g) => { g.fillStyle = '#e88a7a'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#c8605a'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * 1024, rnd() * 512, 8 + rnd() * 26, 0, 7); g.fill(); } });
  galaxy(-150, 230, 360, 90, '#fff0d8', '#ff7ab8', 1); galaxy(230, 170, -230, 60, '#e8ffff', '#4a9aff', 0.7);
  lamps(13, ['#ffe08a', '#a8e8ff']);
  rocks(260, ['#d8c0a0', '#b8a088', '#e8dcc8', '#a8c8e0'], 25, 80, (x, z) => { const q = Math.hypot(x - X, z); return q > 62 && Math.hypot(x - 13, z - 179) > 24 && Math.hypot(x + 58, z + 162) > 24; });
  // 氷の結晶
  for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, p = beside(i / 70, s, 5 + rnd() * 6, -1, 15); if (!p) continue; const q = 0.7 + rnd() * 1.3; b.origin(p.x, p.y, p.z, rnd() * 6); for (let j = 0; j < 3; j++) b.cone(['#bfe8ff', '#e8f8ff', '#8ac8f0'][j], [(j - 1) * 0.8 * q, 1 * q, 0], [0.5 * q, (j === 1 ? 4 : 2.4) * q, 0.5 * q], [0, 0, -(j - 1) * 0.35]); }
  // 名物：小惑星の露天風呂につかるもなかとヒゲ爺
  { const x = 13, y = 16, z = 179, g = new THREE.Group(), k = new Builder(); k.ball('#b8a088', [0, -5, 0], [17, 9, 15]).cyl('#7fd8e8', [0, 3.1, 0], [9.6, 0.5, 8.6]); for (let i = 0; i < 14; i++) { const a = i * 0.449; k.ball(i % 2 ? '#8a7868' : '#a89480', [Math.cos(a) * 10, 3.2, Math.sin(a) * 9], [2, 1.6, 2]); } [5, 6].forEach((i, n) => { const h = dogHead(RACERS[i]); h.scale.setScalar(5); h.position.set(n ? 4 : -4, 2.8, 0); h.rotation.y = n ? -0.25 : 0.25; g.add(h); k.box('#fffaf0', [n ? 4 : -4, 7.9, 0], [2.6, 0.7, 2.2]); }); g.add(k.mesh(matte)); scene.add(g); onUpdate((t) => { g.position.set(x, y + Math.sin(t * 0.5) * 1.5, z); g.rotation.y = Math.sin(t * 0.2) * 0.9 + Math.PI; }); }
  // 名物：小惑星を持ちあげるドスコイ
  { const g = astro(3, 7, '#6a4a9c'), k = new Builder(); k.ball('#d8c0a0', [0, 3.6, 0], [1.9, 1.5, 1.7]).ball('#a8907a', [0.9, 4, 0.9], 0.45).ball('#a8907a', [-0.8, 3.2, 1.1], 0.36); const m = k.mesh(matte); g.add(m); onUpdate((t) => { g.position.set(-58, 20 + Math.sin(t * 0.6) * 1.6, -162); g.rotation.y = Math.sin(t * 0.22) * 1; m.position.y = Math.abs(Math.sin(t * 2)) * 0.4; }); }
  [[0.08, 7], [0.3, 1], [0.6, 2], [0.8, 0]].forEach(([f, i], n) => { const s = f > 0.58 ? -1 : 1, p = beside(f, s, 8, 6, 17) ?? beside(f, -s, 8, 6, 17); if (!p) return; const g = astro(i, 2.4); onUpdate((t) => { g.position.set(p.x, p.y + Math.sin(t * 0.7 + n) * 1.4, p.z); g.rotation.set(Math.sin(t * 0.4 + n) * 0.4, p.h + Math.PI + Math.sin(t * 0.3 + n), Math.sin(t * 0.33 + n) * 0.6); }); });
}

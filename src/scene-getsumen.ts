import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, type Ctx } from './world';

/** 月面わんこ基地：クレーター、ドーム、ロケット、太陽光パネル、青い地球、もちつき犬 */
export function getsumen(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { along, scatter } = kit(ctx);

  // 青い地球
  const earth = new THREE.Mesh(new THREE.SphereGeometry(58, 40, 28), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(1024, 512, (g) => {
    g.fillStyle = '#3f86cf'; g.fillRect(0, 0, 1024, 512);
    const blob = (c: string, n: number, r: number) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = rnd() * 1024, y = 70 + rnd() * 372; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(x + (rnd() - 0.5) * r * 2.4, y + (rnd() - 0.5) * r * 1.3, r * (0.4 + rnd() * 0.5), r * (0.3 + rnd() * 0.4), 0, 0, 7); g.fill(); } } };
    blob('#5fb06a', 9, 46); blob('#d9c27a', 4, 20); g.fillStyle = '#f4faff'; g.fillRect(0, 0, 1024, 30); g.fillRect(0, 482, 1024, 30); g.globalAlpha = 0.75; blob('#ffffff', 16, 22);
  }) }));
  earth.position.set(cx + 60, 138, cz + 430); scene.add(earth); onUpdate((t) => { earth.rotation.y = t * 0.025; });
  const air = new THREE.Mesh(new THREE.SphereGeometry(63, 32, 20), new THREE.MeshBasicMaterial({ color: '#7fc4ff', transparent: true, opacity: 0.16, fog: false, depthWrite: false })); air.position.copy(earth.position); scene.add(air);

  // 月の石
  scatter(150, 18, 170, (x, y, z, i) => { const s = 0.5 + rnd() * rnd() * 3; b.origin(x, y, z, rnd() * 6).add(G.blob, ['#b3acc6', '#978fb0', '#c6c0d6'][i % 3], { p: [0, 0.3 * s, 0], s: [1.5 * s, s, 1.2 * s] }); });

  // 居住ドーム
  for (const [n, [f, s]] of ([[0.02, 1], [0.045, -1], [0.14, 1], [0.24, -1], [0.33, 1], [0.48, -1], [0.58, 1], [0.66, -1], [0.75, 1], [0.86, 1], [0.95, -1], [0.975, 1]] as [number, number][]).entries()) {
    along(f, s, 13); const r = 4.6 + (n % 3) * 0.8, c = ['#5fd3e6', '#ff8fa8', '#ffc94a'][n % 3];
    b.ball('#f2effa', [0, 0, 0], [r, r * 0.86, r]).cyl('#8d86aa', [0, 0.2, 0], [r + 0.4, 1, r + 0.4]).box('#f2effa', [0, 1.3, r], [2.8, 2.8, 2.6]).box(c, [0, 2.8, r], [3.1, 0.35, 2.9]).cyl('#8d86aa', [r * 0.5, r * 1.05, 0], [0.09, 3, 0.09]);
    lit.box('#bff6ff', [0, 1.2, r + 1.32], [1.7, 2, 0.06]).ball(c, [r * 0.5, r * 1.05 + 1.6, 0], 0.32);
    // 犬の耳
    for (const x of [-1, 1]) b.cone(c, [x * r * 0.55, r * 0.8, 0], [1.3, 2.4, 0.8], [0, 0, -x * 0.5]);
    for (const a of [-0.75, 0.75]) lit.ball('#fff0b0', [Math.sin(a) * r * 0.93, r * 0.36, Math.cos(a) * r * 0.93], [0.8, 0.8, 0.5]);
  }

  // 太陽光パネル
  for (let i = 0; i < 16; i++) { along(0.03 + i * 0.061, i % 2 ? 1 : -1, 6); b.cyl('#c9c3d8', [0, 1.1, 0], [0.16, 2.4, 0.16]).box('#f2effa', [0, 2.5, 0], [6.4, 0.16, 3.2], [0.6, 0, 0]); for (let x = -2; x <= 2; x++) for (const z of [-0.75, 0.75]) b.box((x + 2) % 2 ? '#3a4fa8' : '#4a63c4', [x * 1.24, 2.62 - z * 0.56, z * 0.84], [1.1, 0.08, 1.3], [0.6, 0, 0]); }

  // 道ぞいの誘導灯
  for (let s = 4; s < L; s += 13) for (const x of [-1, 1]) { const p = track.at(s, x * 13.5); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); b.cyl('#8d86aa', [0, 0.4, 0], [0.16, 1.4, 0.16]); lit.ball(x > 0 ? '#ff9fb4' : '#7fe9f7', [0, 1.3, 0], 0.32); }

  // 旗：肉球つき
  const flag = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(192, 128, (g) => { g.fillStyle = '#e4452f'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#fff3dc'; g.beginPath(); g.ellipse(96, 80, 28, 22, 0, 0, 7); g.fill(); for (const [x, y] of [[60, 52], [84, 34], [108, 34], [132, 52]]) { g.beginPath(); g.ellipse(x, y, 10, 14, 0, 0, 7); g.fill(); } }) });
  for (const f of [0.1, 0.29, 0.44, 0.63, 0.83]) { const p = along(f, 1, 7); b.cyl('#f2effa', [0, 3, 0], [0.09, 7, 0.09]); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), flag); m.position.set(p.x + Math.cos(p.h) * 1.85, p.y + 5.2, p.z - Math.sin(p.h) * 1.85); m.rotation.y = p.h; scene.add(m); }

  // ロケット
  for (const [x, z, h] of [[-36, 104, 0.4], [-212, -18, 2]]) {
    const y = groundY(x, z).y; b.origin(x, y, z, h).cyl('#6f688c', [0, 0.4, 0], [6, 1.2, 6]).cyl('#f2effa', [0, 10, 0], [2.7, 13, 2.7]).cone('#e4452f', [0, 19.4, 0], [2.7, 6, 2.7]).cyl('#e4452f', [0, 6, 0], [2.8, 1, 2.8]).cone('#8d86aa', [0, 3, 0], [2.2, 3, 2.2]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.box('#e4452f', [Math.cos(a) * 3.6, 4.4, Math.sin(a) * 3.6], [2.4, 4.4, 0.4], [0, -a, 0]); } lit.origin(x, y, z, h).ball('#bff6ff', [0, 13, 2.3], [1.3, 1.3, 0.7]); bone(b, '#ffc94a', [0, 9.4, 2.75], 2.4, 0.4);
  }

  // 名物：もちつきをする大きなさきちとさきちこ
  const px = -136, pz = 38, py = groundY(px, pz).y; b.origin(px, py, pz).cyl('#8a5f43', [0, 1.8, 0], [3, 4, 3]).cyl('#6f4a34', [0, 3.6, 0], [3.2, 0.5, 3.2]).ball('#fffdf6', [0, 3.9, 0], [2.3, 0.9, 2.3]);
  const giant = (i: number, side: number) => { const r = RACERS[i], g = new THREE.Group(), k = new Builder(), h = dogHead(r); h.scale.setScalar(4); h.position.y = 7; k.ball(r.look.coat, [0, 3.4, 0], [2.8, 3.8, 2.5]).add(new THREE.TorusGeometry(1.7, 0.45, 8, 20), r.look.scarf ?? '#fff', { p: [0, 6.8, 0], r: [Math.PI / 2, 0, 0] }); for (const x of [-1, 1]) k.ball(r.look.coat, [x * 1.7, 0.9, 1.2], [1.1, 0.9, 1.6]); g.add(h, k.mesh(matte)); g.position.set(px + side * 8, py - 0.2, pz); g.rotation.y = -side * Math.PI / 2 * 0.72; scene.add(g); return g; };
  const a = giant(0, -1), c = giant(4, 1); const mallet = new Builder(); mallet.cyl('#c9a06a', [0, 0, 2.6], [0.28, 7, 0.28], [Math.PI / 2, 0, 0]).cyl('#a87a4a', [0, -0.6, 6], [1.2, 3.8, 1.2]); const mm = mallet.mesh(matte); mm.position.set(0, 5.4, 1.6); a.add(mm);
  onUpdate((t) => { const q = Math.abs(Math.sin(t * 1.7)); mm.rotation.x = -q * 1.15 + 0.16; a.rotation.x = -q * 0.05; c.position.y = py - 0.2 + Math.abs(Math.cos(t * 1.7)) * 0.5; });

  // 空飛ぶ探査機（骨のアンテナ）と流れ星
  for (let i = 0; i < 5; i++) { const k = new Builder(true); k.ball('#d9d3ea', [0, 0, 0], [2.6, 0.8, 2.6]).ball(['#7fe9f7', '#ffb3c4', '#ffe08a'][i % 3], [0, 0.6, 0], [1.3, 1, 1.3]); bone(k, '#fff3dc', [0, 2, 0], 1.6, 0.22); const m = k.mesh(matte, false), ox = cx + (rnd() - 0.5) * 220, oz = cz + (rnd() - 0.5) * 220; scene.add(m); onUpdate((t) => { const q = t * 0.22 + i * 1.3; m.position.set(ox + Math.cos(q) * 24, 27 + Math.sin(t + i) * 1.4, oz + Math.sin(q) * 24); m.rotation.y = t; }); }
  const star = new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, fog: false, depthWrite: false });
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(G.box, star); m.scale.set(22, 0.5, 0.5); m.rotation.z = 0.5; scene.add(m); onUpdate((t) => { const q = (t * 0.22 + i * 0.29) % 1; m.visible = q < 0.35; m.position.set(cx - 220 + i * 130 - q * 260, 210 - q * 142, cz + (i % 2 ? 1 : -1) * 330); }); }
}

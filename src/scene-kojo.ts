import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { DISPLAY, canvasTex, type Ctx } from './world';

const SIGNS = ['骨ビスケット', 'わんこ製菓', 'ミルク', 'さつまいも', 'できたて'];
export const KOJO_TEXT = SIGNS.join('');
const BAKED = ['#e0a55a', '#cf8f45', '#edbd78'], PIPE = ['#ff9a4d', '#5fc4b8', '#f2c14e'];

/** おやつ工場：頭上のコンベア、焼き窯、ミルクタンク、歯車、巨大ミキサー */
export function kojo(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { along, scatter, steam } = kit(ctx);
  const mats = SIGNS.map((s, i) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (c) => { c.fillStyle = ['#e4452f', '#2f8f88', '#3d7fb0', '#8a4f9a', '#e4452f'][i]; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#fff3dc'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 112); c.fillStyle = '#fff3dc'; c.font = `${s.length > 5 ? 70 : 82}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 256, 68); }) }));
  const sign = (i: number, p: { x: number; y: number; z: number; h: number }, up: number, out: number, w: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mats[i % 5]); m.position.set(p.x + Math.sin(p.h) * out, p.y + up, p.z + Math.cos(p.h) * out); m.rotation.y = p.h; scene.add(m); };

  // 工場棟：のこぎり屋根と煙突
  ([[0.025, 1], [0.05, -1], [0.17, 1], [0.31, 1], [0.43, -1], [0.58, 1], [0.67, -1], [0.82, 1], [0.93, 1], [0.965, -1]] as [number, number][]).forEach(([f, s], n) => {
    const p = along(f, s, 14), c = ['#f6e3c0', '#f3c9b0', '#cfe6dc'][n % 3]; b.box(c, [0, 3.6, 0], [15, 9, 8]).box('#c9785a', [0, 0.4, 0], [15.3, 2.4, 8.3]);
    for (let i = 0; i < 3; i++) b.add(SAW, '#7f8fa6', { p: [-5 + i * 5, 9.2, 0], s: [5, 2.4, 8.2] });
    for (let i = 0; i < 4; i++) lit.box(i % 2 ? '#ffe7a8' : '#fff3cf', [-5.4 + i * 3.6, 3.4, 4.04], [2.3, 2.2, 0.06]); sign(n, p, 6.9, 4.12, 8);
    b.cyl('#e08a62', [6, 11, -2], [1.1, 9, 1.1]).cyl('#fff3dc', [6, 14.6, -2], [1.2, 1, 1.2]); const x = p.x + Math.cos(p.h) * 6 - Math.sin(p.h) * 2, z = p.z - Math.sin(p.h) * 6 - Math.cos(p.h) * 2; if (n % 2 === 0) steam(x, p.y + 15.5, z, 2.6, 4, '#fff1d8');
  });

  // 頭上のコンベア：おやつが道をまたいで運ばれていく
  const treat = (i: number) => { const k = new Builder(true); if (i % 3 === 0) bone(k, BAKED[0], [0, 0, 0], 1.5, 0.28); else if (i % 3 === 1) k.cyl(BAKED[1], [0, 0, 0], [0.75, 0.35, 0.75]).ball('#8a5a30', [0.25, 0.18, 0.2], 0.12).ball('#8a5a30', [-0.3, 0.18, -0.1], 0.12); else k.box('#c05a3f', [0, 0, 0], [1.7, 0.24, 0.55]).box('#d9785a', [0, 0.05, 0], [1.6, 0.22, 0.2]); return k.geometry(); };
  const treats = [0, 1, 2].map(treat);
  for (const [n, f] of [0.09, 0.2, 0.39, 0.5, 0.66, 0.8, 0.945].entries()) {
    const p = track.at(L * f); b.origin(p.x, p.y, p.z, p.h).box('#6f7f96', [0, 8, 0], [40, 0.5, 2.4]).box(PIPE[n % 3], [0, 8.3, 1.25], [40, 0.6, 0.2]).box(PIPE[n % 3], [0, 8.3, -1.25], [40, 0.6, 0.2]);
    for (const x of [-14.2, 14.2, -19, 19]) b.cyl('#6f7f96', [x, 3.6, 0], [0.36, 9, 0.36]); for (let i = -6; i <= 6; i++) b.cyl('#47546a', [i * 3, 7.7, 0], [0.28, 2.3, 0.28], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(treats[(i + n) % 3], matte); m.castShadow = true; m.rotation.y = p.h; scene.add(m); const dir = n % 2 ? 1 : -1; onUpdate((t) => { const d = dir * (((t * 3 + i * 4.4) % 39.6) - 19.8); m.position.set(p.x - p.tz * d, p.y + 8.6, p.z + p.tx * d); }); }
  }

  // ミルクタンクと配管
  scatter(26, 24, 95, (x, y, z, i) => {
    const s = 0.8 + rnd() * 0.5; b.origin(x, y, z, rnd() * 6).cyl(i % 2 ? '#e9f3f7' : '#cfe3ea', [0, 4.4 * s, 0], [2.9 * s, 7 * s, 2.9 * s]).ball(i % 2 ? '#e9f3f7' : '#cfe3ea', [0, 7.9 * s, 0], [2.9 * s, 1.4 * s, 2.9 * s]).cyl(PIPE[i % 3], [0, 5.2 * s, 0], [2.98 * s, 0.9 * s, 2.98 * s]);
    for (const [q, r] of [[-1.8, -1.8], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8]]) b.cyl('#6f7f96', [q * s, 0.6 * s, r * s], [0.26, 2.4 * s, 0.26]); b.cyl(PIPE[(i + 1) % 3], [3.6 * s, 3.6 * s, 0], [0.4, 7.4 * s, 0.4]).cyl(PIPE[(i + 1) % 3], [2.9 * s, 7.2 * s, 0], [0.4, 1.8 * s, 0.4], [0, 0, Math.PI / 2]);
  });

  // 積まれたビスケット、骨ガムの箱
  for (let i = 0; i < 34; i++) {
    const p = track.at(L * (i + 0.4) / 34, (i % 2 ? 1 : -1) * 15.6); if (groundY(p.x, p.z).d < 13.5) continue; along((i + 0.4) / 34, i % 2 ? 1 : -1, 4.1);
    if (i % 3 === 0) for (let k = 0; k < 5; k++) b.cyl(BAKED[k % 3], [(k % 2) * 0.2, 0.4 + k * 0.6, 0], [1.4, 0.52, 1.4]);
    else if (i % 3 === 1) { b.box('#d9a868', [0, 0.9, 0], [3, 1.9, 2.2]).box('#c08d4e', [0, 1.95, 0], [3.1, 0.2, 2.3]); for (const x of [-0.8, 0, 0.8]) b.cyl('#fff3dc', [x, 2.4, 0], [0.2, 1.4, 0.2]).ball('#fff3dc', [x - 0.16, 3.1, 0], 0.26).ball('#fff3dc', [x + 0.16, 3.1, 0], 0.26); }
    else { b.box('#8a5a78', [0, 0.8, 0], [2.4, 1.7, 2]); for (let k = 0; k < 5; k++) b.ball(k % 2 ? '#a34a78' : '#8c3a66', [(k - 2) * 0.42, 1.8 + (k % 2) * 0.2, 0], [0.55, 0.36, 0.36], [0, 0, k]); }
  }

  // 回る歯車
  const gear = (r: number, c: string) => { const k = new Builder(); k.cyl(c, [0, 0, 0], [r, 0.9, r], [Math.PI / 2, 0, 0]).cyl('#fff3dc', [0, 0, 0], [r * 0.35, 1.1, r * 0.35], [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.box(c, [Math.cos(a) * r, Math.sin(a) * r, 0], [r * 0.34, r * 0.26, 0.9], [0, 0, a]); } return k.geometry(); };
  const gears = [gear(3.4, '#f2c14e'), gear(2.3, '#ff9a4d')];
  for (const [f, s] of [[0.11, 1], [0.27, 1], [0.36, 1], [0.48, 1], [0.62, -1], [0.75, -1], [0.88, -1]] as [number, number][]) {
    const p = along(f, s, 9); b.box('#6f7f96', [0, 1.6, -1.2], [7, 4, 1.2]);
    for (const [i, x, y] of [[0, -1.8, 4], [1, 3.35, 5.9]]) { const m = new THREE.Mesh(gears[i], matte); m.castShadow = true; m.rotation.order = 'YXZ'; m.rotation.y = p.h; m.position.set(p.x + Math.cos(p.h) * x, p.y + y, p.z - Math.sin(p.h) * x); scene.add(m); onUpdate((t) => { m.rotation.z = (i ? -1.48 : 1) * t * 0.7 + (i ? 0.2 : 0); }); }
  }

  // 名物：巨大ミキサー。生地をこねる
  const mx = 52, mz = 32, my = groundY(mx, mz).y; b.origin(mx, my, mz).add(new THREE.CylinderGeometry(9, 6, 7, 28, 1, true), '#dfe8ee', { p: [0, 4.6, 0] }).add(new THREE.TorusGeometry(9, 0.5, 8, 32), '#ff9a4d', { p: [0, 8.1, 0], r: [Math.PI / 2, 0, 0] }).cyl('#6f7f96', [0, 0.6, 0], [6.6, 1.6, 6.6]);
  b.cyl('#f4d9a0', [0, 7, 0], [8.3, 0.6, 8.3]).box('#e4452f', [-10.5, 9, 0], [3, 19, 4]).box('#e4452f', [-4.6, 18, 0], [14.6, 4, 4.4]); bone(b, '#fff3dc', [-5, 18, 2.4], 6, 0.8);
  const whisk = new Builder(); whisk.cyl('#8d9bb0', [0, 3.6, 0], [0.4, 6, 0.4]); for (let i = 0; i < 4; i++) whisk.add(new THREE.TorusGeometry(2.6, 0.16, 6, 24), '#c6d0dc', { p: [0, -1, 0], r: [0, i * Math.PI / 4, 0], s: [1, 1.3, 1] }); const wm = whisk.mesh(matte); wm.position.set(mx, my + 10, mz); scene.add(wm);
  onUpdate((t) => { wm.rotation.y = t * 3; wm.position.x = mx + Math.cos(t * 0.8) * 3.4; wm.position.z = mz + Math.sin(t * 0.8) * 3.4; });

  // 名物：コック帽のさきち像がのった大きな焼き窯
  const ox = 236, oz = 42, oy = groundY(ox, oz).y; b.origin(ox, oy, oz); lit.origin(ox, oy, oz); b.box('#c9785a', [0, 4, 0], [17, 9, 13]).box('#a95d44', [0, 8.8, 0], [18, 1, 14]); for (const z of [-1, 1]) { b.add(G.cyl, '#7f4636', { p: [0, 3.6, z * 6.4], s: [4.4, 0.6, 4.4], r: [Math.PI / 2, 0, 0] }); lit.add(G.cyl, '#ffb347', { p: [0, 3.6, z * 6.6], s: [3.4, 0.5, 3.4], r: [Math.PI / 2, 0, 0] }); }
  const chef = new THREE.Group(), hat = new Builder(), hd = dogHead(RACERS[0]); hd.scale.setScalar(5.6); hat.cyl('#ffffff', [0, 5.6, 0], [3, 2.6, 3]).ball('#ffffff', [0, 7.8, 0], [3.7, 2.1, 3.7]).cyl('#e4452f', [0, 4.7, 0], [3.08, 0.5, 3.08]); chef.add(hd, hat.mesh(matte)); chef.position.set(ox, oy + 11.4, oz); scene.add(chef); onUpdate((t) => { chef.rotation.y = Math.sin(t * 0.25) * 2.2; chef.position.y = oy + 11.4 + Math.abs(Math.sin(t * 1.6)) * 0.4; });
  steam(ox, oy + 19, oz, 3, 3, '#fff1d8');

  // 風船の代わりに浮かぶ骨ビスケット
  const g = new Builder(true); bone(g, BAKED[2], [0, 0, 0], 3, 0.6); const bg = g.geometry();
  scatter(14, 20, 80, (x, y, z, i) => { const m = new THREE.Mesh(bg, matte); scene.add(m); onUpdate((t) => { m.position.set(x, y + 17 + Math.sin(t * 0.6 + i) * 1.5, z); m.rotation.set(0.3, t * 0.4 + i, 0.4); }); });
}
/** のこぎり屋根（片側だけ急な三角） */
const SAW = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(-0.4, 0.5); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); })();

import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** おばけ屋敷の夜：しだれ柳、石灯籠、人だま、犬のおばけ、傾いた屋敷、井戸から出るもなか */
export function obake(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { facing, scatter } = kit(ctx);
  const clear = (x: number, z: number) => Math.hypot(x - 58, z - 56) > 20 && Math.hypot(x - 256, z - 94) > 34 && Math.hypot(x - 244, z + 56) > 20;

  // しだれ柳と枯れ木
  scatter(110, 20, 150, (x, y, z, i) => {
    if (!clear(x, z)) return false; const s = 1 + rnd() * 0.7; b.origin(x, y - 0.3, z, rnd() * 6);
    if (i % 3) { b.cyl('#4a3c48', [0, 3 * s, 0], [0.45 * s, 6.4 * s, 0.45 * s]).ball('#4a7060', [0, 6.6 * s, 0], [2.6 * s, 1.2 * s, 2.6 * s]); for (let k = 0; k < 10; k++) { const a = k * 0.628, h = (3 + (k % 3)) * s; b.box(k % 2 ? '#56806a' : '#44685a', [Math.cos(a) * 2.5 * s, 6.4 * s - h / 2, Math.sin(a) * 2.5 * s], [0.5 * s, h, 0.16], [0, -a, 0]); } }
    else { b.cyl('#4a3c48', [0, 2.6 * s, 0], [0.4 * s, 5.4 * s, 0.4 * s]); for (let k = 0; k < 5; k++) { const a = k * 1.26; b.cyl('#4a3c48', [Math.cos(a) * 0.9 * s, (4 + k * 0.4) * s, Math.sin(a) * 0.9 * s], [0.13 * s, 2.6 * s, 0.13 * s], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); } }
  });
  // 石灯籠
  for (let i = 0; i < 74; i++) { facing(i / 74, i % 2 ? 1 : -1, 2.4); const c = i % 3 ? '#8fe0ff' : '#c49aff'; b.box('#8a8698', [0, 0.3, 0], [1.4, 0.6, 1.4]).cyl('#9a96a8', [0, 1.3, 0], [0.32, 1.8, 0.32]).box('#8a8698', [0, 2.3, 0], [1.2, 0.3, 1.2]).cone('#7a768a', [0, 3.6, 0], [1.05, 0.8, 1.05]); lit.box(c, [0, 2.82, 0], [0.8, 0.76, 0.8]); }
  // 破れた白壁の塀
  for (let i = 0; i < 40; i++) { if (rnd() < 0.3) continue; const s = i % 2 ? 1 : -1, p = track.at(L * (i + 0.5) / 40, s * 18.5); if (Math.abs(track.project(p.x, p.z).d) < 17) continue; facing((i + 0.5) / 40, s, 7); const t = (rnd() - 0.5) * 0.1; b.box('#b8b0c4', [0, 1.4, 0], [11, 3, 0.7], [0, 0, t]).box('#4a4668', [0, 3.1, 0], [11.6, 0.5, 1.7], [0, 0, t]).box('#6a5a58', [0, 0.4, -0.4], [11.1, 0.9, 0.1], [0, 0, t]); if (i % 3 === 0) b.box('#463c50', [2, 1.4, -0.38], [1.8, 1.4, 0.06], [0, 0, 0.5]); }

  // 犬のおばけ（白い毛布に三角ずきん）
  const sheet = new Builder(); sheet.ball('#eef2ff', [0, 0, 0], [1.3, 1.5, 1.2]); for (let i = 0; i < 7; i++) { const a = i * 0.898; sheet.cone('#e2e8ff', [Math.cos(a) * 0.75, -1.4, Math.sin(a) * 0.75], [0.6, 1.8, 0.6], [Math.PI, 0, 0]); } for (const x of [-1, 1]) sheet.ball('#eef2ff', [x * 1.25, 0.1, 0.8], [0.4, 0.35, 0.7], [0.5, 0, 0]);
  const body = sheet.geometry(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.82, emissive: '#5a6ab0', emissiveIntensity: 0.55 }), cap = new Builder().cone('#ffffff', [0, 1.02, 0.42], [0.2, 0.32, 0.05]).geometry();
  for (let i = 0; i < 26; i++) {
    const r = RACERS[i % 8], h = dogHead(r, '#eef2ff'), g = new THREE.Group(), eyes = new Builder(true); h.material = mat; h.position.y = 0.7; h.scale.setScalar(1.7); for (const x of [-1, 1]) eyes.ball('#33305a', [x * 0.5, 1.5, 1.35], [0.17, 0.22, 0.1]); eyes.ball('#ff8a9a', [0.05, 0.62, 1.42], [0.16, 0.3, 0.08]);
    const c = new THREE.Mesh(cap, matte); c.scale.setScalar(1.7); c.position.y = 0.7; g.add(new THREE.Mesh(body, mat), h, eyes.mesh(matte, false), c); g.traverse((o) => { o.castShadow = false; }); scene.add(g);
    const f = i / 26, s = i % 2 ? 1 : -1, p = track.at(L * f, s * (17 + rnd() * 8)), y = p.y, over = i % 5 === 0;
    onUpdate((t) => { const u = t * 0.5 + i * 1.7, o = over ? track.at(L * f, Math.sin(t * 0.35 + i) * 14) : p; g.position.set(o.x + Math.sin(u) * 2, y + (over ? 9 : 4.2) + Math.sin(u * 1.9) * 0.9, o.z + Math.cos(u * 0.8) * 2); g.rotation.set(0, p.h + Math.PI + s * 0.6 + Math.sin(u * 0.6) * 0.7, Math.sin(u * 1.3) * 0.16); });
  }
  // 人だま
  const N = 90, fire = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 7), new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: 0.75, depthWrite: false }), N), pos: number[][] = [], M = new THREE.Matrix4(); fire.frustumCulled = false; scatter(N, 15, 80, (x, y, z, i) => { pos[i] = [x, y + 2 + rnd() * 4, z]; fire.setColorAt(i, new THREE.Color(i % 3 ? '#ffffff' : '#d8a0ff')); }); scene.add(fire);
  onUpdate((t) => { pos.forEach(([x, y, z], i) => { const q = 0.36 + Math.sin(t * 6 + i) * 0.08; fire.setMatrixAt(i, M.makeScale(q, q * 1.5, q).setPosition(x + Math.sin(t * 0.6 + i) * 2.4, y + Math.sin(t * 1.1 + i * 2) * 1.1, z + Math.cos(t * 0.5 + i) * 2.4)); }); fire.instanceMatrix.needsUpdate = true; });
  // 地をはう霧
  const mist = new THREE.MeshBasicMaterial({ color: '#b8b0e8', transparent: true, opacity: 0.06, depthWrite: false }), mg = new THREE.SphereGeometry(1, 14, 8); scatter(46, 20, 90, (x, y, z, i) => { const m = new THREE.Mesh(mg, mist), s = 9 + rnd() * 9; m.scale.set(s, 1.6, s * 0.7); scene.add(m); onUpdate((t) => { m.position.set(x + Math.sin(t * 0.1 + i) * 6, y + 1.4, z + Math.cos(t * 0.08 + i) * 6); }); });

  // 名物：傾いた大屋敷。窓の灯りが目と口に見える
  const mx = 256, mz = 94, my = groundY(mx, mz).y - 0.6; for (const o of [b, lit]) o.origin(mx, my, mz, -Math.PI / 2 + 0.3); const T = 0.05;
  b.box('#5a5068', [0, 1, 0], [32, 2.4, 22]); [[26, 9, 16, 6.4], [19, 8, 12, 17], [11, 6, 8, 26.4]].forEach(([w, h, d, y], i) => { b.box('#8a7f98', [i * 0.6, y, 0], [w, h, d], [0, 0, T * i]).add(ROOF, '#3c3860', { p: [i * 0.6, y + h / 2 + 1.6, 0], s: [w * 0.82, 4, d * 0.92], r: [0, 0, T * i] }); for (const x of [-1, 1]) b.cyl('#4a3c48', [i * 0.6 + x * w * 0.48, y, d * 0.5], [0.5, h, 0.5], [0, 0, T * i]); });
  for (const x of [-1, 1]) { lit.ball('#ffd84d', [x * 4.4 + 0.6, 17.6, 6.1], [2.3, 2.5, 0.3]); b.ball('#33201f', [x * 4.2 + 0.6, 17.3, 6.4], [0.9, 1.3, 0.2]); } lit.box('#ff7a4a', [0, 5.6, 8.1], [13, 4.4, 0.3]); for (let i = 0; i < 6; i++) b.cone(i % 2 ? '#8a7f98' : '#8a7f98', [-5.5 + i * 2.2, i % 2 ? 4.3 : 6.9, 8.4], [0.9, 2, 0.2], [i % 2 ? 0 : Math.PI, 0, 0]); lit.box('#ffd84d', [1.2, 26.4, 4.1], [2.4, 2.4, 0.3]);
  // 名物：井戸から、ひゅーどろと出てくるもなか
  const wx = 58, wz = 56, wy = groundY(wx, wz).y; b.origin(wx, wy, wz); for (let i = 0; i < 14; i++) { const a = i * 0.449; for (let j = 0; j < 3; j++) b.box(['#8a8698', '#9a96a8', '#78748a'][(i + j) % 3], [Math.cos(a) * 6, 0.9 + j * 1.6, Math.sin(a) * 6], [1.5, 1.5, 2.7], [0, -a, 0]); } b.cyl('#1a1630', [0, 3.4, 0], [5.4, 0.3, 5.4]); for (const x of [-1, 1]) b.cyl('#6a5648', [x * 6.4, 8, 0], [0.5, 16, 0.5]); b.add(ROOF, '#4a4668', { p: [0, 17.4, 0], s: [9, 4, 6] });
  const r = RACERS[5], g = new THREE.Group(), big = dogHead(r), k = new Builder(); big.scale.setScalar(6); big.position.y = 4.4; k.ball('#eef2ff', [0, 2, 0], [4, 5, 3.6]).cone('#ffffff', [0, 10.8, 3], [1.2, 2, 0.3]); for (const x of [-1, 1]) k.ball('#eef2ff', [x * 3.7, 3.6, 2.6], [1.1, 1, 2.2], [0.4, 0, 0]); g.add(big, k.mesh(matte)); scene.add(g); onUpdate((t) => { const q = Math.sin(t * 0.55); g.position.set(wx, wy - 1 + q * 5, wz); g.rotation.set(0, Math.sin(t * 0.3) * 1.4 - 1.2, Math.sin(t * 1.7) * 0.06); });
  // 名物：から傘と、ちょうちんのおばけ
  const ux = 244, uz = -56, uy = groundY(ux, uz).y; ([[-8, '#d8503c'], [8, '#8a5ac8']] as const).forEach(([dx, c], i) => { const u = new Builder(); u.add(new THREE.ConeGeometry(5, 7, 12), c, { p: [0, 9, 0] }).ball('#ffffff', [0, 8.6, 3.2], [1.6, 1.6, 1]).ball('#1a1010', [0, 8.5, 4.1], [0.8, 0.9, 0.4]).box('#ff8a9a', [0, 5.6, 4.6], [1.3, 3.2, 0.3], [-0.3, 0, 0]).cyl('#c9a27a', [0, 3.4, 0], [0.5, 6, 0.5]).box('#6a5648', [0, 0.4, 0.5], [2, 0.6, 3]); const m = u.mesh(matte); scene.add(m); onUpdate((t) => { const q = Math.abs(Math.sin(t * 2 + i * 1.5)); m.position.set(ux + dx, uy + q * 3.5, uz); m.rotation.y = Math.sin(t * 0.5 + i) * 1.5; m.scale.y = 0.9 + q * 0.12; }); });
}
const ROOF = new THREE.CylinderGeometry(0.4, 1, 1, 4).rotateY(Math.PI / 4);

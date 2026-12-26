import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { WALL_D } from './track';
import type { Ctx } from './world';

/** 雨上がりの棚田：かやぶき屋根、犬地蔵、かかし、虹、巨大てるてる犬 */
export function tanada({ track, scene, b, lit, rnd, groundY, cx, cz, L, onUpdate }: Ctx) {
  // 虹
  ['#f2766b', '#f6a85a', '#f7dc6a', '#8fce7c', '#74b7e6', '#a08fd8'].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(250 - i * 6, 3.1, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, fog: false, depthWrite: false }));
    m.position.set(cx - 10, -20, cz + 330); scene.add(m);
  });

  // 杉
  const greens = ['#3f7a4c', '#2f6a48', '#4f8a4a'];
  for (let i = 0, tries = 0; i < 170 && tries < 3000; tries++) {
    const x = cx + (rnd() - 0.5) * 430, z = cz + (rnd() - 0.5) * 430, g = groundY(x, z);
    // 道の近くはまばらに、遠くは林に
    if (g.d < WALL_D + 8 || (g.d < 60 && rnd() < 0.75)) continue;
    i++; const s = 0.9 + rnd() * 0.9, c = greens[i % 3];
    b.origin(x, g.y - 0.3, z, rnd() * 6).cyl('#6b4a35', [0, 1.2 * s, 0], [0.3 * s, 2.6 * s, 0.3 * s]);
    for (let k = 0; k < 3; k++) b.cone(c, [0, (3.2 + k * 1.7) * s, 0], [(2 - k * 0.45) * s, 2.9 * s, (2 - k * 0.45) * s]);
  }

  // 稲の苗
  const tuft = new Builder(true);
  for (let i = 0; i < 4; i++) tuft.cone(i % 2 ? '#6fae3c' : '#93c94f', [Math.cos(i * 1.6) * 0.12, 0.4, Math.sin(i * 1.6) * 0.12], [0.07, 0.95, 0.07], [Math.sin(i * 1.6) * 0.3, 0, -Math.cos(i * 1.6) * 0.3]);
  const spots: THREE.Matrix4[] = [];
  for (let tries = 0; spots.length < 2600 && tries < 9000; tries++) {
    // 苗は列にそろえる
    const x = Math.round((cx + (rnd() - 0.5) * 380) / 1.6) * 1.6, z = Math.round((cz + (rnd() - 0.5) * 380) / 2.4) * 2.4, g = groundY(x, z);
    if (g.d < WALL_D + 11 || g.d > 75 || g.y / 1.8 - Math.floor(g.y / 1.8) > 0.05) continue;
    spots.push(new THREE.Matrix4().makeRotationY(rnd() * 6).setPosition(x, g.y - 0.05, z));
  }
  const rice = new THREE.InstancedMesh(tuft.geometry(), matte, spots.length); spots.forEach((m, i) => rice.setMatrixAt(i, m)); rice.frustumCulled = false; scene.add(rice);

  /** 道ぞいに置く。side: 右が+1 */
  const along = (f: number, side: number, off: number) => {
    const p = track.at(L * f, side * (WALL_D + off)), g = groundY(p.x, p.z), h = p.h + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const o of [b, lit]) o.origin(p.x, g.y - 0.1, p.z, h); return { ...p, y: g.y, h };
  };

  // かやぶき屋根の家
  for (const [f, s] of [[0.02, -1], [0.035, 1], [0.075, -1], [0.24, 1], [0.45, 1], [0.64, 1], [0.79, 1], [0.94, -1], [0.97, 1]] as [number, number][]) {
    along(f, s, 12);
    b.box('#8d7a68', [0, 0, 0], [9.6, 2, 7.6]).box('#f0e4cc', [0, 2.5, 0], [8.4, 3.4, 6]);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) b.box('#6a4a35', [x, 2.5, 3.02], [0.24, 3.4, 0.14]);
    lit.box('#ffe3a3', [0, 2.3, 3.02], [2.5, 2.1, 0.06]).box('#ffe3a3', [-2.8, 2.6, 3.02], [1.7, 1.2, 0.06]);
    b.add(G4, '#a98a55', { p: [0, 6.3, 0], s: [7.9, 4.6, 6.3], r: [0, 0, 0] }).add(G4, '#927443', { p: [0, 5, 0], s: [8.3, 2, 6.7] });
    bone(b, '#6a4a35', [0, 8.5, 0], 2.6, 0.24);
  }

  // かかし（毛糸帽の代わりに菅笠）
  for (let i = 0; i < 11; i++) {
    along(0.06 + i * 0.083, i % 2 ? 1 : -1, 8);
    b.cyl('#7a5a3c', [0, 1.4, 0], [0.1, 3.4, 0.1]).box('#7a5a3c', [0, 2.1, 0], [3, 0.13, 0.13]);
    b.box(['#4a6fa5', '#c8553d', '#7a5a9c'][i % 3], [0, 1.85, 0], [1.2, 1.4, 0.5]).box(['#4a6fa5', '#c8553d', '#7a5a9c'][i % 3], [0, 2.12, 0], [2.6, 0.45, 0.4]);
    b.ball('#f0dcb8', [0, 3.1, 0], 0.5).ball('#5a4030', [0, 2.98, 0.42], [0.26, 0.2, 0.14]).cone('#d8b968', [0, 3.65, 0], [1, 0.6, 1]);
    for (const x of [-1, 1]) b.ball('#241813', [x * 0.2, 3.18, 0.45], 0.075);
  }

  // 犬地蔵
  const stone = dogHead(RACERS[0], '#a5aaa6').geometry;
  for (const [f, s] of [[0.13, 1], [0.35, -1], [0.52, 1], [0.83, -1]] as [number, number][]) for (const k of [-1, 0, 1]) {
    const p = along(f + k * 0.0022, s, 3.4);
    b.cyl('#8c918d', [0, 0.4, 0], [0.75, 0.8, 0.75]).ball('#a5aaa6', [0, 1.4, 0], [0.6, 0.85, 0.5]);
    b.ball('#d8412f', [0, 1.62, 0.2], [0.55, 0.4, 0.4]).cone('#d8b968', [0, 3.2, 0], [0.95, 0.5, 0.95]);
    const h = new THREE.Mesh(stone, matte); h.position.set(p.x, p.y + 1.85, p.z); h.rotation.y = p.h; h.castShadow = true; scene.add(h);
  }

  // 水車小屋
  const w = along(0.9, -1, 12);
  b.box('#8a6a4c', [0, 2.4, -1], [6, 4.8, 5]).add(G4, '#927443', { p: [0, 6.2, -1], s: [5.6, 3, 5] });
  const wb = new Builder();
  for (const x of [-0.7, 0.7]) wb.add(new THREE.TorusGeometry(2.8, 0.16, 6, 28), '#6a4a35', { p: [0, 0, x] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; wb.box('#8a6243', [Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0], [0.9, 0.12, 1.5], [0, 0, a + 0.5]); if (i % 2) wb.box('#6a4a35', [0, 0, 0], [5.4, 0.16, 0.16], [0, 0, a]); }
  const wheel = wb.mesh(matte); wheel.position.set(w.x, w.y + 2.6, w.z).add(new THREE.Vector3(Math.sin(w.h) * 2.8, 0, Math.cos(w.h) * 2.8)); wheel.rotation.order = 'YXZ'; wheel.rotation.y = w.h; scene.add(wheel);
  onUpdate((t) => { wheel.rotation.z = t * 0.7; });

  // 名物：てるてる犬
  const tx = 28, tz = 35, ty = groundY(tx, tz).y;
  b.origin(tx, ty - 1, tz).cyl('#7a5a3c', [9, 13, 0], [0.45, 28, 0.45]).cyl('#7a5a3c', [4, 26, 0], [0.32, 11, 0.32], [0, 0, Math.PI / 2]);
  const doll = new THREE.Group(), cloth = new Builder();
  cloth.cyl('#7a5a3c', [0, 0, 0], [0.06, 7, 0.06]);
  cloth.add(new THREE.LatheGeometry([[0.4, 0], [1.6, -1.2], [2.6, -4], [3.7, -7], [3.2, -6.6], [2.2, -4]].map(([x, y]) => new THREE.Vector2(x, y)), 18).translate(0, -7.6, 0), '#fbfaf4');
  cloth.add(new THREE.TorusGeometry(0.95, 0.22, 8, 20), '#e4452f', { p: [0, -7.9, 0], r: [Math.PI / 2, 0, 0] });
  const cm = cloth.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  const head = dogHead({ ...RACERS[0], look: { ...RACERS[0].look, coat: '#fbfaf4', chest: '#ffffff', mask: '#d9d4c8', earColor: '#e6e1d4' } }); head.scale.setScalar(5.2); head.position.y = -7.7;
  doll.add(cm, head); doll.position.set(tx, ty + 24.5, tz); doll.rotation.order = 'YXZ'; doll.rotation.y = -0.75; scene.add(doll);
  onUpdate((t) => { doll.rotation.z = Math.sin(t * 0.9) * 0.07; doll.rotation.y = Math.PI - 0.5 + Math.sin(t * 0.35) * 0.5; });

  // 谷にたまった霧
  const mist = new THREE.MeshBasicMaterial({ color: '#f4fbf8', transparent: true, opacity: 0.2, depthWrite: false });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, m = new THREE.Mesh(G.ball, mist), x = cx + Math.cos(a) * 185, z = cz + Math.sin(a) * 185;
    m.position.set(x, groundY(x, z).y + 7, z); m.scale.set(34, 4.5, 16); m.rotation.y = -a; scene.add(m);
    onUpdate((t) => { m.position.x = x + Math.sin(t * 0.12 + i) * 9; });
  }
}
/** 四角すいの屋根（辺がまっすぐ正面を向く） */
const G4 = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);

import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

const IVORY = '#fff0d2', IVORY2 = '#ead4a8';

/** ホネ化石の谷：道をまたぐ巨大なあばら骨、光る結晶、アンモナイト、石の犬像 */
export function kaseki(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { along, scatter } = kit(ctx);

  // 道をまたぐあばら骨。背骨でつながっている
  const rib = new THREE.TorusGeometry(13.6, 0.62, 7, 22, Math.PI);
  for (const [f, k] of [[0.035, 5], [0.17, 6], [0.39, 6], [0.5, 5], [0.73, 7], [0.96, 4]]) for (let i = 0; i < k; i++) {
    const p = track.at(L * f + i * 6.5), s = 1 - Math.abs(i - (k - 1) / 2) * 0.03; b.origin(p.x, p.y, p.z, p.h);
    b.add(rib, i % 2 ? IVORY : IVORY2, { p: [0, -0.6, 0], s: [1, 0.86 * s, 1] }).ball(IVORY, [0, 11.2 * s, 0], [1.5, 1.05, 1.5]).cone(IVORY2, [0, 12.6 * s, -0.3], [0.5, 2.2, 0.5], [-0.35, 0, 0]);
    if (i < k - 1) b.cyl(IVORY2, [0, 11.1 * s, 3.2], [0.62, 6, 0.62], [Math.PI / 2, 0, 0]);
    for (const x of [-1, 1]) b.ball('#a9583c', [x * 13.6, 0, 0], [1.5, 1.1, 1.5]);
  }

  // 光る結晶
  const gems = [['#5fe3d6', '#a6fff2'], ['#ff8fc0', '#ffc6e2'], ['#ffd15c', '#fff0b0']];
  const crystal = (x: number, y: number, z: number, i: number, s: number) => {
    b.origin(x, y, z).ball('#8f4a38', [0, 0, 0], [1.9 * s, 0.7 * s, 1.9 * s]); lit.origin(x, y, z, rnd() * 6);
    for (let k = 0; k < 5; k++) { const a = k * 1.3, h = (k ? 1.6 + rnd() * 1.4 : 4) * s, q = k ? 0.8 * s : 0; lit.add(GEM, gems[i % 3][k % 2], { p: [Math.cos(a) * q, h * 0.45, Math.sin(a) * q], s: [0.42 * s, h, 0.42 * s], r: [Math.sin(a) * 0.35 * (k ? 1 : 0), 0, -Math.cos(a) * 0.35 * (k ? 1 : 0)] }); }
  };
  for (let i = 0; i < 30; i++) { const p = along((i + 0.3) / 30, i % 2 ? 1 : -1, 4.5 + rnd() * 3); crystal(p.x, p.y, p.z, i, 0.75 + rnd() * 0.5); }
  scatter(34, 26, 90, (x, y, z, i) => crystal(x, y, z, i, 1.2 + rnd()));

  // 埋まった骨と、岩に残るアンモナイト
  scatter(46, 20, 100, (x, y, z, i) => {
    const s = 0.9 + rnd() * 1.2; b.origin(x, y, z, rnd() * 6);
    if (i % 2) bone(b, i % 4 === 1 ? IVORY : IVORY2, [0, 0.35 * s, 0], 4.4 * s, 0.42 * s);
    else b.add(G.blob, i % 4 ? '#b9583d' : '#c9744c', { p: [0, 0.8 * s, 0], s: [2.4 * s, 1.7 * s, 2 * s] });
  });
  for (let i = 0; i < 12; i++) {
    along(0.06 + i * 0.079, i % 2 ? -1 : 1, 9.5); b.add(G.blob, '#b9583d', { p: [0, 2, -0.9], s: [4.6, 4.2, 2] });
    for (let k = 0; k < 30; k++) { const a = k * 0.42, q = 0.2 + k * 0.083; b.ball(k % 2 ? IVORY : IVORY2, [Math.cos(a) * q, 2.5 + Math.sin(a) * q, 1.05], [0.14 + k * 0.012, 0.14 + k * 0.012, 0.3]); }
  }

  // サボテン
  scatter(70, 19, 80, (x, y, z, i) => {
    const s = 0.8 + rnd() * 0.7, c = i % 2 ? '#4f9a72' : '#3f8a68'; b.origin(x, y - 0.2, z, rnd() * 6).cyl(c, [0, 1.8 * s, 0], [0.5 * s, 3.6 * s, 0.5 * s]).ball(c, [0, 3.6 * s, 0], 0.5 * s).ball('#ff8fa8', [0, 4.05 * s, 0], 0.26 * s);
    for (const q of [-1, 1]) b.cyl(c, [q * 0.8 * s, (1.6 + q * 0.3) * s, 0], [0.26 * s, 0.9 * s, 0.26 * s], [0, 0, Math.PI / 2]).cyl(c, [q * 1.2 * s, (2.2 + q * 0.3) * s, 0], [0.26 * s, 1.3 * s, 0.26 * s]).ball(c, [q * 1.2 * s, (2.85 + q * 0.3) * s, 0], 0.26 * s);
  });

  // 名物：石の犬像。大きなホネを守っている
  const gx = -118, gz = 98, gy = groundY(gx, gz).y, stone = '#e2ab78', dark = '#c98d5c';
  const st = new THREE.Group(), body = new Builder(); body.box(dark, [0, 0.8, 1], [11, 2.4, 19]).box(stone, [0, 4.4, -2], [7.4, 6, 10]).ball(stone, [0, 5.4, 2.6], [3.6, 4.4, 2.8]);
  for (const x of [-1, 1]) body.box(stone, [x * 2.5, 2.8, 6.4], [2, 1.8, 7]).ball(stone, [x * 2.5, 2.8, 9.9], [1.2, 1.1, 1.2]).ball(stone, [x * 3.4, 3.8, -5], [1.9, 3, 3]);
  bone(body, IVORY, [0, 2.9, 11.6], 5.4, 0.7); const h = dogHead(RACERS[0], stone); h.scale.setScalar(6.4); h.position.set(0, 9.4, 3.2);
  st.add(body.mesh(matte), h); st.position.set(gx, gy - 0.4, gz); st.rotation.y = -2.5; scene.add(st);

  // 空を舞う砂ぼこり
  const dust = new THREE.MeshBasicMaterial({ color: '#ffe3b4', transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 60; i++) {
    const p = track.at(L * i / 60, (rnd() - 0.5) * 26), m = new THREE.Mesh(LOW, dust), y = p.y + 1 + rnd() * 6; m.scale.setScalar(0.05 + rnd() * 0.07); scene.add(m);
    onUpdate((t) => { m.position.set(p.x + Math.sin(t * 0.4 + i) * 4, y + Math.sin(t * 0.7 + i * 2) * 0.8, p.z + Math.cos(t * 0.3 + i) * 4); });
  }
}
const GEM = new THREE.CylinderGeometry(0.15, 1, 1, 6);
const LOW = new THREE.SphereGeometry(1, 6, 4);

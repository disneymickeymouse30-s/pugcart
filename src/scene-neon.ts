import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, DISPLAY, type Ctx } from './world';

const ADS: [string, string, string, number][] = [['夜食は骨だし', '#ff5aa8', '#2a1040', 3], ['しっぽ銀行', '#4ae8ff', '#10284a', 2], ['いびき放送局', '#ffd84d', '#40204a', 0], ['肉球マッサージ', '#8affa0', '#10383a', 7], ['もふもふ劇場', '#c89aff', '#281450', 5], ['黒パグ化粧品', '#ff8a6a', '#401428', 4]];
export const NEON_TEXT = ADS.map((a) => a[0]).join('');

/** ネオン摩天楼：窓の灯るビルの谷間、犬の大看板、空とぶ車の列、回るDJもなか、ビルによじのぼるドスコイ */
export function neon(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { scatter, facing } = kit(ctx);
  const spots: [number, number, number][] = [[95, -52, 40], [107, 217, 34], [245, 97, 30]], clear = (x: number, z: number, m = 0) => spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r + m);

  // ビル：窓は模様で描く
  const win = (base: string, on: string[], q: number) => { const t = canvasTex(128, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 128, 256); let e = q; const n = () => (e = (e * 16807) % 2147483647) / 2147483647; for (let y = 6; y < 250; y += 16) for (let x = 6; x < 122; x += 15) { g.fillStyle = n() < 0.55 ? on[Math.floor(n() * on.length)] : '#2a2650'; g.fillRect(x, y, 9, 9); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t }); };
  const mats = [win('#1c1a3e', ['#ffe9a8', '#ffc46a', '#fff6d8'], 5), win('#24163e', ['#ff8ad0', '#ffc4ea', '#c89aff'], 17), win('#12263e', ['#8af0ff', '#c8faff', '#6ab8ff'], 29)];
  const geos: { x: number; y: number; z: number; w: number; h: number; d: number; r: number }[][] = [[], [], []], NEON = ['#ff5aa8', '#4ae8ff', '#ffd84d', '#8affa0', '#c89aff'];
  const build = (x: number, y: number, z: number, r: number, w: number, h: number, i: number) => {
    geos[i % 3].push({ x, y: y - 4 + h / 2, z, w, h, d: w, r }); for (const o of [b, lit]) o.origin(x, y - 4 + h, z, r); b.box('#2a2650', [0, 0.4, 0], [w + 0.8, 0.8, w + 0.8]).box('#3a3466', [w * 0.2, 1.8, 0], [w * 0.4, 2.2, w * 0.4]); const c = NEON[i % 5];
    for (const s of [-1, 1]) lit.box(c, [0, 0.4, s * (w / 2 + 0.45)], [w + 1, 0.3, 0.12]).box(c, [s * (w / 2 + 0.45), 0.4, 0], [0.12, 0.3, w + 1]); if (i % 4 === 0) { b.cyl('#8a86b0', [0, 5, 0], [0.15, 9, 0.15]); lit.ball('#ff4a5a', [0, 9.6, 0], 0.5); }
  };
  // 道ぞいに並ぶ、谷間のビル
  let n = 0; for (let i = 0; i < 104; i++) { const s = i % 2 ? 1 : -1, w = 11 + rnd() * 5, p = track.at(L * i / 104, s * (24 + w / 2 + rnd() * 5)); if (Math.abs(track.project(p.x, p.z).d) < 18 + w * 0.72 || !clear(p.x, p.z, w)) continue; build(p.x, groundY(p.x, p.z).y, p.z, p.h, w, 20 + rnd() * 34, n++); }
  scatter(70, 48, 190, (x, y, z) => { if (!clear(x, z, 10)) return false; build(x, y, z, rnd() * 6, 13 + rnd() * 9, 30 + rnd() * 55, n++); }, 560);
  build(spots[1][0], groundY(spots[1][0], spots[1][1]).y, spots[1][1], 0.6, 20, 46, 4);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  geos.forEach((list, j) => { const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) if (i >= 8 && i < 12) uv.setXY(i, 0, 0); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 2); const m = new THREE.InstancedMesh(g, mats[j], list.length); list.forEach((q, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(q.x, q.y, q.z), Q.setFromAxisAngle(Y, q.r), new THREE.Vector3(q.w, q.h, q.d)))); m.frustumCulled = false; scene.add(m); });

  // 道の両わきの光の帯と街灯
  for (let i = 0; i < 280; i++) for (const s of [-1, 1]) { const p = track.at(L * i / 280, s * 12.2); lit.origin(p.x, p.y, p.z, p.h).box(s > 0 ? '#ff5aa8' : '#4ae8ff', [0, 1.35, 0], [0.14, 0.14, L / 280 * 0.8]); }
  for (let i = 0; i < 64; i++) { facing(i / 64, i % 2 ? 1 : -1, 2.6); b.cyl('#4a4680', [0, 3.2, 0], [0.14, 6.6, 0.14]); lit.ball(NEON[i % 5], [0, 6.7, 0], 0.55); }
  // 犬の大看板
  const tex = ADS.map(([text, c, bg]) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 192, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 192); g.strokeStyle = c; g.lineWidth = 12; g.strokeRect(10, 10, 492, 172); g.fillStyle = c; g.font = `62px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 100, 440); }) }));
  [0.03, 0.12, 0.17, 0.225, 0.3, 0.39, 0.47, 0.55, 0.64, 0.74, 0.79, 0.88].forEach((f, i) => { const s = i % 2 ? 1 : -1, q = track.at(L * f, s * 20); if (Math.abs(track.project(q.x, q.z).d) < 19) return; const e = facing(f, s, 8), a = ADS[i % 6], y = i % 3 === 0 ? 9 : 14, m = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), tex[i % 6]), h = dogHead(RACERS[a[3]]); for (const x of [-4, 4]) b.cyl('#4a4680', [x, y / 2, 0.4], [0.3, y, 0.3]); b.box('#2a2650', [0, y, 0.3], [12.6, 5, 0.5]); m.position.set(e.x, e.y + y, e.z); m.rotation.y = e.h + Math.PI; h.scale.setScalar(2.6); h.position.set(e.x, e.y + y + 2.2, e.z); h.rotation.y = e.h + Math.PI; scene.add(m, h); });
  // 空とぶ車の列（飛ぶ道よりずっと上）
  const car = new Builder(true); car.ball('#e8ecff', [0, 0, 0], [1.1, 0.6, 2.1]).ball('#4a5a9a', [0, 0.5, 0.1], [0.8, 0.5, 1]); const cars = new THREE.InstancedMesh(car.geometry(), matte, 60); cars.frustumCulled = false; for (let i = 0; i < 60; i++) cars.setColorAt(i, new THREE.Color(NEON[i % 5])); scene.add(cars);
  onUpdate((t) => { for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, p = track.at(s * t * 20 + i * L / 60, s * 6); cars.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, p.y + 34 + (i % 3) * 2.5, p.z), Q.setFromAxisAngle(Y, p.h + (s > 0 ? 0 : Math.PI)), new THREE.Vector3(1, 1, 1))); } cars.instanceMatrix.needsUpdate = true; });
  // 夜空をなでる光
  for (let i = 0; i < 6; i++) { const p = track.at(L * (i + 0.5) / 6, 45), m = new THREE.Mesh(new THREE.CylinderGeometry(9, 1, 150, 14, 1, true).translate(0, 75, 0), new THREE.MeshBasicMaterial({ color: NEON[i % 5], transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.position.set(p.x, p.y, p.z); scene.add(m); onUpdate((t) => { m.rotation.set(Math.sin(t * 0.4 + i) * 0.5, 0, Math.cos(t * 0.33 + i * 2) * 0.5); }); }

  // 名物：回るステージのDJもなか
  { const [x, z] = spots[0], y = groundY(x, z).y, r = RACERS[5], g = new THREE.Group(), q = new Builder(), h = dogHead(r); for (const o of [b, lit]) o.origin(x, y, z); b.cyl('#2a2650', [0, 5, 0], [20, 11, 20]); for (const [u, c] of [[2, '#ff5aa8'], [5, '#4ae8ff'], [8, '#ffd84d']] as const) lit.add(new THREE.TorusGeometry(20.1, 0.3, 6, 48).rotateX(Math.PI / 2), c, { p: [0, u, 0] });
    h.scale.setScalar(8); h.position.set(0, 13, -1); q.ball(r.look.coat, [0, 7, -1], [5.6, 7, 5]).ball('#4ae8ff', [6.6, 18.5, -1], [1.5, 3, 3]).ball('#4ae8ff', [-6.6, 18.5, -1], [1.5, 3, 3]).add(new THREE.TorusGeometry(7.8, 0.6, 8, 26, Math.PI), '#ff5aa8', { p: [0, 19, -1] }).box('#3a3466', [0, 4, 8], [20, 8, 5]); for (const u of [-1, 1]) q.ball(r.look.coat, [u * 5.4, 8.6, 5], [1.5, 1.5, 3.6]); g.add(q.mesh(matte), h);
    const discs = [-1, 1].map((u) => { const k = new Builder(); k.cyl('#1a1830', [0, 0, 0], [3.4, 0.4, 3.4]).cyl('#ff5aa8', [0, 0.25, 0], [1.1, 0.1, 1.1]).box('#ffffff', [2, 0.24, 0], [1.6, 0.06, 0.4]); const m = k.mesh(matte); m.position.set(u * 5.4, 8.3, 8); g.add(m); return m; }); g.position.set(x, y + 10.5, z); scene.add(g); onUpdate((t) => { g.rotation.y = t * 0.2; h.position.y = 13 + Math.abs(Math.sin(t * 4.2)) * 0.9; h.rotation.z = Math.sin(t * 4.2) * 0.13; discs.forEach((m, i) => { m.rotation.y = t * (i ? 3 : -4); }); }); }
  // 名物：骨の看板めざして、ビルをよじのぼるドスコイ
  { const [x, z] = spots[1], y = groundY(x, z).y, r = RACERS[3], g = new THREE.Group(), q = new Builder(), h = dogHead(r); bone(lit.origin(x, y + 49, z, 0.6), '#fff0a0', [0, 0, 0], 14, 1.6); h.scale.setScalar(5.4); h.position.set(0, 4.6, -1.2); h.rotation.set(0, 2.7, 0); q.ball(r.look.coat, [0, 0, 0], [4.6, 5.6, 3.8]); for (const u of [-1, 1]) q.ball(r.look.coat, [u * 4, 4, 1.8], [1.5, 3.2, 2]).ball(r.look.coat, [u * 3.2, -4.6, 1.4], [1.9, 2, 2.4]); g.add(q.mesh(matte), h); scene.add(g); g.rotation.y = 0.6; onUpdate((t) => { const k = (t * 0.05) % 1, c = k < 0.85 ? k / 0.85 : (1 - k) / 0.15; g.position.set(x - Math.sin(0.6) * 14, y + 7 + c * 28, z - Math.cos(0.6) * 14); g.rotation.z = Math.sin(t * 3) * 0.08; }); }
  // 名物：空中に映るタキシの大画面
  { const [x, z] = spots[2], y = groundY(x, z).y, h = dogHead(RACERS[2]), g = new THREE.Group(), q = new Builder(true); h.scale.setScalar(9); h.position.y = 14; for (const o of [b, lit]) o.origin(x, y, z); b.cyl('#2a2650', [0, 3, 0], [9, 7, 9]); lit.cyl('#8af0ff', [0, 6.7, 0], [7.6, 0.2, 7.6]); for (let i = 0; i < 24; i++) { const a = i * 0.262; q.ball(NEON[i % 5], [Math.cos(a) * 15, 20 + Math.sin(a * 3) * 2, Math.sin(a) * 15], 0.7); } const beam = new THREE.Mesh(new THREE.CylinderGeometry(12, 7, 22, 30, 1, true), new THREE.MeshBasicMaterial({ color: '#8af0ff', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 17; g.add(h, beam, q.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false)); g.position.set(x, y, z); scene.add(g); onUpdate((t) => { g.rotation.y = -t * 0.3; h.position.y = 14 + Math.sin(t) * 0.8; }); }
}

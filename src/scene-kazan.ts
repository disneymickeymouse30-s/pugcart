import * as THREE from 'three';
import { Builder, bone, G, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, type Ctx } from './world';

/** まっかっか火山：噴煙と溶岩流の大火山、黒い岩、溶岩池、たいまつ、火の粉、骨つき肉を焼くブブ、火消しのタキシ */
export function kazan(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { scatter, steam, fall } = kit(ctx);
  fall(['#ffb02e', '#ff6a1a', '#ffe15a'], 150, -2.2);
  const VX = -95, VZ = 6, clear = (x: number, z: number) => Math.hypot(x - VX, z - VZ) > 66 && Math.hypot(x + 209, z - 160) > 22 && Math.hypot(x + 290, z - 62) > 16;

  // 溶岩の流れる模様（流れと池で共用）
  const tex = canvasTex(128, 256, (g) => { g.fillStyle = '#ff5a1a'; g.fillRect(0, 0, 128, 256); let q = 11; const n = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { g.fillStyle = ['#ffb02e', '#ffe15a', '#d8320f', '#ff7a1e'][i % 4]; const x = n() * 128, y = n() * 256, w = 5 + n() * 14, h = 8 + n() * 26; for (const o of [-256, 0, 256]) { g.beginPath(); g.ellipse(x, y + o, w, h, 0, 0, 7); g.fill(); } } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const lava = new THREE.MeshBasicMaterial({ map: tex }); onUpdate((t) => { tex.offset.y = t * 0.12; });

  // 名物：大火山
  const vy = groundY(VX, VZ).y - 2, H = 62, R0 = 60, R1 = 13, cone = new THREE.CylinderGeometry(R1, R0, H, 40, 9, true), cp = cone.attributes.position;
  const bump = (a: number, h: number) => 1 + Math.sin(a * 7) * 0.05 * (1 - h) + Math.sin(a * 13 + h * 5) * 0.03;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), z = cp.getZ(i), y = cp.getY(i), a = Math.atan2(x, z), h = (y + H / 2) / H, f = bump(a, h); cp.setXYZ(i, x * f, y, z * f); }
  cone.computeVertexNormals(); b.origin(VX, vy, VZ).add(cone, '#5a3a3c', { p: [0, H / 2, 0] }).add(new THREE.TorusGeometry(R1, 2.2, 8, 30).rotateX(Math.PI / 2), '#3c282e', { p: [0, H, 0] });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(R1, 30).rotateX(-Math.PI / 2), lava); pool.position.set(VX, vy + H - 1.5, VZ); scene.add(pool);
  for (const [a, w] of [[0.3, 5], [1.7, 4], [2.9, 5.5], [4.2, 4.5], [5.3, 4]]) {
    const N = 14, ps: number[] = [], uv: number[] = [], ix: number[] = []; for (let i = 0; i <= N; i++) { const h = 1.01 - i / N, u = a + Math.sin(i * 0.8 + a) * 0.07, r = (R0 + (R1 - R0) * h) * bump(u, h) + 0.7, y = vy + H * h; for (const s of [-1, 1]) { const q = u + s * w * (0.6 + i / N * 0.7) / r / 2; ps.push(VX + Math.sin(q) * r, y + 0.4, VZ + Math.cos(q) * r); uv.push((s + 1) / 2, i * 0.35); } if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, lava.clone()); (m.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide; scene.add(m);
  }
  // 噴煙と、噴き上がる火の玉
  for (let i = 0; i < 12; i++) { const mt = new THREE.MeshBasicMaterial({ color: i % 2 ? '#6a4a58' : '#8a5a5c', transparent: true, depthWrite: false, fog: false }), m = new THREE.Mesh(G.ball, mt); scene.add(m); onUpdate((t) => { const k = (t * 0.045 + i / 12) % 1; m.position.set(VX + k * 40 + Math.sin(i * 2) * 5, vy + H + k * 66, VZ + Math.cos(i * 3) * 6 + k * 14); m.scale.setScalar(7 + k * 24); mt.opacity = 0.62 * Math.sin(Math.min(1, k * 1.15 + 0.1) * Math.PI); }); }
  const shots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 6), new THREE.MeshBasicMaterial({ color: '#ffb02e' }), 46), M = new THREE.Matrix4(); shots.frustumCulled = false; scene.add(shots); onUpdate((t) => { for (let i = 0; i < 46; i++) { const k = (t * 0.32 + i * 0.137) % 1, a = i * 2.4, v = 14 + (i % 5) * 5, s = 1.5 * (1 - k * 0.6); shots.setMatrixAt(i, M.makeScale(s, s, s).setPosition(VX + Math.cos(a) * v * k * 1.5, vy + H + (44 + (i % 4) * 8) * k * (1.25 - k * 1.25) * 2.2, VZ + Math.sin(a) * v * k * 1.5)); } shots.instanceMatrix.needsUpdate = true; });

  // 黒い岩と、とがった岩
  scatter(150, 20, 150, (x, y, z, i) => { if (!clear(x, z)) return false; const s = 1 + rnd() * 2.4; b.origin(x, y - 0.3, z, rnd() * 6); if (i % 3) b.add(G.blob, i % 2 ? '#4a3438' : '#5c4042', { p: [0, 0.7 * s, 0], s: [1.8 * s, 1.4 * s, 1.5 * s] }); else for (let k = 0; k < 4; k++) b.cone(k % 2 ? '#3c2a32' : '#523a40', [Math.cos(k * 1.6) * 1.1 * s, (1.8 + (k % 2) * 0.9) * s, Math.sin(k * 1.6) * 1.1 * s], [0.75 * s, (3.6 + (k % 2) * 1.8) * s, 0.75 * s], [Math.sin(k * 1.6) * 0.16, 0, -Math.cos(k * 1.6) * 0.16]); });
  // 溶岩の池
  const pg = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2); let ponds = 0;
  scatter(26, 25, 100, (x, y, z) => { if (!clear(x, z)) return false; const w = 4 + rnd() * 4, m = new THREE.Mesh(pg, lava); m.scale.set(w, 1, w * 0.75); m.position.set(x, y + 0.75, z); scene.add(m); b.origin(x, y, z); for (let i = 0; i < 13; i++) { const a = i * 0.483; b.ball(i % 2 ? '#3c2a32' : '#4e383c', [Math.cos(a) * w, 0.4, Math.sin(a) * w * 0.75], [1.4, 1, 1.3]); } if (ponds++ % 5 === 0) steam(x, y + 1, z, 3, 3, '#ffb890'); });
  // ヤシの木
  scatter(46, 19, 90, (x, y, z) => { if (!clear(x, z)) return false; b.origin(x, y - 0.2, z, rnd() * 6); const h = 6 + rnd() * 3; for (let i = 0; i < 5; i++) b.cyl(i % 2 ? '#8a6248' : '#9a7252', [i * i * 0.09, h * (i + 0.5) / 5, 0], [0.42 - i * 0.03, h / 5 + 0.1, 0.42 - i * 0.03], [0, 0, -i * 0.05]); for (let i = 0; i < 7; i++) { const a = i * 0.898; b.ball(i % 2 ? '#5a9a4a' : '#6cae54', [1.8 + Math.cos(a) * 1.9, h + 0.1, Math.sin(a) * 1.9], [2.1, 0.18, 0.6], [0, -a, -0.35]); } });
  // たいまつと、骨の門
  for (let s = 9; s < L; s += 21) for (const x of [-1, 1]) { const p = track.at(s, x * 13.4); for (const o of [b, lit]) o.origin(p.x, p.y - 0.2, p.z, p.h); b.cyl('#6a4a3c', [0, 1.4, 0], [0.16, 3, 0.16]).cone('#8a6248', [0, 3, 0], [0.5, 0.7, 0.5], [Math.PI, 0, 0]); lit.cone('#ff7a1e', [0, 3.8, 0], [0.42, 1.2, 0.42]).cone('#ffe15a', [0, 3.6, 0], [0.24, 0.8, 0.44]); }
  for (let i = 0; i < 7; i++) { const p = track.at(L * (0.12 + i * 0.125)); b.origin(p.x, p.y, p.z, p.h); for (const x of [-1, 1]) for (let j = 0; j < 7; j++) { const a = j / 6 * 1.35; b.ball('#f0e4cc', [x * (13.6 * Math.cos(a)), 11 * Math.sin(a), 0], [0.9 - j * 0.06, 1.35, 0.8], [0, 0, x * a]); } b.ball('#f0e4cc', [0, 11, 0], [2, 1, 1.2]); }

  // 名物：溶岩で骨つき肉を焼くブブ
  const g = new THREE.Group(), k = new Builder(), r = RACERS[1], h = dogHead(r), gx = -209, gz = 160, gy = groundY(gx, gz).y; h.scale.setScalar(4.8); h.position.set(-7, 7.4, 0); h.rotation.y = 1.1;
  k.ball(r.look.coat, [-7, 4.2, 0], [3.6, 4.2, 3.3]).ball(r.look.chest, [-6, 4, 0.8], [2.7, 3.2, 2.5]).ball(r.look.coat, [-3.6, 5.8, 1.2], [2.4, 1, 1]).box('#fffaf0', [-5.2, 3.4, 1.6], [2.6, 4, 3], [0, 1, 0]); for (let i = 0; i < 12; i++) { const a = i * 0.524; k.ball(i % 2 ? '#4a3438' : '#5c4042', [5 + Math.cos(a) * 5.4, 0.6, Math.sin(a) * 5.4], 1.5); }
  const meat = new Builder(); meat.ball('#b8683c', [0, 0, 0], [3.4, 2.1, 2.1]).ball('#d88a50', [0.6, 0.6, 0.4], [2.4, 1.5, 1.7]); bone(meat, '#fff3dc', [0, 0, 0], 10, 0.55); const mm = meat.mesh(matte); mm.position.set(4.6, 6, 1); for (const x of [-0.4, 9.6]) k.cyl('#8a6248', [x, 3, 1], [0.24, 6, 0.24]);
  const fire = new THREE.Mesh(pg, lava); fire.scale.set(5, 1, 5); fire.position.set(5, 0.9, 0); g.add(k.mesh(matte), h, mm, fire); g.position.set(gx, gy, gz); g.rotation.y = 2.7; scene.add(g); steam(gx - 4, gy + 6, gz, 3.4, 4); onUpdate((t) => { mm.rotation.x = t * 1.2; h.rotation.z = Math.sin(t * 1.3) * 0.1; });
  // 名物：バケツをかかえた火消しのタキシ
  const q = RACERS[2], f = new THREE.Group(), w = new Builder(), fh = dogHead(q), fx = -290, fz = 62, fy = groundY(fx, fz).y; fh.scale.setScalar(4.2); fh.position.set(0, 7, 0); w.ball(q.look.coat, [0, 4, 0], [3.2, 3.8, 3]).box('#e4452f', [0, 4.2, 0], [6.2, 4, 5.4]).box('#ffd84d', [0, 3.2, 0], [6.4, 0.6, 5.6]).cyl('#4a9ad0', [0, 4.6, 4.2], [2, 2.6, 2]).cyl('#bfeaff', [0, 5.95, 4.2], [1.8, 0.1, 1.8]).ball('#e4452f', [0, 11, -0.2], [2.7, 1.7, 2.8]).cyl('#e4452f', [0, 10.4, 0], [3.4, 0.3, 3.5]); for (const x of [-1, 1]) w.ball(q.look.coat, [x * 2.6, 4.6, 3], [1, 1, 2]).ball(q.look.coat, [x * 1.7, 0.8, 1], [1.3, 0.9, 1.9]); f.add(w.mesh(matte), fh); f.position.set(fx, fy, fz); scene.add(f); onUpdate((t) => { f.rotation.y = 1.2 + Math.sin(t * 1.1) * 1.1; f.position.y = fy + Math.abs(Math.sin(t * 5)) * 0.6; });
}

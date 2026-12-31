import * as THREE from 'three';
import { bone, Builder, matte, shiny } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { label, room, sitter } from './scene-room';
import type { Ctx } from './world';

const BOTTLES: [string, string, string][] = [['もふもふシャンプー', '#ff9ab8', '#ffffff'], ['つやつやリンス', '#ffd45a', '#fff3dc'], ['鼻ぺちゃソープ', '#5ac8b0', '#fffaf0']];
export const FURO_TEXT = BOTTLES.map((q) => q[0]).join('') + 'いぬ湯';
/** 湯ぶねの水面の高さと、手前のふちの位置 */
export const BATH_Y = 9, BATH_X = -238;

/** ざぶざぶお風呂場：タイルの大きな浴室、道が湯ぶねをわたる。流れるお湯、うかぶおもちゃ、泡だらけのブブ */
export function furo(ctx: Ctx) {
  const { track, scene, b, L, groundY, onUpdate, cz } = ctx, { facing, scatter, steam, fall } = kit(ctx);
  fall(['#ffffff', '#d8f6ff', '#ffe0f0'], 150, -1.1, false);
  const tile = (lo: string, hi: string, band: string) => (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#c4dcdc'; g.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { g.fillStyle = y === 9 ? band : y > 9 ? lo : hi; g.globalAlpha = 0.86 + ((x * 7 + y * 3) % 5) * 0.035; g.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); } g.globalAlpha = 1;
  };
  const wall = { draw: tile('#7cc8cc', '#f4fbfa', '#ff9a8a'), w: 256, h: 512, n: 7 };
  const R = room(ctx, [wall, wall, wall, wall], (g) => { g.fillStyle = '#eef6f4'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#d4e4e2'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); g.fillStyle = '#fffce8'; g.beginPath(); g.arc(128, 128, 46, 0, 7); g.fill(); });
  const spots: [number, number, number][] = [[-77, -83, 34], [-71, 121, 34], [-292, 12, 40], [-262, -172, 26], [-260, 176, 28]], clear = (x: number, z: number, m = 0) => spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r + m), dry = (x: number, m = 0) => x > BATH_X + 12 + m;

  // 湯ぶね：お湯、ふち、ゆらめく光
  { const w = BATH_X - R.x0, t = { value: 0 }, m = new THREE.Mesh(new THREE.PlaneGeometry(w, R.z1 - R.z0, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t; varying vec3 w; void main(){ vec2 p = w.xz * .16; float c = 0.; for (int i = 0; i < 3; i++) { float k = float(i); p += vec2(sin(p.y * 1.3 + t * .7 + k * 2.), cos(p.x * 1.1 - t * .6 + k)) * .8; c += .012 / abs(sin(p.x + p.y * .6 + k * 1.7) * .16 + .012); } float d = clamp((distance(cameraPosition, w) - 90.) / 420., 0., .8); vec3 q = mix(vec3(.33, .77, .76), vec3(.83, .97, .94), clamp(c * .34, 0., .8)); gl_FragColor = vec4(mix(q, vec3(.86, .95, .94), d), 1.); }` }));
    m.position.set(R.x0 + w / 2, BATH_Y, (R.z0 + R.z1) / 2); scene.add(m); onUpdate((q) => { t.value = q; });
    for (let z = R.z0; z < R.z1; z += 8) { if (Math.abs(track.project(BATH_X, z + 4).d) < 21) continue; b.origin(BATH_X, 0, z + 4).box('#fffaf0', [0, 5, 0], [9, 17, 8.1]).box('#ffd8c8', [0, 13.8, 0], [10.4, 0.7, 8.1]); } }
  // 湯気
  for (let i = 0; i < 12; i++) { const x = BATH_X - 24 - (i * 53) % 130, z = cz - 150 + (i * 97) % 300; if (Math.abs(track.project(x, z).d) > 20) steam(x, BATH_Y, z, 13, 3); }
  // 蛇口：西の壁から流れ落ちるお湯
  { const x = R.x0, z = 14, k = new Builder(); k.cyl('#d8e2e8', [6, 62, 0], [9, 5, 9], [0, 0, Math.PI / 2]).cyl('#eef4f6', [11, 62, 0], [4.6, 14, 4.6], [0, 0, Math.PI / 2]).ball('#eef4f6', [18, 62, 0], 5.2).cyl('#eef4f6', [18, 55, 0], [4.6, 12, 4.6]); for (const s of [-1, 1]) k.cyl('#d8e2e8', [11, 68, s * 15], [2, 14, 2]).cyl(s > 0 ? '#ff6a5a' : '#4aa8f0', [11, 76, s * 15], [7, 3, 7]).ball('#fffaf0', [11, 77.6, s * 15], [2.4, 1, 2.4]).cyl('#eef4f6', [11, 62, s * 8], [2.4, 16, 2.4], [Math.PI / 2, 0, 0]); const m = k.mesh(shiny); m.position.set(x, 0, z); scene.add(m);
    const flow = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#c4f4f0', transparent: true, opacity: 0.75 }); for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(3.9 - i * 0.12, 4.1 + i * 0.1, 8, 12), mat); flow.add(q); } flow.position.set(x + 18, BATH_Y, z); scene.add(flow); onUpdate((t) => flow.children.forEach((q, i) => { q.position.y = 40 - ((t * 38 + i * 7) % 42); q.position.x = Math.sin(t * 9 + i * 2) * 0.3; }));
    steam(x + 18, BATH_Y, z, 11, 5); const foam = new Builder(true); for (let i = 0; i < 22; i++) { const a = i * 0.6, r = 3 + (i % 4) * 2; foam.ball('#ffffff', [Math.cos(a) * r, 0, Math.sin(a) * r], 1.4 + (i % 3) * 0.7); } const f = foam.mesh(matte, false); f.position.set(x + 18, BATH_Y, z); scene.add(f); onUpdate((t) => { f.rotation.y = t * 0.4; f.scale.y = 1 + Math.sin(t * 6) * 0.12; }); }
  // くもりガラスの窓と鏡
  { const g = (x: number, z: number, r: number, w: number, h: number, c: string, f: string) => { const q = new THREE.Group(), k = new Builder(); k.box(f, [0, h / 2 + 2, 0], [w + 8, 5, 4]).box(f, [0, -h / 2 - 2, 0], [w + 8, 5, 6]).box(f, [w / 2 + 2, 0, 0], [5, h, 4]).box(f, [-w / 2 - 2, 0, 0], [5, h, 4]).box(f, [0, 0, 0], [3, h, 3]); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c })); q.add(k.mesh(matte, false), p); q.position.set(x, 72, z); q.rotation.y = r; scene.add(q); };
    g(-60, R.z1 - 2, Math.PI, 120, 54, '#fff2c0', '#f7fbfa'); g(R.x1 - 2, -40, -Math.PI / 2, 110, 54, '#fff2c0', '#f7fbfa'); g(-90, R.z0 + 2, 0, 90, 70, '#bfe4ec', '#c89a68'); }

  // 床に散らばる泡、石けん、スポンジ
  scatter(75, 20, 150, (x, y, z, i) => { if (!clear(x, z, 4) || !dry(x)) return false; b.origin(x, y, z, i); for (let j = 0; j < 5; j++) b.ball(j % 3 ? '#ffffff' : '#e8f8ff', [Math.cos(j * 1.3) * 1.7, 0.3 + (j % 2) * 0.9, Math.sin(j * 1.3) * 1.7], 1.1 + (j % 3) * 0.5); });
  scatter(20, 21, 120, (x, y, z, i) => { if (!clear(x, z, 5) || !dry(x)) return false; const c = ['#ffb8cc', '#c8ec9a', '#ffe08a', '#b8d8ff'][i % 4]; b.origin(x, y, z, i * 1.7); if (i % 2) { b.box(c, [0, 1.2, 0], [6, 2.4, 3.8]).ball(c, [-3, 1.2, 0], [1, 1.2, 1.9]).ball(c, [3, 1.2, 0], [1, 1.2, 1.9]); bone(b, '#fffaf0', [0, 2.4, 0], 2.8, 0.36); } else b.box(['#ffd23d', '#ff9a5a'][i % 4 ? 0 : 1], [0, 1.5, 0], [6, 2.2, 4]).box('#4fae72', [0, 2.9, 0], [6, 0.8, 4]); });
  // 道ばた：ボトル、湯おけ
  const caps = BOTTLES.map(([t, c, k]) => label(t, 3.6, 7.4, k, '#33424e', true) && { t, c, k });
  for (let i = 0; i < 26; i++) {
    const f = (i + 0.4) / 26, s = i % 2 ? 1 : -1, p = track.at(L * f, s * 21); if (!dry(p.x) || Math.abs(track.project(p.x, p.z).d) < 19.5 || !clear(p.x, p.z)) continue; const q = facing(f, s, 7.5);
    if (i % 3) { const u = caps[i % 3]; b.cyl(u.c, [0, 5.4, 0], [3.1, 10.8, 3.1]).cyl(u.c, [0, 11.2, 0], [2.4, 1.2, 2.4]).cyl('#fffaf0', [0, 13, 0], [0.7, 3, 0.7]).box('#fffaf0', [0, 14.6, -1], [1.7, 0.9, 4]); const m = label(u.t, 3.4, 7.6, u.k, '#33424e', true); m.position.set(q.x - Math.sin(q.h) * 3.12, q.y + 5.6, q.z - Math.cos(q.h) * 3.12); m.rotation.y = q.h + Math.PI; scene.add(m); }
    else { const c = ['#e0b070', '#ffd45a'][i % 2]; b.cyl(c, [0, 2, 0], [4, 4.4, 4]).cyl('#a87848', [0, 1.4, 0], [4.12, 0.5, 4.12]).cyl('#a87848', [0, 3.2, 0], [4.12, 0.5, 4.12]).cyl('#8fd8e0', [0, 4.25, 0], [3.5, 0.1, 3.5]); const m = label('いぬ湯', 4, 1.5, c, '#a83a2a'); m.position.set(q.x - Math.sin(q.h) * 4.2, q.y + 2.3, q.z - Math.cos(q.h) * 4.2); m.rotation.y = q.h + Math.PI; scene.add(m); }
  }

  // 湯ぶねにうかぶおもちゃの犬とゆず
  const toy = ['#ffd23d', '#ff9ab8', '#8ad0ff', '#ffb04a'].map((c, i) => { const g = new THREE.Group(), k = new Builder(), h = dogHead(RACERS[[0, 1, 3, 7][i]], c); h.scale.setScalar(5.4); h.position.set(0, 4, 3); k.ball(c, [0, 1.6, 0], [4.6, 3.6, 6]).ball(c, [0, 4.4, -5], [1.4, 2.6, 1.6], [-0.6, 0, 0]); for (const x of [-1, 1]) k.ball(c, [x * 4.2, 2.2, 0], [1, 1.8, 3.2], [0, 0, x * 0.3]).ball('#1a1010', [x * 1.1, 7.2, 5.6], [0.5, 0.6, 0.3]); g.add(k.mesh(shiny), h); return g; });
  let n = 0; for (let i = 0; i < 60 && n < 13; i++) { const x = R.x0 + 14 + (i * 61.7) % (BATH_X - R.x0 - 28), z = R.z0 + 16 + (i * 143.3) % (R.z1 - R.z0 - 32); if (Math.abs(track.project(x, z).d) < 25 || !clear(x, z, 2) || Math.hypot(x - R.x0 - 18, z - 14) < 26) continue; const m = toy[n % 4].clone(), a = i * 1.9; n++; scene.add(m); onUpdate((t) => { m.position.set(x + Math.sin(t * 0.3 + a) * 2, BATH_Y - 0.4 + Math.sin(t * 1.5 + a) * 0.5, z); m.rotation.set(Math.sin(t * 1.2 + a) * 0.08, a + Math.sin(t * 0.4 + a) * 0.6, Math.cos(t * 1.4 + a) * 0.08); }); }
  { const k = new Builder(true); for (let i = 0; i < 70; i++) { const x = R.x0 + 8 + (i * 37.9) % (BATH_X - R.x0 - 16), z = R.z0 + 8 + (i * 87.1) % (R.z1 - R.z0 - 16); if (Math.abs(track.project(x, z).d) < 23 || Math.hypot(x + 292, z - 12) < 20) continue; k.ball('#ffc42e', [x, 0, z], [2.1, 1.8, 2.1]).ball('#5a9a3a', [x, 1.8, z], [0.4, 0.3, 0.4]); } const m = k.mesh(matte, false); scene.add(m); onUpdate((t) => { m.position.y = BATH_Y + 0.4 + Math.sin(t * 1.3) * 0.35; }); }
  // 名物：頭に手ぬぐいをのせて、ならんで湯につかるさきちとさきちこ
  { const [x, z] = spots[2], g = new THREE.Group(), k = new Builder(); k.cyl('#c89058', [0, 0, 0], [19, 7, 19]).cyl('#e0b070', [0, 3.6, 0], [20, 1.6, 20]).cyl('#a87848', [0, -0.6, 0], [19.3, 1.2, 19.3]).cyl('#a4e8e0', [0, 4.45, 0], [17.4, 0.2, 17.4]);
    const hs = [0, 4].map((i, j) => { const r = RACERS[i], h = dogHead(r), s = j ? 6.6 : -6.6, w = new Builder(); h.scale.setScalar(10); h.position.set(s, 4.6, 0); h.rotation.y = -Math.sign(s) * 0.4; w.box('#ffffff', [0, 0.98, 0], [0.5, 0.12, 0.34]).box(r.look.scarf ?? r.color, [0, 0.99, 0], [0.52, 0.11, 0.1]); h.add(w.mesh(matte)); k.ball(r.look.coat, [s, 4, 0], [6, 2.6, 5]).add(new THREE.TorusGeometry(4.2, 0.9, 8, 22), r.look.scarf ?? r.color, { p: [s, 5.4, 0.4], r: [Math.PI / 2, 0, 0] }); g.add(h); return h; });
    for (let i = 0; i < 8; i++) k.ball('#ffc42e', [Math.cos(i * 0.8) * 14.5, 5, Math.sin(i * 0.8) * 14.5], 1.4); g.add(k.mesh(matte)); g.rotation.order = 'YXZ'; scene.add(g); steam(x, BATH_Y + 8, z, 11, 5);
    onUpdate((t) => { g.position.set(x, BATH_Y + 0.6 + Math.sin(t * 1.1) * 0.5, z); g.rotation.set(Math.sin(t * 0.9) * 0.025, t * 0.12, Math.cos(t) * 0.025); hs.forEach((h, i) => { h.rotation.z = Math.sin(t * 1.4 + i * 3) * 0.08; }); }); }
  // 名物：風呂いすにすわって、泡だらけで体を洗うブブ。上からシャワー
  { const [x, z] = spots[0], y = groundY(x, z).y, { root, head } = sitter(1, 10), k = new Builder(); root.position.set(x, y + 5, z); k.box('#ffb8cc', [0, 4.6, 0], [15, 1.6, 12]).box('#ffa0ba', [-6, 2, 0], [1.8, 5, 11]).box('#ffa0ba', [6, 2, 0], [1.8, 5, 11]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5.6 + (i % 3); k.ball(i % 4 ? '#ffffff' : '#e4f6ff', [Math.cos(a) * r, 5.6 + (i % 5) * 2, Math.sin(a) * r * 0.8 - 1], 1.3 + (i % 3) * 0.6); } const m = k.mesh(matte); m.position.set(x, y, z); scene.add(m, root);
    const afro = new Builder(true); for (let i = 0; i < 20; i++) { const a = i * 2.4, v = 1 - i / 20; afro.ball(i % 4 ? '#ffffff' : '#e4f6ff', [Math.cos(a) * 0.42 * Math.sqrt(1 - v * v), 0.86 + v * 0.3, Math.sin(a) * 0.36 * Math.sqrt(1 - v * v)], 0.17); } head.add(afro.mesh(matte));
    b.origin(x, y, z).cyl('#d8e2e8', [0, 22, -19], [0.9, 46, 0.9]).cyl('#d8e2e8', [0, 44, -10], [0.9, 20, 0.9], [Math.PI / 2, 0, 0]).cone('#eef4f6', [0, 41.6, 0], [6, 5, 6]);
    const N = 70, M = new THREE.Matrix4(), rain = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 5), new THREE.MeshBasicMaterial({ color: '#b8ecff', transparent: true, opacity: 0.75 }), N); rain.frustumCulled = false; scene.add(rain);
    onUpdate((t) => { for (let i = 0; i < N; i++) { const q = (t * 1.5 + i * 0.618) % 1, a = i * 2.4, r = Math.sqrt((i % 23) / 23) * (3 + q * 5); rain.setMatrixAt(i, M.makeTranslation(x + Math.cos(a) * r, y + 39 - q * 26, z + Math.sin(a) * r)); } rain.instanceMatrix.needsUpdate = true; root.rotation.y = Math.sin(t * 0.7) * 0.5; root.rotation.z = Math.sin(t * 5) * 0.03; }); }
  // 名物：湯おけのピラミッド。てっぺんでバランスをとるもなか
  { const [x, z] = spots[1], y = groundY(x, z).y, g = new THREE.Group(), k = new Builder(); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) for (let j = 0; j < 3 - r; j++) { const c = (i + j + r) % 2 ? '#ffd45a' : '#e0b070', o = [(i - (2 - r) / 2) * 12, r * 7 + 3, (j - (2 - r) / 2) * 12] as const; k.cyl(c, [o[0], o[1], o[2]], [5.6, 6.6, 5.6]).cyl('#a87848', [o[0], o[1] + 1.8, o[2]], [5.75, 0.8, 5.75]); } g.add(k.mesh(matte)); const { root } = sitter(5, 8); root.position.y = 20.6; g.add(root); for (const s of [0, Math.PI]) { const m = label('いぬ湯', 8, 3, '#ffd45a', '#a83a2a'); m.position.set(Math.sin(s) * 17.9, 3.2, Math.cos(s) * 17.9); m.rotation.y = s; g.add(m); } g.position.set(x, y, z); scene.add(g); onUpdate((t) => { g.rotation.y = t * 0.15; root.rotation.z = Math.sin(t * 2.2) * 0.12; }); }
}

import * as THREE from 'three';
import { Builder, matte } from './build';
import { POSTS, SWING, GLIDE_H, GLIDE_RAMP, RING_R, THERMAL_W, WALL_D } from './track';
import { canvasTex, type Ctx } from './world';

const HALO = new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });

/** 滑空の道具立て：滑空台の飾り、空の輪、上昇気流 */
export function addSky({ track, scene, b, lit, onUpdate }: Ctx) {
  for (const g of track.glides) {
    // 台の上の矢じり模様と、両わきのふきながし
    for (let i = 0; i < 3; i++) {
      const s = g.s - GLIDE_RAMP + 3.4 + i * 4, p = track.at(s), a = Math.atan(GLIDE_H / GLIDE_RAMP), y = GLIDE_H * (s - g.s + GLIDE_RAMP) / GLIDE_RAMP + 0.06;
      lit.origin(p.x, p.y, p.z, p.h); for (const x of [-1, 1]) lit.box('#e4452f', [x * 2.3, y, 0], [5.4, 0.08, 1.1], [-a, x * 0.62, 0]);
    }
    for (const x of [-1, 1]) for (const [k, o] of [GLIDE_RAMP + 6, 1].entries()) {
      const p = track.at(g.s - o, x * (WALL_D + 1.4)), h = 9 + k * 3; b.origin(p.x, p.y, p.z).cyl('#fff3dc', [0, h / 2, 0], [0.16, h, 0.16]).ball('#f2c14e', [0, h, 0], 0.4);
      const f = new Builder(true); for (let j = 0; j < 5; j++) f.cyl(j % 2 ? '#fffaf0' : ['#e4452f', '#2f9ad0'][k], [0, 0, 0.7 + j * 1.05], [0.72 - j * 0.09, 1.06, 0.72 - j * 0.09], [Math.PI / 2, 0, 0]);
      const m = f.mesh(matte); m.position.set(p.x, p.y + h - 0.6, p.z); scene.add(m); onUpdate((t) => { m.rotation.set(Math.sin(t * 3 + o) * 0.14 - 0.06, p.h + Math.sin(t * 1.7 + x) * 0.2, 0); });
    }
  }
  // 空の輪（骨の飾りつき）
  const ring = new Builder(); ring.add(new THREE.TorusGeometry(RING_R, 0.26, 8, 40), '#ffd84d'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, x = Math.cos(a) * RING_R, y = Math.sin(a) * RING_R; ring.cyl('#fffaf0', [x, y, 0], [0.24, 1.1, 0.24], [0, 0, a]); for (const u of [-0.6, 0.6]) for (const v of [-0.2, 0.2]) ring.ball('#fffaf0', [x - Math.sin(a) * u + Math.cos(a) * v, y + Math.cos(a) * u + Math.sin(a) * v, 0], 0.3); }
  const geo = ring.geometry(), disc = new THREE.CircleGeometry(RING_R, 32), mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  track.rings.forEach((r, i) => { const m = new THREE.Group(); m.add(new THREE.Mesh(geo, mat), new THREE.Mesh(disc, HALO)); m.position.set(r.x, r.y, r.z); m.rotation.y = track.at(r.s).h; m.rotation.order = 'YXZ'; scene.add(m); onUpdate((t) => { m.rotation.z = t * 0.7 + i; m.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.03); }); });
  // 無重力ゾーン：道をおおう光のトンネルと、立ちのぼる泡
  for (const z of track.floats) {
    const len = z.s1 - z.s0, n = 7, hoop = new THREE.MeshBasicMaterial({ color: '#7af0ff', transparent: true, opacity: 0.55, depthWrite: false });
    for (let i = 0; i <= n; i++) { const p = track.at(z.s0 + len * i / n), m = new THREE.Mesh(HOOP, hoop); m.position.set(p.x, p.y - 0.4, p.z); m.rotation.y = p.h; scene.add(m); }
    const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= 24; i++) { for (const x of [-1, 1]) { const p = track.at(z.s0 + len * i / 24, x * WALL_D); pos.push(p.x, p.y + 0.1, p.z); } if (i < 24) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); scene.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#5ad8ff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })));
    const N = 60, M = new THREE.Matrix4(), bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#c8faff', transparent: true, opacity: 0.6, depthWrite: false }), N), at = Array.from({ length: N }, (_, i) => track.at(z.s0 + len * ((i * 0.618) % 1), Math.sin(i * 2.4) * 11)); bub.frustumCulled = false; scene.add(bub);
    onUpdate((t) => { hoop.opacity = 0.42 + Math.sin(t * 3) * 0.14; at.forEach((p, i) => { const k = (t * 0.16 + i * 0.137) % 1, s = (0.12 + (i % 4) * 0.06) * Math.sin(k * Math.PI); bub.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p.x, p.y + k * 9, p.z)); }); bub.instanceMatrix.needsUpdate = true; });
  }
  // ブラックホール：中心の闇、うずまく光、スイングバイのふち
  for (const h of track.holes) {
    const g = new THREE.Group(), R = h.r + SWING, time = { value: 0 };
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, k: { value: h.r / R } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t, k; varying vec2 u; void main(){ float r = length(u), a = atan(u.y, u.x); float s = .5 + .5*sin(a*3. + r*13. + t*5.); vec3 c = mix(vec3(1., .72, .3), vec3(.75, .3, 1.), smoothstep(k, 1., r)); c = mix(c, vec3(.35, 1., .95), smoothstep(.9, .93, r)); float o = mix(.35 + .6*s, 1., smoothstep(.9, .93, r)); float q = smoothstep(k + .03, k - .03, r); gl_FragColor = vec4(mix(c, vec3(.01, 0., .03), q), max(o * smoothstep(1., .98, r), q)); }` }));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(h.r * 0.8, 24, 16), new THREE.MeshBasicMaterial({ color: '#05020c' })), glowRing = new THREE.Mesh(new THREE.TorusGeometry(h.r * 0.98, 0.13, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffc46a' })), p = track.at(h.s), a = track.at(h.s - 3), z = track.at(h.s + 3);
    swirl.position.y = 0.12; ball.position.y = glowRing.position.y = h.r * 0.95; g.add(swirl, ball, glowRing); g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan2(z.y - a.y, 6), p.h, 0); g.position.set(h.x, h.y, h.z); scene.add(g); onUpdate((t) => { time.value = t; glowRing.rotation.set(Math.PI / 2 + Math.sin(t * 1.4) * 0.5, Math.cos(t * 1.1) * 0.5, 0); });
  }
  // 飛び乗れるレール：枕木つきの光る2本のレールと、乗り口の矢印
  for (const z of track.slides) {
    const len = z.s1 - z.s0, n = Math.round(len / 1.6);
    for (let i = 0; i < n; i++) {
      const s = z.s0 + len * (i + 0.5) / n, d = track.slideD(z, s), p = track.at(s, d), q = track.at(s + 0.8, track.slideD(z, s + 0.8)), h = Math.atan2(q.x - p.x, q.z - p.z), up = -Math.atan2(q.y - p.y, 0.8);
      for (const o of [b, lit]) o.origin(p.x, p.y, p.z, h); b.box('#6a4a3c', [0, 0.09, 0], [2.5, 0.14, 0.5], [up, 0, 0]); for (const x of [-0.75, 0.75]) lit.box(i % 6 < 3 ? '#ffe08a' : '#ffc24a', [x, 0.26, 0], [0.2, 0.24, len / n + 0.12], [up, 0, 0]);
    }
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasTex(128, 256, (g) => { g.strokeStyle = '#ffe08a'; g.lineWidth = 24; g.lineJoin = 'round'; for (const y of [60, 140, 220]) { g.beginPath(); g.moveTo(18, y + 26); g.lineTo(64, y - 22); g.lineTo(110, y + 26); g.stroke(); } }) });
    const p = track.at(z.s0 - 5, z.ds[0]), a = track.at(z.s0 - 9), e = track.at(z.s0 - 1), m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 8).rotateX(-Math.PI / 2).rotateY(Math.PI), mat); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(e.y - a.y, 8), p.h, 0); m.position.set(p.x, p.y + 0.12, p.z); scene.add(m); onUpdate((t) => { mat.opacity = 0.6 + Math.sin(t * 8) * 0.35; });
  }
  // 自動改札：柱と、頭上のアーチ（扉と表示灯は動くので main.ts で描く）
  for (const w of track.wickets) {
    const p = track.at(w); b.origin(p.x, p.y, p.z, p.h); for (const d of [-WALL_D - 0.6, ...POSTS, WALL_D + 0.6]) b.box('#e8ecf4', [d, 0.8, 0], [0.7, 1.6, 4.4]).box('#3fb8a8', [d, 1.66, 0], [0.74, 0.14, 4.4]);
    for (const x of [-1, 1]) b.box('#6a7088', [x * (WALL_D + 1.6), 4, 0], [0.8, 8.2, 0.8]); b.box('#6a7088', [0, 7.8, 0], [WALL_D * 2 + 4, 0.7, 1]).box('#ffd23d', [0, 0.03, -3.4], [WALL_D * 2, 0.06, 0.5]);
  }
  // 障子の柱と、かもい（障子は動くので main.ts で描く）
  for (const s of track.screens) {
    const p = track.at(s); b.origin(p.x, p.y, p.z, p.h); for (const d of [-WALL_D - 0.6, ...POSTS, WALL_D + 0.6]) b.box('#6a4228', [d, 2.9, 0], [0.6, 6, 0.6]);
    b.box('#6a4228', [0, 6, 0], [WALL_D * 2 + 2, 0.7, 0.8]).box('#8a5a34', [0, 0.05, 0], [WALL_D * 2, 0.1, 1.1]).box('#ffd23d', [0, 0.03, -3.4], [WALL_D * 2, 0.06, 0.4]);
  }
  // 上昇気流：光のすじが立ちのぼる
  for (const z of track.thermals) {
    const n = 34, len = z.s1 - z.s0, mid = (z.d0 + z.d1) / 2, H = 30, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), n), c = track.at(z.s0 + len / 2, mid);
    const at = Array.from({ length: n }, (_, i) => track.at(z.s0 + len * ((i * 0.618) % 1), mid + Math.sin(i * 2.4) * THERMAL_W * 0.95)); for (let i = 0; i < n; i++) beams.setColorAt(i, new THREE.Color(['#8affc8', '#a8f4ff', '#d8a8ff'][i % 3])); beams.frustumCulled = false; scene.add(beams);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.82, H, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#8affd8', transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })); shell.scale.set(THERMAL_W, 1, len / 2); shell.position.set(c.x, c.y + H / 2, c.z); shell.rotation.y = c.h; scene.add(shell);
    onUpdate((t) => { at.forEach((p, i) => { const k = (t * 0.55 + i * 0.137) % 1, h = 3.4 * Math.sin(k * Math.PI) + 0.01; M.compose(new THREE.Vector3(p.x, p.y + k * H, p.z), q.setFromAxisAngle(up, 0), new THREE.Vector3(0.1, h, 0.1)); beams.setMatrixAt(i, M); }); beams.instanceMatrix.needsUpdate = true; });
  }
}
const HOOP = new THREE.TorusGeometry(WALL_D + 1.6, 0.14, 6, 40, Math.PI);

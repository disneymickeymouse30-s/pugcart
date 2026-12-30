import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { DISPLAY, canvasTex, type Ctx } from './world';

const SIGNS = ['ゆ', '犬の湯', '骨の湯', '足湯', '雪見の湯'];
export const ONSEN_TEXT = SIGNS.join('');

/** 雪見温泉：降る雪、露天風呂、湯宿、かまくら、雪だるま犬 */
export function onsen(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate } = ctx, { along, scatter, steam } = kit(ctx);

  // 降る雪：カメラのまわりだけを繰り返し使う
  const n = 1500, pos = new Float32Array(n * 3).map(() => rnd() * 70), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: `uniform float t; varying float a; void main(){ vec3 q = position + vec3(sin(t*.7+position.y)*1.2, -t*3.4, cos(t*.6+position.x)*1.2) - cameraPosition;
      q = mod(q, 70.) - 35.; vec4 p = viewMatrix * vec4(q + cameraPosition, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(150. / -p.z, 1.5, 9.); a = smoothstep(35., 22., length(q)) * smoothstep(1.5, 5., -p.z); }`,
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(1., 1., 1., a * smoothstep(.5, .25, d) * .9); }',
  });
  const flakes = new THREE.Points(g, snow); flakes.frustumCulled = false; scene.add(flakes); onUpdate((t) => { snow.uniforms.t.value = t; });

  // 雪をかぶったもみの木
  scatter(150, 21, 150, (x, y, z, i) => {
    const s = 0.9 + rnd() * 0.95; b.origin(x, y - 0.3, z, rnd() * 6).cyl('#5f4636', [0, 1 * s, 0], [0.32 * s, 2.4 * s, 0.32 * s]);
    for (let k = 0; k < 3; k++) b.cone(i % 2 ? '#3f6a68' : '#4a7772', [0, (2.9 + k * 1.75) * s, 0], [(2.2 - k * 0.5) * s, 2.7 * s, (2.2 - k * 0.5) * s]).cone('#f7faff', [0, (3.4 + k * 1.75) * s, 0], [(1.72 - k * 0.42) * s, 1.95 * s, (1.72 - k * 0.42) * s]);
  });

  // 湯宿
  const cloths = SIGNS.map((s) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(384, 128, (c) => {
    c.fillStyle = '#2b4a86'; c.fillRect(0, 0, 384, 128); c.fillStyle = '#fff6e2'; c.font = `${s.length > 3 ? 78 : 92}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 192, 68);
    c.fillStyle = '#1d3463'; for (const x of [96, 192, 288]) c.fillRect(x - 2, 84, 4, 44);
  }) }));
  ([[0.018, 1], [0.03, -1], [0.05, 1], [0.27, 1], [0.44, -1], [0.62, 1], [0.76, -1], [0.95, 1], [0.975, -1]] as [number, number][]).forEach(([f, s], i) => {
    const p = along(f, s, 13), tall = i % 3 === 0;
    b.box('#8d8a94', [0, 0, 0], [11.6, 1.6, 8]).box('#7a4a38', [0, 2.6, 0], [10.6, 4, 7]).box('#f3e6cf', [0, 2.9, 3.52], [10.2, 2.6, 0.06]);
    for (const x of [-5, -2.4, 2.4, 5]) b.box('#4c2f28', [x, 2.6, 3.55], [0.3, 4, 0.2]);
    lit.box('#ffd488', [-3.7, 2.7, 3.6], [2, 1.9, 0.06]).box('#ffd488', [3.7, 2.7, 3.6], [2, 1.9, 0.06]).box('#ffe6b0', [0, 2.2, 3.58], [3.4, 2.8, 0.06]);
    const roof = (y: number, w: number, d: number) => { for (const z of [-1, 1]) b.box('#5b4a58', [0, y, z * d * 0.27], [w, 0.35, d * 0.66], [z * 0.5, 0, 0]).box('#fbfdff', [0, y + 0.32, z * d * 0.27], [w + 0.1, 0.42, d * 0.62], [z * 0.5, 0, 0]); };
    roof(5.6, 12.4, 9.4);
    if (tall) { b.box('#7a4a38', [0, 7.2, 0], [7, 3, 5]); lit.box('#ffd488', [-1.7, 7.4, 2.54], [1.9, 1.4, 0.06]).box('#ffd488', [1.7, 7.4, 2.54], [1.9, 1.4, 0.06]); roof(9.6, 8.6, 7); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.4), cloths[i % SIGNS.length]); m.position.set(p.x + Math.sin(p.h) * 3.85, p.y + 3.5, p.z + Math.cos(p.h) * 3.85); m.rotation.y = p.h; scene.add(m);
    for (const x of [-6.4, 6.4]) { b.cyl('#4c2f28', [x, 1.4, 4], [0.1, 3, 0.1]); lit.ball('#ff9f5a', [x, 3, 4], [0.5, 0.62, 0.5]); }
  });

  // 露天風呂。小さな犬たちが湯につかっている
  const water = new THREE.MeshBasicMaterial({ color: '#8fd6d2' });
  const pool = (x: number, y: number, z: number, r: number, dogs: number) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), water); m.position.set(x, y + 0.35, z); scene.add(m); b.origin(x, y, z);
    const k = Math.round(r * 3); for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, s = 0.7 + rnd() * 0.5; b.ball(i % 2 ? '#7d7c88' : '#92909c', [Math.cos(a) * r, 0.1, Math.sin(a) * r], [s * 1.2, s, s * 1.2]).ball('#fbfdff', [Math.cos(a) * r, 0.1 + s * 0.6, Math.sin(a) * r], [s, s * 0.5, s]); }
    for (let i = 0; i < dogs; i++) {
      const a = i * 2.1 + rnd(), h = dogHead(RACERS[(i * 3 + Math.round(r)) % 8]), q = track.project(x, z), c = track.at(q.s); h.position.set(x + Math.cos(a) * r * 0.5, y + 0.55, z + Math.sin(a) * r * 0.5); h.scale.setScalar(1.25); h.rotation.y = Math.atan2(c.x - h.position.x, c.z - h.position.z); scene.add(h);
      const hy = h.position.y; onUpdate((t) => { h.position.y = hy + Math.sin(t * 1.2 + i) * 0.06; });
    }
    steam(x, y + 0.6, z, r * 0.8);
  };
  for (const [f, s, r] of [[0.08, 1, 4.4], [0.17, -1, 5], [0.31, -1, 4.4], [0.36, 1, 5], [0.5, -1, 5], [0.58, 1, 4.6], [0.7, 1, 5], [0.86, -1, 4.4], [0.93, -1, 4.4]]) { const p = track.at(L * f, s * (11.5 + 9)); pool(p.x, groundY(p.x, p.z).y + 0.2, p.z, r, 1); }

  // かまくらと雪だるま犬
  for (let i = 0; i < 12; i++) {
    const f = 0.065 + i * 0.078, s = i % 2 ? 1 : -1; if (i % 4 === 0) {
      along(f, s, 6); b.ball('#f7faff', [0, 0, 0], [2.7, 2.7, 2.5]); lit.ball('#ffc070', [0, 0.35, 1.72], [1, 1.35, 0.86]);
    } else {
      const p = along(f, s, 4.4); b.ball('#fbfdff', [0, 0.7, 0], [1.05, 0.95, 1]).cyl('#d8412f', [0, 1.55, 0], [0.66, 0.26, 0.6]);
      const h = dogHead(RACERS[[0, 1, 5][i % 3]], '#f4f8ff'); h.scale.setScalar(1.25); h.position.set(p.x, p.y + 1.55, p.z); h.rotation.y = p.h; scene.add(h);
    }
  }
  // 雪灯籠
  for (let s = 6; s < L; s += 26) for (const x of [-1, 1]) { const p = track.at(s, x * 13.4); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); b.box('#eef3fb', [0, 0.2, 0], [0.9, 0.7, 0.9]).box('#eef3fb', [0, 1.5, 0], [1.1, 0.35, 1.1]); lit.box('#ffbf6b', [0, 0.95, 0], [0.62, 0.8, 0.62]); }

  // 名物：湯につかる大きなさきち像。頭に手ぬぐい
  const gx = 176, gz = 66, gy = groundY(gx, gz).y + 0.2; pool(gx, gy, gz, 9.5, 0);
  const big = new THREE.Group(), body = new Builder(); const h = dogHead(RACERS[0]); h.scale.setScalar(7.4); h.position.y = 2.6;
  body.ball(RACERS[0].look.coat, [0, 0.4, 0], [5, 3, 4]).box('#fffaf0', [0, 9.7, 0.2], [5, 0.9, 3.4]).box('#e4452f', [1.7, 9.72, 0.2], [0.5, 0.94, 3.44]); big.add(h, body.mesh(matte)); big.position.set(gx, gy - 0.6, gz); big.rotation.y = Math.PI; scene.add(big);
  onUpdate((t) => { big.rotation.y = Math.PI + Math.sin(t * 0.22) * 1.1; big.position.y = gy - 0.6 + Math.sin(t * 0.8) * 0.15; });
}

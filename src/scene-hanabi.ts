import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import { canvasTex, DISPLAY, type Ctx } from './world';

const STALLS = ['りんご飴', '金魚すくい', '焼きそば', 'わたあめ', 'かき氷', '骨つき肉', '射的', 'お面'];
export const HANABI_TEXT = STALLS.join('');
/** 水面の高さ */
export const WATER_Y = 1.2;

/** 花火大橋：夜空の花火、水に浮かぶ道、屋台、屋形船、灯籠、寄りそって見上げるさきちとさきちこ */
export function hanabi(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, onUpdate, cx, cz } = ctx, { facing, scatter } = kit(ctx);

  // 水面。灯りの映りこみがゆれる
  const tex = canvasTex(256, 256, (g) => { g.fillStyle = '#1c2a62'; g.fillRect(0, 0, 256, 256); let q = 5; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 150; i++) { g.globalAlpha = 0.12 + r() * 0.3; g.fillStyle = ['#5f78c8', '#ffb86a', '#c86a9a', '#7fd0e0'][i % 4]; g.fillRect(r() * 240, r() * 256, 10 + r() * 34, 1.5 + r() * 2); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(26, 26);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex })); sea.position.set(cx, WATER_Y, cz); scene.add(sea); onUpdate((t) => { tex.offset.set(Math.sin(t * 0.2) * 0.05, t * 0.012); });

  // 花火：玉ごとに時間をずらして、上がり→開き→消える
  const B = 26, P = 110, n = B * P, dir = new Float32Array(n * 3), at = new Float32Array(n * 3), col = new Float32Array(n * 3), off = new Float32Array(n * 2), hues = ['#ff5a4a', '#ffd84d', '#6fd0ff', '#ff8fd0', '#8fe86a', '#b99aff', '#ffffff'], c = new THREE.Color();
  for (let i = 0; i < B; i++) {
    const a = i / B * Math.PI * 2 + rnd() * 0.2, R = 190 + rnd() * 90, x = cx + Math.cos(a) * R, y = 82 + rnd() * 56, z = cz + Math.sin(a) * R, o = rnd(), per = 3.6 + rnd() * 2.4, size = 26 + rnd() * 22;
    for (let j = 0; j < P; j++) {
      const k = i * P + j, u = 1 - 2 * (j + 0.5) / P, v = j * 2.39996, q = Math.sqrt(1 - u * u), w = size * (i % 3 ? 1 : j % 2 ? 0.55 : 1);
      at.set([x, y, z], k * 3); dir.set([Math.cos(v) * q * w, u * w, Math.sin(v) * q * w], k * 3); off.set([o, per], k * 2);
      c.set(hues[(i + (i % 3 === 0 && j % 2 ? 3 : 0)) % 7]).convertLinearToSRGB(); col.set([c.r, c.g, c.b], k * 3);
    }
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(at, 3)); fg.setAttribute('dir', new THREE.BufferAttribute(dir, 3)); fg.setAttribute('col', new THREE.BufferAttribute(col, 3)); fg.setAttribute('off', new THREE.BufferAttribute(off, 2));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: `attribute vec3 dir, col; attribute vec2 off; uniform float t; varying vec4 c; void main(){
      float k = fract(t / off.y + off.x), a = k * off.y, up = min(a / .9, 1.), q = max(a - .9, 0.);
      vec3 p = position + vec3(0., -70. * (1. - up) * (1. - up), 0.) + dir * (1. - exp(-2.6 * q)) + vec3(0., -2.6 * q * q, 0.);
      float fade = q > 0. ? smoothstep(2.5, .7, q) : .55; float tw = q > 1. ? .55 + .45 * sin(t * 24. + dir.x * 9.) : 1.;
      c = vec4(mix(vec3(1.), col, smoothstep(0., .25, q)), fade * tw); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = clamp((q > 0. ? 1500. : 900.) / gl_Position.w, 2., 14.); }`,
    fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || c.a < .02) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(.5, .12, d)); }' });
  const fire = new THREE.Points(fg, fm); fire.frustumCulled = false; scene.add(fire); onUpdate((t) => { fm.uniforms.t.value = t; });

  // 屋台
  const canopy = [['#e4452f', '#fff6e0'], ['#3f78c8', '#fff6e0'], ['#f2a93c', '#fff6e0'], ['#4a9a68', '#fff6e0']];
  const mats = STALLS.map((s, i) => new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (g) => { g.fillStyle = canopy[i % 4][0]; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fffbe8'; g.font = `82px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, 68, 480); }) })), sg = new THREE.PlaneGeometry(5.2, 1.3);
  for (let i = 0; i < 52; i++) {
    const q = facing((i + 0.5) / 52, i % 2 ? 1 : -1, 4), [c1, c2] = canopy[i % 4];
    b.box('#7a5444', [0, 0.9, 0], [5, 2, 2.6]).box('#c89a68', [0, 1.95, -0.2], [5.4, 0.16, 3]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl('#5a4038', [x * 2.5, 2.2, z * 1.3], [0.1, 4.2, 0.1]);
    for (let k = 0; k < 6; k++) b.box(k % 2 ? c1 : c2, [(k - 2.5) * 0.95, 4.5, 0], [0.95, 0.16, 4], [-0.16, 0, 0]);
    lit.box('#ffe2a0', [0, 2.9, 1.25], [4.8, 1.7, 0.08]); for (let k = 0; k < 4; k++) lit.ball(['#ff6a5a', '#ffd84d', '#ffffff', '#ff9fc4'][(i + k) % 4], [(k - 1.5) * 1.1, 2.3, -0.5], 0.32);
    for (const x of [-1, 1]) lit.ball('#ff8a4a', [x * 2.9, 3.6, -1.7], [0.42, 0.55, 0.42]);
    const m = new THREE.Mesh(sg, mats[i % 8]); m.position.set(q.x - Math.sin(q.h) * 2.15, q.y + 3.85, q.z - Math.cos(q.h) * 2.15); m.rotation.y = q.h + Math.PI; scene.add(m);
  }
  // 橋の欄干の擬宝珠と、道に渡した提灯
  for (let s = 5; s < L; s += 15) for (const x of [-1, 1]) { const p = track.at(s, x * 12.6); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); b.cyl('#c23a2c', [0, 0.9, 0], [0.34, 2.4, 0.34]); lit.ball('#ffc94a', [0, 2.35, 0], [0.42, 0.42, 0.42]).cone('#ffc94a', [0, 2.8, 0], [0.2, 0.5, 0.2]); }
  for (let i = 0; i < 10; i++) { const p = track.at(L * (0.07 + i * 0.095)); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); for (const x of [-1, 1]) b.cyl('#c23a2c', [x * 12.9, 4.6, 0], [0.26, 9.6, 0.26]); for (let j = -8; j <= 8; j++) { const y = 7.6 + (j / 8) ** 2 * 1.5; lit.ball(['#ff7a5a', '#ffe08a', '#ff9fc4'][(j + 9) % 3], [j * 1.55, y, 0], [0.5, 0.64, 0.5]); } }

  // 屋形船と流し灯籠
  const near = (x: number, z: number) => Math.hypot(x - 75, z - 2) < 26;
  scatter(16, 33, 120, (x, y, z, i) => { if (near(x, z)) return false; const k = new Builder(true), w = new Builder(true); k.box('#7a4a38', [0, 0.5, 0], [4.6, 1.6, 13]).cone('#7a4a38', [0, 0.7, 8], [2.3, 4, 0.9], [Math.PI / 2, 0, 0]).box(i % 2 ? '#8e2f28' : '#3f4a78', [0, 4.6, -0.4], [5.4, 0.5, 11.4]).box('#5a4038', [0, 5, -0.4], [2.4, 0.5, 11]); w.box('#ffdf9a', [0, 2.7, -0.4], [4, 2.6, 10]); for (let j = 0; j < 6; j++) for (const s of [-1, 1]) { k.box('#5a4038', [s * 2.05, 2.7, -5.2 + j * 1.92], [0.16, 2.8, 0.2]); w.ball('#ff6a4a', [s * 2.8, 4, -5 + j * 1.9], [0.32, 0.42, 0.32]); } const m = k.mesh(matte), l = w.mesh(LAMP, false), g = new THREE.Group(), a = rnd() * 6; g.add(m, l); scene.add(g); onUpdate((t) => { g.position.set(x, WATER_Y + 0.1 + Math.sin(t * 0.9 + i) * 0.18, z); g.rotation.set(0, a + Math.sin(t * 0.1 + i) * 0.2, Math.sin(t * 0.8 + i) * 0.03); }); });
  const LN = 170, lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.3, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), LN), pos: [number, number][] = [], M = new THREE.Matrix4(); lamps.frustumCulled = false; scatter(LN, 27, 90, (x, _y, z, i) => { if (near(x, z)) return false; pos[i] = [x, z]; lamps.setColorAt(i, c.set(['#ffc46a', '#ff9a6a', '#ffe6a4'][i % 3])); }); scene.add(lamps);
  onUpdate((t) => { pos.forEach(([x, z], i) => lamps.setMatrixAt(i, M.makeRotationY(i + t * 0.1).setPosition(x + Math.sin(t * 0.15 + i) * 2, WATER_Y + 0.6 + Math.sin(t * 1.3 + i) * 0.1, z + Math.cos(t * 0.12 + i) * 2))); lamps.instanceMatrix.needsUpdate = true; });

  // 名物：浮き舞台で寄りそう、浴衣のさきちとさきちこ
  const g = new THREE.Group(), k = new Builder(); k.cyl('#8e2f28', [0, 0.6, 0], [15, 2, 15]).cyl('#c89a68', [0, 1.7, 0], [14.4, 0.3, 14.4]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; k.cyl('#c23a2c', [Math.cos(a) * 14, 3, Math.sin(a) * 14], [0.3, 2.6, 0.3]); }
  k.add(new THREE.TorusGeometry(14, 0.22, 6, 48).rotateX(Math.PI / 2), '#c23a2c', { p: [0, 4.2, 0] }).ball('#c23a2c', [0, 2.6, -2], [9, 0.9, 5]);
  for (const [i, x, cloth, sash] of [[0, -3.9, '#3a5a9a', '#ffc94a'], [4, 3.9, '#f2a0b8', '#e4452f']] as [number, number, string, string][]) {
    const r = RACERS[i]; k.ball(cloth, [x, 6.4, 0], [3.7, 4.6, 3.3]).ball(r.look.coat, [x, 8.6, 1.6], [1.5, 1.6, 1.9]).cyl(sash, [x, 5.8, 0], [3.8, 1.5, 3.4]).box(sash, [x, 5.8, -3.6], [3, 2.2, 0.7]); for (const s of [-1, 1]) k.ball(r.look.coat, [x + s * 1.7, 3.4, 2.8], [1.2, 0.9, 1.7]).ball(cloth, [x + s * 3, 7, 1.4], [1.2, 2.2, 1.4], [0.4, 0, s * 0.4]); for (let j = 0; j < 9; j++) k.ball('#ffffff', [x + Math.cos(j * 2.4) * 2.9, 4.4 + (j % 5) * 0.9, 1 + Math.sin(j * 2.4) * 2.4], 0.3);
    const h = dogHead(r); h.scale.setScalar(5); h.position.set(x * 0.92, 9.3, 0.4); h.rotation.set(-0.32, 0, x > 0 ? 0.13 : -0.13); g.add(h);
  }
  for (const [x, y, s] of [[0, 14.6, 1]] as number[][]) k.ball('#ff5a6a', [x - 0.75 * s, y + 0.5 * s, 0], [1.05 * s, 1.05 * s, 0.6 * s]).ball('#ff5a6a', [x + 0.75 * s, y + 0.5 * s, 0], [1.05 * s, 1.05 * s, 0.6 * s]).cone('#ff5a6a', [x, y - 0.75 * s, 0], [1.6 * s, 2.2 * s, 0.6 * s], [Math.PI, 0, 0]);
  g.add(k.mesh(matte)); g.position.set(75, WATER_Y, 2); g.rotation.y = -1.7; scene.add(g); onUpdate((t) => { g.position.y = WATER_Y + Math.sin(t * 0.7) * 0.15; });
}
const LAMP = new THREE.MeshBasicMaterial({ vertexColors: true });

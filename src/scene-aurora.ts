import * as THREE from 'three';
import { Builder, bone, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

/** オーロラ氷河：ゆらめくオーロラ、氷の柱、雪の木、かまくら、氷の大犬像、穴釣りのヒゲ爺 */
export function aurora(ctx: Ctx) {
  const { scene, b, lit, rnd, cx, cz, groundY, onUpdate } = ctx, { scatter, fall, facing } = kit(ctx);
  fall(['#ffffff', '#d8f0ff'], 420, 1.3, false);
  const spots: [number, number, number][] = [[-72, 52, 26], [-250, -40, 26], [35, 118, 20]], clear = (x: number, z: number) => spots.every(([a, c, r]) => Math.hypot(x - a, z - c) > r);

  // オーロラの幕
  const sky = { t: { value: 0 } }; onUpdate((t) => { sky.t.value = t; });
  ([[0, 330, '#5affb0', '#7a5aff'], [2.1, 350, '#4ae8ff', '#c85aff'], [4.2, 340, '#8affa0', '#ff6ad0']] as const).forEach(([a, R, c0, c1], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(560, 130, 90, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: sky.t, a: { value: new THREE.Color(c0) }, b: { value: new THREE.Color(c1) } },
      vertexShader: `uniform float t; varying vec2 v; void main(){ v = uv; vec3 p = position; p.z += sin(p.x*.022 + t*.25 + ${i}.)*42. + sin(p.x*.05 - t*.18)*14.; p.y += sin(p.x*.017 + t*.2)*14.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float t; uniform vec3 a, b; varying vec2 v; void main(){ float s = .55 + .25*sin(v.x*90. + t*.7) + .2*sin(v.x*41. - t*.5); float e = smoothstep(0., .1, v.y)*pow(1. - v.y, 1.5)*smoothstep(0., .15, v.x)*smoothstep(1., .85, v.x); gl_FragColor = vec4(mix(a, b, v.y*1.3), e*s*.85); }`,
    })); m.frustumCulled = false; m.position.set(cx + Math.sin(a) * R, 105, cz + Math.cos(a) * R); m.rotation.y = a + Math.PI; scene.add(m);
  });

  // 氷の柱
  const ice = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.86, roughness: 0.18, emissive: '#2a6a9a', emissiveIntensity: 0.5, flatShading: true }), k = new Builder(true);
  scatter(120, 20, 120, (x, y, z, i) => { if (!clear(x, z)) return false; const s = 1 + rnd() * (i % 6 ? 1.2 : 3.4); k.origin(x, y - 0.6, z, rnd() * 6); for (let j = 0; j < 4; j++) { const a = j * 1.7; k.add(SPIKE, ['#a8e4ff', '#7ac8f0', '#d8f6ff', '#8ab8f0'][(i + j) % 4], { p: [Math.cos(a) * 1.1 * s * (j ? 1 : 0), 2 * s, Math.sin(a) * 1.1 * s * (j ? 1 : 0)], s: [0.9 * s, (j ? 3.4 : 6.4) * s, 0.9 * s], r: [Math.sin(a) * 0.3 * (j ? 1 : 0), 0, -Math.cos(a) * 0.3 * (j ? 1 : 0)] }); } }); scene.add(k.mesh(ice));
  // 雪をかぶった木
  scatter(170, 18, 150, (x, y, z) => { if (!clear(x, z)) return false; const s = 1 + rnd() * 0.9; b.origin(x, y - 0.2, z, rnd() * 6).cyl('#5a4a52', [0, 0.8 * s, 0], [0.3 * s, 1.8 * s, 0.3 * s]); for (let j = 0; j < 3; j++) b.cone('#3a6a78', [0, (2.2 + j * 1.3) * s, 0], [(1.9 - j * 0.45) * s, 2 * s, (1.9 - j * 0.45) * s]).cone('#e2f0ff', [0, (2.55 + j * 1.3) * s, 0], [(1.5 - j * 0.4) * s, 1.5 * s, (1.5 - j * 0.4) * s]); });
  // かまくらと灯り
  scatter(18, 26, 80, (x, y, z) => { if (!clear(x, z)) return false; const h = rnd() * 6; for (const o of [b, lit]) o.origin(x, y - 0.3, z, h); b.ball('#dcecff', [0, 0, 0], [4.4, 4, 4.4]).add(new THREE.TorusGeometry(1.7, 0.5, 8, 14, Math.PI), '#c0dcf8', { p: [0, 0.6, 4.1] }); lit.cyl('#ffc46a', [0, 0.9, 4.15], [1.5, 0.1, 1.9], [Math.PI / 2, 0, 0]); });
  for (let i = 0; i < 84; i++) { facing(i / 84, i % 2 ? 1 : -1, 2.2); b.cyl('#c8e4fa', [0, 0.7, 0], [0.7, 1.5, 0.7]).cone('#eaf6ff', [0, 2.9, 0], [0.75, 0.8, 0.75]); lit.ball(['#8affc8', '#a8f4ff', '#e0a8ff'][i % 3], [0, 1.95, 0], [0.5, 0.6, 0.5]); }

  // 名物：氷の大犬像（さきちこ）
  { const [x, z] = spots[0], y = groundY(x, z).y, g = new THREE.Group(), q = new Builder(), h = dogHead(RACERS[4], '#a8e0ff'); h.material = ice; h.scale.setScalar(9); h.position.set(0, 15, 1); q.ball('#a8e0ff', [0, 9, 0], [7, 9, 6]).ball('#d8f6ff', [0, 8.6, 2.2], [5, 7, 4.6]); for (const s of [-1, 1]) q.ball('#a8e0ff', [s * 4, 2.4, 4.6], [2.4, 2, 3.6]).ball('#a8e0ff', [s * 5, 7.4, 3.6], [1.8, 4.4, 2]); for (let i = 0; i < 12; i++) { const a = i * 0.524; q.add(SPIKE, i % 2 ? '#7ac8f0' : '#d8f6ff', { p: [Math.cos(a) * 13, 1.6, Math.sin(a) * 13], s: [2, 6 + (i % 3) * 2, 2], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] }); } g.add(q.mesh(ice), h); g.position.set(x, y, z); scene.add(g); onUpdate((t) => { g.rotation.y = t * 0.12; }); for (let i = 0; i < 16; i++) { const a = i * 0.393; lit.origin(x, y, z).ball(['#8affc8', '#a8f4ff', '#e0a8ff'][i % 3], [Math.cos(a) * 18, 1, Math.sin(a) * 18], 0.8); } }
  // 名物：氷に穴をあけて釣りをするヒゲ爺
  { const [x, z] = spots[1], y = groundY(x, z).y, r = RACERS[6], g = new THREE.Group(), q = new Builder(), h = dogHead(r); h.scale.setScalar(4.4); h.position.set(-5, 6.6, 0); h.rotation.y = 1.3;
    q.cyl('#bfe4fa', [0, 0.5, 0], [19, 0.6, 19]).cyl('#1f4a78', [4, 0.84, 0], [2.6, 0.06, 2.6]).ball(r.look.coat, [-5, 3.6, 0], [3.1, 3.7, 2.9]).box('#c8433c', [-5, 3.4, 0], [5.6, 3.8, 5.2]).cyl('#8a5a40', [-5, 0.9, 0], [2.6, 1, 2.6]).ball(r.look.coat, [-2.2, 4.6, 1], [2, 0.9, 0.9]).cyl('#a8764a', [1, 6.6, 1], [0.15, 7, 0.15], [0, 0, -0.95]); bone(q, '#fff3dc', [-10, 1.5, 4], 4, 0.5);
    const fish = new Builder(); fish.ball('#ff9a5a', [0, 0, 0], [0.8, 1.6, 0.5]).cone('#ff9a5a', [0, -1.9, 0], [0.9, 1.1, 0.3]).cyl('#ffffff', [0, 3.4, 0], [0.04, 4.6, 0.04]).ball('#1a1010', [0.35, 0.8, 0.42], 0.15); const fm = fish.mesh(matte); g.add(q.mesh(matte), h, fm); g.position.set(x, y, z); g.rotation.y = -0.4; scene.add(g); onUpdate((t) => { const j = Math.sin(t * 1.3); fm.position.set(4, 2.8 + j * 2.2, 0.6); fm.rotation.z = Math.sin(t * 9) * 0.25; h.rotation.z = j * 0.1; }); }
  // 名物：雪だるまを作るジャブともなか
  { const [x, z] = spots[2], y = groundY(x, z).y; b.origin(x, y, z).ball('#f2f8ff', [0, 3.6, 0], 4.4).ball('#f2f8ff', [0, 9.4, 0], 3.1).cyl('#e4452f', [0, 7.2, 0], [2.5, 0.8, 2.5]).cyl('#33405a', [0, 12.6, 0], [2, 1.8, 2]).cyl('#33405a', [0, 11.8, 0], [3, 0.3, 3]); for (const h of [0.6, 3.7]) { const c = Math.cos(h), s = Math.sin(h); for (const v of [-1, 1]) { b.ball('#2a2430', [s * 2.9 + c * v * 1, 9.9, c * 2.9 - s * v * 1], 0.42); } b.ball('#2a2430', [s * 3.2, 9.1, c * 3.2], [0.7, 0.45, 0.7]); } [7, 5].forEach((i, j) => { const r = RACERS[i], g = new THREE.Group(), q = new Builder(), h = dogHead(r); h.scale.setScalar(3); h.position.y = 4.4; q.ball(r.look.coat, [0, 2.4, 0], [2, 2.5, 1.9]).ball(r.look.chest, [0, 2.4, 0.8], [1.5, 1.9, 1.4]); for (const v of [-1, 1]) q.ball(r.look.coat, [v * 1.5, 3.4, 1.4], [0.6, 0.6, 1.4], [-0.5, 0, 0]); g.add(q.mesh(matte), h); scene.add(g); const s = j ? 1 : -1; onUpdate((t) => { g.position.set(x + s * 8, y + Math.abs(Math.sin(t * 3 + j)) * 0.8, z); g.rotation.y = -s * Math.PI / 2 + 0.5 * s; }); }); }
}
const SPIKE = new THREE.ConeGeometry(1, 1, 6);

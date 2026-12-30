import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { kit } from './scene-kit';
import type { Ctx } from './world';

const NORI = ['#1f3d2c', '#274a35', '#1a3427'];

/** のり浜の朝：海苔の天日干し、海苔ひび、漁船、犬の灯台、巨大おにぎり島 */
export function norihama(ctx: Ctx) {
  const { track, scene, b, lit, rnd, L, groundY, onUpdate, cx, cz } = ctx, { along, scatter } = kit(ctx);

  // 海
  const waves = new THREE.ShaderMaterial({
    fog: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector2(cx, cz) } },
    vertexShader: 'varying vec3 w; varying float z; void main(){ w = (modelMatrix * vec4(position,1.)).xyz; vec4 p = viewMatrix * vec4(w,1.); z = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 w; varying float z; uniform float t;
      void main(){ vec2 p = w.xz; float a = sin(p.x*.22 + t*.9 + sin(p.y*.13)*2.) * sin(p.y*.31 - t*.7 + sin(p.x*.09)*2.);
        vec3 c = mix(vec3(.20,.56,.68), vec3(.36,.72,.78), smoothstep(-.6,.7,a));
        c = mix(c, vec3(1.,.95,.82), smoothstep(.82,.9,a) * .8);
        c = mix(c, vec3(.953,.851,.753), smoothstep(110.,440.,z)); gl_FragColor = vec4(c,1.); }`,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(590, 48).rotateX(-Math.PI / 2), waves); sea.position.set(cx, -0.4, cz); scene.add(sea);
  onUpdate((t) => { waves.uniforms.t.value = t; });

  // 海苔の干し台
  for (let i = 0; i < 44; i++) {
    const f = (i + 0.5) / 44, side = i % 2 ? 1 : -1, off = 4.6, p = track.at(L * f, side * (11.5 + off));
    if (track.winds.some((w) => track.inZone({ ...w, s0: w.s0 - 5, s1: w.s1 + 5 }, L * f, 0) && Math.sign(w.force) === -side) || groundY(p.x, p.z).d < 14) continue;
    along(f, side, off);
    for (const x of [-3.1, 0, 3.1]) b.cyl('#c9a566', [x, 1.5, 0], [0.09, 3.4, 0.09]).cyl('#a9854c', [x, 1.2, -0.9], [0.07, 3.2, 0.07], [0.55, 0, 0]);
    for (const y of [0.55, 1.75, 2.95]) b.cyl('#d8b878', [0, y, 0.05], [0.06, 6.8, 0.06], [0, 0, Math.PI / 2]);
    for (let c = 0; c < 6; c++) for (let r = 0; r < 2; r++) if (rnd() < 0.93) b.box(NORI[(c + r + i) % 3], [-2.6 + c * 1.04, 1.13 + r * 1.2, 0.1], [0.9, 1.02, 0.03], [(rnd() - 0.5) * 0.12, 0, 0]);
  }

  // 海苔ひび（海に立てた支柱と網）
  scatter(46, 22, 120, (x, y, z) => {
    if (y > -3.5) return false;
    b.origin(x, 0, z, 0.35);
    for (const sx of [-4, 0, 4]) for (const sz of [-1.6, 1.6]) b.cyl('#8a6a48', [sx, 0.2, sz], [0.1, 3.4, 0.1], [0, 0, (rnd() - 0.5) * 0.12]);
    b.box('#2c5740', [0, 0.35, 0], [8.4, 0.05, 0.3]).box('#2c5740', [0, 0.35, 1.4], [8.4, 0.05, 0.3]).box('#2c5740', [0, 0.35, -1.4], [8.4, 0.05, 0.3]);
    for (let i = -4; i <= 4; i++) b.box('#356a4c', [i, 0.34, 0], [0.22, 0.05, 3.1]);
  });

  // 漁船（大漁旗つき）
  const boat = (c: string) => {
    const k = new Builder(true);
    k.box('#fffaf0', [0, 0.35, 0], [2.6, 1.1, 6]).box(c, [0, 0.8, 0], [2.75, 0.3, 6.1]).cone('#fffaf0', [0, 0.35, 3.9], [1.3, 1.9, 0.55], [Math.PI / 2, 0, 0]);
    k.box('#f7f2e6', [0, 1.9, -1], [1.7, 1.8, 2]).box('#8fd0e0', [0, 2.15, 0.02], [1.4, 0.7, 0.06]).box(c, [0, 2.9, -1], [2, 0.2, 2.4]).cyl('#8a6a48', [0, 3.4, -2.6], [0.07, 5, 0.07]);
    [c, '#ffc94a', '#fffaf0'].forEach((q, i) => k.box(q, [0, 5.4 - i * 0.55, -3.7], [0.06, 0.55, 2.2])); return k.mesh(matte);
  };
  scatter(9, 24, 110, (x, y, z, i) => {
    if (y > -4) return false;
    const m = boat(['#e4452f', '#2f7fa8', '#3f8a5a'][i % 3]), h = rnd() * 6; m.position.set(x, 0, z); m.rotation.y = h; scene.add(m);
    onUpdate((t) => { m.position.y = Math.sin(t * 1.1 + i) * 0.18 - 0.1; m.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.06; });
  });

  // 松林
  scatter(110, 24, 150, (x, y, z) => {
    if (y < 1.2) return false;
    const s = 0.9 + rnd() * 0.8, q = (rnd() - 0.5) * 0.35; b.origin(x, y - 0.3, z, rnd() * 6).cyl('#7a5540', [q * 3, 2.4 * s, 0], [0.24 * s, 5.2 * s, 0.24 * s], [0, 0, -q]);
    for (const [dx, dy, r] of [[0, 5.2, 2], [-1.5, 4, 1.5], [1.6, 4.4, 1.4]]) b.ball(dy > 5 ? '#4f8a56' : '#3f7a4c', [(dx + q * 6) * s, dy * s, dx * 0.5], [r * s, 0.62 * s, r * s]);
  });

  // 番屋
  for (const [f, s] of [[0.015, 1], [0.045, 1], [0.055, -1], [0.3, 1], [0.95, 1], [0.975, 1]] as [number, number][]) {
    along(f, s, 13); b.box('#a08466', [0, 1.6, 0], [8, 4.6, 6]);
    for (let i = -3; i <= 3; i++) b.box('#8a7055', [i * 1.15, 1.6, 3.02], [0.1, 4.6, 0.08]);
    b.box('#4c7f9a', [0, 4.6, 1.75], [8.8, 0.3, 4.2], [0.42, 0, 0]).box('#4c7f9a', [0, 4.6, -1.75], [8.8, 0.3, 4.2], [-0.42, 0, 0]); lit.box('#ffe9b0', [-2, 2, 3.06], [1.9, 1.4, 0.06]);
    for (const x of [1.4, 2.7]) b.add(FLOAT, x > 2 ? '#e4452f' : '#ff9a4d', { p: [x, 0.6, 3.7], s: 0.62 });
  }

  // 名物：犬の灯台。回る光つき
  const lx = 62, lz = 72, hy = 0;
  for (let i = 0; i < 9; i++) { const a = i * 0.7; b.origin(lx, 0, lz).ball(i % 2 ? '#8f8a86' : '#a39d97', [Math.cos(a) * 5, -0.3, Math.sin(a) * 5], [3.4, 1.9, 3]); }
  b.origin(lx, hy, lz); for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#e4452f' : '#fffaf0', [0, 2.6 + i * 2.6, 0], [3.1 - i * 0.22, 2.6, 3.1 - i * 0.22]);
  b.cyl('#6b4a3a', [0, 16.9, 0], [3, 0.4, 3]); lit.origin(lx, hy, lz).cyl('#ffe9a0', [0, 18, 0], [1.6, 2, 1.6]); b.cyl('#e4452f', [0, 19.2, 0], [2.3, 0.4, 2.3]);
  const head = dogHead(RACERS[0]); head.scale.setScalar(4.2); head.position.set(lx, 21.6, lz); head.rotation.y = Math.PI; scene.add(head);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3, 34, 16, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 17), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.set(lx, hy + 18, lz); scene.add(beam); onUpdate((t) => { beam.rotation.y = t * 0.6; head.rotation.y = Math.PI + Math.sin(t * 0.3) * 0.8; });

  // 名物：巨大おにぎり島
  const tri = new THREE.Shape(); tri.moveTo(-7, 0); tri.quadraticCurveTo(-9.4, 0.4, -8.2, 3); tri.lineTo(-2, 13); tri.quadraticCurveTo(0, 15.6, 2, 13); tri.lineTo(8.2, 3); tri.quadraticCurveTo(9.4, 0.4, 7, 0);
  const rice = new THREE.ExtrudeGeometry(tri, { depth: 4, bevelSize: 0.9, bevelThickness: 0.9, bevelSegments: 5, curveSegments: 10 }).translate(0, 0, -2);
  const rx = 178, rz = -62; b.origin(rx, -0.6, rz, -0.6).add(rice, '#fffdf4').box(NORI[0], [0, 2.7, 0], [7.4, 7.4, 6.1]).ball('#d8452f', [0, 9.6, 2.7], [1.3, 1.3, 0.7]).ball('#c9b48a', [0, -0.6, 0], [13, 1.6, 8]);

  // かもめ
  for (let i = 0; i < 12; i++) {
    const k = new Builder(true); for (const x of [-1, 1]) k.box('#ffffff', [x * 0.62, 0.1, 0], [1.25, 0.06, 0.36], [0, x * 0.25, x * 0.3]); k.ball('#ffffff', [0, 0, 0.1], [0.2, 0.2, 0.55]).cone('#ffb347', [0, 0, 0.75], [0.07, 0.25, 0.07], [Math.PI / 2, 0, 0]);
    const m = k.mesh(matte, false), ox = cx + (rnd() - 0.3) * 200, oz = cz + (rnd() - 0.5) * 200, r = 12 + rnd() * 16, y = 13 + rnd() * 9; scene.add(m);
    onUpdate((t) => { const a = t * 0.35 + i; m.position.set(ox + Math.cos(a) * r, y + Math.sin(t + i) * 0.8, oz + Math.sin(a) * r); m.rotation.set(0, -a, 0.25); });
  }
}
const FLOAT = new THREE.SphereGeometry(1, 10, 7);

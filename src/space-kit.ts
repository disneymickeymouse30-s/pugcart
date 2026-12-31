import * as THREE from 'three';
import { Builder, G, shiny } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { WALL_D } from './track';
import { canvasTex, type Ctx } from './world';

export const GLASS = new THREE.MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.2, depthWrite: false });

/** 宇宙のコースの共通部品 */
export function spaceKit({ track, scene, b, lit, rnd, L, cx, cz, onUpdate }: Ctx) {
  /** 道の横 off m、道より up m 高い場所。ほかの道に近すぎれば null */
  const beside = (f: number, side: number, off: number, up: number, room = 20) => { const p = track.at(L * f, side * (WALL_D + off)); return Math.abs(track.project(p.x, p.z).d) < Math.min(room, WALL_D + off - 1) ? null : { ...p, y: p.y + up }; };
  /** 宇宙服の犬。体の中心が原点、正面が +z */
  const astro = (i: number, s: number, suit = '#f4f4fb') => {
    const r = RACERS[i], g = new THREE.Group(), k = new Builder(), h = dogHead(r); h.position.y = 0.72;
    k.ball(suit, [0, 0, 0], [0.62, 0.75, 0.5]).ball(r.color, [0, 0.05, 0.4], [0.3, 0.24, 0.14]).box('#c8ccdc', [0, 0.1, -0.52], [0.8, 0.95, 0.35]).add(new THREE.TorusGeometry(0.5, 0.11, 8, 22), r.look.scarf ?? r.color, { p: [0, 0.62, 0], r: [Math.PI / 2, 0, 0] });
    for (const x of [-1, 1]) k.ball(suit, [x * 0.72, 0.18, 0.2], [0.22, 0.5, 0.22], [-0.7, 0, x * 0.9]).ball(r.color, [x * 1.02, 0.36, 0.44], 0.2).ball(suit, [x * 0.32, -0.76, 0.1], [0.25, 0.46, 0.26], [-0.3, 0, x * 0.16]).ball(r.color, [x * 0.38, -1.12, 0.26], [0.24, 0.17, 0.32]);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.86, 24, 18), GLASS); dome.position.y = 1.16; g.add(k.mesh(shiny), h, dome); g.scale.setScalar(s); scene.add(g); return g;
  };
  /** 道のまわりに浮く小惑星 */
  const rocks = (n: number, colors: string[], min = 26, spread = 90, clear: (x: number, z: number) => boolean = () => true) => {
    const m = new THREE.InstancedMesh(G.blob, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.95 }), n), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), list: number[][] = [];
    for (let t = 0; list.length < n && t < n * 12; t++) { const p = track.at(rnd() * L, (rnd() < 0.5 ? -1 : 1) * (min + rnd() * spread)), s = 0.6 + rnd() * rnd() * 5; if (Math.abs(track.project(p.x, p.z).d) < min - 4 + s || !clear(p.x, p.z)) continue; m.setColorAt(list.length, new THREE.Color(colors[list.length % colors.length])); list.push([p.x, p.y - 16 + rnd() * 44, p.z, s, rnd() * 6]); }
    m.count = list.length; m.frustumCulled = false; scene.add(m);
    onUpdate((t) => { list.forEach(([x, y, z, s, a], i) => { e.set(a + t * 0.2, a * 2 + t * 0.13, 0); m.setMatrixAt(i, M.compose(V.set(x, y + Math.sin(t * 0.4 + a) * 0.8, z), q.setFromEuler(e), W.set(s, s * 0.75, s * 0.9))); }); m.instanceMatrix.needsUpdate = true; });
  };
  /** 模様つきの惑星 */
  const planet = (x: number, y: number, z: number, r: number, draw: (g: CanvasRenderingContext2D) => void, spin = 0.02) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 44, 28), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(1024, 512, draw) })); m.position.set(x, y, z); scene.add(m); onUpdate((t) => { m.rotation.y = t * spin; }); return m; };
  /** 渦をまく銀河 */
  const galaxy = (x: number, y: number, z: number, r: number, c0: string, c1: string, tilt: number) => {
    const n = 1500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), a = new THREE.Color(c0), c = new THREE.Color(c1), t = new THREE.Color();
    for (let i = 0; i < n; i++) { const q = rnd() ** 0.7, u = q * 7 + (i % 3) * 2.094 + (rnd() - 0.5) * 0.9; pos.set([Math.cos(u) * q * r, (rnd() - 0.5) * r * 0.1 * (1.2 - q), Math.sin(u) * q * r], i * 3); t.copy(a).lerp(c, q); col.set([t.r, t.g, t.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: r * 0.045, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, (k) => { const f = k.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#ffffff'); f.addColorStop(1, '#00000000'); k.fillStyle = f; k.fillRect(0, 0, 64, 64); }) })); const h = new THREE.Group(); h.add(m); h.rotation.set(tilt, 0, tilt * 0.6); h.position.set(x, y, z); scene.add(h); onUpdate((s) => { m.rotation.y = -s * 0.04; });
  };
  /** 道の両わきの誘導灯 */
  const lamps = (step: number, colors: string[]) => { for (let s = 5, i = 0; s < L; s += step, i++) for (const x of [-1, 1]) { const p = track.at(s, x * 13.6); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h); b.cyl('#8a8cb0', [0, 0.5, 0], [0.14, 1.2, 0.14]); lit.ball(colors[(i + (x > 0 ? 1 : 0)) % colors.length], [0, 1.25, 0], 0.34); } };
  return { beside, astro, rocks, planet, galaxy, lamps, cx, cz };
}
const V = new THREE.Vector3(), W = new THREE.Vector3();

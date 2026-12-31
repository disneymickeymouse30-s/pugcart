import * as THREE from 'three';
import { WALL_D } from './track';
import type { Ctx } from './world';

/** 景色づくりの共通部品 */
export function kit({ track, b, lit, rnd, L, cx, cz, groundY, scene, onUpdate }: Ctx) {
  /** 道ぞいに、道を向けて置く。side: 右が+1 */
  const along = (f: number, side: number, off: number) => {
    const p = track.at(L * f, side * (WALL_D + off)), g = groundY(p.x, p.z), h = p.h + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const o of [b, lit]) o.origin(p.x, g.y - 0.1, p.z, h);
    return { ...p, y: g.y, h };
  };
  /** along と同じ場所に、正面（-z）を道へ向けて置く */
  const facing = (f: number, side: number, off: number) => { const q = along(f, side, off), h = q.h + Math.PI; for (const o of [b, lit]) o.origin(q.x, q.y - 0.1, q.z, h); return { ...q, h }; };
  /** 道から min〜max m 離れた場所にばらまく。put が false を返したら数えない */
  const scatter = (n: number, min: number, max: number, put: (x: number, y: number, z: number, i: number) => boolean | void, size = 460) => {
    for (let i = 0, tries = 0; i < n && tries < n * 25; tries++) {
      const x = cx + (rnd() - 0.5) * size, z = cz + (rnd() - 0.5) * size, g = groundY(x, z);
      if (g.d < min || g.d > max || put(x, g.y, z, i) === false) continue;
      i++;
    }
  };
  /** 立ちのぼる湯気 */
  const steam = (x: number, y: number, z: number, r: number, n = 4, color = '#ffffff') => {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), m = new THREE.Mesh(PUFF, mat); scene.add(m);
      const a = rnd() * 6, q = rnd() * r * 0.6;
      onUpdate((t) => { const k = (t * 0.16 + i / n) % 1; m.position.set(x + Math.cos(a) * q + Math.sin(t * 0.5 + i) * 0.5, y + k * r * 2.4, z + Math.sin(a) * q); m.scale.setScalar(r * (0.3 + k * 0.55)); mat.opacity = Math.sin(k * Math.PI) * 0.34; });
    }
  };
  /** 舞い落ちる葉や花びら。カメラのまわりだけを繰り返し使う */
  const fall = (colors: string[], n = 700, speed = 1.7, leaf = true) => {
    const pos = new Float32Array(n * 3).map(() => rnd() * 60), col = new Float32Array(n * 3), c = new THREE.Color(), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { c.set(colors[i % colors.length]).convertLinearToSRGB(); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
      vertexShader: `attribute vec3 col; uniform float t; varying vec4 c; varying float r; void main(){
        vec3 q = position + vec3(sin(t*.9+position.y)*2.2 + t*.8, -t*${speed.toFixed(2)}, cos(t*.7+position.x)*2.) - cameraPosition;
        q = mod(q, 60.) - 30.; vec4 p = viewMatrix * vec4(q + cameraPosition, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(230. / -p.z, 2., 15.);
        c = vec4(col, smoothstep(30., 20., length(q)) * smoothstep(2., 6., -p.z)); r = t*2. + position.x; }`,
      fragmentShader: `varying vec4 c; varying float r; void main(){ vec2 p = gl_PointCoord - .5; p = mat2(cos(r),-sin(r),sin(r),cos(r)) * p; p.y *= ${leaf ? '1.9' : '1.'}; if (length(p) > .46 || c.a < .02) discard; gl_FragColor = vec4(c.rgb, c.a * ${leaf ? '1.' : '(.25 + .75 * smoothstep(.3, .44, length(p)))'}); }`,
    });
    const m = new THREE.Points(g, mat); m.frustumCulled = false; scene.add(m); onUpdate((t) => { mat.uniforms.t.value = t; });
  };
  return { along, facing, scatter, steam, fall };
}
const PUFF = new THREE.SphereGeometry(1, 12, 9);

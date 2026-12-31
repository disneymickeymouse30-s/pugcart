import * as THREE from 'three';
import { bone, Builder, G, glow, matte, shiny } from './build';
import type { Racer } from './racers';

export interface KartModel {
  root: THREE.Group; tilt: THREE.Group; head: THREE.Group; wheels: THREE.Object3D[]; front: THREE.Object3D[];
  shield: THREE.Mesh; flame: THREE.Mesh; nori: THREE.Mesh;
  /** ふろしきグライダー。scale で開き具合を変える */
  glider: THREE.Group;
  /** 宇宙のコースでかぶるヘルメット */
  helmet: THREE.Mesh;
}

const DARK = '#17110f';

/** 鼻ぺちゃ犬の頭。原点は首の付け根、+z が正面 */
export function dogHead(r: Racer, mono?: string): THREE.Mesh {
  const k = r.look, b = new Builder(), c = (x: string) => mono ?? x;
  const W = 0.56 * k.headW, H = 0.5 * k.headH, Y = 0.42;
  b.ball(c(k.coat), [0, Y, 0], [W, H, 0.5]);
  b.ball(c(k.coat), [0, Y - 0.14, 0.06], [W * 1.02, H * 0.72, 0.46]); // 頬
  if (k.blaze) b.ball(c('#fbf6ee'), [0, Y + 0.11, 0.1], [0.12, H * 0.9, 0.415]);

  // つぶれたマズル
  const j = k.jowl, my = Y - 0.2;
  b.ball(c(k.mask), [0, my + 0.07, 0.36], [0.27 * j, 0.19, 0.17]);
  for (const x of [-1, 1]) b.ball(c(k.mask), [x * 0.145 * j, my - 0.045 * j, 0.4], [0.18 * j, 0.155 * j, 0.15], [0, 0, x * 0.25]);
  b.ball(c(k.underbite ? k.chest : k.mask), [0, my - 0.16 * j, 0.35], [0.17 * j, 0.09, 0.14]);
  b.ball(c(DARK), [0, my + 0.115, 0.515], [0.105, 0.07, 0.055]);
  for (const x of [-1, 1]) b.ball(c('#54423d'), [x * 0.045, my + 0.135, 0.557], [0.022, 0.014, 0.012]);
  b.cyl(c(DARK), [0, my + 0.0, 0.535], [0.011, 0.12, 0.011]);
  if (k.tongue) b.ball(c('#ee7f8d'), [0.05, my - 0.2 * j, 0.47], [0.075, 0.13, 0.03], [-0.2, 0, 0.1]);
  if (k.underbite) for (const x of [-1, 1]) b.cone(c('#fffaf0'), [x * 0.12 * j, my - 0.09 * j, 0.53], [0.035, 0.1, 0.03]);

  // 黒い毛では、暗いひだが見えないので明るくする
  const hsl = { h: 0, s: 0, l: 0 }; new THREE.Color(k.coat).getHSL(hsl, THREE.SRGBColorSpace);
  const fold = shade(k.coat, hsl.l < 0.3 ? 2.4 : 0.5);
  // 額のシワ（頭の丸みに沿わせた山なりのひだ）と、困り眉
  for (let i = 0; i < k.wrinkles; i++) {
    const y0 = 0.1 + i * 0.095, half = 0.19 + i * 0.035, pts: THREE.Vector3[] = [];
    for (let q = -4; q <= 4; q++) {
      const x = q / 4 * half, y = y0 + 0.07 * (1 - (q / 4) ** 2);
      pts.push(new THREE.Vector3(x, Y + y, 0.5 * Math.sqrt(Math.max(0.05, 1 - (x / W) ** 2 - (y / H) ** 2)) - 0.012));
    }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.024, 6), c(fold));
  }
  if (k.wrinkles > 1) for (const x of [-1, 1]) b.ball(c(shade(k.coat, 0.9)), [x * 0.25 * k.headW, Y + 0.2 * k.headH, 0.36], [0.13, 0.05, 0.07], [0, 0, -x * 0.45]);

  // まんまるで少し離れた目
  for (const x of [-1, 1]) {
    const e = 0.142 * k.eye, ex = x * 0.285 * k.headW, ey = Y + 0.035, ez = 0.35;
    if (k.mask !== k.coat && !k.blaze) b.ball(c(k.mask), [ex, ey - 0.01, ez - 0.035], [e * 1.25, e * 1.22, e]);
    b.ball(c('#fffdf6'), [ex, ey, ez], e);
    const dx = x * k.derp * e, iris = e * 0.74;
    b.ball(c('#4a2a18'), [ex + dx, ey, ez + e * 0.42], [iris, iris, e * 0.66]);
    b.ball(c('#120b09'), [ex + dx * 1.1, ey, ez + e * 0.56], [iris * 0.66, iris * 0.66, e * 0.56]);
    if (!mono) b.ball('#ffffff', [ex + dx + e * 0.22, ey + e * 0.32, ez + e * 0.99], e * 0.17);
    if (k.lid > 0.05) b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * (0.22 + k.lid * 0.55)), c(shade(k.coat, 0.82)), { p: [ex, ey, ez], s: e * 1.1, r: [0.62, 0, -x * 0.22] });
  }

  // 耳
  for (const x of [-1, 1]) {
    const ex = x * W * 0.72;
    if (k.ear === 'bat') {
      b.ball(c(k.earColor), [x * 0.33, Y + 0.56, -0.04], [0.15, 0.3, 0.07], [0, 0, -x * 0.2]);
      b.ball(c('#e4a49c'), [x * 0.33, Y + 0.55, 0.005], [0.095, 0.22, 0.05], [0, 0, -x * 0.2]);
    } else if (k.ear === 'prick') {
      b.cone(c(k.earColor), [x * 0.35, Y + 0.52, -0.04], [0.16, 0.36, 0.07], [0, 0, -x * 0.22]);
      b.cone(c('#d9988c'), [x * 0.35, Y + 0.5, 0.01], [0.095, 0.25, 0.045], [0, 0, -x * 0.22]);
    } else if (k.ear === 'fold') {
      b.ball(c(k.earColor), [ex, Y + 0.31, 0.02], [0.18, 0.075, 0.17], [0.3, 0, -x * 0.55]);
      b.ball(c(k.earColor), [ex * 1.17, Y + 0.19, 0.12], [0.115, 0.16, 0.055], [-0.25, x * 0.4, x * 0.25]);
    } else if (k.ear === 'rose') {
      b.ball(c(k.earColor), [ex * 1.08, Y + 0.3, -0.06], [0.19, 0.07, 0.13], [0, x * 0.4, -x * 0.3]);
      b.ball(c(shade(k.earColor, 0.8)), [ex * 1.26, Y + 0.25, -0.02], [0.1, 0.085, 0.08]);
    } else {
      b.ball(c(k.earColor), [x * (W + 0.03), Y - 0.02, -0.03], [0.13, 0.4, 0.17], [0, 0, x * 0.16]);
      b.ball(c(k.earColor), [x * (W + 0.09), Y - 0.27, -0.02], [0.13, 0.22, 0.15]);
    }
  }

  // 毛量
  if (k.fluff) for (let i = 0; i < 13; i++) {
    const a = (i / 12) * Math.PI * 2, y = Y - 0.12 + Math.sin(a) * 0.34;
    b.add(G.blob, c(i % 2 ? k.fluff : k.coat), { p: [Math.cos(a) * W * 1.02, y, -0.18], s: [0.21, 0.23, 0.2] });
  }
  if (k.beard) for (const x of [-2, -1, 0, 1, 2]) b.cone(c(k.beard), [x * 0.1, my - 0.2 + Math.abs(x) * 0.035, 0.37], [0.09, 0.34, 0.08], [Math.PI - 0.15, 0, -x * 0.16]);

  // 身だしなみ
  const top = Y + H;
  if (!mono) switch (k.accessory) {
    case 'beret': b.ball('#c8323c', [0.1, top + 0.03, 0], [0.36, 0.1, 0.33], [0, 0, -0.2]).ball('#c8323c', [0.12, top + 0.14, 0], 0.04); break;
    case 'hachimaki':
    case 'headband': {
      const col = k.accessory === 'headband' ? '#2d5fc0' : '#fffaf0';
      b.add(new THREE.TorusGeometry(0.47, 0.055, 8, 28), col, { p: [0, Y + 0.27, 0], r: [Math.PI / 2 - 0.12, 0, 0], s: [W / 0.52, 0.94, 1] });
      if (k.accessory === 'hachimaki') { b.ball(r.color, [W * 0.55, Y + 0.33, 0.35], 0.085); b.ball('#fffaf0', [W * 0.72, Y + 0.41, 0.31], [0.13, 0.05, 0.05], [0, 0, 0.6]); }
      break;
    }
    case 'ribbon': for (const x of [-1, 1]) b.ball('#e84a7f', [0.3 + x * 0.12, top - 0.02, 0.14], [0.13, 0.09, 0.05], [0, 0, x * 0.4]); b.ball('#ffd9e6', [0.3, top - 0.02, 0.17], 0.05); break;
    case 'topknot': b.cone('#fff8ec', [0, top + 0.17, 0.02], [0.17, 0.34, 0.17], [Math.PI, 0, 0]).ball('#e4452f', [0, top + 0.04, 0.02], [0.09, 0.05, 0.09]); break;
    case 'hat': b.cyl('#3d3a4c', [0, top - 0.02, 0], [0.38, 0.035, 0.36]).ball('#3d3a4c', [0, top + 0.02, 0], [0.24, 0.22, 0.24]).cyl('#c9973f', [0, top + 0.03, 0], [0.25, 0.05, 0.25]); break;
  }
  return b.mesh(mono ? shiny : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
}

export function shade(hex: string, f: number) { return '#' + new THREE.Color(hex).multiplyScalar(f).getHexString(); }

// のりは反射させると灰色に見えるので、つやのない材質にする
const noriMat = new THREE.MeshLambertMaterial({ vertexColors: true });

/** 転がる岩：アンモナイトの化石が埋まっている。x軸のまわりに転がす */
export function makeRock(r: number, id = ''): THREE.Mesh {
  if (id === 'furo' || id === 'washitsu' || id === 'daidokoro') return makeRoller(r, id);
  const b = new Builder(true); b.add(G.blob, '#b98a68', { s: r }).add(G.blob, '#a97757', { s: r * 0.98, r: [0.7, 0.4, 0.2] });
  for (const f of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const m = new THREE.Matrix4().makeRotationX(f);
    for (let i = 0; i < 20; i++) {
      const a = i * 0.52, q = r * (0.08 + i * 0.024), p = new THREE.Vector3(Math.cos(a) * q, Math.sin(a) * q, Math.sqrt(r * r - q * q) * 0.98).applyMatrix4(m);
      b.ball(i % 2 ? '#fff0d0' : '#e6cda0', [p.x, p.y, p.z], r * (0.055 + i * 0.0035));
    }
  }
  return b.mesh(matte);
}

/** おうちでころがるもの：ゆず、手まり、トマト */
function makeRoller(r: number, id: string): THREE.Mesh {
  const b = new Builder();
  if (id === 'furo') { b.ball('#ffc42e', [0, 0, 0], r); for (let i = 0; i < 46; i++) { const y = 1 - (i + 0.5) / 23, q = Math.sqrt(1 - y * y), a = i * 2.4; b.ball('#f0aa1a', [Math.cos(a) * q * r * 0.97, y * r * 0.97, Math.sin(a) * q * r * 0.97], r * 0.06); } b.cyl('#5a9a3a', [0, r, 0], [r * 0.13, r * 0.18, r * 0.13]).ball('#6aac46', [r * 0.3, r * 1.02, 0], [r * 0.32, r * 0.05, r * 0.16]); }
  else if (id === 'washitsu') { b.ball('#d8402e', [0, 0, 0], r); for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(r * 1.0, r * 0.05, 6, 36), ['#ffd23d', '#fffaf0', '#4a86b8'][i % 3], { r: [0, i * Math.PI / 6, 0] }); for (const y of [-1, 1]) for (let i = 0; i < 6; i++) b.ball(i % 2 ? '#fffaf0' : '#ffd23d', [Math.cos(i * 1.047) * r * 0.26, y * r * 0.98, Math.sin(i * 1.047) * r * 0.26], [r * 0.2, r * 0.08, r * 0.2]); b.add(new THREE.TorusGeometry(r, r * 0.09, 6, 36), '#2f6b45', { r: [Math.PI / 2, 0, 0] }); }
  else { b.ball('#e8402e', [0, 0, 0], [r, r * 0.92, r]); for (let i = 0; i < 6; i++) b.ball('#f05a40', [Math.cos(i * 1.047) * r * 0.24, 0, Math.sin(i * 1.047) * r * 0.24], [r * 0.79, r * 0.9, r * 0.79]).ball('#4f8a3a', [Math.cos(i * 1.047) * r * 0.36, r * 0.92, Math.sin(i * 1.047) * r * 0.36], [r * 0.36, r * 0.05, r * 0.12], [0, -i * 1.047, 0]); b.cyl('#4f8a3a', [0, r * 1.02, 0], [r * 0.08, r * 0.3, r * 0.08]); }
  return b.mesh(shiny);
}

/** からくり門の扉。金の犬の紋つき */
export function makeDoor(w: number, h: number): THREE.Mesh {
  const b = new Builder(); b.box('#7b2a22', [0, h / 2, 0], [w, h, 0.5]).box('#c23a2c', [0, h / 2, 0], [w - 0.7, h - 0.7, 0.62]);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) b.box('#7b2a22', [x * w, h / 2, 0], [0.22, h - 0.3, 0.7]);
  for (const x of [-1, 1]) for (const y of [0.5, h - 0.5]) for (let i = 0; i < 4; i++) b.ball('#ffc94a', [x * (0.8 + i * 1.35), y, -0.32], 0.15);
  // 紋：肉球
  for (const z of [-0.42, 0.42]) { b.ball('#ffc94a', [0, h * 0.42, z], [0.95, 0.72, 0.16]); for (const [x, y] of [[-1, 0.62], [-0.36, 0.76], [0.36, 0.76], [1, 0.62]]) b.ball('#ffc94a', [x, h * y, z], [0.3, 0.4, 0.14]); }
  return b.mesh(matte);
}

/** 電車の1両。進む向きは +z。先頭は鼻ぺちゃ犬の顔 */
export function makeCar(front: boolean, [c, w, top]: string[] = ['#e86a4a', '#fff3dc', '#8a4a3a']): THREE.Mesh {
  const b = new Builder();
  b.box(c, [0, 1.75, 0], [3.7, 1.8, 8.3]).box(w, [0, 3.2, 0], [3.7, 1.5, 8.3]).box(top, [0, 4.15, 0], [3.5, 0.5, 8.1]).box('#4a4048', [0, 0.6, 0], [3, 0.6, 7.6]);
  for (const x of [-1, 1]) { for (let i = 0; i < 4; i++) b.box('#6fc4dc', [x * 1.87, 3.2, -2.9 + i * 1.95], [0.06, 1, 1.35]); for (const z of [-2.8, -1.5, 1.5, 2.8]) b.cyl('#33201f', [x * 1.25, 0.45, z], [0.48, 0.3, 0.48], [0, 0, Math.PI / 2]); }
  if (front) {
    b.ball('#e2b37a', [0, 2.5, 4], [1.85, 1.95, 1.1]).ball('#4a332c', [0, 1.95, 4.9], [1.05, 0.7, 0.45]).ball('#1a1010', [0, 2.35, 5.25], [0.34, 0.22, 0.18]);
    for (const x of [-1, 1]) b.ball('#fffdf6', [x * 0.95, 2.95, 4.75], 0.46).ball('#1a1010', [x * 0.95, 2.95, 5], [0.3, 0.32, 0.26]).ball('#ffffff', [x * 0.85, 3.07, 5.24], 0.08).ball('#4a332c', [x * 1.6, 4.1, 3.9], [0.55, 0.35, 0.5], [0, 0, -x * 0.5]);
    b.ball('#fff0a0', [0, 4.35, 4.1], [0.4, 0.35, 0.35]);
  }
  return b.mesh(matte);
}

/** 路面電車。中心が原点、正面が +z。うしろに追い風の筋がつく */
export function makeTram(len: number, colors: string[]): { root: THREE.Group; wind: THREE.Mesh[] } {
  const root = new THREE.Group(), b = new Builder(), a = makeCar(true, colors), z = makeCar(false, colors); a.position.z = 4.4; z.position.z = -4.4;
  b.box('#33343c', [0, 2, 0], [2.8, 3, 1]).cyl('#5a6068', [0, 5.4, -3], [0.1, 3.6, 0.1], [-0.75, 0, 0]).cyl('#5a6068', [0, 6.7, -4.3], [0.1, 1.8, 0.1], [0, 0, Math.PI / 2]).box('#33343c', [0, 4.5, -2], [1.4, 0.3, 1.8]);
  for (const x of [-1, 1]) b.ball('#ff5a4a', [x * 1.3, 2, -8.6], [0.32, 0.32, 0.12]); b.box('#6fc4dc', [0, 3.2, -8.56], [2.6, 1, 0.06]);
  const wind = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); m.scale.set(0.08, 0.08, 3); m.userData.i = i; m.userData.len = len; return m; });
  root.add(a, z, b.mesh(matte), ...wind); return { root, wind };
}

/** 切符 */
export function makeTicket(): THREE.Mesh {
  const b = new Builder(); b.box('#ffb03a', [0, 0, 0], [2.1, 1.25, 0.16]).box('#fff3dc', [0, 0, 0], [1.8, 0.95, 0.2]).box('#e4452f', [0, 0.26, 0], [1.3, 0.16, 0.24]).ball('#e4452f', [0, -0.18, 0], [0.26, 0.2, 0.12]); for (const x of [-0.3, -0.1, 0.1, 0.3]) b.ball('#e4452f', [x, 0.05 - Math.abs(x) * 0.4 + 0.02, 0], [0.09, 0.11, 0.12]);
  const m = b.mesh(glow, false); return m;
}

/** 自動改札の扉4組と、頭上の表示灯。扉は左右に開く */
export function makeWicket(): { root: THREE.Group; flaps: THREE.Mesh[][]; lamps: THREE.Mesh[] } {
  const root = new THREE.Group(), flap = new THREE.MeshStandardMaterial({ color: '#ff7a5a', roughness: 0.5, transparent: true, opacity: 0.88 }), flaps: THREE.Mesh[][] = [], lamps: THREE.Mesh[] = [], edges = [-12.1, -5.75, 0, 5.75, 12.1];
  for (let i = 0; i < 4; i++) { const l = edges[i] + 0.35, r = edges[i + 1] - 0.35, w = (r - l) / 2; flaps.push([l, r].map((x, j) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, 0.16).translate((j ? -1 : 1) * w / 2, 0, 0), flap); m.position.set(x, 1.05, 0); root.add(m); return m; })); const q = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateY(Math.PI), WICKET_OFF); q.position.set((l + r) / 2, 7.8, -0.6); root.add(q); lamps.push(q); }
  return { root, flaps, lamps };
}
const wicketMat = (ok: boolean) => new THREE.MeshBasicMaterial({ transparent: true, map: canvasMap((g) => { g.fillStyle = ok ? '#16603c' : '#7a1f1c'; g.beginPath(); g.roundRect(4, 4, 248, 248, 40); g.fill(); g.strokeStyle = ok ? '#8affb0' : '#ff8a7a'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); if (ok) g.arc(128, 128, 68, 0, 7); else { g.moveTo(72, 72); g.lineTo(184, 184); g.moveTo(184, 72); g.lineTo(72, 184); } g.stroke(); }) });
export const WICKET_ON = wicketMat(true), WICKET_OFF = wicketMat(false);

/** シャボン玉。ふちだけ虹色に光る */
export function makeBubble(r: number): THREE.Mesh {
  BUBBLE_MAT ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, v; void main(){ vec3 m = normalize(n); float f = 1. - max(0., dot(m, normalize(v))); vec3 c = .72 + .28 * cos(6.283 * (vec3(0., .33, .66) + f * 1.3 + m.y * .5)); float s = smoothstep(.965, .985, dot(m, normalize(vec3(-.45, .6, .66)))) + .7 * smoothstep(.985, .995, dot(m, normalize(vec3(.5, -.45, .74)))); gl_FragColor = vec4(mix(c, vec3(1.), min(1., s)), min(1., .17 + pow(f, 1.8) * .83 + s)); }' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), BUBBLE_MAT); return m;
}
let BUBBLE_MAT: THREE.ShaderMaterial | undefined;

/** 道をふさぐ障子4枚。full は張ってある紙、torn は破れた後 */
export function makeScreen(): { root: THREE.Group; panes: { full: THREE.Mesh; torn: THREE.Mesh }[] } {
  const root = new THREE.Group(), edges = [-12.1, -5.75, 0, 5.75, 12.1], H = 5.5;
  const lattice = (g: CanvasRenderingContext2D) => { g.fillStyle = '#8a5a34'; for (let i = 0; i <= 4; i++) g.fillRect(i * 62, 0, 8, 256); for (let i = 0; i <= 5; i++) g.fillRect(0, i * 49.6, 256, 8); };
  SHOJI ??= [new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.86, side: THREE.DoubleSide, map: canvasMap((g) => { g.fillStyle = '#fffaea'; g.fillRect(0, 0, 256, 256); lattice(g); g.fillStyle = '#ff8f6b'; g.beginPath(); g.ellipse(128, 146, 30, 25, 0, 0, 7); g.fill(); for (const [x, y] of [[90, 114], [114, 92], [142, 92], [166, 114]]) { g.beginPath(); g.ellipse(x, y, 11, 15, 0, 0, 7); g.fill(); } }) }),
    new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.3, map: canvasMap((g) => { g.fillStyle = '#fffaea'; g.fillRect(0, 0, 256, 256); lattice(g); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = i % 2 ? 92 : 122; g.lineTo(128 + Math.cos(a) * q, 132 + Math.sin(a) * q * 1.04); } g.fill(); g.globalCompositeOperation = 'source-over'; }) })];
  const panes = [0, 1, 2, 3].map((i) => { const l = edges[i] + 0.3, w = edges[i + 1] - 0.3 - l, [full, torn] = SHOJI!.map((mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H).translate(0, -H / 2, 0), mat); m.position.set(l + w / 2, H + 0.15, 0); root.add(m); return m; }); return { full, torn }; });
  return { root, panes };
}
let SHOJI: THREE.MeshBasicMaterial[] | undefined;

/** おにぎりの具。0: ごはん, 1: 梅干し, 2: のり */
export function makeFood(kind: number): THREE.Mesh {
  const b = new Builder();
  if (kind === 0) { b.add(new THREE.CylinderGeometry(1.25, 0.6, 1, 16), '#4a86d8', { p: [0, -0.5, 0] }).cyl('#ffffff', [0, 0, 0], [1.28, 0.16, 1.28]).cyl('#4a86d8', [0, -1.05, 0], [0.6, 0.2, 0.6]).ball('#fffdf4', [0, 0.1, 0], [1.1, 0.95, 1.1]); for (let i = 0; i < 12; i++) b.ball(i % 2 ? '#ffffff' : '#ece6d4', [Math.cos(i * 2.4) * 0.75, 0.55 + (i % 3) * 0.17, Math.sin(i * 2.4) * 0.75], [0.2, 0.13, 0.13], [0, i, 0]); }
  else if (kind === 1) { b.ball('#e02e2e', [0, 0, 0], [1.1, 1, 1.1]); for (let i = 0; i < 7; i++) b.ball(i % 2 ? '#c41f2a' : '#f0484a', [Math.cos(i * 0.9) * 0.4, 0.1 + (i % 2) * 0.12, Math.sin(i * 0.9) * 0.4], [0.76, 0.86, 0.76]); b.ball('#58b04a', [0.3, 1.02, 0], [0.75, 0.1, 0.4], [0, 0.5, 0.2]).ball('#58b04a', [-0.35, 0.98, 0.1], [0.62, 0.1, 0.36], [0, -0.6, -0.2]); }
  else { b.box('#ffd23d', [0, 0, 0], [2.24, 2.5, 0.12]).box('#14402a', [0, 0, 0], [1.96, 2.22, 0.2]); for (let i = 0; i < 14; i++) b.ball(i % 3 ? '#2f7a4c' : '#ffe3a3', [Math.sin(i * 2.4) * 0.8, Math.cos(i * 1.7) * 0.95, 0], [0.09, 0.12, 0.13]); }
  return b.mesh(glow, false);
}

/** 踏切の警報機（1本分）。lamps は交互に光らせる2つの赤い灯、bar は下りる棒 */
export function makeSignal(side: number): { root: THREE.Group; lamps: THREE.Mesh[]; bar: THREE.Group } {
  const root = new THREE.Group(), b = new Builder(), bar = new THREE.Group(), k = new Builder();
  for (let i = 0; i < 6; i++) b.cyl(i % 2 ? '#33201f' : '#ffd23d', [0, 0.45 + i * 0.8, 0], [0.15, 0.8, 0.15]);
  for (const a of [0.6, -0.6]) b.box('#ffd23d', [0, 5.1, 0], [2.4, 0.36, 0.12], [0, 0, a]).box('#33201f', [0, 5.1, 0.02], [0.7, 0.37, 0.13], [0, 0, a]);
  b.box('#33201f', [0, 3.6, 0], [2, 0.8, 0.2]);
  for (let i = 0; i < 6; i++) k.box(i % 2 ? '#33201f' : '#ffd23d', [side * (0.4 + i * 0.75), 0, 0], [0.75, 0.18, 0.14]);
  bar.position.set(0, 1.1, 0.3); bar.add(k.mesh(matte)); bar.userData.s = side;
  const lamps = [-1, 1].map((x) => { const m = new THREE.Mesh(G.ball, LAMP_OFF); m.scale.set(0.32, 0.32, 0.18); m.position.set(x * 0.58, 3.6, -0.12); return m; });
  root.add(b.mesh(matte), bar, ...lamps); return { root, lamps, bar };
}
export const LAMP_OFF = new THREE.MeshBasicMaterial({ color: '#5a1f1f' }), LAMP_ON = new THREE.MeshBasicMaterial({ color: '#ff4030' });

/** ワープ鏡。glass はゆらめかせる */
export function makeMirror(w: number): { root: THREE.Group; glass: THREE.Mesh } {
  const root = new THREE.Group(), b = new Builder();
  b.add(new THREE.TorusGeometry(1, 0.11, 8, 30), '#f2c14e', { s: [w, 2.6, 1.6] }).ball('#f2c14e', [0, 2.75, 0], [0.5, 0.4, 0.3]); for (const x of [-1, 1]) b.ball('#f2c14e', [x * 0.5, 3.05, 0], [0.24, 0.3, 0.2]).cone('#8a6ac8', [x * w * 0.75, -2.2, 0], [0.5, 1, 0.5]);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88, side: THREE.DoubleSide, map: canvasMap((g) => { const f = g.createRadialGradient(128, 128, 6, 128, 128, 128); f.addColorStop(0, '#ffffff'); f.addColorStop(0.35, '#8ff4ff'); f.addColorStop(0.75, '#6a8cff'); f.addColorStop(1, '#8a4ad8'); g.fillStyle = f; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffffffb0'; g.lineWidth = 7; for (let a = 0; a < 3; a++) { g.beginPath(); for (let i = 0; i < 40; i++) { const u = a * 2.094 + i * 0.13, r = 8 + i * 3; g.lineTo(128 + Math.cos(u) * r, 128 + Math.sin(u) * r); } g.stroke(); } }) }));
  const pane = new THREE.Group(); pane.scale.set(w * 0.96, 2.5, 1); pane.add(glass); const frame = b.mesh(shiny); for (const o of [pane, frame]) o.position.y = 2.75; root.add(pane, frame); return { root, glass };
}

/** 溶岩だまり。rim はいちばん広がったときの焦げあと */
export function makeLava(r: number, stove = false): { root: THREE.Group; pool: THREE.Mesh } {
  const root = new THREE.Group(), rim = new THREE.Mesh(new THREE.CircleGeometry(r * 1.06, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a1416', transparent: true, opacity: 0.6, depthWrite: false }));
  LAVA_MAT ??= new THREE.MeshBasicMaterial({ map: canvasMap((g) => { g.fillStyle = '#ff5a1a'; g.fillRect(0, 0, 256, 256); let q = 7; const n = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { g.fillStyle = ['#ffb02e', '#ffe15a', '#e03a12', '#ff7a1e'][i % 4]; g.beginPath(); g.ellipse(n() * 256, n() * 256, 8 + n() * 24, 5 + n() * 14, n() * 3, 0, 7); g.fill(); } g.strokeStyle = '#fff0a0'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 121, 0, 7); g.stroke(); }) });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), stove ? (STOVE_MAT ??= new THREE.MeshBasicMaterial({ map: canvasMap((g) => { g.fillStyle = '#2a3a8a'; g.fillRect(0, 0, 256, 256); for (const [n, r0, r1, w, c] of [[26, 60, 126, 13, '#3a86f0'], [26, 56, 108, 9, '#8ad8ff'], [18, 26, 62, 10, '#ffb02e'], [18, 20, 44, 7, '#fff0a0']] as const) { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * 6.283, m = (r0 + r1) / 2; g.save(); g.translate(128 + Math.cos(a) * m, 128 + Math.sin(a) * m); g.rotate(a); g.beginPath(); g.ellipse(0, 0, (r1 - r0) / 2, w * 0.62, 0, 0, 7); g.fill(); g.restore(); } } }) })) : LAVA_MAT); rim.position.y = 0.07; pool.position.y = 0.11; root.add(rim, pool); return { root, pool };
}
let LAVA_MAT: THREE.MeshBasicMaterial | undefined, STOVE_MAT: THREE.MeshBasicMaterial | undefined;
function canvasMap(draw: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** つきたてのおもち（木の台つき）。mochi だけを伸び縮みさせる */
export function makeMochi(r: number): { root: THREE.Group; mochi: THREE.Mesh } {
  const base = new Builder(), m = new Builder(), root = new THREE.Group();
  base.cyl('#b0794a', [0, 0.05, 0], [r * 1.12, 0.14, r * 1.12]).cyl('#e4452f', [0, 0.08, 0], [r * 1.02, 0.14, r * 1.02]);
  m.ball('#fffdf6', [0, 0, 0], [r * 0.94, 0.95, r * 0.94]).ball('#ff9fae', [0, 0.72, 0], [r * 0.36, 0.3, r * 0.36]);
  for (const x of [-1, 1]) m.ball('#33201f', [x * r * 0.3, 0.42, r * 0.76], [0.13, 0.17, 0.1]).ball('#ffb8c0', [x * r * 0.5, 0.3, r * 0.7], [0.2, 0.12, 0.1]);
  const mochi = m.mesh(shiny); mochi.position.y = 0.15; root.add(base.mesh(matte), mochi); return { root, mochi };
}

/** 羊。正面は +z */
export function makeSheep(): THREE.Mesh {
  const b = new Builder(true), w = '#fffaf0';
  b.ball(w, [0, 1.25, 0], [0.95, 0.85, 1.25]);
  for (let i = 0; i < 12; i++) { const a = i * 0.524; b.ball(i % 2 ? w : '#f1e8da', [Math.sin(a) * 0.72, 1.3 + (i % 3 - 1) * 0.42, Math.cos(a) * 0.95], 0.5); }
  // 顔は犬たちと同じ鼻ぺちゃ：クリーム色の丸顔、くるんと巻いた角、ねむそうな目
  const f = '#f0cfa4', d = '#8a5c4a';
  b.ball(w, [0, 1.95, -0.2], [0.6, 0.4, 0.8]).ball(f, [0, 1.62, 1.35], [0.6, 0.54, 0.44]).ball('#fbe6cc', [0, 1.42, 1.68], [0.36, 0.22, 0.16]).ball(d, [0, 1.55, 1.82], [0.13, 0.08, 0.06]);
  for (const [x, y] of [[0, 2.12], [-0.34, 2.02], [0.34, 2.02]]) b.ball(w, [x, y, 1.3], [0.3, 0.24, 0.32]);
  for (const x of [-1, 1]) {
    b.add(new THREE.TorusGeometry(0.24, 0.11, 6, 10, Math.PI * 1.6), '#c99a5a', { p: [x * 0.7, 1.72, 1.2], r: [0, Math.PI / 2, 0] }).ball('#33201f', [x * 0.3, 1.68, 1.72], [0.1, 0.09, 0.06]).ball(f, [x * 0.3, 1.76, 1.71], [0.14, 0.07, 0.08]).ball('#ffab9a', [x * 0.44, 1.5, 1.66], [0.11, 0.07, 0.06]);
    for (const z of [-0.7, 0.7]) b.cyl(d, [x * 0.45, 0.35, z], [0.15, 0.8, 0.15]);
  }
  return b.mesh(matte);
}

/** 落雷の目印（足もとの円）と稲妻 */
export function makeBolt(r: number): { root: THREE.Group; mark: THREE.Mesh; bolt: THREE.Mesh } {
  const root = new THREE.Group(), mark = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0.85, depthWrite: false }));
  mark.position.y = 0.12; const rim = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc94a', transparent: true, opacity: 0.75, depthWrite: false })); rim.position.y = 0.1;
  const b = new Builder(true); let x = 0, z = 0;
  for (let i = 0; i < 9; i++) { const nx = i === 8 ? 0 : (i % 2 ? 1 : -1) * (0.7 + (i * 37 % 10) / 10), dx = nx - x; b.box('#fffbe0', [x + dx / 2, 30 - i * 3.4, z], [0.55, Math.hypot(3.4, dx) + 0.3, 0.55], [0, 0, Math.atan2(dx, 3.4)]).box('#ffd83d', [x + dx / 2, 30 - i * 3.4, z - 0.1], [1, Math.hypot(3.4, dx), 0.3], [0, 0, Math.atan2(dx, 3.4)]); x = nx; }
  const bolt = b.mesh(glow, false); bolt.frustumCulled = false; root.add(rim, mark, bolt); return { root, mark, bolt };
}

export function makeKart(r: Racer): KartModel {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt);
  const k = r.look, b = new Builder();

  // 車体：木の板に載せたエサ皿
  b.box('#a8703f', [0, 0.38, 0.1], [1.05, 0.12, 2.5]);
  for (const x of [-0.36, 0, 0.36]) b.box('#c48a54', [x, 0.45, 0.35], [0.31, 0.04, 1.95]);
  const bowl = new THREE.LatheGeometry([[0.62, 0], [0.92, 0.04], [0.8, 0.5], [0.86, 0.56], [0.76, 0.58], [0.66, 0.16], [0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
  b.add(bowl, r.color, { p: [0, 0.42, -0.25], s: [1, 1.05, 1.12] });
  b.add(new THREE.TorusGeometry(0.815, 0.065, 8, 30), r.accent, { p: [0, 1.0, -0.25], r: [Math.PI / 2, 0, 0], s: [1, 1.12, 1] });
  // 側面の肉球マーク
  for (const x of [-1, 1]) {
    b.ball(r.accent, [x * 0.86, 0.67, -0.25], [0.04, 0.1, 0.13]);
    for (const [y, z] of [[0.83, -0.41], [0.88, -0.25], [0.83, -0.09]]) b.ball(r.accent, [x * 0.835, y, z], [0.035, 0.05, 0.05]);
  }
  bone(b, '#fff6e2', [0, 0.45, 1.42], 1.15, 0.13);
  b.box(r.color, [0, 0.58, 0.92], [0.7, 0.24, 0.62], [0.24, 0, 0]);
  for (const x of [-1, 1]) {
    b.ball('#fff2b8', [x * 0.26, 0.62, 1.22], 0.1);
    b.cyl('#b9b4ac', [x * 0.38, 0.62, -1.24], [0.11, 0.5, 0.11], [Math.PI / 2 + 0.2, 0, 0]);
    b.cyl('#4a4540', [x * 0.38, 0.67, -1.5], [0.08, 0.03, 0.08], [Math.PI / 2 + 0.2, 0, 0]);
  }
  for (const z of [0.9, -0.85]) b.cyl('#5d564f', [0, 0.34, z], [0.05, 1.7, 0.05], [0, 0, Math.PI / 2]);
  // 胴体と前足
  const bw = k.bodyW;
  b.ball(k.coat, [0, 1.02, -0.32], [0.45 * bw, 0.5, 0.42]);
  b.ball(k.chest, [0, 1.02, -0.14], [0.32 * bw, 0.4, 0.3]);
  for (const x of [-1, 1]) {
    b.cyl(k.coat, [x * 0.35 * bw, 1.08, 0.1], [0.095, 0.5, 0.095], [1.15, 0, x * 0.18]);
    b.ball(k.chest, [x * 0.29, 1.0, 0.36], [0.12, 0.1, 0.13]);
  }
  b.add(new THREE.TorusGeometry(0.2, 0.035, 8, 20), '#2d2825', { p: [0, 0.98, 0.44], r: [-0.7, 0, 0] });
  b.add(new THREE.TorusGeometry(0.1, 0.055, 8, 14, 5), k.coat, { p: [0, 1.0, -0.78], r: [0, Math.PI / 2, 0] }); // くるんとしたしっぽ
  if (k.fluff) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(G.blob, i % 2 ? k.fluff : k.coat, { p: [Math.cos(a) * 0.42, 1.28, -0.28 + Math.sin(a) * 0.32], s: 0.2 }); }
  // 首輪まわり
  if (k.scarf) {
    b.add(new THREE.TorusGeometry(0.31, 0.1, 8, 20), k.scarf, { p: [0, 1.38, -0.25], r: [Math.PI / 2, 0, 0] });
    b.ball(k.scarf, [0.2, 1.36, -0.72], [0.09, 0.07, 0.34], [0.12, -0.3, 0]).ball(shade(k.scarf, 0.78), [-0.02, 1.3, -0.76], [0.08, 0.06, 0.3], [-0.1, 0.25, 0]);
  } else {
    b.add(new THREE.TorusGeometry(0.31, 0.05, 8, 20), r.color, { p: [0, 1.38, -0.25], r: [Math.PI / 2, 0, 0] });
    if (k.accessory === 'bowtie') { for (const x of [-1, 1]) b.cone('#e4452f', [x * 0.11, 1.28, 0.14], [0.1, 0.2, 0.05], [0, 0, x * Math.PI / 2]); b.ball('#ffd45c', [0, 1.28, 0.16], 0.045); }
    else b.ball('#ffd45c', [0, 1.27, 0.12], 0.075);
  }
  tilt.add(b.mesh(shiny));

  const head = new THREE.Group(); head.position.set(0, 1.36, -0.2); head.scale.setScalar(1.12);
  head.add(dogHead(r)); tilt.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.86, 24, 18), new THREE.MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.18, depthWrite: false })); helmet.position.y = 0.46; helmet.visible = false; head.add(helmet);
  // 口にくわえた味付けのり（効果中だけ見せる）
  const nb = new Builder(); nb.box('#0f2a1a', [0, 0, 0], [0.62, 0.4, 0.025]);
  for (const [x, y] of [[-0.2, 0.09], [0.05, -0.1], [0.21, 0.07], [-0.1, -0.03]]) nb.ball('#ffe3a3', [x, y, 0.014], [0.018, 0.026, 0.01]);
  const nori = nb.mesh(noriMat); nori.position.set(0, 0.0, 0.66); nori.rotation.set(-0.35, 0, 0.12); nori.visible = false; head.add(nori);

  const wb = new Builder();
  wb.cyl('#2b2624', [0, 0, 0], [0.34, 0.3, 0.34], [0, 0, Math.PI / 2]);
  wb.cyl(r.accent, [0, 0, 0], [0.19, 0.32, 0.19], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; wb.ball(r.color, [0, Math.cos(a) * 0.11, Math.sin(a) * 0.11], [0.175, 0.035, 0.035]); }
  const wg = wb.geometry(), wheels: THREE.Object3D[] = [], front: THREE.Object3D[] = [];
  for (const z of [0.9, -0.85]) for (const x of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(x * 0.84, 0.34, z);
    const w = new THREE.Mesh(wg, shiny); w.castShadow = true; pivot.add(w); root.add(pivot);
    wheels.push(w); if (z > 0) front.push(pivot);
  }

  // 毛布シールド：チェック柄のドーム
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d')!; g.fillStyle = '#f7a6b8'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 5); tex.colorSpace = THREE.SRGBColorSpace;
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 14), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.38, depthWrite: false }));
  shield.position.y = 1.1; shield.visible = false; root.add(shield);

  const fb = new Builder();
  for (const x of [-1, 1]) fb.cone('#ffb43a', [x * 0.38, 0.72, -1.95], [0.15, 0.85, 0.15], [-Math.PI / 2, 0, 0]).cone('#fff3b8', [x * 0.38, 0.72, -1.8], [0.085, 0.55, 0.085], [-Math.PI / 2, 0, 0]);
  const flame = fb.mesh(glow, false); flame.visible = false; tilt.add(flame);
  return { root, tilt, head, wheels, front, shield, flame, nori, helmet, glider: makeGlider(r, tilt) };
}

/** 彗星。頭が原点、しっぽは -z へのびる */
export function makeComet(len: number, w: number): { root: THREE.Group; tail: THREE.Mesh } {
  const root = new THREE.Group(), b = new Builder(true), cone = (r: number, l: number, color: string, o: number) => new THREE.Mesh(new THREE.ConeGeometry(r, l, 24, 1, true).rotateX(Math.PI / 2).rotateY(Math.PI).translate(0, 0, -l / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  b.ball('#e8fbff', [0, 0, 0], 1.35).ball('#8ae0ff', [0.5, 0.6, 0.6], 0.55).ball('#8ae0ff', [-0.7, -0.2, 0.7], 0.45); root.add(b.mesh(glow, false)); const halo = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: '#7ae0ff', transparent: true, opacity: 0.3, depthWrite: false })); halo.scale.setScalar(2.2); root.add(halo);
  // しっぽは先へ行くほど広がり、地面では乗れる幅を帯で示す
  const tail = cone(w, len, '#6ad8ff', 0.3), core = cone(w * 0.45, len * 0.8, '#ffffff', 0.35), path = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, len, 1, 16).rotateX(-Math.PI / 2).translate(0, 0, -len / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvasMap((g) => { const f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#5ad0ff10'); f.addColorStop(1, '#8af0ffd0'); g.fillStyle = f; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffffffc0'; g.lineWidth = 14; for (let y = 30; y < 256; y += 56) { g.beginPath(); g.moveTo(60, y - 12); g.lineTo(128, y + 22); g.lineTo(196, y - 12); g.stroke(); } }) })); tail.geometry.scale(1, 0.55, 1); path.userData.base = path.geometry.attributes.position.clone(); root.add(tail, core); return { root, tail: path };
}

/** 四隅を結んだふろしきの翼。スカーフのある犬はスカーフの色 */
function makeGlider(r: Racer, tilt: THREE.Group): THREE.Group {
  const g = new THREE.Group(), main = r.look.scarf ?? r.color, geo = new THREE.PlaneGeometry(5.6, 2.7, 14, 6).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 2.8, z = p.getZ(i) / 1.35; p.setXYZ(i, p.getX(i) * (1 - 0.12 * z * z), 0.95 * (1 - x * x) + 0.22 * (1 - z * z), p.getZ(i) * (1 - 0.32 * x * x) - 0.55 * x * x); } geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: canvasMap((c) => { c.fillStyle = main; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fffaf0'; c.lineWidth = 12; c.strokeRect(10, 10, 236, 236); c.fillStyle = '#fffaf0'; for (const [x, y, s] of [[128, 128, 1], [52, 76, 0.55], [204, 76, 0.55], [52, 190, 0.55], [204, 190, 0.55]]) { const o = (a: number, b: number, u: number, v: number) => { c.beginPath(); c.ellipse(x + a * s * 0.55, y - b * s, u * s * 0.55, v * s, 0, 0, 7); c.fill(); }; o(0, -10, 27, 22); for (const [a, b] of [[-34, 18], [-13, 36], [13, 36], [34, 18]]) o(a, b, 11, 13); } }) })); cloth.castShadow = true;
  const b = new Builder(true); for (const x of [-1, 1]) { for (const z of [-1.3, 0.35]) { const a = new THREE.Vector3(x * 2.55, 0.12, z), q = new THREE.Vector3(x * 0.72, -2.35, z * 0.55), d = a.clone().sub(q), m = new THREE.CylinderGeometry(0.03, 0.03, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(m, '#fff3dc', { p: [(a.x + q.x) / 2, (a.y + q.y) / 2, (a.z + q.z) / 2] }); } b.ball(main, [x * 2.85, 0.06, -0.55], [0.24, 0.2, 0.24]).cone(main, [x * 3.12, 0.12, -0.85], [0.14, 0.55, 0.1], [-0.9, 0, -x * 1.1]).cone(main, [x * 3.08, 0.12, -0.25], [0.14, 0.5, 0.1], [0.9, 0, -x * 1.1]); }
  g.add(cloth, b.mesh(matte)); g.position.set(0, 3.1, -0.1); g.visible = false; tilt.add(g); return g;
}

/** 荷物を運ぶドローン。羽根は rotors を回す */
export function makeDrone(): { root: THREE.Group; rotors: THREE.Mesh[] } {
  const root = new THREE.Group(), b = new Builder(); b.ball('#fff3dc', [0, 0.35, 0], [1.25, 0.7, 1.25]).box('#d8a05c', [0, -0.95, 0], [1.6, 1.3, 1.6]).box('#e4452f', [0, -0.95, 0], [1.66, 1.34, 0.3]); bone(b, '#fffaf0', [0, -0.95, 0.86], 0.9, 0.12);
  for (const z of [-1, 1]) for (const x of [-1, 1]) b.ball('#1a1830', [x * 0.45, 0.4, z * 1.12], [0.2, 0.24, 0.12]).cyl('#5a5490', [x * 1.2, 0.5, z * 1.2], [0.12, 2, 0.12], [Math.PI / 2, x * z * 0.785, 0]).ball('#ff4a5a', [x * 1.9, 0.55, z * 1.9], 0.24);
  root.add(b.mesh(shiny)); const mat = new THREE.MeshBasicMaterial({ color: '#c8f4ff', transparent: true, opacity: 0.6, side: THREE.DoubleSide }), rotors = [-1, 1].flatMap((x) => [-1, 1].map((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 0.28), mat); m.position.set(x * 1.9, 0.9, z * 1.9); root.add(m); return m; })); return { root, rotors };
}

export function makeBag(): THREE.Mesh {
  const b = new Builder();
  b.box('#e8b96a', [0, 0, 0], [0.95, 1.15, 0.62]).box('#d8a452', [0, 0.64, 0], [0.99, 0.16, 0.66]);
  b.box('#fff6e2', [0, -0.05, 0], [0.8, 0.6, 0.66]);
  bone(b, '#e4452f', [0, -0.05, 0.31], 0.34, 0.07); bone(b, '#e4452f', [0, -0.05, -0.31], 0.34, 0.07);
  return b.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#6b3c10', emissiveIntensity: 0.5 }));
}

export function makeShot(kind: 'mud' | 'ball'): THREE.Mesh {
  const b = new Builder();
  if (kind === 'mud') {
    b.add(G.blob, '#6b432a', { s: 0.46 });
    for (const p of [[0.3, 0.2, 0], [-0.26, 0.05, 0.25], [0, -0.2, -0.32]] as [number, number, number][]) b.add(G.blob, '#4e2f1c', { p, s: 0.24 });
  } else {
    b.ball('#d3e63c', [0, 0, 0], 0.46);
    for (const x of [-1, 1]) b.add(new THREE.TorusGeometry(0.33, 0.035, 6, 24), '#fffef0', { p: [x * 0.32, 0, 0], r: [0, Math.PI / 2, 0] });
  }
  return b.mesh(matte);
}

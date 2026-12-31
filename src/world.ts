import * as THREE from 'three';
import { Builder, bone, G, glow, matte } from './build';
import { COURSES } from './courses';
import { okujo, OKUJO_TEXT } from './scene-okujo';
import { raiun } from './scene-raiun';
import { SHOP_TEXT, shotengai } from './scene-shotengai';
import { getsumen } from './scene-getsumen';
import { kaseki } from './scene-kaseki';
import { hanabi, HANABI_TEXT, WATER_Y } from './scene-hanabi';
import { hitsuji } from './scene-hitsuji';
import { mochi, MOCHI_TEXT } from './scene-mochi';
import { aurora } from './scene-aurora';
import { himawari } from './scene-himawari';
import { neon, NEON_TEXT } from './scene-neon';
import { dosei } from './scene-dosei';
import { hole } from './scene-hole';
import { station } from './scene-station';
import { metro, METRO_TEXT } from './scene-metro';
import { roden, RODEN_TEXT } from './scene-roden';
import { yako } from './scene-yako';
import { BATH_X, BATH_Y, furo, FURO_TEXT } from './scene-furo';
import { washitsu, WASHITSU_TEXT } from './scene-washitsu';
import { daidokoro, DAIDOKORO_TEXT } from './scene-daidokoro';
import { addSky } from './sky';
import { kazan } from './scene-kazan';
import { obake } from './scene-obake';
import { sakura, SAKURA_TEXT } from './scene-sakura';
import { hotaru } from './scene-hotaru';
import { kaitei } from './scene-kaitei';
import { kojo, KOJO_TEXT } from './scene-kojo';
import { momiji } from './scene-momiji';
import { norihama } from './scene-norihama';
import { onsen, ONSEN_TEXT } from './scene-onsen';
import { tanada } from './scene-tanada';
import { THEMES } from './themes';
import { ROAD_HALF, WALL_D, type Track, type Zone } from './track';

/** 看板に使う全文字（字体の先読み用） */
export const signText = () => SHOP_TEXT + OKUJO_TEXT + ONSEN_TEXT + KOJO_TEXT + MOCHI_TEXT + HANABI_TEXT + SAKURA_TEXT + NEON_TEXT + RODEN_TEXT + METRO_TEXT + FURO_TEXT + WASHITSU_TEXT + DAIDOKORO_TEXT + COURSES.map((c) => c.gate + c.name).join('');
export const DISPLAY = '"Dela Gothic One","Hiragino Kaku Gothic StdN","Yu Gothic",sans-serif';

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export interface World { scene: THREE.Scene; sun: THREE.DirectionalLight; light: THREE.Vector3; update(t: number): void }
/** 各コースの景色づくりに渡す道具一式 */
export interface Ctx {
  track: Track; scene: THREE.Scene; b: Builder; lit: Builder; rnd: () => number; L: number; cx: number; cz: number;
  groundY(x: number, z: number): { y: number; d: number }; town(s: number): boolean;
  /** 毎フレーム呼ぶ処理を登録する */
  onUpdate(f: (t: number) => void): void;
}

export function buildWorld(track: Track): World {
  const T = THEMES[track.course.id], roof = track.course.id === 'okujo', terraces = track.course.id === 'tanada', sea = track.course.id === 'norihama', canyon = track.course.id === 'kaseki', moon = track.course.id === 'getsumen', home = ['furo', 'washitsu', 'daidokoro'].includes(track.course.id), bath = track.course.id === 'furo', factory = home || track.course.id === 'kojo' || track.course.id === 'metro', clouds = track.course.id === 'raiun', river = track.course.id === 'hanabi', space = !!track.course.space, port = track.course.id === 'roden', metroHall = track.course.id === 'metro', gorge = track.course.id === 'yako', deck = space || gorge;
  const scene = new THREE.Scene(), updates: ((t: number) => void)[] = [];
  scene.fog = new THREE.Fog(T.fog[0], T.fog[1], T.fog[2]);
  let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const L = track.length;
  /** 商店街の区間か */
  const town = (s: number) => { if (track.course.id !== 'shotengai') return false; const w = track.wrapS(s + L * 0.13); return w < L * 0.235; };

  // 空
  const c3 = (h: string) => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      sun: { value: T.sunDir.clone().normalize() }, a0: { value: c3(T.sky[0]) }, a1: { value: c3(T.sky[1]) }, a2: { value: c3(T.sky[2]) }, a3: { value: c3(T.sky[3]) },
      band: { value: c3(T.band) }, halo: { value: c3(T.halo) }, disc: { value: T.disc }, stars: { value: space ? 2 : roof || moon || river || ['hotaru', 'obake', 'aurora', 'neon', 'yako'].includes(track.course.id) ? 1 : 0 },
    },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, a0, a1, a2, a3, band, halo; uniform float disc, stars;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.);
        vec3 c = mix(a0, a1, smoothstep(0.,.2,h)); c = mix(c, a2, smoothstep(.14,.5,h)); c = mix(c, a3, smoothstep(.45,1.,h));
        float a = dot(n, sun), w = sin(n.y * 70. + sin(n.x * 5.) * 1.6) * .5 + .5;
        c = mix(c, band, w * smoothstep(.06,.14,h) * smoothstep(.42,.2,h) * .28);
        vec3 g = n * 90., f = fract(g) - .5; float r = hash(floor(g));
        c += stars * step(.985, r) * smoothstep(.3, .05, length(f)) * (stars > 1.5 ? .5 : smoothstep(.08, .3, h) * .9);
        c += halo * pow(max(a,0.), 14.) * .45;
        c = mix(c, vec3(1.,.95,.76), smoothstep(disc, disc + .002, a));
        gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(...T.hemi));
  const sun = new THREE.DirectionalLight(...T.sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  // ── 地形 ──
  const xs = track.px, zs = track.pz;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const size = 760, seg = terraces ? 240 : roof || space ? 2 : 170;
  const tg = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), col = new THREE.Color();
  // 月のクレーター
  const craters = moon ? Array.from({ length: 70 }, () => ({ x: cx + (rnd() - 0.5) * 560, z: cz + (rnd() - 0.5) * 560, r: 9 + rnd() * 20 })) : [];
  const groundY = (x: number, z: number) => {
    if (roof) return { y: -34, d: Math.abs(track.project(x, z).d) };
    if (space) { const p = track.project(x, z); return { y: p.y, d: Math.abs(p.d) }; }
    let near = Infinity, ny = 0, sw = 0, sy = 0;
    for (let i = 0; i < track.n; i += 2) {
      const q = (x - track.px[i]) ** 2 + (z - track.pz[i]) ** 2;
      if (q < near) { near = q; ny = track.py[i]; }
      const w = 1 / (q * q + 1); sw += w; sy += w * track.py[i];
    }
    const d = Math.sqrt(near), k = THREE.MathUtils.smoothstep(d, WALL_D + 6, 50);
    const hills = Math.max(0, d - 70) * (terraces ? 0.04 : factory ? 0.02 : 0.13) + Math.sin(x * 0.045) * Math.cos(z * 0.05) * 1.6;
    let y = ny - 0.8 + (sy / sw + hills - ny) * k;
    // 棚田：道から離れたところを段々にする
    if (terraces && d > WALL_D + 10) { y += Math.max(0, d - 26) * 0.075; y = Math.min(y, Math.floor(y / 1.8) * 1.8 + Math.max(0, (y / 1.8 % 1 + 1) % 1 - 0.8) * 9); }
    // 海辺：朝日の側は海へ沈む
    if (sea) y += (-6 - y) * THREE.MathUtils.smoothstep(x, 4, 40) * THREE.MathUtils.smoothstep(d, WALL_D + 5, 34);
    // 花火大橋：道は水に浮かぶ土手の上
    if (river) y += (WATER_Y - 5 - y) * THREE.MathUtils.smoothstep(d, WALL_D + 5, 27);
    // 港町：北のはずれは海
    if (port) y += (-7 - y) * THREE.MathUtils.smoothstep(-z, 176, 222) * THREE.MathUtils.smoothstep(d, WALL_D + 5, 36);
    // お風呂場：西の半分は湯ぶね
    if (bath) y += (BATH_Y - 6 - y) * THREE.MathUtils.smoothstep(BATH_X - x, -3, 9) * THREE.MathUtils.smoothstep(d, WALL_D + 5, 26);
    // 鉄橋：道のずっと下に谷底
    if (gorge) y -= 27 - Math.max(0, d - 60) * 0.12;
    // 谷：道から離れると、段のある岩壁になる
    if (canyon) { const w = Math.max(0, Math.min(6, (d - 30 + Math.sin(x * 0.07 + z * 0.05) * 5) / 7)), f = w % 1; y += (Math.floor(w) + THREE.MathUtils.smoothstep(f, 0.55, 1)) * 5; }
    // 雲海：もこもこの起伏
    if (clouds) y += (Math.abs(Math.sin(x * 0.11 + Math.sin(z * 0.06))) + Math.abs(Math.sin(z * 0.13 + 1)) - 1) * 3.4 * THREE.MathUtils.smoothstep(d, WALL_D + 7, 34);
    for (const c of craters) {
      const q = Math.hypot(x - c.x, z - c.z) / c.r; if (q > 1.5) continue;
      const bowl = q < 1 ? q * q * 1.35 - 1 : 0.35 * (1.5 - q) / 0.5; y += bowl * c.r * 0.24 * THREE.MathUtils.smoothstep(d, WALL_D + 7, 32);
    }
    return { y, d };
  };
  for (let i = 0; i < tp.count; i++) {
    const { y, d } = groundY(tp.getX(i), tp.getZ(i));
    tp.setY(i, y);
    if (roof) col.set('#141a33');
    else if (canyon) col.set(['#cf7a4c', '#e09a63', '#b9583d', '#d98650', '#a94f3a'][((Math.floor(y / 2.6) % 5) + 5) % 5]);
    else if (factory) col.set('#ffffff');
    else col.set(T.ground[0]).lerp(new THREE.Color(T.ground[1]), THREE.MathUtils.clamp((d - 25) / 120 + rnd() * 0.18, 0, 1));
    tc.set([col.r, col.g, col.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  let ground: THREE.BufferGeometry = tg;
  if (terraces) {
    // 段の境目をくっきりさせるため、三角形ごとに1色で塗る（傾いた面は土手、平らな面は田んぼ）
    ground = tg.toNonIndexed(); const p = ground.attributes.position, c = ground.attributes.color;
    for (let i = 0; i < p.count; i += 3) {
      const ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)], lo = Math.min(...ys), flat = Math.max(...ys) - lo < 0.2, d = Math.abs(track.project(p.getX(i), p.getZ(i)).d);
      col.set(d < WALL_D + 10 ? '#5f8f3f' : !flat ? (i % 2 ? '#5c8a3c' : '#547f38') : ['#a4d6e2', '#86c44e', '#8ccadb', '#aad45c'][((Math.floor(lo / 1.8 + 0.02) % 4) + 4) % 4]);
      for (let k = 0; k < 3; k++) c.setXYZ(i + k, col.r, col.g, col.b);
    }
  }
  ground.computeVertexNormals();
  // 工場の床は2色のタイル。おうちは部屋ごとの床
  const tiles = home ? canvasTex(512, 512, FLOORS[track.course.id]) : factory ? canvasTex(256, 256, (g) => {
    g.fillStyle = T.ground[0]; g.fillRect(0, 0, 256, 256); g.fillStyle = metroHall ? '#e2cfa6' : '#9fd8cf'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 5; for (const v of [0, 128, 256]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 256); g.moveTo(0, v); g.lineTo(256, v); g.stroke(); }
  }) : null;
  if (tiles) { tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; const w = home ? 48 : 13; tiles.repeat.set(size / w, size / w); }
  const terrain = new THREE.Mesh(ground, tiles ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, map: tiles }) : matte); terrain.receiveShadow = true; if (!space) scene.add(terrain);

  // ── 帯（路面・歩道など） ──
  const strip = (d0: number, d1: number, lift0: number, lift1: number, color: (s: number) => string) => {
    const pos: number[] = [], cs: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= track.n; i++) {
      const s = i / track.n * L, a = track.at(s, d0), b = track.at(s, d1); col.set(color(s));
      pos.push(a.x, a.y + lift0, a.z, b.x, b.y + lift1, b.z); cs.push(col.r, col.g, col.b, col.r, col.g, col.b);
      const v = s / L * Math.round(L / 14); uv.push(0, v, 1, v);
      if (i < track.n) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  };
  const both = { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide };
  const roadTex = canvasTex(512, 512, (g) => {
    g.fillStyle = '#d9d2cc'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) { const v = 170 + rnd() * 80; g.fillStyle = `rgba(${v},${v - 5},${v - 8},.35)`; g.fillRect(rnd() * 512, rnd() * 512, 3, 3); }
    // センターラインは肉球
    for (const y of [130, 386]) { g.fillStyle = '#fff3d2'; g.beginPath(); g.ellipse(256, y + 14, 17, 26, 0, 0, 7); g.fill(); for (const [x, o] of [[-22, -18], [-8, -34], [8, -34], [22, -18]]) { g.beginPath(); g.ellipse(256 + x, y + o, 6, 11, 0, 0, 7); g.fill(); } }
  });
  roadTex.wrapT = THREE.RepeatWrapping;
  const addStrip = (g: THREE.BufferGeometry, map?: THREE.Texture) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...both, map: map ?? null })); m.receiveShadow = true; scene.add(m); };
  addStrip(strip(-ROAD_HALF, ROAD_HALF, 0, 0, (s) => (town(s) ? '#b98a78' : T.road)), roadTex);
  for (const x of [-1, 1]) {
    addStrip(strip(x * ROAD_HALF, x * (WALL_D + 1), 0.02, 0.02, (s) => (town(s) ? (Math.floor(s / 3) % 2 ? '#d9b48c' : '#cda47c') : T.shoulder)));
    if (deck) { addStrip(strip(x * (WALL_D + 1), x * (WALL_D + 3), 0.02, 0.02, () => T.skirt)); addStrip(strip(x * (WALL_D + 3), x * (WALL_D + 2.99), 0.02, -1.5, () => T.rail[1])); addStrip(strip(x * (WALL_D + 3), 0, -1.5, -2.6, () => T.skirt)); }
    else if (roof) addStrip(strip(x * (WALL_D + 1), x * (WALL_D + 5), 0.02, 0.02, () => T.skirt));
    else addStrip(strip(x * (WALL_D + 1), x * (WALL_D + 9), 0.02, -1.6, (s) => (town(s) ? '#b08a6a' : T.skirt)));
  }
  for (const x of [-1, 1]) addStrip(strip(x * (ROAD_HALF - 0.55), x * (ROAD_HALF - 0.25), 0.03, 0.03, () => '#fffaf0'));

  const b = new Builder(true), lit = new Builder(true);

  // ── ガードレール ──
  for (let s = 0; s < L; s += 4) for (const x of [-1, 1]) {
    const a = track.at(s, x * (WALL_D + 0.9)), c = track.at(s + 4, x * (WALL_D + 0.9));
    const len = Math.hypot(c.x - a.x, c.z - a.z) + 0.1, h = Math.atan2(c.x - a.x, c.z - a.z), t = town(s);
    b.origin(a.x, a.y, a.z, h);
    b.box(t ? '#7b4a33' : T.rail[0], [0, 0.45, 0], [0.24, 0.95, 0.24]);
    const pitch = -Math.atan2(c.y - a.y, len);
    if (t) b.box('#a4603a', [0, 0.72 + (c.y - a.y) / 2, len / 2], [0.12, 0.16, len], [pitch, 0, 0]);
    else b.box(Math.floor(s / 4) % 2 ? T.rail[1] : T.rail[2], [0, 0.68 + (c.y - a.y) / 2, len / 2], [0.14, 0.36, len], [pitch, 0, 0]);
  }

  const ctx: Ctx = { track, scene, b, lit, rnd, L, cx, cz, groundY, town, onUpdate: (f) => updates.push(f) };
  ({ shotengai, tanada, okujo, norihama, onsen, kaseki, momiji, kojo, getsumen, hotaru, kaitei, raiun, mochi, hitsuji, hanabi, sakura, obake, kazan, himawari, aurora, neon, station, dosei, hole, roden, metro, yako, furo, washitsu, daidokoro })[track.course.id](ctx);
  addSky(ctx);

  // ── スタートゲート ──
  const st = track.at(0); b.origin(st.x, st.y, st.z, st.h);
  for (const x of [-1, 1]) { b.cyl('#e4452f', [x * 11, 4.5, 0], [0.5, 9, 0.5]).cyl('#fff3dc', [x * 11, 0.6, 0], [0.65, 1.2, 0.65]); bone(b, '#fff6e2', [x * 11, 9.5, 0], 2, 0.34); }
  b.box('#7a2c24', [0, 8, 0], [22, 2.7, 0.5]);
  const gate = canvasTex(1536, 180, (g) => {
    g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 1536, 180); g.fillStyle = '#e4452f'; g.fillRect(0, 0, 1536, 14); g.fillRect(0, 166, 1536, 14);
    g.fillStyle = '#33201f'; g.font = `104px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(track.course.gate, 768, 94);
  });
  for (const side of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 2.35), new THREE.MeshBasicMaterial({ map: gate })); m.position.set(st.x - st.tx * (side ? -0.27 : 0.27), st.y + 8, st.z - st.tz * (side ? -0.27 : 0.27)); m.rotation.y = st.h + (side ? 0 : Math.PI); scene.add(m); }
  for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) b.box((i + j) % 2 ? '#fffaf0' : '#2b2430', [-7.125 + i * 0.75, 0.012, -0.75 + j * 0.75], [0.75, 0.02, 0.75]);

  // ── ジャンプ台 ──
  for (const r of track.ramps) {
    const len = r.s1 - r.s0, w = r.d1 - r.d0, slices = 8;
    for (let i = 0; i < slices; i++) {
      const p = track.at(r.s0 + (i + 0.5) / slices * len, (r.d0 + r.d1) / 2); b.origin(p.x, p.y, p.z, p.h);
      const y = r.h * (i + 0.5) / slices;
      b.box(i % 2 ? '#f3b13a' : '#fff3dc', [0, y - 0.06, 0], [w, 0.12, len / slices + 0.1], [-Math.atan(r.h / len), 0, 0]);
      for (const x of [-1, 1]) b.box('#a4603a', [x * (w / 2 - 0.1), y / 2, 0], [0.2, y, len / slices]);
    }
    const e = track.at(r.s1 - 0.1, (r.d0 + r.d1) / 2); b.origin(e.x, e.y, e.z, e.h).box('#7b4a33', [0, r.h / 2 - 0.05, 0], [w, r.h - 0.1, 0.15]);
  }

  // ── 加速パネル（光る肉球） ──
  const padMat = new THREE.MeshBasicMaterial({
    transparent: true, map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#ff8f6b'; g.beginPath(); g.roundRect(4, 4, 248, 248, 30); g.fill(); g.fillStyle = '#fff6d8';
      g.beginPath(); g.ellipse(128, 164, 54, 44, 0, 0, 7); g.fill();
      for (const [x, y] of [[58, 106], [102, 66], [154, 66], [198, 106]]) { g.beginPath(); g.ellipse(x, y, 20, 28, 0, 0, 7); g.fill(); }
    }),
  });
  /** 路面に貼りつける板。坂の傾きに合わせる */
  const lay = (z: Zone, geo: THREE.BufferGeometry, mat: THREE.Material, lift: number) => {
    const p = track.at((z.s0 + z.s1) / 2, (z.d0 + z.d1) / 2), q = track.at(z.s1), q0 = track.at(z.s0);
    const m = new THREE.Mesh(geo, mat); m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2 + Math.atan2(q.y - q0.y, z.s1 - z.s0), p.h + Math.PI, 0); m.position.set(p.x, p.y + lift, p.z); scene.add(m); return m;
  };
  for (const z of track.pads) lay(z, new THREE.PlaneGeometry(z.d1 - z.d0, z.s1 - z.s0), padMat, 0.09);
  updates.push((t) => padMat.color.setScalar(0.85 + Math.sin(t * 7) * 0.15));

  // ── 水たまり ──
  const rim = new THREE.MeshStandardMaterial({ color: '#5b5a55', roughness: 0.9 });
  const water = new THREE.MeshBasicMaterial({ color: '#a5dcec', map: canvasTex(128, 128, (g) => {
    g.fillStyle = '#9ccfe0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    for (const [x, y, r] of [[46, 50, 9], [46, 50, 18], [84, 84, 7], [84, 84, 15]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  }) });
  for (const z of track.puddles) {
    const w = (z.d1 - z.d0) / 2 + 0.3, l = (z.s1 - z.s0) / 2 + 0.3;
    lay(z, new THREE.CircleGeometry(1, 28).scale(w + 0.25, l + 0.25, 1), rim, 0.05);
    lay(z, new THREE.CircleGeometry(1, 28).scale(w, l, 1), water, 0.08);
  }

  // ── 凍った路面 ──
  const iceMat = new THREE.MeshStandardMaterial({ color: '#c8ecff', roughness: 0.12, metalness: 0.1, emissive: '#5fa8d8', emissiveIntensity: 0.28, side: THREE.DoubleSide, map: canvasTex(256, 256, (g) => {
    g.fillStyle = '#d9f2ff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + rnd() * 34, y - 20 - rnd() * 46); g.stroke(); }
  }) });
  /** 道の曲がりに沿わせて貼る。taper なら前後の端を丸く細める */
  const patch = (z: Zone, mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, taper: boolean, scale: number) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = 18, mid = (z.d0 + z.d1) / 2, half = (z.d1 - z.d0) / 2;
    for (let i = 0; i <= n; i++) {
      const s = z.s0 + (z.s1 - z.s0) * i / n, w = taper ? half * (0.55 + 0.45 * Math.min(1, Math.sin(Math.PI * i / n) * 2.2)) : half;
      for (const x of [-1, 1]) { const p = track.at(s, mid + x * w); pos.push(p.x, p.y + 0.06, p.z); uv.push(taper ? (x + 1) * w / scale : (x + 1) / 2, (s - z.s0) / scale); }
      if (i < n) { const o = i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    mat.map!.wrapS = mat.map!.wrapT = THREE.RepeatWrapping; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  };
  for (const z of track.ice) patch(z, iceMat, true, 8);

  // ── 動く床。矢印の向きと色で、進むか戻るかを示す ──
  for (const z of track.belts) {
    const go = z.speed > 0, mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(256, 256, (g) => {
      g.fillStyle = go ? '#2fa79b' : '#c8503f'; g.fillRect(0, 0, 256, 256); g.fillStyle = go ? '#268d84' : '#a94033'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 7);
      g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 12, 256); g.fillRect(244, 0, 12, 256); g.strokeStyle = go ? '#d6fff2' : '#ffd9b8'; g.lineWidth = 26; g.lineJoin = 'round';
      for (const y of [64, 192]) { const k = go ? 26 : -26; g.beginPath(); g.moveTo(62, y + k); g.lineTo(128, y - k); g.lineTo(194, y + k); g.stroke(); }
    }) });
    patch(z, mat, false, 6.6); updates.push((t) => { mat.map!.offset.y = -((t * z.speed / 6.6) % 1); });
  }

  // ── からくり門の枠（扉は動くので main.ts で描く） ──
  for (const r of track.gates) {
    const p = track.at(r.s); b.origin(p.x, p.y, p.z, p.h);
    for (const x of [-1, 1]) b.cyl('#a82f25', [x * 12.6, 3.4, 0], [0.6, 7.2, 0.6]).cyl('#33201f', [x * 12.6, 0.4, 0], [0.75, 1, 0.75]);
    b.box('#a82f25', [0, 6, 0], [27, 0.6, 0.8]).box('#a82f25', [0, 7.4, 0], [29, 0.7, 1]).box('#33313d', [0, 8, 0], [31, 0.5, 2.6]).box('#454354', [0, 8.4, 0], [28, 0.5, 1.6]).box('#ffc94a', [0, 6.7, 0.1], [2.6, 1.3, 0.9]);
    b.box('#ffc94a', [0, 0.03, 0], [23, 0.06, 0.7]);
  }

  // ── 横風：吹き流しと、道を横切る風の筋 ──
  const gustMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
  for (const w of track.winds) {
    const dir = Math.sign(w.force), up = -dir * (WALL_D + 2.2);
    for (let s = w.s0; s <= w.s1; s += (w.s1 - w.s0) / 3) {
      const p = track.at(s, up), base = track.at(s), ang = Math.atan2(-p.tz * dir, p.tx * dir);
      b.origin(p.x, base.y, p.z, p.h).cyl('#f7f2e6', [0, 3, 0], [0.13, 7.6, 0.13]).ball('#ffc94a', [0, 6.9, 0], 0.26);
      const sock = new Builder(true);
      for (let i = 0; i < 5; i++) sock.cyl(i % 2 ? '#fffaf0' : '#e4452f', [0, 0, 0.45 + i * 0.85], [0.62 - i * 0.07, 0.86, 0.62 - i * 0.07], [Math.PI / 2, 0, 0]);
      const m = sock.mesh(matte); m.position.set(p.x, base.y + 6.3, p.z); m.rotation.order = 'YXZ'; scene.add(m);
      updates.push((t) => { m.rotation.y = ang + Math.sin(t * 5 + s) * 0.13; m.rotation.x = 0.1 + Math.sin(t * 7 + s) * 0.07; });
    }
    for (let i = 0; i < 12; i++) {
      const s = w.s0 + (w.s1 - w.s0) * (i + 0.5) / 12, a = track.at(s), m = new THREE.Mesh(G.box, gustMat); m.scale.set(0.07, 0.07, 3.6);
      m.rotation.y = Math.atan2(-a.tz, a.tx); scene.add(m);
      updates.push((t) => { const q = (t * 0.75 + i * 0.37) % 1, d = dir * (q * 26 - 13); m.position.set(a.x - a.tz * d, a.y + 0.9 + (i % 4) * 0.75 + Math.sin(q * 6 + i) * 0.25, a.z + a.tx * d); m.scale.z = 3.6 * Math.sin(q * Math.PI) + 0.01; });
    }
  }

  // ── 岩の通り道（路面のわだち） ──
  for (const r of track.rocks) {
    const p = track.at(r.s); b.origin(p.x, p.y, p.z, p.h).box('#7d4a38', [0, 0.02, 0], [21, 0.05, 2.5]).box('#955c45', [0, 0.03, 0], [21, 0.06, 1.3]);
    for (const x of [-1, 1]) for (const z of [-2.2, 2.2]) b.box('#ffc94a', [x * 6.3, 0.02, z], [2, 0.05, 0.4]);
  }

  // ── うず潮 ──
  if (track.whirls.length) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 256, (g) => {
      const f = g.createRadialGradient(128, 128, 4, 128, 128, 126); f.addColorStop(0, '#0d4a78'); f.addColorStop(0.55, '#2b86b8cc'); f.addColorStop(1, '#5fc4dc00'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#e8ffff'; g.lineCap = 'round';
      for (let a = 0; a < 5; a++) for (let i = 0; i < 26; i++) { const q = i / 26, w = (k: number) => { const u = a * 1.257 + k * 3.4; return [128 + Math.cos(u) * (14 + k * 104), 128 + Math.sin(u) * (14 + k * 104)] as const; }; g.globalAlpha = 0.9 * (1 - q); g.lineWidth = 9 - q * 5; g.beginPath(); g.moveTo(...w(q)); g.lineTo(...w(q + 0.045)); g.stroke(); }
    }) });
    for (const w of track.whirls) {
      const q = track.at(w.s + 2), q0 = track.at(w.s - 2), g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w.r * 2.2, w.r * 2.2).rotateX(-Math.PI / 2), mat);
      g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan2(q.y - q0.y, 4), track.at(w.s).h, 0); g.position.set(w.x, w.y + 0.1, w.z); g.add(m); scene.add(g); updates.push((t) => { m.rotation.y = t * 3.2; });
      for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(w.r, 0.09, 6, 30).rotateX(Math.PI / 2), RING); scene.add(ring); updates.push((t) => { const k = (t * 0.7 + i / 3) % 1; ring.position.set(w.x, w.y + 0.2 + k * 0.5, w.z); ring.scale.setScalar(1.02 - k * 0.8); }); }
    }
  }

  // ── 換気口 ──
  const ventMat = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => {
    g.fillStyle = '#6ff0dc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17324a'; g.fillRect(8, 8, 112, 112);
    g.fillStyle = '#6ff0dc'; for (let i = 0; i < 6; i++) g.fillRect(16, 17 + i * 17, 96, 8);
  }) });
  const air = new THREE.MeshBasicMaterial({ color: '#b8fff2', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  for (const z of track.vents) {
    const m = lay(z, new THREE.PlaneGeometry(z.d1 - z.d0, z.s1 - z.s0), ventMat, 0.09);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 6, 24).rotateX(Math.PI / 2), air); scene.add(ring);
      updates.push((t) => { const q = (t * 0.9 + i / 3) % 1; ring.position.set(m.position.x, m.position.y + q * 4, m.position.z); ring.scale.setScalar(0.7 + q * 0.5); });
    }
  }

  // ── 遠くの山（屋上では遠いビル群） ──
  const hills = new Builder();
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, d = 360 + (i % 3) * 30, h = (45 + rnd() * 60) * (sea && Math.cos(a) > -0.3 ? 0.28 : 1); hills.add(roof ? G.box : G.ball, T.hills[i % 2], { p: [cx + Math.cos(a) * d, -12, cz + Math.sin(a) * d], s: [52 + rnd() * 30, h, 46] }); }
  const hm = hills.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false); if (!space && !metroHall && !home) scene.add(hm);

  const main = b.mesh(matte); main.frustumCulled = false; scene.add(main); scene.add(lit.mesh(glow, false));
  return { scene, sun, light: T.light, update(t) { for (const f of updates) f(t); } };
}
const RING = new THREE.MeshBasicMaterial({ color: '#eaffff', transparent: true, opacity: 0.5, depthWrite: false });

/** おうちの床：浴室のタイル、畳、台所の板 */
const FLOORS: Record<string, (g: CanvasRenderingContext2D) => void> = {
  furo(g) { g.fillStyle = '#a8c4c8'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#e4f2f2' : (x * 3 + y * 5) % 7 === 0 ? '#ffd8d0' : '#bfe0e4'; g.beginPath(); g.roundRect(x * 64 + 2, y * 64 + 2, 60, 60, 8); g.fill(); } },
  washitsu(g) {
    const mat = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = '#8a9a4c55'; g.lineWidth = 1.5; const wide = w > h; for (let i = 0; i < (wide ? w : h); i += 5) { g.beginPath(); if (wide) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); } else { g.moveTo(x, y + i); g.lineTo(x + w, y + i); } g.stroke(); } g.fillStyle = '#3a5a44'; if (wide) { g.fillRect(x, y, w, 9); g.fillRect(x, y + h - 9, w, 9); } else { g.fillRect(x, y, 9, h); g.fillRect(x + w - 9, y, 9, h); } };
    mat(0, 0, 256, 128, '#ccd08a'); mat(0, 128, 256, 128, '#c4c87e'); mat(256, 0, 128, 256, '#d4d692'); mat(384, 0, 128, 256, '#c8cc84'); mat(0, 256, 128, 256, '#d0d48e'); mat(128, 256, 128, 256, '#c6ca82'); mat(256, 256, 256, 128, '#cace86'); mat(256, 384, 256, 128, '#d2d690');
  },
  daidokoro(g) { for (let x = 0; x < 8; x++) { for (let y = -1; y < 3; y++) { g.fillStyle = ['#d89a5e', '#e0a86c', '#cf9054', '#dca264'][(x * 3 + y + 5) % 4]; g.fillRect(x * 64, y * 256 + (x % 3) * 85, 62, 254); } g.strokeStyle = '#b87a4455'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x * 64 + 14 + i * 16, 0); g.bezierCurveTo(x * 64 + 22 + i * 14, 170, x * 64 + 6 + i * 18, 340, x * 64 + 14 + i * 16, 512); g.stroke(); } } g.fillStyle = '#a86c3a'; for (let x = 0; x < 8; x++) g.fillRect(x * 64 + 62, 0, 2, 512); },
};

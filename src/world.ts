import * as THREE from 'three';
import { Builder, bone, G, glow, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { ROAD_HALF, WALL_D, type Track } from './track';

const SIGNS = ['骨つき屋', '肉球堂', 'いびき寝具', 'おやつの鼻平', '喫茶ぶさかわ', 'シワのばし', '湯ノ下', 'ぺちゃ鮮魚', '散歩用品', 'わんこそば', 'よだれ拭き', '耳そうじ'];
const GATE = '鼻ぺちゃ商店街 夕やけ杯';
/** 看板に使う全文字（字体の先読み用） */
export const SIGN_TEXT = SIGNS.join('') + GATE;
const SIGN_BG = ['#e4452f', '#2f6f8f', '#f3b13a', '#3c7d5a', '#7a4a86', '#c2542a'];
export const DISPLAY = '"Dela Gothic One","Hiragino Kaku Gothic StdN","Yu Gothic",sans-serif';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export interface World { scene: THREE.Scene; sun: THREE.DirectionalLight; update(t: number): void }

export function buildWorld(track: Track): World {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e59a78', 120, 430);
  let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const L = track.length;
  /** 商店街の区間か */
  const town = (s: number) => { const w = track.wrapS(s + L * 0.13); return w < L * 0.235; };

  // 空：夕焼けのグラデーションと大きな太陽
  const sunDir = new THREE.Vector3(-0.42, 0.2, 0.88).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sunDir } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun;
      void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.);
        vec3 c = mix(vec3(1.,.66,.42), vec3(.93,.42,.40), smoothstep(0.,.2,h));
        c = mix(c, vec3(.42,.26,.52), smoothstep(.14,.5,h)); c = mix(c, vec3(.16,.13,.34), smoothstep(.45,1.,h));
        float a = dot(n, sun);
        float band = sin(n.y * 70. + sin(n.x * 5.) * 1.6) * .5 + .5;
        c = mix(c, vec3(1.,.74,.56), band * smoothstep(.06,.14,h) * smoothstep(.42,.2,h) * .28);
        c += vec3(1.,.55,.25) * pow(max(a,0.), 14.) * .45;
        c = mix(c, vec3(1.,.93,.7), smoothstep(.9865,.9885,a));
        gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight('#ffd9c4', '#6a4a5c', 1.75));
  const sun = new THREE.DirectionalLight('#ffc58a', 2.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  // ── 地形 ──
  const size = 760, seg = 170, cx = 120, cz = -30;
  const tg = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), col = new THREE.Color();
  const groundY = (x: number, z: number) => {
    let near = Infinity, ny = 0, sw = 0, sy = 0;
    for (let i = 0; i < track.n; i += 2) {
      const q = (x - track.px[i]) ** 2 + (z - track.pz[i]) ** 2;
      if (q < near) { near = q; ny = track.py[i]; }
      const w = 1 / (q * q + 1); sw += w; sy += w * track.py[i];
    }
    const d = Math.sqrt(near), k = THREE.MathUtils.smoothstep(d, WALL_D + 6, 50);
    const hills = Math.max(0, d - 70) * 0.13 + Math.sin(x * 0.045) * Math.cos(z * 0.05) * 1.6;
    return { y: ny - 0.8 + (sy / sw + hills - ny) * k, d };
  };
  for (let i = 0; i < tp.count; i++) {
    const { y, d } = groundY(tp.getX(i), tp.getZ(i));
    tp.setY(i, y);
    col.set('#8d9a4c').lerp(new THREE.Color('#a8763f'), THREE.MathUtils.clamp((d - 25) / 120 + rnd() * 0.18, 0, 1));
    tc.set([col.r, col.g, col.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, matte); terrain.receiveShadow = true; scene.add(terrain);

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
  addStrip(strip(-ROAD_HALF, ROAD_HALF, 0, 0, (s) => (town(s) ? '#b98a78' : '#726a78')), roadTex);
  for (const x of [-1, 1]) {
    addStrip(strip(x * ROAD_HALF, x * (WALL_D + 1), 0.02, 0.02, (s) => (town(s) ? (Math.floor(s / 3) % 2 ? '#d9b48c' : '#cda47c') : '#97a24e')));
    addStrip(strip(x * (WALL_D + 1), x * (WALL_D + 9), 0.02, -1.6, (s) => (town(s) ? '#b08a6a' : '#8d9a4c')));
  }

  for (const x of [-1, 1]) addStrip(strip(x * (ROAD_HALF - 0.55), x * (ROAD_HALF - 0.25), 0.03, 0.03, () => '#fffaf0'));

  const b = new Builder(), lit = new Builder();
  const planes: THREE.BufferGeometry[] = [];

  // ── ガードレール ──
  for (let s = 0; s < L; s += 4) for (const x of [-1, 1]) {
    const a = track.at(s, x * (WALL_D + 0.9)), c = track.at(s + 4, x * (WALL_D + 0.9));
    const len = Math.hypot(c.x - a.x, c.z - a.z) + 0.1, h = Math.atan2(c.x - a.x, c.z - a.z), t = town(s);
    b.origin(a.x, a.y, a.z, h);
    b.box(t ? '#7b4a33' : '#f4ece0', [0, 0.45, 0], [0.24, 0.95, 0.24]);
    const pitch = -Math.atan2(c.y - a.y, len);
    if (t) b.box('#a4603a', [0, 0.72 + (c.y - a.y) / 2, len / 2], [0.12, 0.16, len], [pitch, 0, 0]);
    else b.box(Math.floor(s / 4) % 2 ? '#e4452f' : '#fff6e8', [0, 0.68 + (c.y - a.y) / 2, len / 2], [0.14, 0.36, len], [pitch, 0, 0]);
  }

  // ── 商店街 ──
  const atlas = canvasTex(1024, 1024, (g) => {
    SIGNS.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 170;
      g.fillStyle = SIGN_BG[i % 6]; g.fillRect(x, y, 512, 170);
      g.strokeStyle = '#fff3dc'; g.lineWidth = 7; g.strokeRect(x + 12, y + 12, 488, 146);
      g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.min(92, 440 / t.length)}px ${DISPLAY}`; g.fillText(t, x + 256, y + 90);
    });
  });
  const walls = ['#e9cfa8', '#d99a7a', '#b9c0a0', '#e6b98f', '#c9a2a0', '#d8c7b4'];
  let n = 0;
  for (const x of [-1, 1]) for (let s = -L * 0.122; s < L * 0.095; s += 9.6) {
    const p = track.at(s + 4.8, x * (WALL_D + 5.6)), h = p.h + (x > 0 ? Math.PI / 2 : -Math.PI / 2);
    // 店の正面（+z）がコースを向く
    const H = 6 + Math.floor(rnd() * 3) * 1.4, wall = walls[n % 6], i = n % 12;
    for (const o of [b, lit]) o.origin(p.x, p.y - 0.6, p.z, h);
    b.box(wall, [0, H / 2, -2.6], [9, H, 7]);
    b.box('#5a4038', [0, H + 0.15, -2.4], [9.4, 0.35, 7.8]);
    if (n % 3 === 1) b.add(G.cone, '#5f6f7c', { p: [0, H + 1.2, -2.5], s: [6.9, 2.2, 5.8], r: [0, Math.PI / 4, 0] });
    lit.box('#ffd88e', [0, 1.75, 0.92], [7.2, 2.4, 0.1]);
    for (const q of [-3.6, -1.2, 1.2, 3.6]) b.box('#6a4531', [q, 1.75, 0.98], [0.16, 2.5, 0.12]);
    b.box('#6a4531', [0, 0.5, 1.02], [7.4, 0.5, 0.16]);
    for (let q = 0; q < 9; q++) b.box(q % 2 ? '#fff3dc' : SIGN_BG[(i + 1) % 6], [-3.6 + q * 0.9, 3.15, 1.6], [0.9, 0.1, 1.7], [0.42, 0, 0]);
    for (const q of [-2.6, 0, 2.6]) { (rnd() < 0.65 ? lit : b).box(rnd() < 0.5 ? '#ffcf78' : '#8a6a78', [q, H - 1.15, 0.92], [1.5, 1.25, 0.1]); }
    for (let q = 0; q < 3; q++) b.box(['#c9753a', '#e8b23a', '#7a9a4a'][(q + n) % 3], [-2.6 + q * 1.3, 0.95, 1.9], [1, 0.7, 0.9]);
    const pl = new THREE.PlaneGeometry(6.2, 1.7), uv = pl.attributes.uv, u0 = (i % 2) / 2, v0 = 1 - (Math.floor(i / 2) + 1) * 170 / 1024;
    for (let q = 0; q < 4; q++) uv.setXY(q, u0 + uv.getX(q) / 2, v0 + uv.getY(q) * 170 / 1024);
    pl.translate(0, 4.35, 1.05).rotateY(h).translate(p.x, p.y - 0.6, p.z); planes.push(pl);
    n++;
  }
  const signMat = new THREE.MeshBasicMaterial({ map: atlas });
  for (const p of planes) scene.add(new THREE.Mesh(p, signMat));

  // 提灯の列
  for (let s = -L * 0.115; s < L * 0.09; s += 14) {
    const p = track.at(s); for (const o of [b, lit]) o.origin(p.x, p.y, p.z, p.h);
    for (const x of [-1, 1]) b.cyl('#6a4531', [x * 12.4, 3.6, 0], [0.13, 7.4, 0.13]);
    for (let i = -5; i <= 5; i++) {
      const y = 5.9 + (i / 5) ** 2 * 1.1;
      lit.ball(i % 2 ? '#ffb469' : '#ff6a48', [i * 2.1, y, 0], [0.4, 0.5, 0.4]);
      b.cyl('#3a2a28', [i * 2.1, y + 0.52, 0], [0.18, 0.08, 0.18]).cyl('#3a2a28', [i * 2.1, y - 0.5, 0], [0.18, 0.08, 0.18]);
      if (i < 5) { const y2 = 5.9 + ((i + 1) / 5) ** 2 * 1.1; b.box('#3a2a28', [(i + 0.5) * 2.1, (y + y2) / 2 + 0.58, 0], [2.14, 0.04, 0.04], [0, 0, Math.atan2(y2 - y, 2.1)]); }
    }
  }

  // ── スタートゲート ──
  const st = track.at(0); b.origin(st.x, st.y, st.z, st.h);
  for (const x of [-1, 1]) { b.cyl('#e4452f', [x * 11, 4.5, 0], [0.5, 9, 0.5]).cyl('#fff3dc', [x * 11, 0.6, 0], [0.65, 1.2, 0.65]); bone(b, '#fff6e2', [x * 11, 9.5, 0], 2, 0.34); }
  b.box('#7a2c24', [0, 8, 0], [22, 2.7, 0.5]);
  const gate = canvasTex(1536, 180, (g) => {
    g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 1536, 180); g.fillStyle = '#e4452f'; g.fillRect(0, 0, 1536, 14); g.fillRect(0, 166, 1536, 14);
    g.fillStyle = '#33201f'; g.font = `104px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(GATE, 768, 94);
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
  for (const z of track.pads) {
    const p = track.at((z.s0 + z.s1) / 2, (z.d0 + z.d1) / 2), q = track.at(z.s1), q0 = track.at(z.s0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(z.d1 - z.d0, z.s1 - z.s0), padMat);
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2 + Math.atan2(q.y - q0.y, 7), p.h + Math.PI, 0); m.position.set(p.x, p.y + 0.09, p.z); scene.add(m);
  }

  // ── 木・電柱・遠くの山 ──
  const leaf = ['#d9702f', '#c84a2c', '#e29a35', '#8f9a3d', '#b8582e'];
  for (let i = 0, tries = 0; i < 230 && tries < 3000; tries++) {
    const x = cx + (rnd() - 0.5) * 420, z = cz + (rnd() - 0.5) * 440, g = groundY(x, z);
    if (g.d < WALL_D + 7 || Math.hypot(x - 52, z - 32) < 24) continue;
    const pr = track.project(x, z); if (town(pr.s) && g.d < WALL_D + 15) continue;
    i++; const s = 0.8 + rnd() * 0.8, c = leaf[Math.floor(rnd() * 5)];
    b.origin(x, g.y - 0.3, z, rnd() * 6).cyl('#6a4531', [0, 1.6 * s, 0], [0.28 * s, 3.4 * s, 0.28 * s]);
    b.add(G.blob, c, { p: [0, 4.3 * s, 0], s: [2.2 * s, 1.9 * s, 2.2 * s] });
    b.add(G.blob, c, { p: [1.2 * s, 3.5 * s, 0.4], s: 1.35 * s }).add(G.blob, leaf[(i + 1) % 5], { p: [-0.9 * s, 3.7 * s, -0.7], s: 1.4 * s });
  }
  for (let s = L * 0.12; s < L * 0.86; s += 26) {
    const p = track.at(s, -(WALL_D + 3)); b.origin(p.x, p.y - 0.6, p.z, p.h);
    b.cyl('#8a7a70', [0, 4.5, 0], [0.17, 9.4, 0.17]).box('#6a5a50', [0, 8.3, 0], [2.4, 0.16, 0.16]);
    for (const x of [-1, 0, 1]) b.cyl('#efe8dc', [x, 8.5, 0], [0.09, 0.26, 0.09]);
    lit.origin(p.x, p.y, p.z, p.h).ball('#ffe2a0', [1.1, 6.2, 0], 0.26);
  }
  const hills = new Builder();
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, d = 360 + (i % 3) * 30, h = 45 + rnd() * 60; hills.add(G.ball, i % 2 ? '#8a5570' : '#74486a', { p: [cx + Math.cos(a) * d, -12, cz + Math.sin(a) * d], s: [52 + rnd() * 30, h, 46] }); }
  const hm = hills.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false); scene.add(hm);

  // ── 名物：大パグ像 ──
  const gy = groundY(52, 32).y;
  b.origin(52, gy - 1, 32).cyl('#8d8078', [0, 1.5, 0], [9, 4, 9]).cyl('#a3968c', [0, 3.8, 0], [7.4, 1, 7.4]);
  const big = new THREE.Group(); const bh = dogHead(RACERS[0], '#d9a441'); bh.scale.setScalar(14); big.add(bh);
  big.position.set(52, gy + 1.8, 32); big.rotation.y = Math.atan2(-52, -80); scene.add(big);

  const main = b.mesh(matte); main.frustumCulled = false; scene.add(main); scene.add(lit.mesh(glow, false));
  return {
    scene, sun,
    update(t) { padMat.color.setScalar(0.85 + Math.sin(t * 7) * 0.15); },
  };
}

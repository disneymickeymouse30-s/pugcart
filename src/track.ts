import { CatmullRomCurve3, Vector3 } from 'three';

export const ROAD_HALF = 7.5;
export const WALL_D = 11.5;

// x, z, 高さ。始点がスタートライン
const S = 1.15;
const CTRL: [number, number, number][] = [
  [0, -45, 0], [0, 10, 0], [6, 65, 2], [48, 104, 7], [95, 92, 11], [106, 48, 10], [82, 8, 7],
  [98, -32, 4], [150, -42, 3], [186, -2, 6], [226, -28, 8], [216, -92, 5], [168, -128, 2],
  [112, -112, 1], [76, -146, 0], [30, -160, 0], [0, -128, 0], [0, -90, 0],
];

export interface Zone { s0: number; s1: number; d0: number; d1: number }
export interface Ramp extends Zone { h: number }
export interface Projection { i: number; s: number; d: number; y: number; tx: number; tz: number }

const wrap = (v: number, n: number) => ((v % n) + n) % n;

export class Track {
  readonly n = 560;
  readonly length: number;
  readonly px: number[] = []; readonly py: number[] = []; readonly pz: number[] = [];
  readonly tx: number[] = []; readonly tz: number[] = [];
  readonly pads: Zone[]; readonly ramps: Ramp[];
  readonly bagRows: { s: number; ds: number[] }[];

  constructor() {
    const curve = new CatmullRomCurve3(CTRL.map(([x, z, y]) => new Vector3(x * S, y, z * S)), true, 'centripetal');
    curve.arcLengthDivisions = 3000;
    const pts = curve.getSpacedPoints(this.n);
    for (let i = 0; i < this.n; i++) {
      const a = pts[wrap(i - 1, this.n)], b = pts[(i + 1) % this.n], p = pts[i];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      this.px.push(p.x); this.py.push(p.y); this.pz.push(p.z);
      this.tx.push((b.x - a.x) / l); this.tz.push((b.z - a.z) / l);
    }
    this.length = curve.getLength();
    const L = this.length;
    this.pads = [
      { s0: L * 0.1, s1: L * 0.1 + 7, d0: -5.5, d1: -0.5 },
      { s0: L * 0.45, s1: L * 0.45 + 7, d0: 0.5, d1: 5.5 },
      { s0: L * 0.655, s1: L * 0.655 + 7, d0: -2.5, d1: 2.5 },
      { s0: L * 0.9, s1: L * 0.9 + 7, d0: 0.5, d1: 5.5 },
    ];
    this.ramps = [
      { s0: L * 0.49, s1: L * 0.49 + 10, d0: -5.5, d1: 5.5, h: 2.3 },
      { s0: L * 0.955, s1: L * 0.955 + 9, d0: -6, d1: 0, h: 2 },
    ];
    this.bagRows = [0.055, 0.25, 0.42, 0.6, 0.8].map((f) => ({ s: L * f, ds: [-5, -1.7, 1.7, 5] }));
  }

  wrapS(s: number) { return wrap(s, this.length); }

  /** コース上の位置（s=距離, d=中心から右へのずれ）を世界座標へ */
  at(s: number, d = 0) {
    const f = wrap(s, this.length) / this.length * this.n;
    const i = Math.floor(f) % this.n, j = (i + 1) % this.n, t = f - Math.floor(f);
    let tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, tz = this.tz[i] + (this.tz[j] - this.tz[i]) * t;
    const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    return {
      x: this.px[i] + (this.px[j] - this.px[i]) * t - tz * d,
      y: this.py[i] + (this.py[j] - this.py[i]) * t,
      z: this.pz[i] + (this.pz[j] - this.pz[i]) * t + tx * d,
      tx, tz, h: Math.atan2(tx, tz),
    };
  }

  /** 世界座標をコースへ射影。hint（前回の i）があれば近くだけを探す */
  project(x: number, z: number, hint = -1): Projection {
    const n = this.n;
    let best = Infinity, bi = 0, bt = 0;
    const from = hint < 0 ? 0 : hint - 8, to = hint < 0 ? n : hint + 9;
    for (let k = from; k < to; k++) {
      const i = wrap(k, n), j = (i + 1) % n;
      const ex = this.px[j] - this.px[i], ez = this.pz[j] - this.pz[i];
      const t = Math.max(0, Math.min(1, ((x - this.px[i]) * ex + (z - this.pz[i]) * ez) / (ex * ex + ez * ez)));
      const dx = x - this.px[i] - ex * t, dz = z - this.pz[i] - ez * t, q = dx * dx + dz * dz;
      if (q < best) { best = q; bi = i; bt = t; }
    }
    const s = (bi + bt) / n * this.length;
    const c = this.at(s);
    return { i: bi, s: wrap(s, this.length), d: -(x - c.x) * c.tz + (z - c.z) * c.tx, y: c.y, tx: c.tx, tz: c.tz };
  }

  inZone(z: Zone, s: number, d: number) { return s >= z.s0 && s <= z.s1 && d >= z.d0 && d <= z.d1; }

  rampHeight(s: number, d: number) {
    for (const r of this.ramps) if (this.inZone(r, s, d)) return r.h * (s - r.s0) / (r.s1 - r.s0);
    return 0;
  }
}

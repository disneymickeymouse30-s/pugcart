import { CatmullRomCurve3, Vector3 } from 'three';
import { COURSES, type Course } from './courses';

export const ROAD_HALF = 7.5;
export const WALL_D = 11.5;

/** 転がる岩の半径と、中心から左右に動く幅 */
export const ROCK_R = 1.7;
const ROCK_SWING = 8;

/** からくり門の扉の幅（道のちょうど半分）と高さ */
export const DOOR_W = WALL_D;
export const DOOR_H = 3.8;

/** 落雷の当たる半径と、落ちる前に足もとが光る秒数 */
export const BOLT_R = 2.9;
export const BOLT_WARN = 1.25;

/** おもちの半径と間隔 */
export const MOCHI_R = 2.8;
export const MOCHI_GAP = 20;
/** 光る板の中心の横位置と、幅の半分 */
export const FLASH_D = 3.9;
export const FLASH_W = 2.5;

/** 電車：両数、1両の間隔、速さ、来る前に警報が鳴る秒数、トンネルの横位置 */
export const CARS = 4;
export const CAR_GAP = 9;
export const TRAIN_V = 32;
export const TRAIN_WARN = 2.4;
export const TUNNEL_D = 32;
/** ワープ鏡の幅の半分と、進む距離 */
export const MIRROR_W = 2.1;
export const WARP = 38;

/** 滑空台の長さと高さ、輪の半径、上昇気流の幅の半分、ドローンの当たる半径 */
export const GLIDE_RAMP = 15;
export const GLIDE_H = 4.2;
export const RING_R = 3.3;
export const THERMAL_W = 3.6;
export const DRONE_R = 2;

/** 無重力で浮く高さ。彗星の速さ、しっぽの長さと幅の半分。ブラックホールのふちの幅と、戻される距離 */
export const FLOAT_H = 2.5;
export const COMET_V = 47;
export const TAIL = 30;
export const TAIL_W = 2.6;
export const SWING = 2.7;
export const SPIT = 26;

/** 路面電車：速さ、長さの半分、当たる幅の半分、追い風のとどく距離。切符を拾える半径。改札の柱の横位置。レールの高さ */
export const TRAM_V = 15;
export const TRAM_L = 8.7;
export const TRAM_W = 2.8;
export const DRAFT = 27;
export const TICKET_R = 2.2;
export const POSTS = [-5.75, 0, 5.75];
export const RAIL_H = 0.4;

/** シャボン玉：当たる半径、浮く高さ、続く秒数。破れた障子が張り替わる秒数。具を拾える半径 */
export const BUBBLE_R = 2.9;
export const BUBBLE_H = 5;
export const BUBBLE_T = 2.3;
export const REPAPER = 5;
export const FOOD_R = 2.1;

const S = 1.15;

export interface Zone { s0: number; s1: number; d0: number; d1: number }
export interface Ramp extends Zone { h: number }
export interface Wind extends Zone { force: number }
export interface Rock { s: number; period: number; phase: number }
export interface Belt extends Zone { speed: number }
export interface Spot { s: number; d: number; x: number; y: number; z: number }
export interface Whirl extends Spot { r: number }
export interface Bolt extends Spot { period: number; phase: number }
export interface Herd { s: number; n: number; period: number; phase: number; dir: number }
export interface Flash { s0: number; s1: number; period: number; phase: number }
export interface Rail { s: number; period: number; phase: number; dir: number }
export interface Lava extends Spot { r: number; period: number; phase: number }
export interface Glide { s: number; end: number }
export interface Drone { s: number; h: number; period: number; phase: number }
export interface Comet { s: number; phase: number }
export interface Tram { s: number; d: number }
export interface Slide { s0: number; s1: number; ds: number[] }
export interface Food extends Spot { kind: number }
export interface Projection { i: number; s: number; d: number; y: number; tx: number; tz: number }

const wrap = (v: number, n: number) => ((v % n) + n) % n;

const FALLBACK = COURSES[0];

export class Track {
  readonly n = 560;
  readonly length: number;
  readonly px: number[] = []; readonly py: number[] = []; readonly pz: number[] = [];
  readonly tx: number[] = []; readonly tz: number[] = [];
  readonly pads: Zone[]; readonly ramps: Ramp[];
  /** 水たまり：踏むと減速して滑る。跳べば避けられる */
  readonly puddles: Zone[];
  /** 換気口：カートを真上へ跳ね上げる */
  readonly vents: Zone[];
  /** 横風：走っている間、横へ流される */
  readonly winds: Wind[];
  /** 凍った路面：曲がりにくいが、ドリフトが早くたまる */
  readonly ice: Zone[];
  readonly rocks: Rock[];
  /** からくり門（周期の持ち方は岩と同じ） */
  readonly gates: Rock[];
  /** 動く床 */
  readonly belts: Belt[];
  readonly gravity: number;
  /** ほたるの初めの位置 */
  readonly orbs: Spot[];
  /** うず潮：中心へ吸い寄せる。跳んでいれば平気 */
  readonly whirls: Whirl[];
  readonly bolts: Bolt[];
  /** おもち：踏むと跳ねる */
  readonly mochis: Spot[];
  /** 道を横切る羊の群れ */
  readonly herds: Herd[];
  readonly rails: Rail[];
  readonly mirrors: Rock[];
  /** 溶岩だまり */
  readonly lavas: Lava[];
  /** 滑空台の先端と、グライダーで飛べる終わりの位置（s は一周を超えない） */
  readonly glides: Glide[];
  /** 空の輪。y は中心の高さ */
  readonly rings: Spot[];
  readonly thermals: Zone[];
  readonly drones: Drone[];
  /** 無重力ゾーン */
  readonly floats: Zone[];
  readonly comets: Comet[];
  /** ブラックホール（r は吸いこまれる半径） */
  readonly holes: Whirl[];
  /** 道を同じ向きに走る路面電車 */
  readonly trams: Tram[];
  readonly tickets: Spot[];
  /** 自動改札の位置（m） */
  readonly wickets: number[];
  /** 飛び乗れるレール */
  readonly slides: Slide[];
  /** シャボン玉の、ゆれの中心 */
  readonly bubbles: Spot[];
  /** 障子の位置（m） */
  readonly screens: number[];
  readonly foods: Food[];
  /** 左右交互に光る加速板 */
  readonly flashes: Flash[];
  readonly bagRows: { s: number; ds: number[] }[];

  constructor(readonly course: Course = FALLBACK) {
    const curve = new CatmullRomCurve3(course.ctrl.map(([x, z, y]) => new Vector3(x * S, y, z * S)), true, 'centripetal');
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
    const zone = ([f, len, d0, d1]: [number, number, number, number]): Zone => ({ s0: L * f, s1: L * f + len, d0, d1 });
    this.pads = course.pads.map(([f, d]) => zone([f, 7, d - 2.5, d + 2.5]));
    this.ramps = course.ramps.map(([f, len, d0, d1, h]) => ({ ...zone([f, len, d0, d1]), h }));
    this.glides = (course.glides ?? []).map(([f, len]) => ({ s: L * f, end: L * f + len }));
    for (const g of this.glides) this.ramps.push({ s0: g.s - GLIDE_RAMP, s1: g.s, d0: -WALL_D - 0.5, d1: WALL_D + 0.5, h: GLIDE_H });
    this.thermals = (course.thermals ?? []).map(([f, len, d]) => zone([f, len, d - THERMAL_W, d + THERMAL_W]));
    this.drones = (course.drones ?? []).map(([f, h, period, phase]) => ({ s: L * f, h, period, phase }));
    this.puddles = (course.puddles ?? []).map(([f, d]) => zone([f, 6.5, d - 2.4, d + 2.4]));
    this.vents = (course.vents ?? []).map(([f, d]) => zone([f, 4, d - 2, d + 2]));
    this.winds = (course.winds ?? []).map(([f, len, force]) => ({ ...zone([f, len, -WALL_D - 1, WALL_D + 1]), force }));
    this.ice = (course.ice ?? []).map(zone);
    this.rocks = (course.rocks ?? []).map(([f, period, phase]) => ({ s: L * f, period, phase }));
    this.gates = (course.gates ?? []).map(([f, period, phase]) => ({ s: L * f, period, phase }));
    this.belts = (course.belts ?? []).map(([f, len, d0, d1, speed]) => ({ ...zone([f, len, d0, d1]), speed }));
    this.gravity = course.gravity ?? 1;
    const spot = (s: number, d: number): Spot => { const p = this.at(s, d); return { s: wrap(s, L), d, x: p.x, y: p.y, z: p.z }; };
    this.orbs = (course.orbs ?? []).flatMap(([f, d, n, step]) => Array.from({ length: n }, (_, i) => spot(L * f + i * 4.5, d + i * step)));
    this.rings = (course.rings ?? []).map(([f, d, h]) => { const q = spot(L * f, d); return { ...q, y: q.y + h }; });
    this.floats = (course.floats ?? []).map(([f, len]) => zone([f, len, -WALL_D - 1, WALL_D + 1]));
    for (const o of this.orbs) if (this.floats.some((z) => this.inZone(z, o.s, o.d))) o.y += FLOAT_H - 0.4;
    this.comets = (course.comets ?? []).map(([f, phase]) => ({ s: L * f, phase }));
    this.holes = (course.holes ?? []).map(([f, d, r]) => ({ ...spot(L * f, d), r }));
    this.whirls = (course.whirls ?? []).map(([f, d, r]) => ({ ...spot(L * f, d), r }));
    this.bolts = (course.bolts ?? []).map(([f, d, period, phase]) => ({ ...spot(L * f, d), period, phase }));
    this.mochis = (course.mochis ?? []).flatMap(([f, d, n]) => Array.from({ length: n }, (_, i) => spot(L * f + i * MOCHI_GAP, d)));
    this.herds = (course.sheep ?? []).map(([f, n, period, phase, dir]) => ({ s: L * f, n, period, phase, dir }));
    this.flashes = (course.flashes ?? []).map(([f, period, phase]) => ({ s0: L * f, s1: L * f + 6, period, phase }));
    this.rails = (course.trains ?? []).map(([f, period, phase, dir]) => ({ s: L * f, period, phase, dir }));
    this.mirrors = (course.mirrors ?? []).map(([f, period, phase]) => ({ s: L * f, period, phase }));
    this.lavas = (course.lavas ?? []).map(([f, d, r, period, phase]) => ({ ...spot(L * f, d), r, period, phase }));
    this.trams = (course.trams ?? []).map(([f, d]) => ({ s: L * f, d }));
    this.tickets = (course.tickets ?? []).flatMap(([f, ds]) => ds.map((d) => spot(L * f, d)));
    this.wickets = (course.wickets ?? []).map((f) => L * f);
    this.slides = (course.slides ?? []).map(([f, len, ds]) => ({ s0: L * f, s1: L * f + len, ds }));
    this.bubbles = (course.bubbles ?? []).map(([f, d]) => spot(L * f, d));
    this.screens = (course.screens ?? []).map((f) => L * f);
    this.foods = (course.foods ?? []).flatMap(([f, ks]) => ks.map((kind, i) => ({ ...spot(L * f, (i - 1) * 4.6), kind })));
    this.bagRows = course.bags.map((f) => ({ s: L * f, ds: [-5, -1.7, 1.7, 5] }));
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

  /** 時刻 t に岩がいる横位置 */
  rockD(r: Rock, t: number) { return Math.sin((t / r.period + r.phase) * Math.PI * 2) * ROCK_SWING; }

  /** 時刻 t に扉の中心がある横位置。左右の端でしばらく止まり、すばやく入れ替わる */
  doorD(g: Rock, t: number) { return Math.max(-1, Math.min(1, Math.sin((t / g.period + g.phase) * Math.PI * 2) * 4)) * DOOR_W / 2; }

  /** 時刻 t に群れの i 頭目がいる位置。片側の柵の外から反対側の柵の外まで歩く */
  sheepAt(h: Herd, i: number, t: number) { return { s: h.s + (i % 2 ? 1.3 : -1.3), d: h.dir * (wrap(t / h.period + h.phase - i * 0.062, 1) * 38 - 19) }; }

  /** 時刻 t に光っている側（-1: 左, 1: 右）と、入れ替わるまでの秒数 */
  flashAt(f: Flash, t: number) { const q = wrap(t / f.period + f.phase, 1) * 2; return { side: q < 1 ? -1 : 1, left: (1 - q % 1) * f.period / 2 }; }

  /** 時刻 t の電車。since: 警報が鳴り始めてからの秒数, cars: 各車両の中心の横位置, ring: 警報が鳴っているか, block: 道をふさいでいるか */
  trainAt(r: Rail, t: number) {
    const since = wrap(t / r.period + r.phase, 1) * r.period, head = -TUNNEL_D + (since - TRAIN_WARN) * TRAIN_V;
    const x = Array.from({ length: CARS }, (_, i) => head - i * CAR_GAP), tail = head - (CARS - 1) * CAR_GAP;
    return { since, cars: x.map((v) => v * r.dir), ring: tail < WALL_D + 6, block: head > -WALL_D - 5 && tail < WALL_D + 5 };
  }

  droneD(m: Drone, t: number) { return Math.sin((t / m.period + m.phase) * Math.PI * 2) * 8.5; }

  /** 時刻 t の彗星。back を渡すと、そのぶん後ろのしっぽの位置 */
  cometAt(c: Comet, t: number, back = 0) { const u = t - back / COMET_V; return { s: this.wrapS(c.s + COMET_V * u), d: Math.sin(u * 0.55 + c.phase * Math.PI * 2) * 5 }; }

  /** 時刻 t の路面電車の中心 */
  tramAt(c: Tram, t: number) { return this.wrapS(c.s + TRAM_V * t); }

  /** レールの s での横位置。並んだ位置をなめらかにつなぐ */
  slideD(z: Slide, s: number) {
    const u = Math.max(0, Math.min(0.9999, (s - z.s0) / (z.s1 - z.s0))) * (z.ds.length - 1), i = Math.floor(u), f = u - i;
    return z.ds[i] + (z.ds[i + 1] - z.ds[i]) * f * f * (3 - 2 * f);
  }

  /** 時刻 t のシャボン玉の横位置 */
  bubbleD(b: Spot, t: number) { return b.d + Math.sin(t * 0.9 + b.s) * 1.8; }

  mirrorD(m: Rock, t: number) { return Math.sin((t / m.period + m.phase) * Math.PI * 2) * 6.5; }

  lavaR(l: Lava, t: number) { return l.r * (0.68 + 0.32 * Math.sin((t / l.period + l.phase) * Math.PI * 2)); }

  /** 次の落雷までの秒数 */
  boltIn(b: Bolt, t: number) { return (1 - wrap(t / b.period + b.phase, 1)) * b.period; }

  rampHeight(s: number, d: number) {
    for (const r of this.ramps) if (this.inZone(r, s, d)) return r.h * (s - r.s0) / (r.s1 - r.s0);
    return 0;
  }
}

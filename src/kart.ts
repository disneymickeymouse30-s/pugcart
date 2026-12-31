import type { Racer } from './racers';
import { BUBBLE_H, RAIL_H, FLOAT_H, MOCHI_GAP, MOCHI_R, ROAD_HALF, WALL_D, type Projection, type Track } from './track';

export interface Controls { throttle: number; brake: number; steer: number; drift: boolean; item: boolean }
export const noControls = (): Controls => ({ throttle: 0, brake: 0, steer: 0, drift: false, item: false });

export type ItemId = 'bone' | 'mud' | 'ball' | 'blanket' | 'howl' | 'nori';

/** 味付けのりの効果が続く秒数（大好物の犬は racers.ts で長くする） */
export const NORI_TIME = 5;
export type KartEvent = 'hop' | 'driftBoost' | 'pad' | 'wall' | 'jump' | 'trick' | 'land' | 'puddle' | 'vent' | 'ice' | 'wind' | 'belt' | 'whirl' | 'mochi' | 'glide' | 'updraft' | 'swoop' | 'float' | 'grind' | 'pop';

/** ドリフトの溜め段階に必要なチャージ量 */
export const TIERS = [0.8, 1.8, 3.0];
const TIER_BOOST = [0.65, 1.15, 1.8];
const GRAVITY = 25;
/** 滑空：飛び立つ勢い、ゆっくり下りる速さ、急降下の速さ、上がれる高さの限り */
const GLIDE_VY = 13, SINK = 2.4, DIVE = 15, CEILING = 21;

export class Kart {
  x = 0; y = 0; z = 0; vy = 0; h = 0; speed = 0;
  kx = 0; kz = 0;
  grounded = true; launched = false; tricked = false;
  drift = 0; charge = 0; slip = 0; steer = 0;
  wet = false; icy = false;
  /** いま受けている横風（正なら右へ） */
  wind = 0;
  /** いま乗っている動く床の速さ */
  belt = 0;
  /** うず潮の中か、集めたほたるの数 */
  whirl = false; lights = 0;
  /** 続けて踏んだおもちの数。羊にぶつかった直後の猶予 */
  mochi = 0; fluff = 0;
  /** しっぽに火がついている残り秒数 */
  burn = 0;
  /** グライダーで飛んでいるか、急降下しているか、上昇気流の中か */
  glide = false; diving = false; lifted = false;
  /** 無重力で浮いているか、彗星のしっぽに乗っているか */
  float = false; tail = false;
  /** レールの上を滑っているか、次に乗れるまでの秒数。電車の追い風を受けた秒数。切符を持っているか、改札の猶予 */
  rail = false; railOff = 0; draft = 0; ticket = false; gated = 0;
  /** シャボン玉の残り秒数。集めたおにぎりの具（種類ごとに1ビット） */
  bubble = 0; food = 0;
  boost = 0; spin = 0; slow = 0; nori = 0; shield = 0; immune = 0;
  dist = 0; proj!: Projection;
  item: ItemId | null = null; roulette = 0;
  finish = 0; place = 0; bestLap = 0; lapStart = 0; lapsDone = 0;
  /** CPU の強さなどによる最高速の補正 */
  pace = 1;
  private prevDrift = false; private wallCool = 0; private slope = 0;

  constructor(readonly racer: Racer, readonly index: number) {}

  get maxSpeed() { return 28.6 + this.racer.speed * 0.75; }
  get tier() { return TIERS.filter((t) => this.charge >= t).length; }
  get offroad() { return Math.abs(this.proj.d) > ROAD_HALF; }

  place3(track: Track, s: number, d: number) {
    const p = track.at(s, d);
    Object.assign(this, { x: p.x, y: p.y, z: p.z, h: p.h });
    this.proj = track.project(p.x, p.z);
  }

  hit(time: number): boolean {
    if (this.immune > 0 || this.spin > 0) return false;
    // シャボン玉が身代わりになる
    if (this.bubble > 0) { this.bubble = 0; this.immune = 0.8; return false; }
    if (this.shield > 0) { this.shield = 0; this.immune = 1; return false; }
    this.spin = time; this.drift = 0; this.charge = 0; this.boost = 0; this.immune = time + 1.6; this.glide = this.diving = false;
    return true;
  }

  update(dt: number, c: Controls, track: Track, emit: (e: KartEvent) => void) {
    const bubbled = this.bubble > 0;
    for (const k of ['bubble', 'boost', 'spin', 'slow', 'nori', 'shield', 'immune', 'wallCool', 'fluff', 'burn', 'railOff', 'gated'] as const) this[k] = Math.max(0, this[k] - dt);
    const r = this.racer, spinning = this.spin > 0, g = track.gravity;
    const steer = spinning ? 0 : c.steer;
    this.steer += (steer - this.steer) * Math.min(1, dt * 10);

    let max = this.maxSpeed * this.pace;
    if (this.slow > 0) max *= 0.6;
    if (this.nori > 0) max *= 1.13;
    // しっぽに火：速いが、右へ左へふらつく
    if (this.burn > 0) { max *= 1.2; this.speed += Math.max(0, max - this.speed) * 2.5 * dt; this.h += Math.sin(this.burn * 9) * 1.9 * dt; }
    if (this.glide) max *= 1.1;
    if (this.bubble > 0) max *= 1.12;
    if (this.boost > 0 || this.rail) max *= 1.34;
    else if (this.offroad && this.grounded) max *= 0.55;
    if (this.wet && this.boost <= 0) max *= 0.7;

    if (spinning) this.speed *= Math.exp(-2.6 * dt);
    else if (c.brake > 0) this.speed = Math.max(-8, this.speed - (this.speed > 0 ? 38 : 14) * dt);
    else if (this.boost > 0 || this.rail) this.speed += Math.max(0, max - this.speed) * 5 * dt;
    else if (c.throttle > 0) {
      if (this.speed < max) this.speed += (9 + r.accel * 2.2) * (this.nori > 0 ? 1.6 : 1) * (1.12 - Math.max(0, this.speed) / max) * dt;
    } else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 9 * dt);
    if (this.speed > max) this.speed = Math.max(max, this.speed - 26 * dt);

    // ドリフト
    const pressed = c.drift && !this.prevDrift;
    this.prevDrift = c.drift;
    if (pressed && !spinning) {
      if (this.glide) this.diving = true;
      else if (this.bubble > 0) { this.bubble = 0; this.vy = -8; this.launched = this.tricked = true; }
      else if (this.rail) { this.vy = 7.5; this.grounded = this.rail = this.tricked = false; this.launched = true; this.railOff = 0.9; emit('hop'); }
      else if (this.grounded) { this.vy = 3.6 * g + Math.min(2.5, Math.max(0, this.slope)); this.grounded = false; emit('hop'); }
      else if (this.launched && !this.tricked) { this.tricked = true; emit('trick'); }
    }
    if (!c.drift) this.diving = false;
    if (c.drift && !this.drift && this.grounded && !this.rail && Math.abs(c.steer) > 0.25 && this.speed > 13 && !spinning) {
      this.drift = Math.sign(c.steer); this.charge = 0;
    }
    if (this.drift) {
      if (!c.drift || this.speed < 9 || c.brake > 0) {
        const t = this.tier;
        if (t > 0 && !c.drift) { this.boost = Math.max(this.boost, TIER_BOOST[t - 1]); emit('driftBoost'); }
        this.drift = 0; this.charge = 0;
      } else if (this.grounded) this.charge += dt * (0.95 + 0.3 * this.steer * this.drift) * (this.icy ? 1.7 : 1);
    }

    // 旋回（右に切る＝向きの角度が減る）
    const grip = (1.08 + r.handling * 0.07) * (this.wet ? 0.72 : this.icy ? (this.drift ? 0.9 : 0.62) : 1);
    const turn = this.drift ? this.drift * 0.7 + this.steer * 0.6 : this.steer;
    const sf = Math.max(-1, Math.min(1, this.speed / 9));
    this.h -= turn * grip * sf * (this.grounded ? 1 : this.glide || this.float || this.bubble > 0 || g < 1 ? 0.8 : 0.5) * dt;
    this.slip += (this.drift * 0.2 - this.slip) * Math.min(1, dt * 6);

    // 移動
    const mh = this.h + this.slip;
    this.x += (Math.sin(mh) * this.speed + this.kx) * dt;
    this.z += (Math.cos(mh) * this.speed + this.kz) * dt;
    // 横風。宙に浮いていると強く流される
    const gust = (this.rail ? 0 : this.wind) * (this.grounded ? 1 : this.glide ? 1.2 : 1.7) * dt;
    this.x -= this.proj.tz * gust; this.z += this.proj.tx * gust;
    if (this.belt) { this.x += this.proj.tx * this.belt * dt; this.z += this.proj.tz * this.belt * dt; }
    let whirl = false;
    if (this.grounded) for (const w of track.whirls) {
      const dx = w.x - this.x, dz = w.z - this.z, q = Math.hypot(dx, dz) || 0.01;
      if (q > w.r) continue;
      whirl = true; const pull = Math.min(q / dt, 5.5), swirl = 3.5 * (1 - q / w.r);
      this.x += (dx * pull - dz * swirl) / q * dt; this.z += (dz * pull + dx * swirl) / q * dt;
      if (this.boost <= 0) this.speed *= Math.exp(-(1.1 - q / w.r) * 1.5 * dt);
    }
    if (whirl && !this.whirl) emit('whirl');
    this.whirl = whirl;
    const decay = Math.exp(-5 * dt); this.kx *= decay; this.kz *= decay;

    const oldS = this.proj.s;
    let p = track.project(this.x, this.z, this.proj.i);

    // 壁
    if (Math.abs(p.d) > WALL_D) {
      const side = Math.sign(p.d), nx = -p.tz * side, nz = p.tx * side;
      const over = Math.abs(p.d) - WALL_D;
      this.x -= nx * over; this.z -= nz * over;
      const into = (Math.sin(mh) * nx + Math.cos(mh) * nz) * Math.sign(this.speed || 1);
      if (into > 0) {
        if (this.wallCool <= 0 && !this.glide) {
          this.speed *= 1 - Math.min(0.65, into * 0.8);
          this.kx = -nx * (3 + into * 9); this.kz = -nz * (3 + into * 9);
          this.wallCool = 0.35;
          if (into > 0.45) { this.drift = 0; this.charge = 0; }
          emit('wall');
        }
        // 進行方向へゆるやかに向きを戻す
        const along = Math.sin(this.h) * p.tx + Math.cos(this.h) * p.tz >= 0 ? 1 : -1;
        const want = Math.atan2(p.tx * along, p.tz * along);
        this.h += angleDiff(want, this.h) * Math.min(1, dt * 5);
      }
      p = track.project(this.x, this.z, p.i);
    }
    // レール：近くを通ると飛び乗り、曲がりに合わせて自動で進む
    const slide = !this.glide && !spinning && this.railOff <= 0 && this.speed > 9 && this.y - p.y < 1.1
      ? track.slides.find((z) => p.s > z.s0 && p.s < z.s1 && Math.abs(p.d - track.slideD(z, p.s)) < (this.rail ? 2 : 1.25)) : undefined;
    if (slide) {
      const a = track.at(p.s, track.slideD(slide, p.s)), b = track.at(p.s + 1.5, track.slideD(slide, p.s + 1.5)), q = Math.min(1, dt * 16);
      this.x += (a.x - this.x) * q; this.z += (a.z - this.z) * q; this.h += angleDiff(Math.atan2(b.x - a.x, b.z - a.z), this.h) * Math.min(1, dt * 20);
      this.slip = 0; this.drift = 0; this.charge = 0; p = track.project(this.x, this.z, p.i);
      if (!this.rail) emit('grind');
    } else if (this.rail) this.boost = Math.max(this.boost, 0.7);
    this.rail = !!slide;
    this.proj = p;
    let ds = p.s - oldS;
    if (ds > track.length / 2) ds -= track.length; else if (ds < -track.length / 2) ds += track.length;
    this.dist += ds;

    // 上下動
    const ground = p.y + track.rampHeight(p.s, p.d) + (slide ? RAIL_H : 0);
    const float = !this.glide && track.floats.some((z) => track.inZone(z, p.s, p.d));
    if (float && !this.float) { this.grounded = false; this.launched = true; this.tricked = false; this.drift = 0; this.charge = 0; emit('float'); }
    this.float = float;
    // 滑空台の先端を越えたら、グライダーを広げる
    if (!this.glide && ds > 0 && this.y - p.y > 1.5 && track.glides.some((q) => track.wrapS(p.s - q.s) < ds)) {
      if (this.tier > 0) this.boost = Math.max(this.boost, TIER_BOOST[this.tier - 1]);
      this.glide = this.launched = true; this.grounded = this.diving = this.tricked = false; this.drift = 0; this.charge = 0;
      this.vy = GLIDE_VY; emit('glide');
    }
    if (this.grounded) {
      if (ground < this.y - 0.45) {
        this.grounded = false; this.launched = true; this.tricked = false;
        this.vy = Math.max(2, this.slope); emit('jump');
      } else { this.slope = (ground - this.y) / Math.max(dt, 1e-3); this.y = ground; }
    }
    if (!this.grounded) {
      if (this.glide) this.soar(dt, track, p, emit);
      else if (this.bubble > 0) this.vy += ((ground + BUBBLE_H - this.y) * 3 - this.vy) * Math.min(1, dt * 5);
      else if (float) this.vy += ((ground + FLOAT_H - this.y) * 2.6 - this.vy) * Math.min(1, dt * 5);
      else this.vy -= GRAVITY * g * dt;
      this.y += this.vy * dt;
      if (this.y <= ground && this.vy <= 0) {
        this.y = ground; this.vy = 0; this.grounded = true; this.slope = 0;
        if (this.launched) {
          // 急降下で着地すると、その勢いで加速する
          if (this.glide && this.diving) { this.boost = Math.max(this.boost, 0.95); emit('swoop'); }
          if (this.tricked) this.boost = Math.max(this.boost, 0.85);
          emit('land');
        }
        this.launched = this.tricked = this.glide = this.diving = this.lifted = false;
      }
    }

    if (bubbled && this.bubble <= 0) emit('pop');
    const wet = this.grounded && track.puddles.some((z) => track.inZone(z, p.s, p.d));
    if (wet && !this.wet) emit('puddle');
    this.wet = wet;
    const icy = this.grounded && track.ice.some((z) => track.inZone(z, p.s, p.d));
    if (icy && !this.icy) emit('ice');
    this.icy = icy;
    const belt = this.grounded ? track.belts.find((z) => track.inZone(z, p.s, p.d))?.speed ?? 0 : 0;
    if (belt && !this.belt) emit('belt');
    this.belt = belt;
    const wind = track.winds.find((z) => track.inZone(z, p.s, p.d))?.force ?? 0;
    if (wind && !this.wind) emit('wind');
    this.wind = wind;
    if (this.grounded && !spinning && track.vents.some((z) => track.inZone(z, p.s, p.d))) {
      this.vy = 9.5 + Math.min(2.5, Math.max(0, this.slope)); this.grounded = false; this.launched = true; this.tricked = false; emit('vent');
    }

    if (this.grounded) {
      if (!spinning && track.mochis.some((m) => Math.hypot(m.x - this.x, m.z - this.z) < MOCHI_R)) {
        if (++this.mochi > 1) this.boost = Math.max(this.boost, 0.75);
        // 速さに合わせて、次のおもちに届く高さで跳ねる
        const fast = Math.max(this.speed, this.boost > 0 ? max * (this.mochi > 1 ? 1.2 : 1) : 0);
        this.vy = Math.max(6, Math.min(10.5, GRAVITY * MOCHI_GAP / 2 / Math.max(1, fast)));
        this.grounded = false; this.launched = true; this.tricked = false; emit('mochi');
      } else this.mochi = 0;
    }
    if (this.grounded && !spinning && this.boost < 0.6 && track.pads.some((z) => track.inZone(z, p.s, p.d))) {
      this.boost = 1.1; emit('pad');
    }
  }

  /** 滑空中の上下の動き */
  private soar(dt: number, track: Track, p: Projection, emit: (e: KartEvent) => void) {
    const zone = track.glides.some((q) => track.wrapS(p.s - q.s) < q.end - q.s), high = this.y - p.y;
    const want = this.diving ? -DIVE : zone ? -SINK : -8;
    if (this.vy > want) this.vy = Math.max(want, this.vy - (this.diving ? 46 : GRAVITY * 0.8) * dt);
    else this.vy += (want - this.vy) * Math.min(1, dt * 4);
    const up = !this.diving && track.thermals.some((q) => track.inZone(q, p.s, p.d));
    if (up) this.vy += (9 - this.vy) * Math.min(1, dt * 9);
    if (up && !this.lifted) emit('updraft');
    this.lifted = up;
    if (high > CEILING) this.vy = Math.min(this.vy, 0);
  }
}

export function angleDiff(a: number, b: number) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

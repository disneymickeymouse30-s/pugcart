import { angleDiff, Kart, noControls, NORI_TIME, type Controls, type ItemId, type KartEvent } from './kart';
import { RACERS } from './racers';
import { BUBBLE_R, BUBBLE_T, FOOD_R, REPAPER, DRAFT, POSTS, TICKET_R, TRAM_L, TRAM_V, TRAM_W, CAR_GAP, BOLT_R, BOLT_WARN, SPIT, SWING, TAIL, TAIL_W, DRONE_R, MIRROR_W, RING_R, WARP, FLASH_D, FLASH_W, DOOR_H, DOOR_W, ROCK_R, WALL_D, type Track } from './track';

export const LAPS = 3;
export const HOWL_RADIUS = 30;
/** 加速に必要なほたるの数 */
export const LIGHTS = 5;

export type RaceEvent =
  | { type: KartEvent | 'bag' | 'gotItem' | 'hit' | 'blocked' | 'lap' | 'finish' | 'bump' | ItemId; kart: Kart }
  | { type: 'count'; n: number }
  | { type: 'light' | 'shine' | 'sheep' | 'flash' | 'warp' | 'burn' | 'ring' | 'comet' | 'swing' | 'swallow' | 'draft' | 'tram' | 'ticket' | 'pass' | 'stopped' | 'bubble' | 'rip' | 'food' | 'onigiri'; kart: Kart }
  | { type: 'bounce' | 'splat' | 'thunder' | 'alarm'; x: number; y: number; z: number };

export interface Shot {
  id: number; kind: 'mud' | 'ball'; owner: Kart;
  x: number; y: number; z: number; vx: number; vz: number; vy: number; life: number; age: number; hint: number;
}
export interface Bag { s: number; d: number; x: number; y: number; z: number; off: number }

interface Brain { lane: number; laneT: number; itemT: number; skill: number }

/** 描画や音に依存しないレースの進行 */
export class Race {
  karts: Kart[]; shots: Shot[] = []; bags: Bag[] = [];
  /** ほたる。off は戻ってくるまでの秒数 */
  orbs: { x: number; y: number; z: number; off: number }[];
  /** 切符。off は戻ってくるまでの秒数 */
  tickets: { x: number; y: number; z: number; off: number }[];
  /** シャボン玉と具が戻ってくるまで、障子が張り替わるまでの秒数 */
  bubbles: number[]; foods: number[]; panes: number[][];
  /** 難易度によるCPUの速さの補正 */
  levelPace = 0;
  time = 0; countdown = 3.6; order: Kart[];
  private brains: Brain[]; private lastCount = 4; private shotId = 0; private throttleHeld = 0;

  /** player < 0 なら全員CPU（タイトル画面のデモ用） */
  constructor(readonly track: Track, readonly player: number, readonly emit: (e: RaceEvent) => void, readonly rand = Math.random, skills?: number[]) {
    this.orbs = track.orbs.map(({ x, y, z }) => ({ x, y, z, off: 0 }));
    this.tickets = track.tickets.map(({ x, y, z }) => ({ x, y, z, off: 0 }));
    this.bubbles = track.bubbles.map(() => 0); this.foods = track.foods.map(() => 0); this.panes = track.screens.map(() => [0, 0, 0, 0]);
    this.karts = RACERS.map((r, i) => new Kart(r, i));
    // プレイヤーは最後尾寄りからスタート
    const grid = this.karts.filter((k) => k.index !== player).sort(() => rand() - 0.5);
    if (player >= 0) grid.splice(5, 0, this.karts[player]);
    grid.forEach((k, i) => {
      const back = 7 + Math.floor(i / 2) * 6 + (i % 2) * 3;
      k.place3(track, -back, i % 2 ? 3.2 : -3.2);
      k.dist = -back;
    });
    this.order = grid;
    this.brains = this.karts.map((k) => ({ lane: (rand() - 0.5) * 9, laneT: rand() * 3, itemT: 1.5, skill: skills?.[k.index] ?? 0.93 + rand() * 0.055 }));
    for (const row of track.bagRows) for (const d of row.ds) {
      const p = track.at(row.s, d); this.bags.push({ s: row.s, d, x: p.x, y: p.y, z: p.z, off: 0 });
    }
  }

  get running() { return this.countdown <= 0; }

  update(dt: number, input: Controls) {
    if (this.countdown > 0) {
      this.countdown -= dt;
      const n = Math.max(0, Math.ceil(this.countdown));
      if (n < this.lastCount && n <= 3) { this.lastCount = n; this.emit({ type: 'count', n }); }
      this.throttleHeld = input.throttle > 0 ? this.throttleHeld + dt : 0;
      if (this.countdown > 0) return;
      // 「1」の表示中に踏み始めるとロケットダッシュ
      if (this.player >= 0 && this.throttleHeld > 0.05 && this.throttleHeld < 1) {
        this.karts[this.player].boost = 1; this.emit({ type: 'driftBoost', kart: this.karts[this.player] });
      }
    }
    this.time += dt;
    for (const k of this.karts) {
      const human = k.index === this.player && !k.finish;
      const c = human ? input : this.think(k, dt);
      if (k.roulette > 0) {
        k.roulette -= dt;
        if (k.roulette <= 0) { k.item = this.pickItem(k); this.emit({ type: 'gotItem', kart: k }); }
      }
      k.update(dt, c, this.track, (type) => this.emit({ type, kart: k }));
      if (c.item && k.item && k.spin <= 0) this.useItem(k);
      this.checkLap(k);
    }
    this.collide(); this.updateBags(dt); this.updateShots(dt); this.hitRocks(); this.hitDoors(); this.strike(dt); this.updateOrbs(dt); this.hitSheep(); this.hitFlashes(); this.hitTrains(dt); this.hitMirrors(); this.hitLavas(); this.hitSky(); this.rideComets(); this.hitHoles(dt); this.hitTrams(dt); this.hitWickets(dt); this.hitHome(dt);
    this.order = [...this.karts].sort((a, b) =>
      a.finish && b.finish ? a.finish - b.finish : a.finish ? -1 : b.finish ? 1 : b.dist - a.dist);
    this.order.forEach((k, i) => (k.place = i + 1));
  }

  /** 残りの犬がゴールするまで一気に進める（着順とタイムを確定させる） */
  settle() {
    for (let i = 0; i < 60 * 150 && this.karts.some((k) => !k.finish); i++) this.update(1 / 60, noControls());
  }

  private checkLap(k: Kart) {
    if (k.finish || k.dist < (k.lapsDone + 1) * this.track.length) return;
    k.lapsDone++;
    const lap = this.time - k.lapStart; k.lapStart = this.time;
    k.bestLap = k.bestLap ? Math.min(k.bestLap, lap) : lap;
    if (k.lapsDone >= LAPS) { k.finish = this.time; k.item = null; k.roulette = 0; this.emit({ type: 'finish', kart: k }); }
    else this.emit({ type: 'lap', kart: k });
  }

  private pickItem(k: Kart): ItemId {
    const back = (k.place - 1) / (this.karts.length - 1);
    const w: [ItemId, number][] = [
      ['blanket', 3 - back * 2], ['mud', 3], ['ball', 2.4], ['nori', 1.6 + back], ['bone', 0.8 + back * 4.5], ['howl', back * 2.2],
    ];
    let r = this.rand() * w.reduce((a, b) => a + b[1], 0);
    for (const [id, v] of w) if ((r -= v) <= 0) return id;
    return 'mud';
  }

  private useItem(k: Kart) {
    const id = k.item!; k.item = null;
    this.emit({ type: id, kart: k });
    if (id === 'bone') k.boost = Math.max(k.boost, 1.7);
    else if (id === 'blanket') k.shield = 9;
    else if (id === 'nori') k.nori = k.racer.noriTime ?? NORI_TIME;
    else if (id === 'howl') {
      for (const o of this.karts) if (o !== k && Math.hypot(o.x - k.x, o.z - k.z) < HOWL_RADIUS) {
        if (o.shield > 0) { o.shield = 0; this.emit({ type: 'blocked', kart: o }); }
        else { o.slow = 2.4; o.boost = 0; }
      }
    } else {
      const v = id === 'mud' ? 46 : 40, sx = Math.sin(k.h), sz = Math.cos(k.h);
      this.shots.push({
        id: ++this.shotId, kind: id, owner: k, x: k.x + sx * 2.6, z: k.z + sz * 2.6, y: k.y + 1.1,
        vx: sx * v, vz: sz * v, vy: id === 'mud' ? 5 : 3, life: id === 'mud' ? 2.2 : 7, age: 0, hint: k.proj.i,
      });
    }
  }

  private collide() {
    for (let i = 0; i < this.karts.length; i++) for (let j = i + 1; j < this.karts.length; j++) {
      const a = this.karts[i], b = this.karts[j];
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01;
      if (d > 2.3 || Math.abs(a.y - b.y) > 1.6) continue;
      const wa = 1 + a.racer.weight * 0.35, wb = 1 + b.racer.weight * 0.35, sum = wa + wb;
      const nx = dx / d, nz = dz / d, over = 2.3 - d;
      a.x -= nx * over * wb / sum; a.z -= nz * over * wb / sum;
      b.x += nx * over * wa / sum; b.z += nz * over * wa / sum;
      const push = 6;
      a.kx = -nx * push * 2 * wb / sum; a.kz = -nz * push * 2 * wb / sum;
      b.kx = nx * push * 2 * wa / sum; b.kz = nz * push * 2 * wa / sum;
      this.emit({ type: 'bump', kart: a.index === this.player ? a : b });
    }
  }

  private hitRocks() {
    for (const r of this.track.rocks) {
      const p = this.track.at(r.s, this.track.rockD(r, this.time));
      for (const k of this.karts) {
        if (Math.hypot(k.x - p.x, k.z - p.z) > ROCK_R + 1 || k.y - p.y > ROCK_R * 1.6) continue;
        const shielded = k.shield > 0;
        if (k.hit(1.15)) { k.speed *= 0.5; this.emit({ type: 'hit', kart: k }); }
        else if (shielded) this.emit({ type: 'blocked', kart: k });
      }
    }
  }

  private strike(dt: number) {
    for (const b of this.track.bolts) {
      // この1コマの間に落ちたか
      if (this.track.boltIn(b, this.time) <= this.track.boltIn(b, this.time - dt)) continue;
      this.emit({ type: 'thunder', x: b.x, y: b.y, z: b.z });
      for (const k of this.karts) {
        if (Math.hypot(k.x - b.x, k.z - b.z) > BOLT_R) continue;
        const shielded = k.shield > 0;
        if (k.hit(1.15)) this.emit({ type: 'hit', kart: k });
        else if (shielded) this.emit({ type: 'blocked', kart: k });
      }
    }
  }

  private hitTrains(dt: number) {
    const T = this.track;
    for (const r of T.rails) {
      const q = T.trainAt(r, this.time);
      if (q.ring && Math.floor(q.since / 0.42) !== Math.floor((q.since - dt) / 0.42)) { const p = T.at(r.s); this.emit({ type: 'alarm', x: p.x, y: p.y, z: p.z }); }
      if (!q.block) continue;
      for (const k of this.karts) {
        const off = T.wrapS(k.proj.s - r.s + 10) - 10;
        if (Math.abs(off) > 2.9 || k.y - k.proj.y > 4 || !q.cars.some((d) => Math.abs(d - k.proj.d) < CAR_GAP / 2 + 0.9)) continue;
        const shielded = k.shield > 0;
        if (k.hit(1.15)) { const s = off > 0 ? 1 : -1; k.speed = 0; k.kx = k.proj.tx * s * 16; k.kz = k.proj.tz * s * 16; this.emit({ type: 'hit', kart: k }); }
        else if (shielded) this.emit({ type: 'blocked', kart: k });
      }
    }
  }

  /** 空の輪とドローン */
  private hitSky() {
    const T = this.track;
    for (const k of this.karts) {
      if (!k.glide) continue;
      for (const r of T.rings) {
        const off = T.wrapS(k.proj.s - r.s + 20) - 20;
        if (Math.abs(off) > 1.2 || k.fluff > 0 || Math.hypot(k.proj.d - r.d, k.y + 1 - r.y) > RING_R + 0.5) continue;
        k.boost = Math.max(k.boost, 1.1); k.vy = Math.max(k.vy, k.diving ? k.vy : 5.5); k.fluff = 0.3; this.emit({ type: 'ring', kart: k });
      }
      for (const q of T.drones) {
        const off = T.wrapS(k.proj.s - q.s + 20) - 20;
        if (Math.abs(off) > 1.8 || Math.abs(k.y + 1 - k.proj.y - q.h) > 2.4 || Math.abs(k.proj.d - T.droneD(q, this.time)) > DRONE_R) continue;
        const shielded = k.shield > 0;
        if (k.hit(1.15)) { k.speed *= 0.6; this.emit({ type: 'hit', kart: k }); }
        else if (shielded) this.emit({ type: 'blocked', kart: k });
      }
    }
  }

  /** 彗星のしっぽに乗っている間は加速が続く。彗星はカートより速い */
  private rideComets() {
    const T = this.track;
    if (T.comets.length) for (const k of this.karts) {
      const on = k.spin <= 0 && k.y - k.proj.y < 5 && T.comets.some((c) => { const back = T.wrapS(T.cometAt(c, this.time).s - k.proj.s); return back < TAIL && Math.abs(T.cometAt(c, this.time, back).d - k.proj.d) < TAIL_W; });
      if (on) { k.boost = Math.max(k.boost, 0.45); if (!k.tail && k.fluff <= 0) { k.fluff = 1.5; this.emit({ type: 'comet', kart: k }); } }
      k.tail = on;
    }
  }

  /** ブラックホール：ふちをかすめるとスイングバイ、中心に入ると後ろへ放り出される */
  private hitHoles(dt: number) {
    const T = this.track;
    for (const h of T.holes) for (const k of this.karts) {
      const dx = h.x - k.x, dz = h.z - k.z, q = Math.hypot(dx, dz) || 0.01;
      if (q > h.r + SWING + 2 || k.y - k.proj.y > 4 || k.spin > 0) continue;
      if (k.boost <= 0) { const pull = 3.2 * dt / q; k.x += dx * pull; k.z += dz * pull; }
      if (q < h.r && k.immune <= 0) {
        k.immune = 2.2;
        if (k.shield > 0) { k.shield = 0; this.emit({ type: 'blocked', kart: k }); continue; }
        this.emit({ type: 'swallow', kart: k });
        const a = T.at(k.proj.s), p = T.at(k.proj.s - SPIT, k.proj.d * 0.5);
        k.x = p.x; k.z = p.z; k.y = p.y + 3; k.h += p.h - a.h; k.dist -= SPIT; k.proj = T.project(p.x, p.z);
        k.vy = 5; k.grounded = false; k.launched = true; k.tricked = false; k.speed = Math.min(k.speed, 12); k.boost = 0; k.drift = 0; k.charge = 0;
      } else if (q >= h.r && q < h.r + SWING && k.fluff <= 0 && k.immune <= 0 && k.speed > 15) { k.fluff = 1; k.boost = Math.max(k.boost, 1.15); this.emit({ type: 'swing', kart: k }); }
    }
  }

  /** 路面電車：真うしろは追い風。ぶつかると押しもどされ、横からは押しのけられる */
  private hitTrams(dt: number) {
    const T = this.track, half = T.length / 2;
    if (T.trams.length) for (const k of this.karts) {
      let wind = false;
      for (const c of T.trams) {
        const off = T.wrapS(k.proj.s - T.tramAt(c, this.time) + half) - half, dd = k.proj.d - c.d, up = k.y - k.proj.y, len = TRAM_L + 1.2;
        if (off < -len && off > -TRAM_L - DRAFT && Math.abs(dd) < 2.2 && up < 3 && k.spin <= 0) wind = true;
        if (Math.abs(off) > len || Math.abs(dd) > TRAM_W || up > 3.6) continue;
        const rear = off < -TRAM_L + 1.6, front = off > TRAM_L - 1.6;
        if ((rear || front) && Math.abs(dd) < TRAM_W - 0.5) {
          const m = rear ? -len - off : len - off; k.x += k.proj.tx * m; k.z += k.proj.tz * m; k.dist += m;
          if (rear) { k.speed = Math.min(k.speed, TRAM_V * 0.5); k.boost = 0; k.drift = 0; k.charge = 0; k.draft = -1; const s = dd > 0 ? 1 : c.d < 0 ? 1 : -1; k.kx -= k.proj.tz * s * 4; k.kz += k.proj.tx * s * 4; }
          else k.speed = Math.max(k.speed, TRAM_V + 4);
          if (k.fluff <= 0) { k.fluff = 1.2; this.emit({ type: 'tram', kart: k }); }
        } else { const s = dd > 0 ? 1 : -1, m = s * TRAM_W - dd; k.x -= k.proj.tz * m; k.z += k.proj.tx * m; k.kx = -k.proj.tz * s * 3; k.kz = k.proj.tx * s * 3; }
        k.proj = T.project(k.x, k.z, k.proj.i);
      }
      k.draft = wind ? k.draft + dt : Math.min(0, k.draft + dt);
      if (k.draft > 0.35) { k.draft = -1.4; k.boost = Math.max(k.boost, 1.3); this.emit({ type: 'draft', kart: k }); }
    }
  }

  /** 柱にかからないよう、通り道のまんなかへ寄せる */
  private offPosts(k: Kart, dt: number) {
    const post = POSTS.find((d) => Math.abs(k.proj.d - d) < 1.5);
    if (post !== undefined) { const m = (k.proj.d < post ? -1 : 1) * 9 * dt; k.x -= k.proj.tz * m; k.z += k.proj.tx * m; }
  }

  /** おうちの仕掛け：シャボン玉、障子、おにぎりの具 */
  private hitHome(dt: number) {
    const T = this.track;
    T.bubbles.forEach((b, i) => {
      if ((this.bubbles[i] = Math.max(0, this.bubbles[i] - dt)) > 0) return;
      const p = T.at(b.s, T.bubbleD(b, this.time)), k = this.karts.find((q) => q.bubble <= 0 && q.spin <= 0 && !q.glide && q.y - q.proj.y < 5 && Math.hypot(q.x - p.x, q.z - p.z) < BUBBLE_R);
      if (!k) return;
      this.bubbles[i] = 2.6; k.bubble = BUBBLE_T; k.vy = Math.max(k.vy, 5); k.grounded = k.tricked = false; k.launched = true; k.drift = 0; k.charge = 0; k.burn = 0; k.speed = Math.max(k.speed, 24);
      this.emit({ type: 'bubble', kart: k });
    });
    T.screens.forEach((s, i) => {
      const row = this.panes[i]; row.forEach((v, j) => { row[j] = Math.max(0, v - dt); });
      for (const k of this.karts) {
        const off = T.wrapS(k.proj.s - s + 10) - 10; if (Math.abs(off) > 9 || k.y - k.proj.y > 5) continue;
        this.offPosts(k, dt);
        const j = POSTS.filter((d) => k.proj.d > d).length; if (off < 0 || off > 2 || k.gated > 0) continue;
        k.gated = 0.6; if (row[j] > 0) continue;
        row[j] = REPAPER; k.boost = Math.max(k.boost, 1.15); this.emit({ type: 'rip', kart: k });
      }
    });
    T.foods.forEach((q, i) => {
      if ((this.foods[i] = Math.max(0, this.foods[i] - dt)) > 0) return;
      const k = this.karts.find((o) => !o.finish && !(o.food & (1 << q.kind)) && Math.hypot(o.x - q.x, o.z - q.z) < FOOD_R && o.y < q.y + 3); if (!k) return;
      this.foods[i] = 1.2; k.food |= 1 << q.kind;
      if (k.food < 7) { this.emit({ type: 'food', kart: k }); return; }
      k.food = 0; k.boost = Math.max(k.boost, 1.6); k.nori = Math.max(k.nori, (k.racer.noriTime ?? NORI_TIME) * 0.5); this.emit({ type: 'onigiri', kart: k });
    });
  }

  /** 切符と自動改札 */
  private hitWickets(dt: number) {
    const T = this.track;
    for (const o of this.tickets) {
      if (o.off > 0) { o.off -= dt; continue; }
      const k = this.karts.find((q) => !q.ticket && !q.finish && Math.hypot(q.x - o.x, q.z - o.z) < TICKET_R && q.y < o.y + 3);
      if (k) { o.off = 1.4; k.ticket = true; this.emit({ type: 'ticket', kart: k }); }
    }
    for (const s of T.wickets) for (const k of this.karts) {
      const off = T.wrapS(k.proj.s - s + 10) - 10;
      if (Math.abs(off) > 9 || k.y - k.proj.y > 4) continue;
      this.offPosts(k, dt);
      if (off < 0 || off > 2 || k.gated > 0) continue;
      k.gated = 1.5;
      if (k.ticket) { k.ticket = false; k.boost = Math.max(k.boost, 1.5); this.emit({ type: 'pass', kart: k }); }
      else { k.speed *= 0.35; k.boost = 0; k.drift = 0; k.charge = 0; this.emit({ type: 'stopped', kart: k }); }
    }
  }

  /** ワープ鏡：横位置と向きを保ったまま、先へ飛ばす */
  private hitMirrors() {
    const T = this.track;
    for (const m of T.mirrors) {
      const d = T.mirrorD(m, this.time);
      for (const k of this.karts) {
        const off = T.wrapS(k.proj.s - m.s + 10) - 10;
        if (Math.abs(off) > 1 || Math.abs(k.proj.d - d) > MIRROR_W || k.y - k.proj.y > 4) continue;
        const a = T.at(k.proj.s), p = T.at(k.proj.s + WARP, k.proj.d), up = k.y - k.proj.y;
        k.x = p.x; k.y = p.y + up; k.z = p.z; k.h += p.h - a.h; k.dist += WARP; k.proj = T.project(p.x, p.z);
        this.emit({ type: 'warp', kart: k });
      }
    }
  }

  private hitLavas() {
    for (const l of this.track.lavas) {
      const r = this.track.lavaR(l, this.time);
      for (const k of this.karts) {
        if (!k.grounded || k.fluff > 0 || k.spin > 0 || Math.hypot(k.x - l.x, k.z - l.z) > r) continue;
        k.fluff = 2.4;
        if (k.shield > 0) { k.shield = 0; this.emit({ type: 'blocked', kart: k }); continue; }
        k.burn = 1.8; k.drift = 0; k.charge = 0; k.vy = 5; k.grounded = false; this.emit({ type: 'burn', kart: k });
      }
    }
  }

  /** 羊はふわふわ。回転はしないが、大きく減速して押し返される */
  private hitSheep() {
    const T = this.track;
    for (const h of T.herds) for (const k of this.karts) {
      if (k.fluff > 0 || Math.abs(T.wrapS(k.proj.s - h.s + 20) - 20) > 5) continue;
      for (let i = 0; i < h.n; i++) {
        const q = T.sheepAt(h, i, this.time), p = T.at(q.s, q.d);
        if (Math.hypot(k.x - p.x, k.z - p.z) > 2.1 || k.y - p.y > 1.7) continue;
        k.fluff = 1.6;
        if (k.shield > 0) { k.shield = 0; this.emit({ type: 'blocked', kart: k }); break; }
        const side = k.proj.d > q.d ? 1 : -1; k.speed *= 0.4; k.boost = 0; k.drift = 0; k.charge = 0; k.kx -= k.proj.tz * side * 7; k.kz += k.proj.tx * side * 7;
        this.emit({ type: 'sheep', kart: k }); break;
      }
    }
  }

  private hitFlashes() {
    for (const f of this.track.flashes) {
      const { side } = this.track.flashAt(f, this.time);
      for (const k of this.karts) {
        if (!k.grounded || k.spin > 0 || k.boost > 0.6 || k.proj.s < f.s0 || k.proj.s > f.s1 || Math.abs(k.proj.d - side * FLASH_D) > FLASH_W) continue;
        k.boost = 1.2; this.emit({ type: 'flash', kart: k });
      }
    }
  }

  private updateOrbs(dt: number) {
    for (const o of this.orbs) {
      if (o.off > 0) { o.off -= dt; continue; }
      for (const k of this.karts) {
        if (k.finish || Math.hypot(k.x - o.x, k.z - o.z) > 1.9 || k.y > o.y + 3) continue;
        o.off = 5; k.lights++;
        if (k.lights >= LIGHTS) { k.lights = 0; k.boost = Math.max(k.boost, 1.3); this.emit({ type: 'shine', kart: k }); }
        else this.emit({ type: 'light', kart: k });
        break;
      }
    }
  }

  /** 閉まっている扉は通れない。ぶつかると跳ね返る */
  private hitDoors() {
    const T = this.track;
    for (const g of T.gates) {
      const d = T.doorD(g, this.time);
      for (const k of this.karts) {
        const gap = g.s - k.proj.s;
        if (gap < -0.4 || gap > 1.6 || Math.abs(k.proj.d - d) > DOOR_W / 2 + 0.7 || k.y - k.proj.y > DOOR_H || k.speed < 0) continue;
        k.x -= k.proj.tx * (1.6 - gap); k.z -= k.proj.tz * (1.6 - gap);
        k.dist -= 1.6 - gap; k.proj = T.project(k.x, k.z, k.proj.i);
        k.speed = -Math.min(7, 2 + k.speed * 0.2); k.boost = 0; k.drift = 0; k.charge = 0;
        // 開いている側へ少し押し出して、扉の前で詰まらないようにする
        const side = d > 0 ? -1 : 1; k.kx = -k.proj.tz * side * 9; k.kz = k.proj.tx * side * 9;
        this.emit({ type: 'wall', kart: k });
      }
    }
  }

  private updateBags(dt: number) {
    for (const b of this.bags) {
      if (b.off > 0) { b.off -= dt; continue; }
      for (const k of this.karts) {
        if (Math.hypot(k.x - b.x, k.z - b.z) > 2 || k.y > b.y + 2.5) continue;
        b.off = 3.5;
        if (!k.item && k.roulette <= 0 && !k.finish) { k.roulette = 1.1; this.emit({ type: 'bag', kart: k }); }
        break;
      }
    }
  }

  private updateShots(dt: number) {
    for (const s of this.shots) {
      s.life -= dt; s.age += dt; s.x += s.vx * dt; s.z += s.vz * dt;
      s.vy -= 16 * dt; s.y += s.vy * dt;
      const p = this.track.project(s.x, s.z, s.hint); s.hint = p.i;
      if (s.y < p.y + 0.45) { s.y = p.y + 0.45; s.vy = s.kind === 'ball' ? 5 : 0; }
      if (Math.abs(p.d) > WALL_D) {
        if (s.kind === 'mud') { s.life = 0; this.emit({ type: 'splat', x: s.x, y: s.y, z: s.z }); }
        else {
          const side = Math.sign(p.d), nx = -p.tz * side, nz = p.tx * side, dot = s.vx * nx + s.vz * nz;
          if (dot > 0) { s.vx -= 2 * dot * nx; s.vz -= 2 * dot * nz; this.emit({ type: 'bounce', x: s.x, y: s.y, z: s.z }); }
          const over = Math.abs(p.d) - WALL_D; s.x -= nx * over; s.z -= nz * over;
        }
      }
      for (const k of this.karts) {
        if (s.life <= 0 || (k === s.owner && s.age < 0.6)) continue;
        if (Math.hypot(k.x - s.x, k.z - s.z) < 1.8 && Math.abs(k.y + 0.6 - s.y) < 1.8) {
          s.life = 0;
          const shielded = k.shield > 0;
          if (k.hit(1.15)) this.emit({ type: 'hit', kart: k });
          else if (shielded) this.emit({ type: 'blocked', kart: k });
          this.emit({ type: 'splat', x: s.x, y: s.y, z: s.z });
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  private think(k: Kart, dt: number): Controls {
    const c = noControls(), b = this.brains[k.index], T = this.track;
    b.laneT -= dt;
    if (b.laneT <= 0) {
      b.laneT = 1.5 + this.rand() * 2.5; b.lane = (this.rand() - 0.5) * 10;
      // アイテムがなければ、近くのおやつ袋を狙う
      if (!k.item) for (const row of T.bagRows) {
        const ahead = T.wrapS(row.s - k.proj.s);
        if (ahead < 70) b.lane = row.ds[Math.floor(this.rand() * row.ds.length)];
      }
    }
    // プレイヤーとの距離に応じて、ほんの少しだけ手加減／奮起する
    k.pace = b.skill + this.levelPace;
    if (this.player >= 0 && !k.finish) {
      const gap = this.karts[this.player].dist - k.dist;
      k.pace += Math.max(-0.055, Math.min(0.045, gap * 0.0007));
    }
    if (k.finish) k.pace = 0.75;
    const look = 9 + Math.max(0, k.speed) * 0.42;
    let lane = b.lane;
    // 転がる岩：着くころの位置を読んで、空いている側へよける
    for (const r of T.rocks) {
      const ahead = T.wrapS(r.s - k.proj.s);
      if (ahead > 50) continue;
      const d = T.rockD(r, this.time + ahead / Math.max(10, k.speed));
      if (Math.abs(d - lane) < 4.5) lane = d > 0 ? d - 5.5 : d + 5.5;
    }
    for (const w of T.whirls) {
      if (T.wrapS(w.s - k.proj.s) < 45 && Math.abs(lane - w.d) < w.r) lane = w.d > 0 ? w.d - w.r - 0.6 : w.d + w.r + 0.6;
    }
    // 落雷：着くころに落ちそうな場所をよける
    for (const q of T.bolts) {
      const ahead = T.wrapS(q.s - k.proj.s);
      if (ahead > 45 || Math.abs(lane - q.d) > BOLT_R + 1) continue;
      const left = T.boltIn(q, this.time), eta = ahead / Math.max(10, k.speed);
      if (left < BOLT_WARN + 0.3 && Math.abs(left - eta) < 0.5) lane = q.d > 0 ? q.d - BOLT_R - 2 : q.d + BOLT_R + 2;
    }
    // おもち：近ければ踏みに行く
    for (const m of T.mochis) if (T.wrapS(m.s - k.proj.s) < 40 && Math.abs(lane - m.d) < 5) lane = m.d;
    // 羊：着くころの位置を読んで、いちばん近いすきまへ
    for (const h of T.herds) {
      const ahead = T.wrapS(h.s - k.proj.s);
      if (ahead > 52) continue;
      const t = this.time + ahead / Math.max(10, k.speed), ds = Array.from({ length: h.n }, (_, i) => T.sheepAt(h, i, t).d);
      const room = (l: number) => Math.min(...ds.map((d) => Math.abs(d - l)));
      if (room(lane) < 3.4) lane = [-8.5, -6, -3, 0, 3, 6, 8.5].sort((a, z) => (room(a) > 3.4 ? Math.abs(a - lane) : 99 - room(a)) - (room(z) > 3.4 ? Math.abs(z - lane) : 99 - room(z)))[0];
    }
    // 光る板：着くころに光っている側へ
    for (const f of T.flashes) {
      const ahead = T.wrapS(f.s0 - k.proj.s);
      if (ahead < 34 && k.index % 3) { lane = T.flashAt(f, this.time + ahead / Math.max(10, k.speed) + 0.08).side * FLASH_D; break; }
    }
    // ワープ鏡：ねらう犬は鏡ごとに変わる
    for (const [i, m] of T.mirrors.entries()) {
      const ahead = T.wrapS(m.s - k.proj.s);
      if (ahead < 40 && (k.index * 3 + i * 5) % 8 < 4) lane = T.mirrorD(m, this.time + ahead / Math.max(10, k.speed));
    }
    // 溶岩：着くころの大きさを読んでよける
    for (const l of T.lavas) {
      const ahead = T.wrapS(l.s - k.proj.s), r = T.lavaR(l, this.time + ahead / Math.max(10, k.speed)) + 1;
      if (ahead < 42 && Math.abs(lane - l.d) < r) lane = l.d > 0 || (!l.d && lane < 0) ? l.d - r - 0.8 : l.d + r + 0.8;
    }
    // 滑空中：輪や上昇気流をねらい、ドローンをよける（見落とす犬もいる）
    if (k.glide) {
      const near = [...T.rings.map((r) => ({ s: r.s, d: r.d })), ...T.thermals.map((z) => ({ s: z.s1 - 8, d: (z.d0 + z.d1) / 2 }))]
        .map((q) => ({ ...q, ahead: T.wrapS(q.s - k.proj.s) })).filter((q) => q.ahead < 65).sort((a, z) => a.ahead - z.ahead)[0];
      if (near && (k.index + Math.floor(near.s)) % 4) lane = near.d;
      for (const [i, q] of T.drones.entries()) {
        const ahead = T.wrapS(q.s - k.proj.s);
        if (ahead > 45 || (k.index + i) % 5 === 0) continue;
        const d = T.droneD(q, this.time + ahead / Math.max(10, k.speed)); if (Math.abs(d - lane) < 4) lane = d > 0 ? d - 5 : d + 5;
      }
    }
    // 彗星：しっぽが近くを通ったら乗りに行く
    for (const q of T.comets) { const back = T.wrapS(T.cometAt(q, this.time).s - k.proj.s); if (back < TAIL + 4 && k.index % 4) lane = T.cometAt(q, this.time, Math.max(0, back - look)).d; }
    // ブラックホール：ふちをねらう。手もとが狂って近づきすぎる犬もいる
    for (const [i, q] of T.holes.entries()) {
      const ahead = T.wrapS(q.s - k.proj.s); if (ahead > 44) continue;
      const side = q.d ? -Math.sign(q.d) : lane < 0 ? -1 : 1, brave = (k.index * 5 + i * 3) % 8;
      lane = q.d + side * (q.r + (brave === 0 ? 0.2 : brave < 5 ? 1.7 : SWING + 1.6));
    }
    // シャボン玉：ねらう犬は場所ごとに変わる
    if (k.bubble <= 0) for (const [i, q] of T.bubbles.entries()) { const ahead = T.wrapS(q.s - k.proj.s); if (ahead < 36 && (k.index + i) % 3 && this.bubbles[i] < 0.6) { lane = T.bubbleD(q, this.time + ahead / Math.max(10, k.speed)); break; } }
    // 障子：破れていない、近いところへ（ときどき見落とす）
    for (const [i, s] of T.screens.entries()) {
      const ahead = T.wrapS(s - k.proj.s); if (ahead > 44) continue;
      const c = [-8.4, -2.9, 2.9, 8.4], eta = ahead / Math.max(10, k.speed), ok = c.filter((_, j) => this.panes[i][j] < eta || (k.index + i) % 5 === 0);
      lane = (ok.length ? ok : c).sort((a, z) => Math.abs(a - k.proj.d) - Math.abs(z - k.proj.d))[0]; break;
    }
    // おにぎりの具：まだ持っていない、近いものへ
    for (const q of T.foods) {
      const ahead = T.wrapS(q.s - k.proj.s); if (ahead > 34 || (k.index * 3 + Math.floor(q.s)) % 7 === 0) continue;
      lane = T.foods.filter((o, i) => Math.abs(o.s - q.s) < 1 && !(k.food & (1 << o.kind)) && this.foods[i] < 0.7).sort((a, z) => Math.abs(a.d - k.proj.d) - Math.abs(z.d - k.proj.d))[0]?.d ?? lane; break;
    }
    // 切符：持っていなければ拾いに行く（ときどき忘れる）
    if (!k.ticket) for (const q of T.tickets) {
      const ahead = T.wrapS(q.s - k.proj.s);
      if (ahead < 42 && (k.index * 3 + k.lapsDone + Math.floor(q.s)) % 6) { lane = T.tickets.filter((o, i) => Math.abs(o.s - q.s) < 1 && this.tickets[i].off < 0.7).sort((a, z) => Math.abs(a.d - k.proj.d) - Math.abs(z.d - k.proj.d))[0]?.d ?? lane; break; }
    }
    // レール：ねらう犬は場所ごとに変わる
    for (const [i, z] of T.slides.entries()) if ((k.index + i) % 3 && k.railOff <= 0 && T.wrapS(z.s0 - k.proj.s) < 38) lane = z.ds[0];
    // 路面電車：うしろで追い風を受けてから、横へ抜ける
    for (const [i, q] of T.trams.entries()) {
      const ahead = T.wrapS(T.tramAt(q, this.time) + TRAM_L + 2 - k.proj.s);
      if (ahead > 70) continue;
      lane = (k.index + i + k.lapsDone) % 2 && ahead > TRAM_L * 2 + 17 && k.draft >= 0 && k.boost <= 0 ? q.d : Math.max(lane, q.d + TRAM_W + 2.2);
    }
    // からくり門：着くころに開いている側へ
    for (const g of T.gates) {
      const ahead = T.wrapS(g.s - k.proj.s);
      if (ahead > 62) continue;
      lane = T.doorD(g, this.time + ahead / Math.max(10, k.speed) + 0.15) > 0 ? -5.6 : 5.6;
    }
    // 動く床：進むほうに乗り、戻るほうはよける
    for (const z of T.belts) {
      if (T.wrapS(z.s0 - k.proj.s) > 45 && !(k.proj.s >= z.s0 && k.proj.s < z.s1 - 6)) continue;
      if (z.speed > 0) lane = Math.max(z.d0 + 1, Math.min(z.d1 - 1, lane));
      else if (lane > z.d0 - 1 && lane < z.d1 + 1 && !T.belts.some((q) => q.speed > 0 && q.s0 === z.s0)) lane = lane > 0 ? z.d1 + 2.4 : z.d0 - 2.4;
    }
    const t = T.at(k.proj.s + look, lane);
    const err = angleDiff(Math.atan2(t.x - k.x, t.z - k.z), k.h);
    c.steer = Math.max(-1, Math.min(1, -err * 3.2));
    c.throttle = 1;
    // 踏切：着くころに電車がふさいでいそうなら、手前で待つ
    for (const r of T.rails) {
      const ahead = T.wrapS(r.s - k.proj.s) - 5;
      if (ahead < 0 || ahead > 42 || k.finish) continue;
      const eta = ahead / Math.max(9, k.speed);
      if ([0, 0.25, 0.5].some((q) => T.trainAt(r, this.time + eta + q).block)) { c.throttle = 0; if (k.speed > 5 && ahead < k.speed * 0.7 + 4) c.brake = 1; }
    }
    if (k.item) {
      b.itemT -= dt;
      if (b.itemT <= 0) {
        const straight = Math.abs(err) < 0.12;
        const target = this.karts.some((o) => o !== k && o.dist > k.dist + 4 && o.dist < k.dist + 35 && Math.abs(o.proj.d - k.proj.d) < 4);
        const aimed = k.item === 'mud' || k.item === 'ball' ? straight && target : k.item !== 'bone' || straight;
        if (aimed || b.itemT < -7) { c.item = true; b.itemT = 1.2 + this.rand() * 3; }
      }
    }
    return c;
  }
}

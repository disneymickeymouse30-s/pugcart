import { afterAll, describe, expect, it } from 'vitest';
import { Kart, noControls } from '../src/kart';
import { COURSES } from '../src/courses';
import { LAPS, Race } from '../src/race';
import { RACERS } from '../src/racers';
import { Track, WALL_D } from '../src/track';

const DT = 1 / 60;
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

describe.each(COURSES)('コース $name', (course) => {
  const t = new Track(course);
  it('座標の変換が往復で一致する', () => {
    for (let s = 0; s < t.length; s += 13) for (const d of [-9, 0, 6]) {
      const p = t.at(s, d), q = t.project(p.x, p.z);
      const ds = Math.abs(q.s - s);
      expect(Math.min(ds, t.length - ds)).toBeLessThan(0.8);
      expect(q.d).toBeCloseTo(d, 0);
    }
  });
  it('離れた区間どうしの道幅が重ならない', () => {
    for (let i = 0; i < t.n; i += 2) for (let j = i + 40; j < t.n; j += 2) {
      if (t.n - j + i < 40) continue;
      expect(Math.hypot(t.px[i] - t.px[j], t.pz[i] - t.pz[j])).toBeGreaterThan((WALL_D + 5) * 2);
    }
  });
});

describe('カート', () => {
  const t = new Track();
  const make = () => { const k = new Kart(RACERS[0], 0); k.place3(t, 5, 0); return k; };
  it('右に切ると右へ曲がる', () => {
    const k = make();
    for (let i = 0; i < 50; i++) k.update(DT, { ...noControls(), throttle: 1, steer: 1 }, t, () => {});
    expect(k.proj.d).toBeGreaterThan(0.5);
  });
  it('ドリフトを溜めて離すと加速する', () => {
    const k = make(); k.place3(t, t.length * 0.15, 6); k.speed = 28; const ev: string[] = []; // 左カーブ
    for (let i = 0; i < 85; i++) k.update(DT, { ...noControls(), throttle: 1, steer: i < 25 ? -1 : 0.4, drift: true }, t, (e) => ev.push(e));
    expect(k.tier).toBeGreaterThan(0);
    k.update(DT, { ...noControls(), throttle: 1 }, t, (e) => ev.push(e));
    expect(ev).toContain('driftBoost'); expect(k.boost).toBeGreaterThan(0);
  });
  it('壁の外へ出ない', () => {
    const k = make();
    for (let i = 0; i < 1500; i++) {
      k.update(DT, { ...noControls(), throttle: 1, steer: i % 400 < 300 ? 1 : -1 }, t, () => {});
      expect(Math.abs(k.proj.d)).toBeLessThan(WALL_D + 0.3);
    }
  });
  it('毛布は攻撃を1回だけ防ぐ', () => {
    const k = make(); k.shield = 5;
    expect(k.hit(1)).toBe(false); expect(k.shield).toBe(0);
    k.immune = 0; expect(k.hit(1)).toBe(true);
  });
});

describe('味付けのり', () => {
  const eat = (id: string) => {
    const race = new Race(new Track(), RACERS.findIndex((r) => r.id === id), () => {}, rng(3)), k = race.karts[race.player];
    race.countdown = 0; k.item = 'nori'; race.update(DT, { ...noControls(), throttle: 1, item: true }); return k;
  };
  it('大好物のさきちは、ほかの犬より長く効く', () => {
    const a = eat('sakichi'), b = eat('bubu');
    expect(a.item).toBeNull(); expect(b.nori).toBeGreaterThan(4); expect(a.nori).toBeGreaterThan(b.nori + 2);
  });
  it('効いている間だけ速く走れる', () => {
    const t = new Track(), k = new Kart(RACERS[0], 0); k.place3(t, 1, 0); k.speed = k.maxSpeed; k.nori = 1;
    for (let i = 0; i < 50; i++) k.update(DT, { ...noControls(), throttle: 1 }, t, () => {});
    expect(k.speed).toBeGreaterThan(k.maxSpeed * 1.08);
    for (let i = 0; i < 50; i++) k.update(DT, { ...noControls(), throttle: 1 }, t, () => {});
    expect(k.nori).toBe(0); expect(k.speed).toBeLessThan(k.maxSpeed * 1.02);
  });
});

describe('仕掛け', () => {
  it('水たまりは減速させ、跳べば避けられる', () => {
    const t = new Track(COURSES[1]), z = t.puddles[0], d = (z.d0 + z.d1) / 2;
    const run = (hop: boolean) => {
      const k = new Kart(RACERS[0], 0), ev: string[] = []; k.place3(t, z.s0 - 6, d); k.speed = 28;
      for (let i = 0; i < 32; i++) k.update(DT, { ...noControls(), throttle: 1, drift: hop && k.proj.s > z.s0 - 1.3 }, t, (e) => ev.push(e));
      return { speed: k.speed, ev };
    };
    const wet = run(false), dry = run(true);
    expect(wet.ev).toContain('puddle'); expect(dry.ev).not.toContain('puddle'); expect(wet.speed).toBeLessThan(dry.speed - 3);
  });
  it('換気口で跳ね上がり、空中技で着地ブーストになる', () => {
    const t = new Track(COURSES[2]), z = t.vents[1], k = new Kart(RACERS[0], 0), ev: string[] = [];
    k.place3(t, z.s0 - 2, 0); k.speed = 28; let top = 0;
    for (let i = 0; i < 70; i++) { k.update(DT, { ...noControls(), throttle: 1, drift: i === 20 }, t, (e) => ev.push(e)); top = Math.max(top, k.y - k.proj.y); }
    expect(top).toBeGreaterThan(1.4); expect(ev).toEqual(expect.arrayContaining(['vent', 'trick', 'land'])); expect(k.boost).toBeGreaterThan(0);
  });
});

describe('続きの3コースの仕掛け', () => {
  const byId = (id: string) => new Track(COURSES.find((c) => c.id === id));
  it('横風は風下へ流し、区間を出るとやむ', () => {
    const t = byId('norihama');
    for (const z of t.winds) {
      const k = new Kart(RACERS[0], 0); k.place3(t, z.s0 + 1, 0); const h = k.h;
      for (let i = 0; i < 40; i++) { k.update(DT, noControls(), t, () => {}); k.h = h; }
      expect(k.proj.d * Math.sign(z.force)).toBeGreaterThan(1.5);
      k.place3(t, z.s1 + 3, 0); k.update(DT, noControls(), t, () => {}); expect(k.wind).toBe(0);
    }
  });
  it('凍った道は曲がりにくいが、ドリフトが早くたまる', () => {
    const t = byId('onsen'), z = t.ice[1];
    const run = (s: number, drift: boolean) => {
      const k = new Kart(RACERS[0], 0); k.place3(t, s, 0); k.speed = 20; const h = k.h;
      for (let i = 0; i < 30; i++) k.update(DT, { ...noControls(), throttle: 1, steer: 0.6, drift: drift && i > 1 }, t, () => {});
      return { turn: Math.abs(k.h - h), charge: k.charge };
    };
    expect(run(z.s0 + 2, false).turn).toBeLessThan(run(z.s0 - 40, false).turn * 0.75);
    const k = new Kart(RACERS[0], 0); k.drift = 1; k.speed = 20; k.place3(t, z.s0 + 2, 0); (k as unknown as { prevDrift: boolean }).prevDrift = true;
    const n = new Kart(RACERS[0], 0); n.drift = 1; n.speed = 20; n.place3(t, z.s0 - 40, 0); (n as unknown as { prevDrift: boolean }).prevDrift = true;
    for (let i = 0; i < 30; i++) for (const q of [k, n]) q.update(DT, { ...noControls(), throttle: 1, drift: true }, t, () => {});
    expect(k.charge).toBeGreaterThan(n.charge * 1.4);
  });
  it('岩に当たるとスリップし、毛布があれば防ぐ', () => {
    const t = byId('kaseki'), r = t.rocks[0];
    for (const shield of [0, 5]) {
      const ev: string[] = [], race = new Race(t, 0, (e) => ev.push(e.type), rng(3)), k = race.karts[0];
      race.countdown = 0; k.place3(t, r.s, t.rockD(r, 0)); k.shield = shield; race.update(DT, noControls());
      expect(ev).toContain(shield ? 'blocked' : 'hit'); expect(k.spin > 0).toBe(!shield);
    }
  });
  it('岩がどこにいても、よけて通れる幅がある', () => {
    const t = byId('kaseki');
    for (const r of t.rocks) for (let s = 0; s < 8; s += 0.1) expect(Math.abs(t.rockD(r, s))).toBeLessThanOrEqual(8);
  });
});

describe('満月カップの仕掛け', () => {
  const byId = (id: string) => new Track(COURSES.find((c) => c.id === id));
  it('からくり門は閉じた側だけをふさぎ、いつも反対側は通れる', () => {
    const t = byId('momiji');
    for (const g of t.gates) for (const open of [false, true]) {
      const race = new Race(t, 0, () => {}, rng(3)), k = race.karts[0]; race.countdown = 0;
      race.time = Array.from({ length: 80 }, (_, i) => i / 10).find((q) => t.doorD(g, q) === t.doorD(g, q + 0.7) && t.doorD(g, q) === t.doorD(g, q + 0.35))!;
      const d = t.doorD(g, race.time); k.place3(t, g.s - 10, open ? -d : d); k.speed = 28;
      let top = 0; for (let i = 0; i < 40; i++) { race.update(DT, { ...noControls(), throttle: 1 }); top = Math.max(top, k.proj.s); }
      if (open) expect(top).toBeGreaterThan(g.s + 3); else expect(top).toBeLessThan(g.s + 0.5);
    }
  });
  it('からくり門は左右を入れ替わる', () => {
    const t = byId('momiji');
    for (const g of t.gates) { const ds = Array.from({ length: 100 }, (_, i) => t.doorD(g, i / 10)); expect(Math.max(...ds)).toBeCloseTo(WALL_D / 2); expect(Math.min(...ds)).toBeCloseTo(-WALL_D / 2); }
  });
  it('進む床は速く、戻る床は遅くなる', () => {
    const t = byId('kojo'), [fast, back] = t.belts;
    const run = (d: number) => { const k = new Kart(RACERS[0], 0); k.place3(t, fast.s0 + 1, d); k.speed = 25; const s = k.dist; for (let i = 0; i < 40; i++) k.update(DT, { ...noControls(), throttle: 1 }, t, () => {}); return k.dist - s; };
    expect(run((fast.d0 + fast.d1) / 2)).toBeGreaterThan(run((back.d0 + back.d1) / 2) + 7);
  });
  it('月では、ジャンプの滞空時間がのびる', () => {
    const air = (id: string) => {
      const t = byId(id), r = t.ramps[0], k = new Kart(RACERS[0], 0); k.place3(t, r.s0 - 2, 0); k.speed = 30; let n = 0;
      for (let i = 0; i < 200; i++) { k.update(DT, { ...noControls(), throttle: 1 }, t, () => {}); if (!k.grounded) n++; }
      return n / 60;
    };
    expect(air('getsumen')).toBeGreaterThan(air('okujo') * 1.5); expect(air('getsumen')).toBeLessThan(2.6);
  });
});

describe('天の川カップの仕掛け', () => {
  const byId = (id: string) => new Track(COURSES.find((c) => c.id === id));
  it('ほたるを5匹集めると加速し、数は0に戻る', () => {
    const t = byId('hotaru'), ev: string[] = [], race = new Race(t, 0, (e) => { if ('kart' in e && e.kart.index === 0) ev.push(e.type); }, rng(3)), k = race.karts[0]; race.countdown = 0;
    for (let i = 0; i < 5; i++) { expect(k.lights).toBe(i); expect(k.boost).toBe(0); k.place3(t, t.orbs[i].s, t.orbs[i].d); k.speed = 0; race.update(DT, noControls()); }
    expect(ev.filter((e) => e === 'light')).toHaveLength(4); expect(ev).toContain('shine'); expect(k.lights).toBe(0); expect(k.boost).toBeGreaterThan(1);
  });
  it('ほたるは道の上にいて、取るとしばらくして戻る', () => {
    const t = byId('hotaru'); for (const o of t.orbs) expect(Math.abs(o.d)).toBeLessThan(7);
    const race = new Race(t, 0, () => {}, rng(3)), k = race.karts[0]; race.countdown = 0; k.place3(t, t.orbs[0].s, t.orbs[0].d); race.update(DT, noControls());
    expect(race.orbs[0].off).toBeGreaterThan(4); k.place3(t, t.length * 0.9, 0); for (let i = 0; i < 330; i++) race.update(DT, noControls()); expect(race.orbs[1].off).toBeLessThanOrEqual(5);
  });
  it('うず潮は中心へ引き寄せ、跳んでいれば効かない', () => {
    const t = byId('kaitei'), w = t.whirls[0], q = (k: Kart) => Math.hypot(k.x - w.x, k.z - w.z);
    const run = (air: boolean) => { const k = new Kart(RACERS[0], 0); k.place3(t, w.s, w.d + 4); if (air) { k.grounded = false; k.y += 3; k.vy = 6; } const a = q(k); for (let i = 0; i < 20; i++) k.update(DT, noControls(), t, () => {}); return a - q(k); };
    expect(run(false)).toBeGreaterThan(1); expect(Math.abs(run(true))).toBeLessThan(0.2);
  });
  it('うず潮と雷は、どれも横によけて通れる', () => {
    for (const w of byId('kaitei').whirls) expect(WALL_D + Math.abs(w.d) - w.r).toBeGreaterThan(5);
    for (const b of byId('raiun').bolts) expect(WALL_D + Math.abs(b.d) - 2.9).toBeGreaterThan(5);
  });
  it('雷は予告の時刻に落ち、下にいるとスリップ、毛布なら防ぐ', () => {
    const t = byId('raiun'), b = t.bolts[0];
    for (const shield of [0, 9]) {
      const ev: string[] = [], race = new Race(t, 0, (e) => ev.push(e.type), rng(3)), k = race.karts[0]; race.countdown = 0;
      k.place3(t, b.s, b.d); k.shield = shield; const due = t.boltIn(b, 0); let at = 0;
      for (let i = 0; i < 60 * 5 && !at; i++) { k.place3(t, b.s, b.d); k.speed = 0; race.update(DT, noControls()); if (ev.includes(shield ? 'blocked' : 'hit')) at = race.time; }
      expect(at).toBeGreaterThan(due - 0.05); expect(at).toBeLessThan(due + 0.05); expect(ev).toContain('thunder');
    }
  });
});

describe('初夢カップの仕掛け', () => {
  const byId = (id: string) => new Track(COURSES.find((c) => c.id === id));
  it('3つ並んだおもちは、まっすぐ走れば続けて跳ねられ、加速する', () => {
    const t = byId('mochi'), rows = t.mochis.filter((m, i) => t.mochis[i + 2] && Math.abs(t.mochis[i + 2].s - m.s - 40) < 0.01 && t.mochis[i + 2].d === m.d);
    expect(rows).toHaveLength(2);
    for (const m of rows) for (const who of [0, 3, 7]) {
      const k = new Kart(RACERS[who], 0); k.place3(t, m.s - 8, m.d); k.speed = k.maxSpeed; let n = 0, fast = 0;
      for (let i = 0; i < 150; i++) {
        const p = t.at(k.proj.s + 14, m.d), err = Math.atan2(Math.sin(Math.atan2(p.x - k.x, p.z - k.z) - k.h), Math.cos(Math.atan2(p.x - k.x, p.z - k.z) - k.h));
        k.update(DT, { ...noControls(), throttle: 1, steer: Math.max(-1, Math.min(1, -err * 3)) }, t, (e) => { if (e === 'mochi') n++; }); fast = Math.max(fast, k.speed);
      }
      expect(n).toBe(3); expect(fast).toBeGreaterThan(k.maxSpeed * 1.15);
    }
  });
  it('おもち1つだけでは加速しない', () => {
    const t = byId('mochi'), k = new Kart(RACERS[0], 0), m = t.mochis[2]; k.place3(t, m.s, m.d); k.speed = 20; k.update(DT, noControls(), t, () => {}); expect(k.grounded).toBe(false); expect(k.boost).toBe(0);
  });
  it('羊は柵の外から外へ歩き、いつでも通れるすきまがある', () => {
    const t = byId('hitsuji');
    for (const h of t.herds) for (let q = 0; q < h.period; q += 0.1) {
      const ds = Array.from({ length: h.n }, (_, i) => t.sheepAt(h, i, q).d);
      expect([-8.5, -6, -3, 0, 3, 6, 8.5].some((l) => ds.every((d) => Math.abs(d - l) > 3))).toBe(true);
    }
  });
  it('羊にぶつかると減速するが回転はせず、続けては当たらない。毛布なら防ぐ', () => {
    const t = byId('hitsuji'), h = t.herds[0];
    for (const shield of [0, 9]) {
      const ev: string[] = [], race = new Race(t, 0, (e) => { if ('kart' in e && e.kart.index === 0) ev.push(e.type); }, rng(3)), k = race.karts[0]; race.countdown = 0; race.time = h.period * 0.55;
      const q = t.sheepAt(h, 0, race.time); k.place3(t, q.s, q.d); k.speed = 25; k.shield = shield; for (let i = 0; i < 20; i++) race.update(DT, noControls());
      expect(ev.filter((e) => e === (shield ? 'blocked' : 'sheep'))).toHaveLength(1); expect(k.spin).toBe(0); if (!shield) expect(k.speed).toBeLessThan(12);
    }
  });
  it('板は光っている側だけが加速し、左右が入れ替わる', () => {
    const t = byId('hanabi'), f = t.flashes[0]; expect(t.flashAt(f, 0).side).toBe(-t.flashAt(f, f.period / 2 + 0.01).side);
    for (const on of [true, false]) { const race = new Race(t, 0, () => {}, rng(3)), k = race.karts[0]; race.countdown = 0; k.place3(t, f.s0 + 3, t.flashAt(f, DT).side * (on ? 1 : -1) * 3.9); race.update(DT, noControls()); expect(k.boost > 1).toBe(on); }
  });
});

describe('大冒険カップの仕掛け', () => {
  const byId = (id: string) => new Track(COURSES.find((c) => c.id === id));
  it('踏切は、電車が道に入る2秒ほど前から警報が鳴り、半分以上の時間は渡れる', () => {
    const t = byId('sakura');
    for (const r of t.rails) {
      let first = -1, block = -1, blocked = 0, n = 0;
      for (let q = 0; q < r.period; q += 0.02) { const a = t.trainAt(r, (q / r.period - r.phase + 1) * r.period); n++; if (a.ring && first < 0) first = q; if (a.block) { blocked++; if (block < 0) block = q; } }
      expect(first).toBeLessThan(0.05); expect(block - first).toBeGreaterThan(2); expect(blocked / n).toBeLessThan(0.35);
    }
  });
  it('電車にぶつかるとスリップして外へはじかれ、通りぬけられない。毛布なら防ぐ', () => {
    const t = byId('sakura'), r = t.rails[0];
    for (const shield of [0, 9]) {
      const ev: string[] = [], race = new Race(t, 0, (e) => { if ('kart' in e && e.kart.index === 0) ev.push(e.type); }, rng(3)), k = race.karts[0]; race.countdown = 0;
      race.time = (1 - r.phase) * r.period + 3.6; k.place3(t, r.s - 5, 0); k.speed = 25; k.shield = shield; for (let i = 0; i < 30; i++) race.update(DT, noControls());
      expect(ev).toContain(shield ? 'blocked' : 'hit'); if (!shield) expect(k.proj.s).toBeLessThan(r.s - 2.5);
    }
  });
  it('鏡に入ると38m先へ進み、道の上に出て、走った距離も増える', () => {
    const t = byId('obake');
    for (const m of t.mirrors) {
      const ev: string[] = [], race = new Race(t, 0, (e) => { if ('kart' in e && e.kart.index === 0) ev.push(e.type); }, rng(3)), k = race.karts[0]; race.countdown = 0; race.time = 2;
      k.place3(t, m.s, t.mirrorD(m, 2 + DT)); const d0 = k.dist, a0 = k.h - t.at(k.proj.s).h; race.update(DT, noControls());
      expect(ev.filter((e) => e === 'warp')).toHaveLength(1); expect(k.proj.s - m.s).toBeCloseTo(38, 0); expect(k.dist - d0).toBeCloseTo(38, 0); expect(Math.abs(k.proj.d)).toBeLessThan(7.5);
      expect(Math.cos(k.h - t.at(k.proj.s).h - a0)).toBeGreaterThan(0.999); expect(k.y).toBeCloseTo(t.at(k.proj.s).y, 0);
    }
  });
  it('溶岩にふれると火がついて速くなり、跳んでいれば平気', () => {
    const t = byId('kazan'), l = t.lavas[0];
    for (const air of [false, true]) {
      const race = new Race(t, 0, () => {}, rng(3)), k = race.karts[0]; race.countdown = 0; k.place3(t, l.s, l.d); k.speed = 20; if (air) { k.grounded = false; k.y += 4; k.vy = 5; }
      race.update(DT, noControls()); expect(k.burn > 0).toBe(!air);
      if (!air) { let top = 0; for (let i = 0; i < 80; i++) { race.update(DT, { ...noControls(), throttle: 1 }); top = Math.max(top, k.speed); } expect(top).toBeGreaterThan(k.maxSpeed * 1.05); }
    }
  });
  it('溶岩はいちばん大きいときでも、横をよけて通れる', () => { for (const l of byId('kazan').lavas) expect(WALL_D + Math.abs(l.d) - l.r).toBeGreaterThan(5); });
});

describe('大空カップの仕掛け', () => {
  const fly = (id: string, gi = 0, keys: Partial<ReturnType<typeof noControls>> = {}, lane = 0) => {
    const t = new Track(COURSES.find((c) => c.id === id)!), g = t.glides[gi], k = new Kart(RACERS[0], 0), ev: string[] = [];
    k.place3(t, g.s - 25, lane); k.speed = 30; let air = 0, top = 0;
    for (let i = 0; i < 60 * 14 && !(air && k.grounded); i++) {
      const p = t.at(k.proj.s + 16, lane); k.h = Math.atan2(p.x - k.x, p.z - k.z);
      k.update(DT, { ...noControls(), throttle: 1, ...(k.glide ? keys : {}) }, t, (e) => ev.push(e)); if (k.glide) air += DT; top = Math.max(top, k.y - k.proj.y);
    }
    return { k, ev, air, top, t };
  };
  it.each(COURSES.flatMap((c) => (c.glides ?? []).map((_, i) => [c.id, i] as [string, number])))('%s の滑空台 %i：グライダーで5秒以上飛び、道に着地する', (id, gi) => {
    const { k, ev, air } = fly(id, gi);
    expect(ev.filter((e) => e === 'glide')).toHaveLength(1); expect(ev).toContain('land'); expect(ev).not.toContain('wall'); expect(air).toBeGreaterThan(5); expect(k.glide).toBe(false); expect(k.grounded).toBe(true);
  });
  it('遅くても、道のはしでも、必ず飛び立つ', () => { for (const d of [-11, 11]) expect(fly('himawari', 0, {}, d).ev).toContain('glide'); });
  it('急降下は早く下り、着地で加速する', () => { const a = fly('himawari'), b = fly('himawari', 0, { drift: true }); expect(b.air).toBeLessThan(a.air / 2); expect(b.ev).toContain('swoop'); expect(b.k.boost).toBeGreaterThan(0.5); expect(a.ev).not.toContain('swoop'); });
  it('上昇気流で高く上がり、天井は越えない', () => { const { ev, top } = fly('aurora', 0, {}, -4); expect(ev).toContain('updraft'); expect(top).toBeGreaterThan(14); expect(top).toBeLessThan(27); });
  it('ぶつかるとグライダーが閉じる', () => { const { t } = fly('neon'), k = new Kart(RACERS[0], 0); k.place3(t, t.glides[0].s + 30, 0); k.y += 10; k.grounded = false; k.glide = true; k.hit(1); expect(k.glide).toBe(false); });
});

describe('宇宙空間カップの仕掛け', () => {
  const T = (id: string) => new Track(COURSES.find((c) => c.id === id)!);
  it('無重力ゾーンでは浮いて進み、出ると着地する', () => {
    const t = T('station'), z = t.floats[0], k = new Kart(RACERS[0], 0), ev: string[] = []; k.place3(t, z.s0 - 6, 0); k.speed = 28; let min = 9;
    for (let i = 0; i < 60 * 8 && !ev.includes('land'); i++) { const p = t.at(k.proj.s + 14); k.h = Math.atan2(p.x - k.x, p.z - k.z); k.update(DT, { ...noControls(), throttle: 1 }, t, (e) => ev.push(e)); if (k.proj.s > z.s0 + 40 && k.float) min = Math.min(min, k.y - k.proj.y); }
    expect(ev.filter((e) => e === 'float')).toHaveLength(1); expect(ev).toContain('land'); expect(min).toBeGreaterThan(1.8); expect(k.proj.s).toBeGreaterThan(z.s1); expect(k.grounded).toBe(true);
  });
  it('無重力ゾーンの中で止まっても、アクセルで抜けられる', () => { const t = T('station'), z = t.floats[0], k = new Kart(RACERS[0], 0); k.place3(t, z.s0 + 30, 0); for (let i = 0; i < 60 * 5; i++) { const p = t.at(k.proj.s + 14); k.h = Math.atan2(p.x - k.x, p.z - k.z); k.update(DT, { ...noControls(), throttle: 1 }, t, () => {}); } expect(k.proj.s).toBeGreaterThan(z.s1); });
  const race = (id: string) => { const ev: string[] = [], r = new Race(T(id), -1, (e) => ev.push(e.type), rng(3)); r.countdown = 0; r.karts.slice(1).forEach((k) => { k.place3(r.track, r.track.length * 0.02, 0); k.finish = 1; }); return { ev, r, t: r.track, k: r.karts[0] }; };
  it('彗星のしっぽに乗ると加速する。横にずれていれば乗れない', () => {
    for (const [off, want] of [[0, true], [5, false]] as const) { const { ev, r, t, k } = race('dosei'), c = t.cometAt(t.comets[0], 0, 15); k.place3(t, c.s, c.d + off); k.speed = 25; r.update(DT, noControls()); expect(ev.includes('comet')).toBe(want); expect(k.boost > 0).toBe(want); }
  });
  it('ブラックホールは、ふちで加速、中心で後ろへ戻される', () => {
    const a = race('hole'), h = a.t.holes[0]; a.k.place3(a.t, h.s, h.d + h.r + 1.5); a.k.speed = 28; a.r.update(DT, noControls()); expect(a.ev).toContain('swing'); expect(a.k.boost).toBeGreaterThan(0.5);
    const c = race('hole'); c.k.place3(c.t, h.s, h.d); c.k.dist = 500; c.k.speed = 28; c.r.update(DT, noControls()); expect(c.ev).toContain('swallow'); expect(c.k.proj.s).toBeLessThan(h.s - 20); expect(c.k.dist).toBeLessThan(480);
    // 戻された先に、別のブラックホールがない
    for (const q of c.t.holes) { const p = c.t.at(q.s - 26, q.d * 0.5); for (const o of c.t.holes) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(o.r + 3); }
  });
  it('毛布があれば、吸いこまれない', () => { const { ev, r, t, k } = race('hole'), h = t.holes[0]; k.place3(t, h.s, h.d); k.shield = 5; r.update(DT, noControls()); expect(ev).toContain('blocked'); expect(ev).not.toContain('swallow'); expect(k.shield).toBe(0); });
});

describe('電車コースカップの仕掛け', () => {
  const T = (id: string) => new Track(COURSES.find((c) => c.id === id)!);
  const race = (id: string) => { const ev: string[] = [], r = new Race(T(id), 0, (e) => ev.push(e.type), rng(3)); r.countdown = 0; r.karts.slice(1).forEach((k) => { k.place3(r.track, r.track.length * 0.98, 0); k.finish = 1; }); return { ev, r, t: r.track, k: r.karts[0] }; };
  const go = { ...noControls(), throttle: 1 }, aim = (t: Track, k: Kart, d: number) => { const p = t.at(k.proj.s + 9, d); k.h = Math.atan2(p.x - k.x, p.z - k.z); };
  it('路面電車の真うしろを走ると、追い風で加速する。横にいれば何も起きない', () => {
    for (const [d, want] of [[-4, true], [4, false]] as const) { const { ev, r, t, k } = race('roden'); k.place3(t, t.tramAt(t.trams[1], 0) - 32, d); k.speed = 25; for (let i = 0; i < 50; i++) { aim(t, k, d); r.update(DT, go); } expect(ev.includes('draft')).toBe(want); expect(ev).not.toContain('tram'); }
  });
  it('路面電車は通り抜けられない。追突しても、横へ出れば追い越せる', () => {
    const { ev, r, t, k } = race('roden'); k.place3(t, t.tramAt(t.trams[1], 0) - 30, -4); k.speed = 28;
    for (let i = 0; i < 60 * 3; i++) { aim(t, k, -4); r.update(DT, go); const gap = t.wrapS(t.tramAt(t.trams[1], r.time) - k.proj.s); expect(gap > 8 && gap < 100).toBe(true); } expect(ev).toContain('tram');
    for (let i = 0; i < 60 * 5; i++) { aim(t, k, 4); r.update(DT, go); } expect(t.wrapS(k.proj.s - t.tramAt(t.trams[1], r.time))).toBeLessThan(200);
  });
  it('切符があれば改札で加速し、切符はなくなる。なければ止められる', () => {
    for (const has of [true, false]) { const { ev, r, t, k } = race('metro'); k.place3(t, t.wickets[1] - 5, 3); k.speed = 27; k.ticket = has; for (let i = 0; i < 20; i++) { aim(t, k, 3); r.update(DT, go); } expect(ev.filter((e) => e === 'pass' || e === 'stopped')).toEqual([has ? 'pass' : 'stopped']); expect(k.ticket).toBe(false); if (has) expect(k.speed).toBeGreaterThan(28); else expect(k.speed).toBeLessThan(18); }
  });
  it('切符は1枚だけ持てる', () => { const { ev, r, t, k } = race('metro'), q = t.tickets[0]; k.place3(t, q.s, q.d); r.update(DT, noControls()); expect(k.ticket).toBe(true); r.tickets[0].off = 0; r.update(DT, noControls()); expect(ev.filter((e) => e === 'ticket')).toHaveLength(1); expect(r.tickets[0].off).toBeLessThanOrEqual(0); });
  it('どの改札の手前にも、切符がある', () => { const t = T('metro'); for (const w of t.wickets) expect(t.tickets.some((q) => { const a = t.wrapS(w - q.s); return a > 30 && a < 120; })).toBe(true); });
  it('レールに乗ると、ハンドルを切らなくても曲がって終わりまで進む', () => {
    const t = T('yako'); for (const z of t.slides) { const k = new Kart(RACERS[0], 0), ev: string[] = []; k.place3(t, z.s0 + 0.5, z.ds[0]); k.speed = 26; let on = 0, off = 0; for (let i = 0; i < 60 * 5 && k.proj.s < z.s1 - 2; i++) { k.update(DT, go, t, (e) => ev.push(e)); if (k.rail) { on++; off = Math.max(off, Math.abs(k.proj.d - t.slideD(z, k.proj.s))); } } expect(ev.filter((e) => e === 'grind')).toHaveLength(1); expect(ev).not.toContain('wall'); expect(on).toBeGreaterThan(60); expect(off).toBeLessThan(1.2); expect(k.speed).toBeGreaterThan(33); }
  });
  it('レールの上でドリフトボタンを押すと、飛び降りる', () => { const t = T('yako'), z = t.slides[0], k = new Kart(RACERS[0], 0); k.place3(t, z.s0 + 10, t.slideD(z, z.s0 + 10)); k.speed = 28; k.update(DT, go, t, () => {}); expect(k.rail).toBe(true); k.update(DT, { ...go, drift: true }, t, () => {}); expect(k.rail).toBe(false); expect(k.grounded).toBe(false); for (let i = 0; i < 20; i++) k.update(DT, go, t, () => {}); expect(k.y - k.proj.y).toBeGreaterThan(0.8); });
});

describe('おうちカップの仕掛け', () => {
  const T = (id: string) => new Track(COURSES.find((c) => c.id === id)!);
  const race = (id: string) => { const ev: string[] = [], r = new Race(T(id), 0, (e) => ev.push(e.type), rng(3)); r.countdown = 0; r.karts.slice(1).forEach((k) => { k.place3(r.track, r.track.length * 0.98, 0); k.finish = 1; }); return { ev, r, t: r.track, k: r.karts[0] }; };
  const go = { ...noControls(), throttle: 1 }, aim = (t: Track, k: Kart, d: number) => { const p = t.at(k.proj.s + 9, d); k.h = Math.atan2(p.x - k.x, p.z - k.z); };
  it('シャボン玉に入ると浮いて進み、時間がたつと割れて着地する', () => {
    const { ev, r, t, k } = race('furo'), q = t.bubbles[2]; k.place3(t, q.s - 1, t.bubbleD(q, 0)); k.speed = 24; let top = 0;
    for (let i = 0; i < 60 * 4; i++) { aim(t, k, 0); r.update(DT, go); top = Math.max(top, k.y - k.proj.y); } expect(ev.filter((e) => e === 'bubble').length).toBeGreaterThan(0); expect(ev).toContain('pop'); expect(ev).toContain('land'); expect(top).toBeGreaterThan(3.5); expect(top).toBeLessThan(9); expect(k.grounded).toBe(true);
  });
  it('シャボン玉は、攻撃の身代わりになる', () => { const k = new Kart(RACERS[0], 0); k.bubble = 1; expect(k.hit(1)).toBe(false); expect(k.bubble).toBe(0); expect(k.spin).toBe(0); });
  it('シャボン玉の中でドリフトボタンを押すと、降りて着地で加速する', () => {
    const { r, t, k } = race('furo'), q = t.bubbles[2]; k.place3(t, q.s - 1, t.bubbleD(q, 0)); k.speed = 24; for (let i = 0; i < 40; i++) { aim(t, k, 0); r.update(DT, go); } expect(k.bubble).toBeGreaterThan(0); r.update(DT, { ...go, drift: true }); expect(k.bubble).toBe(0); let b = 0; for (let i = 0; i < 60; i++) { aim(t, k, 0); r.update(DT, go); b = Math.max(b, k.boost); } expect(b).toBeGreaterThan(0);
  });
  it('障子を破ると加速する。破れた所は張り替わるまで加速しない', () => {
    const { ev, r, t, k } = race('washitsu'), run = (d: number) => { k.place3(t, t.screens[0] - 5, d); k.speed = 27; k.boost = k.gated = 0; const n = ev.filter((e) => e === 'rip').length; for (let i = 0; i < 20; i++) { aim(t, k, d); r.update(DT, go); } return ev.filter((e) => e === 'rip').length - n; };
    expect(run(3)).toBe(1); expect(k.boost).toBeGreaterThan(0); expect(run(3)).toBe(0); expect(run(-3)).toBe(1); for (let i = 0; i < 60 * 5; i++) { k.place3(t, 5, 0); r.update(DT, noControls()); } expect(run(3)).toBe(1);
  });
  it('3つの具がそろうと、おにぎりが完成して加速する。同じ具は重ねて拾わない', () => {
    const { ev, r, t, k } = race('daidokoro'), take = (kind: number) => { const q = t.foods.find((o, i) => o.kind === kind && r.foods[i] <= 0)!; k.place3(t, q.s, q.d); r.update(DT, noControls()); };
    take(0); take(0); expect(k.food).toBe(1); take(1); expect(ev.filter((e) => e === 'food')).toHaveLength(2); expect(ev).not.toContain('onigiri'); take(2); expect(ev).toContain('onigiri'); expect(k.food).toBe(0); expect(k.boost).toBeGreaterThan(1); expect(k.nori).toBeGreaterThan(0);
  });
  it('具の列には、どこでも3種類がひとつずつ並ぶ', () => { for (const [, ks] of COURSES.find((c) => c.id === 'daidokoro')!.foods!) expect([...ks].sort()).toEqual([0, 1, 2]); });
});

describe.each(COURSES)('レース $name', (course) => {
  const used = new Set<string>();
  afterAll(() => { for (const e of ['bag', 'mud', 'ball', 'blanket', 'bone', 'howl', 'nori']) expect([...used], '3レースを通して全アイテムが出る').toContain(e); });
  it.each([1, 7, 42])('CPU 8匹が3周を完走する (seed %i)', (seed) => {
    const seen: Record<string, number> = {};
    const race = new Race(new Track(course), -1, (e) => { seen[e.type] = (seen[e.type] ?? 0) + 1; }, rng(seed));
    for (let i = 0; i < 60 * 240 && race.karts.some((k) => !k.finish); i++) race.update(DT, noControls());
    console.log(course.id, seed, race.order.map((k) => `${k.racer.id}:${k.finish.toFixed(1)}`).join(' '), 'wall', seen.wall, 'hit', seen.hit);
    expect(race.karts.every((k) => k.lapsDone === LAPS && k.finish > 60 && k.finish < 180)).toBe(true);
    // CPU が壁にぶつかってばかりいない（1匹1周あたり3回まで）
    expect(seen.wall ?? 0).toBeLessThan(8 * LAPS * 3);
    for (const e of Object.keys(seen)) used.add(e);
    for (const e of ['bag', 'hit', 'jump']) expect(Object.keys(seen)).toContain(e);
    if (course.puddles) expect(seen.puddle).toBeGreaterThan(0);
    if (course.orbs) { expect(seen.light).toBeGreaterThan(0); expect(seen.shine).toBeGreaterThan(0); }
    if (course.whirls) expect(seen.whirl).toBeGreaterThan(0);
    if (course.bolts) expect(seen.thunder).toBeGreaterThan(50);
    if (course.mochis) expect(seen.mochi).toBeGreaterThan(20);
    if (course.sheep) { expect(seen.sheep).toBeGreaterThan(0); expect(seen.sheep).toBeLessThan(60); }
    if (course.flashes) expect(seen.flash).toBeGreaterThan(20);
    if (course.trains) { expect(seen.alarm).toBeGreaterThan(20); expect(seen.hit ?? 0).toBeLessThan(40); }
    if (course.bubbles) { expect(seen.bubble).toBeGreaterThan(20); expect(seen.pop).toBeGreaterThan(20); }
    if (course.screens) expect(seen.rip).toBeGreaterThan(40);
    if (course.foods) { expect(seen.food).toBeGreaterThan(40); expect(seen.onigiri).toBeGreaterThan(20); }
    if (course.mirrors) expect(seen.warp).toBeGreaterThan(20);
    if (course.lavas) { expect(seen.burn).toBeGreaterThan(0); expect(seen.burn).toBeLessThan(80); }
    if (course.glides) { expect(seen.glide).toBeGreaterThan(8 * course.glides.length * LAPS - 6); expect(seen.ring).toBeGreaterThan(10); }
    if (course.thermals) expect(seen.updraft).toBeGreaterThan(20);
    if (course.drones) expect(seen.hit ?? 0).toBeLessThan(60);
    if (course.floats) expect(seen.float).toBeGreaterThan(8 * course.floats.length * LAPS - 12);
    if (course.comets) expect(seen.comet).toBeGreaterThan(20);
    if (course.holes) { expect(seen.swing).toBeGreaterThan(40); expect(seen.swallow).toBeGreaterThan(0); expect(seen.swallow).toBeLessThan(70); }
    if (course.trams) { expect(seen.draft).toBeGreaterThan(10); expect(seen.tram ?? 0).toBeLessThan(25); }
    if (course.wickets) { expect(seen.pass).toBeGreaterThan(60); expect(seen.stopped).toBeGreaterThan(5); expect(seen.stopped).toBeLessThan(80); }
    if (course.slides) expect(seen.grind).toBeGreaterThan(80);
    if (course.belts) expect(seen.belt).toBeGreaterThan(0);
    if (course.winds) expect(seen.wind).toBeGreaterThan(0);
    if (course.ice) expect(seen.ice).toBeGreaterThan(0);
    if (course.vents) expect(seen.vent).toBeGreaterThan(0);
  });
});

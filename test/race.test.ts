import { describe, expect, it } from 'vitest';
import { Kart, noControls } from '../src/kart';
import { LAPS, Race } from '../src/race';
import { RACERS } from '../src/racers';
import { Track, WALL_D } from '../src/track';

const DT = 1 / 60;
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

describe('コース', () => {
  const t = new Track();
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
      expect(Math.hypot(t.px[i] - t.px[j], t.pz[i] - t.pz[j])).toBeGreaterThan(WALL_D * 2 + 6);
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

describe('レース', () => {
  it.each([1, 7, 42])('CPU 8匹が3周を完走する (seed %i)', (seed) => {
    const seen = new Set<string>();
    const race = new Race(new Track(), -1, (e) => seen.add(e.type), rng(seed));
    for (let i = 0; i < 60 * 240 && race.karts.some((k) => !k.finish); i++) race.update(DT, noControls());
    const times = race.order.map((k) => k.finish);
    console.log(seed, race.order.map((k) => `${k.racer.id}:${k.finish.toFixed(1)}`).join(' '));
    expect(times.every((v) => v > 60 && v < 180)).toBe(true);
    expect(race.karts.every((k) => k.lapsDone === LAPS)).toBe(true);
    for (const e of ['bag', 'mud', 'ball', 'blanket', 'bone', 'howl', 'hit', 'jump']) expect(seen).toContain(e);
  });
});

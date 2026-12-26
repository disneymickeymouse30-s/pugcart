import { describe, expect, it } from 'vitest';
import { COURSES } from '../src/courses';
import { GrandPrix } from '../src/grandprix';
import { noControls } from '../src/kart';
import { Race } from '../src/race';
import { Track } from '../src/track';

const order = (...first: number[]) => [...first, ...[0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !first.includes(i))];

describe('グランプリ', () => {
  it('着順の得点を合計して並べる', () => {
    const gp = new GrandPrix(3, 8);
    gp.add(order(3, 0)); gp.add(order(0, 3)); gp.add(order(0, 5));
    const s = gp.standings();
    expect(s[0]).toMatchObject({ index: 0, total: 28, gained: 10, places: [2, 1, 1] });
    expect(s.reduce((a, r) => a + r.total, 0)).toBe(39 * 3); expect(gp.finished).toBe(true);
  });
  it('同点なら1位の回数、次に最終戦の着順で決める', () => {
    const a = new GrandPrix(2, 8); // 7番: 1位+4位=15点、6番: 2位+...
    a.add([7, 1, 2, 6, 0, 3, 4, 5]); a.add([6, 1, 2, 7, 0, 3, 4, 5]);
    const s = a.standings();
    expect(s.map((r) => [r.index, r.total]).slice(0, 3)).toEqual([[1, 16], [6, 15], [7, 15]]); // 並んだら最終戦で前の6番
    const b = new GrandPrix(2, 8);
    b.add([0, 1, 2, 3, 4, 5, 6, 7]); b.add([2, 1, 3, 4, 5, 0, 6, 7]); // 1番 8+8=16、2番 6+10=16
    expect(b.standings().slice(0, 2).map((r) => r.index)).toEqual([2, 1]); // 1位がある2番が上
  });
  it('壊れた着順や余分なレースを受けつけない', () => {
    const gp = new GrandPrix(1, 8);
    expect(() => gp.add([0, 0, 1, 2, 3, 4, 5, 6])).toThrow(); gp.add(order()); expect(() => gp.add(order())).toThrow();
  });
  it('CPUの実力は全員ちがい、決まった範囲に収まる', () => {
    const { skills } = new GrandPrix(3, 8);
    expect(new Set(skills).size).toBe(8); expect(Math.min(...skills)).toBeGreaterThanOrEqual(0.93); expect(Math.max(...skills)).toBeLessThanOrEqual(0.986);
  });
  it('途中のレースも settle で全員の着順が確定する', () => {
    const race = new Race(new Track(COURSES[1]), 0, () => {});
    for (let i = 0; i < 600; i++) race.update(1 / 60, noControls());
    // プレイヤーがゴールした状態にする（以後はCPUが運転する）
    race.karts[0].finish = race.time; race.settle();
    expect(race.karts.every((k) => k.finish > 0)).toBe(true); expect(race.order[0].index).toBe(0);
  });
});

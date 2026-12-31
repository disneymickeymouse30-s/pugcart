import { expect, it } from 'vitest';
import { Swipe, SWIPE_RANGE } from '../src/swipe';

const W = 800, f = (id: number, x: number) => ({ id, x, y: 0 });
const at = (...xs: number[]) => { const s = new Swipe(); for (const x of xs) s.sync([f(1, x)], W); return s; };

it('右へ動かすと右、左へ動かすと左、離すとまっすぐ', () => {
  expect(at(300).steer).toBe(0);
  const half = at(300, 330).steer; expect(half).toBeGreaterThan(0.2); expect(half).toBeLessThan(0.7);
  expect(at(300, 300 + SWIPE_RANGE).steer).toBe(1); expect(at(300, 300 - SWIPE_RANGE).steer).toBe(-1);
  const s = at(300, 400); s.sync([], W); expect(s.steer).toBe(0); expect(s.id).toBeNull();
});
it('大きく振り切っても、戻せばすぐ反応する', () => {
  const s = at(100, 400); expect(s.steer).toBe(1);
  s.sync([f(1, 400 - SWIPE_RANGE)], W); expect(s.steer).toBe(0); s.sync([f(1, 400 - SWIPE_RANGE * 2)], W); expect(s.steer).toBe(-1);
});
it('2本目の指はハンドルに影響せず、1本目を離すと引き継ぐ', () => {
  const s = at(300, 340, 300); s.sync([f(1, 300), f(2, 500)], W); s.sync([f(1, 300), f(2, 100)], W); expect(s.steer).toBe(0);
  s.sync([f(2, 100)], W); expect(s.steer).toBe(0); s.sync([f(2, 100 + SWIPE_RANGE)], W); expect(s.steer).toBe(1);
});
it('置いただけの指があっても、スワイプした指で操作できる', () => {
  const s = at(600); s.sync([f(1, 600), f(2, 150)], W); s.sync([f(1, 602), f(2, 150 + SWIPE_RANGE)], W); expect(s.steer).toBe(1);
  s.sync([f(1, 602), f(2, 150 - SWIPE_RANGE)], W); expect(s.steer).toBe(-1); s.sync([f(1, 602)], W); expect(s.steer).toBe(0);
});
it('指を離した合図が届かなくても、次に触れた指で操作できる', () => {
  const s = at(60, 2); expect(s.steer).toBe(-1);
  s.sync([f(7, 200)], W); expect(s.steer).toBe(0); s.sync([f(7, 262)], W); expect(s.steer).toBe(1);
});
it('画面の端に指を置いても、両方向へいっぱいに切れる', () => {
  for (const x of [30, W - 30]) for (const to of [0, W]) expect(Math.abs(at(x, to).steer)).toBe(1);
});

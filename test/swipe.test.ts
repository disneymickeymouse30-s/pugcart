import { expect, it } from 'vitest';
import { Swipe, SWIPE_RANGE } from '../src/swipe';

it('右へ動かすと右、左へ動かすと左、離すとまっすぐ', () => {
  const s = new Swipe(); s.start(1, 100); expect(s.steer).toBe(0);
  s.move(1, 130); const half = s.steer; expect(half).toBeGreaterThan(0.2); expect(half).toBeLessThan(0.7);
  s.move(1, 100 + SWIPE_RANGE); expect(s.steer).toBe(1);
  s.move(1, 100 - SWIPE_RANGE); expect(s.steer).toBe(-1);
  s.end(1); expect(s.steer).toBe(0);
});
it('大きく振り切っても、戻せばすぐ反応する', () => {
  const s = new Swipe(); s.start(1, 100); s.move(1, 400); expect(s.steer).toBe(1);
  s.move(1, 400 - SWIPE_RANGE); expect(s.steer).toBe(0); s.move(1, 400 - SWIPE_RANGE * 2); expect(s.steer).toBe(-1);
});
it('2本目の指はハンドルに影響しない', () => {
  const s = new Swipe(); s.start(1, 100); expect(s.start(2, 300)).toBe(false);
  s.move(2, 0); expect(s.steer).toBe(0); s.move(1, 200); s.end(2); expect(s.steer).toBe(1);
});

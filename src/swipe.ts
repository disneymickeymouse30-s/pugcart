/** ハンドルがいっぱいに切れるまでの指の移動量（px） */
export const SWIPE_RANGE = 62;
const DEAD = 5, EDGE = 8, MIN_RANGE = 24, MOVED = 12;

export interface Finger { id: number; x: number; y: number }

/** 指を置いた点を中心にしたハンドル。画面のどこからでも操作できる */
export class Swipe {
  /** 操作中の指。null なら触れていない */
  id: number | null = null;
  origin = 0; x = 0; y = 0;

  /**
   * いま実際に触れている指の一覧に合わせる。
   * 離した合図が届かなくても、一覧から消えた指は手放し、残っている指へ引き継ぐので固まらない。
   */
  sync(fingers: Finger[], width: number) {
    // 指ごとに、置いた位置と、動かしたことがあるかを覚える
    const seen = new Map(fingers.map((q) => { const o = this.seen.get(q.id) ?? { x: q.x, moved: false }; return [q.id, { x: o.x, moved: o.moved || Math.abs(q.x - o.x) > MOVED }]; }));
    this.seen = seen;
    let f = fingers.find((q) => q.id === this.id);
    // 置いただけの指（ボタンを外した親指など）より、実際にスワイプしている指を優先する
    if (f && !seen.get(f.id)!.moved) {
      const g = fingers.find((q) => seen.get(q.id)!.moved);
      if (g) { f = g; this.id = g.id; this.origin = seen.get(g.id)!.x; this.y = g.y; }
    }
    if (!f) {
      f = fingers.at(-1); if (!f) { this.reset(); return; }
      this.id = f.id; this.origin = f.x; this.y = f.y;
    }
    this.x = f.x; this.width = width;
    // 振り切ったら中心も指についてくる。戻し始めた瞬間に反応させるため
    this.origin = Math.min(f.x + this.room(-1), Math.max(f.x - this.room(1), this.origin));
  }
  reset() { this.id = null; this.origin = this.x = 0; this.seen.clear(); }

  private seen = new Map<number, { x: number; moved: boolean }>();
  private width = Infinity;
  /** その向きにいっぱいに切るのに必要な移動量。画面の端が近ければ短くする */
  private room(side: number) {
    const space = side < 0 ? this.origin : this.width - this.origin;
    return Math.max(MIN_RANGE, Math.min(SWIPE_RANGE, space - EDGE));
  }
  /** つまみの位置（-1〜1） */
  get ratio() { const d = this.x - this.origin; return d ? Math.max(-1, Math.min(1, d / this.room(Math.sign(d)))) : 0; }

  /** -1（左）〜1（右）。中心付近は細かく操作できるよう、ゆるやかに効かせる */
  get steer() {
    const d = this.x - this.origin; if (!d) return 0;
    const a = Math.min(1, Math.max(0, Math.abs(d) - DEAD) / (this.room(Math.sign(d)) - DEAD));
    return a ? Math.sign(d) * a ** 1.25 : 0;
  }
}

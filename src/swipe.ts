/** ハンドルがいっぱいに切れるまでの指の移動量（px） */
export const SWIPE_RANGE = 62;
const DEAD = 5;

/** 指を置いた点を中心にしたハンドル。画面のどこからでも操作できる */
export class Swipe {
  /** 操作中の指。null なら触れていない */
  id: number | null = null;
  origin = 0; x = 0;

  start(id: number, x: number) { if (this.id !== null) return false; this.id = id; this.origin = this.x = x; return true; }
  move(id: number, x: number) {
    if (id !== this.id) return; this.x = x;
    // 振り切ったら中心も指についてくる。戻し始めた瞬間に反応させるため
    this.origin = Math.min(x + SWIPE_RANGE, Math.max(x - SWIPE_RANGE, this.origin));
  }
  end(id: number) { if (id === this.id) this.reset(); }
  reset() { this.id = null; this.origin = this.x = 0; }

  /** -1（左）〜1（右）。中心付近は細かく操作できるよう、ゆるやかに効かせる */
  get steer() {
    const d = this.x - this.origin, a = Math.min(1, Math.max(0, Math.abs(d) - DEAD) / (SWIPE_RANGE - DEAD));
    return a ? Math.sign(d) * a ** 1.25 : 0;
  }
}

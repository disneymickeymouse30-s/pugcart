/** 1位から8位までの得点 */
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export interface Standing { index: number; total: number; gained: number; places: number[] }

/** 3コース連続の得点争い。描画に依存しない */
export class GrandPrix {
  /** 終わったレースごとの着順（犬の番号を1位から並べたもの） */
  readonly results: number[][] = [];
  /** 大会を通して変わらない CPU の実力。毎回ばらつくと優勝争いにならないため */
  readonly skills: number[];

  constructor(readonly races: number, readonly racers: number, rand = Math.random) {
    // 実力を等間隔に散らしてから配る。突出した犬も、弱すぎる犬も出ない
    const pool = Array.from({ length: racers }, (_, i) => 0.935 + 0.05 * i / (racers - 1));
    this.skills = Array.from({ length: racers }, () => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }

  /** いま何戦目か（0始まり） */
  get round() { return this.results.length; }
  get finished() { return this.round >= this.races; }

  add(order: number[]) {
    if (this.finished) throw new Error('大会はもう終わっています');
    if (order.length !== this.racers || new Set(order).size !== this.racers) throw new Error('着順が正しくありません');
    this.results.push([...order]);
  }

  /** 総合順位。同点なら上位の着順が多いほう、それも同じなら最後のレースで前にいたほうが上 */
  standings(): Standing[] {
    const rows = Array.from({ length: this.racers }, (_, index) => {
      const places = this.results.map((o) => o.indexOf(index) + 1), pts = places.map((p) => POINTS[p - 1] ?? 0);
      return { index, total: pts.reduce((a, b) => a + b, 0), gained: pts.at(-1) ?? 0, places };
    });
    return rows.sort((a, b) => {
      if (a.total !== b.total) return b.total - a.total;
      for (let p = 1; p <= this.racers; p++) {
        const d = b.places.filter((x) => x === p).length - a.places.filter((x) => x === p).length;
        if (d) return d;
      }
      return (a.places.at(-1) ?? a.index) - (b.places.at(-1) ?? b.index);
    });
  }
}

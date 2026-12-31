import type { ItemId } from './kart';
import type { Race } from './race';
import type { Track } from './track';

export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const ITEM_NAMES: Record<ItemId, string> = { bone: 'ホネブースター', mud: '泥だんご', ball: 'テニスボール', blanket: '毛布シールド', howl: '遠吠え', nori: '味付けのり' };
const IDS = Object.keys(ITEM_NAMES) as ItemId[];

export const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export function drawItem(g: CanvasRenderingContext2D, id: ItemId | null) {
  g.clearRect(0, 0, 128, 128); if (!id) return;
  g.save(); g.translate(64, 66); g.lineWidth = 6; g.strokeStyle = '#33201f'; g.lineJoin = g.lineCap = 'round';
  const circle = (x: number, y: number, r: number, f: string, st = true) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); if (st) g.stroke(); g.fill(); };
  if (id === 'bone') {
    g.rotate(-0.6); for (const pass of [0, 1]) {
      g.beginPath(); for (const x of [-30, 30]) for (const y of [-11, 11]) { g.moveTo(x + 13, y); g.arc(x, y, 13, 0, 7); } g.rect(-30, -10, 60, 20);
      if (pass) { g.fillStyle = '#fffaf0'; g.fill(); } else g.stroke();
    }
    g.fillStyle = '#e4452f'; for (const y of [-26, 0, 26]) g.fillRect(-66 + Math.abs(y) / 3, y - 3, 14, 6);
  } else if (id === 'mud') {
    circle(0, 2, 36, '#6b432a'); circle(-12, -8, 9, '#8d5f40', false); circle(14, 14, 7, '#4e2f1c', false); circle(16, -14, 5, '#4e2f1c', false); circle(38, -32, 7, '#6b432a'); circle(-40, 28, 6, '#6b432a');
  } else if (id === 'ball') {
    circle(0, 0, 38, '#d3e63c'); g.strokeStyle = '#fffef0'; for (const x of [-46, 46]) { g.beginPath(); g.arc(x, 0, 32, x < 0 ? -0.85 : Math.PI - 0.85, x < 0 ? 0.85 : Math.PI + 0.85); g.stroke(); }
  } else if (id === 'nori') {
    // ずらして重ねた2枚と、つや・ごま
    for (const [x, y, r] of [[9, -7, 0.22], [-6, 6, -0.12]]) {
      g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.roundRect(-25, -35, 50, 70, 5); g.stroke(); g.fillStyle = '#1f3d2c'; g.fill();
      g.strokeStyle = '#4f8a5c'; g.lineWidth = 4; g.beginPath(); g.moveTo(-13, 14); g.lineTo(13, -20); g.moveTo(-1, 22); g.lineTo(15, 1); g.stroke();
      g.fillStyle = '#ffe3a3'; for (const [a, b] of [[-14, -20], [2, -4], [-8, 24], [14, 18], [-15, 2]]) { g.beginPath(); g.ellipse(a, b, 2.6, 4, a, 0, 7); g.fill(); }
      g.restore();
    }
  } else if (id === 'blanket') {
    g.beginPath(); g.moveTo(-38, 34); g.quadraticCurveTo(-44, -36, 0, -38); g.quadraticCurveTo(44, -36, 38, 34); for (let i = 0; i < 4; i++) g.quadraticCurveTo(38 - i * 19 - 9.5, 46 - (i % 2) * 20, 38 - (i + 1) * 19, 34);
    g.stroke(); g.fillStyle = '#f7a6b8'; g.fill(); g.clip(); g.fillStyle = '#fff3dc'; for (let x = -3; x < 3; x++) for (let y = -3; y < 3; y++) if ((x + y) % 2) g.fillRect(x * 18, y * 18, 18, 18);
  } else {
    g.fillStyle = '#e2b77d'; g.beginPath(); g.ellipse(-14, 8, 28, 26, 0, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#33251f'; g.beginPath(); g.ellipse(4, 10, 14, 18, 0, 0, 7); g.fill(); g.fillStyle = '#ee7f8d'; g.beginPath(); g.ellipse(6, 14, 7, 10, 0, 0, 7); g.fill();
    circle(-16, -4, 5, '#120b09', false); g.strokeStyle = '#e4452f'; for (const r of [30, 43]) { g.beginPath(); g.arc(6, 8, r, -0.75, 0.75); g.stroke(); }
  }
  g.restore();
}

/** コースの全体図。スタート直線で上が進行方向 */
export function drawMap(g: CanvasRenderingContext2D, t: Track, size: number, w: number) {
  const x0 = Math.min(...t.px), x1 = Math.max(...t.px), z0 = Math.min(...t.pz), z1 = Math.max(...t.pz), sc = size * 0.79 / Math.max(x1 - x0, z1 - z0);
  const P = (x: number, z: number): [number, number] => [size / 2 - (x - (x0 + x1) / 2) * sc, size / 2 - (z - (z0 + z1) / 2) * sc];
  g.lineJoin = 'round';
  for (const [k, c] of [[1.7, '#33201f'], [1, '#fff3dc']] as [number, string][]) {
    g.beginPath(); for (let i = 0; i < t.n; i += 5) g.lineTo(...P(t.px[i], t.pz[i])); g.closePath(); g.lineWidth = w * k; g.strokeStyle = c; g.stroke();
  }
  const [sx, sy] = P(t.px[0], t.pz[0]); g.fillStyle = '#e4452f'; g.fillRect(sx - w * 0.8, sy - w / 4, w * 1.6, w / 2);
  return P;
}

export class Hud {
  private itemG = $<HTMLCanvasElement>('#item canvas').getContext('2d')!;
  private mapG = $<HTMLCanvasElement>('#map').getContext('2d')!;
  /** グランプリの経過など、周回の下に出す1行 */
  note = '';
  private shown = ''; private pos = 0; private track!: Track;

  constructor(private faces: HTMLImageElement[]) {}
  setTrack(track: Track) { this.track = track; }

  message(t: string) { const m = $('#msg'); m.textContent = t; m.style.setProperty('--n', String(t.length)); m.classList.remove('show'); void m.offsetWidth; m.classList.add('show'); }
  reset() { this.shown = ''; this.pos = 0; $('#msg').classList.remove('show'); }

  update(race: Race, laps: number) {
    const k = race.karts[race.player];
    const place = k.place || race.order.indexOf(k) + 1;
    if (place !== this.pos) {
      const el = $('#pos'); el.firstElementChild!.textContent = String(place);
      if (this.pos) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } this.pos = place;
    }
    $('#lap').textContent = `${Math.min(laps, k.lapsDone + 1)}/${laps} 周\n${fmt(k.finish || race.time)}${this.note && `\n${this.note}`}`;
    $('#speed b').textContent = String(Math.round(Math.abs(k.speed) * 3.1));
    const id = k.roulette > 0 ? IDS[Math.floor(performance.now() / 80) % IDS.length] : k.item;
    const key = `${id}${k.roulette > 0}`;
    if (key !== this.shown) { this.shown = key; drawItem(this.itemG, id); $('#item span').textContent = k.item ? ITEM_NAMES[k.item] : ''; }

    const g = this.mapG; g.clearRect(0, 0, 300, 300); const P = drawMap(g, this.track, 300, 13);
    for (const o of [...race.order].reverse()) if (o !== k) this.face(P(o.x, o.z), o.index, 30);
    this.face(P(k.x, k.z), k.index, 46, true);
  }
  private face([x, y]: [number, number], i: number, s: number, me = false) {
    const g = this.mapG; if (me) { g.fillStyle = '#ffc94a'; g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#33201f'; g.stroke(); }
    if (this.faces[i].complete) g.drawImage(this.faces[i], x - s / 2, y - s / 2, s, s);
  }
}

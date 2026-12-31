import { noControls, type Controls } from './kart';
import { Swipe, SWIPE_RANGE } from './swipe';

const KEYS: Record<string, string> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyE: 'item', KeyX: 'item',
};

export class Input {
  touch = false;
  readonly swipe = new Swipe();
  /** 押しているキーと、触れているボタン */
  private down = new Set<string>(); private held = new Set<string>(); private itemHit = false;

  private draw = () => {};

  constructor(private active: () => boolean, onPause: () => void) {
    addEventListener('keydown', (e) => {
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { onPause(); return; }
      const k = KEYS[e.code]; if (!k || !this.active()) return;
      e.preventDefault(); if (k === 'item' && !e.repeat) this.itemHit = true; this.down.add(k);
    });
    addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) this.down.delete(k); });
    addEventListener('blur', () => this.clear());
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touch) { this.touch = true; document.body.classList.add('touch'); } }, true);
    const zone = document.querySelector<HTMLElement>('#swipe')!, wheel = zone.querySelector<HTMLElement>('i')!, knob = wheel.querySelector<HTMLElement>('b')!;
    const buttons = [...document.querySelectorAll<HTMLElement>('#touch button')];
    this.draw = () => {
      const s = this.swipe, half = 92;
      zone.classList.toggle('on', s.id !== null); if (Math.abs(s.steer) > 0.5) zone.classList.add('used');
      knob.style.transform = `translateX(${s.ratio * SWIPE_RANGE}px)`;
      wheel.style.left = `${Math.max(half, Math.min(innerWidth - half, s.origin))}px`; wheel.style.top = `${s.y}px`;
      for (const b of buttons) b.classList.toggle('on', this.held.has(b.dataset.k!));
    };
    // 指ごとの「押した・離した」を数えず、毎回いま触れている指の一覧から作り直す。
    // 画面の端や通知などで「離した」が届かなくても、次に触れたときに必ず正しい状態へ戻る
    const sync = (e: TouchEvent) => {
      const at = (t: Touch) => t.target as Element, mine = (t: Touch) => zone.contains(at(t)) || buttons.some((b) => b.contains(at(t)));
      if (e.cancelable && [...e.changedTouches].some(mine)) e.preventDefault();
      if (!this.active()) return;
      const all = [...e.touches].filter(mine);
      this.swipe.sync(all.filter((t) => zone.contains(at(t))).map((t) => ({ id: t.identifier, x: t.clientX, y: t.clientY })), innerWidth);
      const key = (t: Touch) => at(t).closest<HTMLElement>('#touch button')?.dataset.k;
      this.held = new Set(all.flatMap((t) => key(t) ?? []));
      if (e.type === 'touchstart' && [...e.changedTouches].some((t) => key(t) === 'item')) this.itemHit = true;
      this.draw();
    };
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) document.addEventListener(t, sync, { passive: false });
    for (const el of [zone, ...buttons]) el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  clear() { this.down.clear(); this.held.clear(); this.itemHit = false; this.swipe.reset(); this.draw(); }

  /** started: タッチ操作ではスタート後に自動でアクセルを踏む */
  read(started: boolean): Controls {
    const c = noControls(), d = (k: string) => (this.down.has(k) || this.held.has(k) ? 1 : 0);
    c.brake = d('brake'); c.throttle = d('up') || (this.touch && started && !c.brake ? 1 : 0);
    c.steer = d('right') - d('left') || this.swipe.steer; c.drift = !!d('drift'); c.item = this.itemHit; this.itemHit = false;
    return c;
  }
}

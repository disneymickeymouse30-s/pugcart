import { noControls, type Controls } from './kart';
import { Swipe } from './swipe';

const KEYS: Record<string, string> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyE: 'item', KeyX: 'item',
};

export class Input {
  touch = false;
  readonly swipe = new Swipe();
  private down = new Set<string>(); private itemHit = false;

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
    this.draw = () => {
      zone.classList.toggle('on', this.swipe.id !== null);
      knob.style.transform = `translateX(${this.swipe.x - this.swipe.origin}px)`; wheel.style.left = `${this.swipe.origin}px`;
    };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (!this.active() || !this.swipe.start(e.pointerId, e.clientX)) return;
      try { zone.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ }
      wheel.style.top = `${e.clientY}px`; this.draw();
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== this.swipe.id) return; this.swipe.move(e.pointerId, e.clientX); if (Math.abs(this.swipe.steer) > 0.5) zone.classList.add('used'); this.draw(); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zone.addEventListener(t, (e) => { this.swipe.end(e.pointerId); this.draw(); });
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    document.querySelectorAll<HTMLElement>('#touch button').forEach((b) => {
      const k = b.dataset.k!;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ } b.classList.add('on'); if (k === 'item') this.itemHit = true; this.down.add(k); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); this.down.delete(k); });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }
  clear() { this.down.clear(); this.itemHit = false; this.swipe.reset(); this.draw(); document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on')); }

  /** started: タッチ操作ではスタート後に自動でアクセルを踏む */
  read(started: boolean): Controls {
    const c = noControls(), d = (k: string) => (this.down.has(k) ? 1 : 0);
    c.brake = d('brake'); c.throttle = d('up') || (this.touch && started && !c.brake ? 1 : 0);
    c.steer = d('right') - d('left') || this.swipe.steer; c.drift = !!d('drift'); c.item = this.itemHit; this.itemHit = false;
    return c;
  }
}

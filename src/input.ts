import { noControls, type Controls } from './kart';

const KEYS: Record<string, string> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyE: 'item', KeyX: 'item',
};

export class Input {
  touch = false;
  private down = new Set<string>(); private itemHit = false;

  constructor(private active: () => boolean, onPause: () => void) {
    addEventListener('keydown', (e) => {
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { onPause(); return; }
      const k = KEYS[e.code]; if (!k || !this.active()) return;
      e.preventDefault(); if (k === 'item' && !e.repeat) this.itemHit = true; this.down.add(k);
    });
    addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) this.down.delete(k); });
    addEventListener('blur', () => this.clear());
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touch) { this.touch = true; document.body.classList.add('touch'); } }, true);
    document.querySelectorAll<HTMLElement>('#touch button').forEach((b) => {
      const k = b.dataset.k!;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ } b.classList.add('on'); if (k === 'item') this.itemHit = true; this.down.add(k); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); this.down.delete(k); });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }
  clear() { this.down.clear(); this.itemHit = false; document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on')); }

  /** started: タッチ操作ではスタート後に自動でアクセルを踏む */
  read(started: boolean): Controls {
    const c = noControls(), d = (k: string) => (this.down.has(k) ? 1 : 0);
    c.brake = d('brake'); c.throttle = d('up') || (this.touch && started && !c.brake ? 1 : 0);
    c.steer = d('right') - d('left'); c.drift = !!d('drift'); c.item = this.itemHit; this.itemHit = false;
    return c;
  }
}

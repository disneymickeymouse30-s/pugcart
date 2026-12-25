import type { RaceEvent } from './race';

/** 効果音も曲もすべてその場で合成する。曲はこのゲームのための自作フレーズ */
const note = (n: number) => 440 * 2 ** ((n - 69) / 12);
// 祭ばやし風。8分音符×16、0は休符
const LEAD = [
  [74, 0, 76, 79, 81, 0, 79, 76, 74, 76, 0, 71, 69, 0, 71, 0],
  [74, 0, 76, 79, 83, 81, 0, 79, 81, 0, 86, 0, 83, 81, 79, 0],
  [86, 0, 83, 81, 0, 79, 81, 0, 76, 79, 0, 76, 74, 0, 71, 0],
  [69, 71, 74, 0, 76, 74, 0, 79, 76, 0, 74, 71, 74, 0, 0, 0],
];
const ROOTS = [[43, 40], [43, 45], [48, 43], [45, 38]];

export class Sound {
  muted = false;
  private ac?: AudioContext; private out!: GainNode; private noise!: AudioBuffer;
  private eng?: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode };
  private step = 0; private next = 0; private playing = false; private fast = false;

  /** ブラウザの制限により、最初の操作で呼ぶ */
  unlock() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      const ac = (this.ac = new AudioContext());
      this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : 0.5;
      const comp = ac.createDynamicsCompressor(); this.out.connect(comp).connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.schedule(), 60);
    } catch { /* 音が使えない環境では無音で続行 */ }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.5, this.ac.currentTime, 0.03); }
  suspend(on: boolean) { if (this.ac) void (on ? this.ac.suspend() : this.ac.resume()); }
  music(on: boolean, fast = false) { this.fast = fast; if (on && !this.playing) { this.step = 0; this.next = 0; } this.playing = on; }

  private tone(f0: number, f1: number, t: number, len: number, vol: number, type: OscillatorType = 'square') {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  private hiss(t: number, len: number, vol: number, freq: number, type: BiquadFilterType = 'bandpass') {
    const ac = this.ac!, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }

  private schedule() {
    const ac = this.ac!; if (!this.playing || ac.state !== 'running') return;
    if (this.next < ac.currentTime) this.next = ac.currentTime + 0.05;
    const dur = 60 / (this.fast ? 176 : 152) / 2;
    while (this.next < ac.currentTime + 0.2) {
      const t = this.next, bar = Math.floor(this.step / 16) % 4, i = this.step % 16, root = ROOTS[bar][i >> 3];
      const l = LEAD[bar][i];
      if (l) { this.tone(note(l), note(l), t, dur * 1.7, 0.075, 'square'); this.tone(note(l + 12), note(l + 12), t, dur, 0.03, 'triangle'); }
      if (i % 2 === 0) this.tone(note(root), note(root), t, dur * 1.5, 0.2, 'triangle');
      else for (const c of [12, 19, 24]) this.tone(note(root + c), note(root + c), t, dur * 0.6, 0.026, 'sawtooth');
      if (i % 4 === 0) this.tone(150, 45, t, 0.14, 0.38, 'sine');
      if (i % 8 === 4 || (bar === 3 && i > 12)) this.hiss(t, 0.11, 0.16, 1900);
      this.hiss(t, 0.03, i % 2 ? 0.05 : 0.025, 8000, 'highpass');
      this.next += dur * (i % 2 ? 0.92 : 1.08); this.step++;
    }
  }

  engine(speed: number, on: boolean, boost: boolean) {
    if (!this.ac) return;
    const ac = this.ac;
    if (!this.eng) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(this.out); o.start(); o2.start(); this.eng = { o, o2, f, g };
    }
    const t = ac.currentTime, v = 48 + Math.abs(speed) * 3.1 + (boost ? 26 : 0), e = this.eng;
    e.o.frequency.setTargetAtTime(v, t, 0.05); e.o2.frequency.setTargetAtTime(v * 0.502, t, 0.05);
    e.f.frequency.setTargetAtTime(260 + Math.abs(speed) * 22, t, 0.05); e.g.gain.setTargetAtTime(on ? 0.085 : 0, t, 0.08);
  }

  bark(pitch = 1, delay = 0) {
    if (!this.ac) return; const t = this.ac.currentTime + delay;
    this.tone(520 * pitch, 190 * pitch, t, 0.13, 0.22, 'sawtooth'); this.hiss(t, 0.09, 0.2, 1100 * pitch);
  }
  click() { if (this.ac) this.tone(620, 880, this.ac.currentTime, 0.07, 0.12); }

  play(e: RaceEvent) {
    if (!this.ac) return; const t = this.ac.currentTime;
    switch (e.type) {
      case 'count': if (e.n > 0) this.tone(440, 440, t, 0.22, 0.2); else { this.tone(880, 880, t, 0.55, 0.22); this.bark(1, 0.05); this.bark(1.15, 0.25); } break;
      case 'hop': this.tone(260, 480, t, 0.08, 0.08); break;
      case 'driftBoost': case 'pad': case 'bone': this.hiss(t, 0.55, 0.32, 900); this.tone(220, 760, t, 0.35, 0.1, 'sawtooth'); break;
      case 'jump': this.tone(300, 800, t, 0.25, 0.09, 'triangle'); break;
      case 'trick': this.bark(1.35); break;
      case 'land': case 'wall': case 'bump': this.tone(150, 50, t, 0.14, 0.28, 'sine'); this.hiss(t, 0.08, 0.14, 500); break;
      case 'bag': [660, 830, 990].forEach((f, i) => this.tone(f, f, t + i * 0.05, 0.09, 0.08)); break;
      case 'gotItem': [780, 1170].forEach((f, i) => this.tone(f, f, t + i * 0.08, 0.16, 0.1)); break;
      case 'mud': case 'ball': this.tone(700, 240, t, 0.16, 0.13); break;
      case 'bounce': this.tone(320, 620, t, 0.07, 0.12, 'triangle'); break;
      case 'splat': this.hiss(t, 0.2, 0.25, 420); break;
      case 'hit': this.bark(1.7); this.bark(1.5, 0.14); this.tone(500, 90, t, 0.6, 0.12); break;
      case 'blanket': case 'blocked': this.hiss(t, 0.3, 0.14, 2600); this.tone(400, 640, t, 0.25, 0.08, 'triangle'); break;
      case 'howl': this.tone(330, 700, t, 0.4, 0.2, 'sawtooth'); this.tone(700, 420, t + 0.4, 0.9, 0.18, 'sawtooth'); break;
      case 'lap': [660, 880, 1100].forEach((f, i) => this.tone(f, f, t + i * 0.09, 0.16, 0.12)); break;
      case 'finish': [587, 740, 880, 1175, 880, 1175].forEach((f, i) => this.tone(f, f, t + i * 0.13, 0.28, 0.14)); this.bark(1, 0.9); this.bark(1, 1.15); break;
    }
  }
}

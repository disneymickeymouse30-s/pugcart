import * as THREE from 'three';
import { bone, Builder, shiny } from './build';
import { Particles } from './particles';
import type { KartModel } from './models';
import { DISPLAY } from './world';

const SPOTS: [number, number][] = [[0, 1.9], [-3.3, 1.15], [3.3, 0.6]];
const CONFETTI = ['#ffc94a', '#e4452f', '#fff3dc', '#6ff0dc', '#ff8fa8'];

/** 表彰式の舞台 */
export class Podium {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 90);
  private fx = new Particles(); private cast: { m: KartModel; y: number; rank: number }[] = [];
  private cup: THREE.Mesh; private t = 0; private drop = 0;

  constructor() {
    const s = this.scene; s.background = new THREE.Color('#4a2748');
    s.add(new THREE.HemisphereLight('#fff3e0', '#7a4468', 2)); const l = new THREE.DirectionalLight('#ffe9c0', 2.8); l.position.set(4, 9, 9); s.add(l);
    // 放射状に広がる光
    const rays = new Builder();
    for (let i = 0; i < 12; i++) rays.cone(i % 2 ? '#7a3a62' : '#643058', [Math.sin(i / 12 * Math.PI * 2) * 15, 2.6 + Math.cos(i / 12 * Math.PI * 2) * 15, -9], [3.4, 30, 0.02], [0, 0, Math.PI - i / 12 * Math.PI * 2]);
    const rm = rays.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), false); s.add(rm);

    const b = new Builder();
    b.cyl('#33203a', [0, -0.5, 0], [30, 1, 30]).cyl('#e4452f', [0, 0.02, 0.6], [7.6, 0.06, 5]);
    SPOTS.forEach(([x, h], i) => {
      b.box('#fff3dc', [x, h / 2, 0], [3.1, h, 3.8]).box(['#ffc94a', '#cfd3dd', '#d08a55'][i], [x, h + 0.04, 0], [3.25, 0.14, 3.95]);
      const tex = document.createElement('canvas'); tex.width = 256; tex.height = 128; const g = tex.getContext('2d')!;
      g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#33201f'; g.font = `104px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 128, 70);
      const map = new THREE.CanvasTexture(tex); map.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.7, h * 0.85), new THREE.MeshBasicMaterial({ map })); p.position.set(x, h / 2, 1.91); s.add(p);
    });
    for (const x of [-6.4, 6.4]) { b.cyl('#fff3dc', [x, 2.6, -1.5], [0.2, 5.2, 0.2]); bone(b, '#ffc94a', [x, 5.4, -1.5], 1.3, 0.24); }
    s.add(b.mesh(shiny));

    // 優勝トロフィー：金のエサ皿と骨の取っ手
    const c = new Builder(), gold = '#ffc12e';
    c.add(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.42, 0.16], [0.12, 0.24], [0.12, 0.6], [0.5, 0.75], [0.72, 1.3], [0.62, 1.3], [0.42, 0.85], [0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), 26), gold);
    for (const x of [-1, 1]) { c.cyl('#fff6e2', [x * 0.86, 1, 0], [0.075, 0.5, 0.075]); for (const y of [0.74, 1.26]) for (const z of [-1, 1]) c.ball('#fff6e2', [x * 0.86 + z * 0.07, y, 0], 0.105); }
    c.ball('#e4452f', [0, 0.98, 0.56], [0.12, 0.1, 0.06]); for (const x of [-0.14, 0, 0.14]) c.ball('#e4452f', [x, 1.14 - Math.abs(x) * 0.3, 0.63], 0.05);
    this.cup = c.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.25 })); s.add(this.cup, this.fx.points);
  }

  /** order: 総合順位順のモデル。me: プレイヤーの順位（0始まり） */
  set(order: KartModel[], me: number) {
    this.clear(); this.t = 0; this.fx.clear();
    const put = (m: KartModel, x: number, y: number, z: number, rank: number, ry: number) => {
      m.root.position.set(x, y, z); m.root.rotation.set(0, ry, 0); m.root.scale.setScalar(1); m.root.visible = true; this.scene.add(m.root); this.cast.push({ m, y, rank });
    };
    SPOTS.forEach(([x, h], i) => put(order[i], x, h + 0.1, 0, i, -x * 0.09));
    // 表彰台に届かなくても、手前で見守る
    if (me > 2) put(order[me], -4.6, 0.05, 3.6, me, 0.75);
  }
  clear() { for (const { m } of this.cast) { this.scene.remove(m.root); m.root.position.set(0, 0, 0); m.root.rotation.set(0, 0, 0); m.head.rotation.set(0, 0, 0); } this.cast = []; }

  update(dt: number) {
    this.t += dt; const t = this.t;
    for (const { m, y, rank } of this.cast) {
      const win = rank === 0, hop = rank < 3 ? Math.abs(Math.sin(t * (win ? 5 : 3.6) + rank)) * (win ? 0.42 : 0.16) : 0;
      m.root.position.y = y + hop; m.head.rotation.z = Math.sin(t * 3 + rank * 2) * (win ? 0.2 : 0.1); m.head.rotation.x = rank > 2 ? 0.22 : win ? -0.16 : 0;
    }
    // トロフィーは上から降りてきて頭上で回る
    const q = Math.min(1, t / 1.6), e = 1 - (1 - q) ** 3; this.cup.position.set(0, 11 - e * 5.3 + Math.sin(t * 2) * 0.08, 0.1); this.cup.rotation.y = t * 1.5;
    this.drop += dt * 34;
    while (this.drop > 1) { this.drop--; this.fx.emit((Math.random() - 0.5) * 17, 9, (Math.random() - 0.5) * 6 + 1, CONFETTI[Math.floor(Math.random() * 5)], 0.17, 2.4, 1.1, -1.4); }
    this.fx.update(dt);
  }

  render(r: THREE.WebGLRenderer, w: number, h: number, pixelHeight: number) {
    const port = w / h < 0.9, c = this.camera; c.aspect = w / h; this.fx.setHeight(pixelHeight * 1.6);
    c.position.set(0, 3.9, port ? 34 : 21); c.lookAt(0, 2.7, 0);
    // 順位表と重ならない位置へずらす
    c.setViewOffset(w, h, port ? 0 : w * 0.235, port ? h * 0.29 : 0, w, h); c.updateProjectionMatrix(); r.render(this.scene, c);
  }
}

import * as THREE from 'three';
import { Builder, matte } from './build';
import { dogHead } from './models';
import { RACERS } from './racers';
import { canvasTex, DISPLAY, type Ctx } from './world';

type Draw = (g: CanvasRenderingContext2D) => void;
export const TOP = 128, LOW_Y = -8;

/** おうちの部屋：コースをぐるりと囲む4枚の壁と天井。壁は 北(+z)・東(+x)・南・西 の順 */
export function room({ track, scene, cx, cz }: Ctx, walls: { draw: Draw; w: number; h: number; n: number }[], ceil: Draw) {
  const hx = (Math.max(...track.px) - Math.min(...track.px)) / 2 + 44, hz = (Math.max(...track.pz) - Math.min(...track.pz)) / 2 + 44, H = TOP - LOW_Y;
  const at = [[cx, cz + hz, Math.PI, hx], [cx + hx, cz, -Math.PI / 2, hz], [cx, cz - hz, 0, hx], [cx - hx, cz, Math.PI / 2, hz]];
  walls.forEach((q, i) => {
    const map = canvasTex(q.w, q.h, q.draw); map.wrapS = THREE.RepeatWrapping; map.repeat.x = q.n;
    const [x, z, r, half] = at[i], m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, H), new THREE.MeshBasicMaterial({ map })); m.position.set(x, LOW_Y + H / 2, z); m.rotation.y = r; scene.add(m);
  });
  const map = canvasTex(256, 256, ceil); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(hx / 45, hz / 45);
  const c = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map })); c.position.set(cx, TOP, cz); scene.add(c);
  return { x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz };
}

/** 文字の板。正面は +z */
export function label(text: string, w: number, h: number, bg: string, ink: string, vertical = false) {
  const k = 512 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vertical) { const s = Math.min(W * 0.74, H / (text.length + 0.4)); g.font = `${s}px ${DISPLAY}`; [...text].forEach((c, i) => g.fillText(c, W / 2, H / 2 + (i - (text.length - 1) / 2) * s * 1.06, W * 0.9)); }
    else { g.font = `${H * 0.62}px ${DISPLAY}`; g.fillText(text, W / 2, H * 0.53, W * 0.9); }
  }) }));
}

/** すわった犬。原点はおしりの下、正面は +z。s は頭の大きさ */
export function sitter(i: number, s: number, paws = true) {
  const r = RACERS[i], root = new THREE.Group(), b = new Builder(), head = dogHead(r); head.scale.setScalar(s); head.position.y = s * 1.05;
  b.ball(r.look.coat, [0, s * 0.62, 0], [s * 0.62, s * 0.74, s * 0.54]).ball(r.look.chest ?? r.look.coat, [0, s * 0.62, s * 0.3], [s * 0.4, s * 0.52, s * 0.3]);
  for (const x of [-1, 1]) { b.ball(r.look.coat, [x * s * 0.42, s * 0.16, s * 0.42], [s * 0.2, s * 0.15, s * 0.34]); if (paws) b.ball(r.look.coat, [x * s * 0.42, s * 0.6, s * 0.44], [s * 0.15, s * 0.32, s * 0.16], [-0.7, 0, x * 0.2]); }
  b.add(new THREE.TorusGeometry(s * 0.42, s * 0.1, 8, 20), r.look.scarf ?? r.color, { p: [0, s * 1.08, s * 0.04], r: [Math.PI / 2, 0, 0] });
  root.add(b.mesh(matte), head); return { root, head };
}

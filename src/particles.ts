import * as THREE from 'three';

/** 使い回し式のパーティクル */
export class Particles {
  readonly points: THREE.Points;
  private n = 700; private i = 0;
  private pos = new Float32Array(this.n * 3); private col = new Float32Array(this.n * 4); private size = new Float32Array(this.n);
  private vel = new Float32Array(this.n * 3); private life = new Float32Array(this.n); private max = new Float32Array(this.n);
  private c = new THREE.Color();

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { h: { value: 800 } },
      vertexShader: 'attribute vec4 col; attribute float size; uniform float h; varying vec4 c; void main(){ c = col; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = size * h / -p.z; }',
      fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || c.a < .01) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(.5,.38,d)); }',
    }));
    this.points.frustumCulled = false;
  }
  setHeight(h: number) { (this.points.material as THREE.ShaderMaterial).uniforms.h.value = h; }
  emit(x: number, y: number, z: number, color: string, size: number, life: number, spread = 1, up = 1) {
    const i = (this.i = (this.i + 1) % this.n), r = () => (Math.random() - 0.5) * 2 * spread;
    this.pos.set([x, y, z], i * 3); this.vel.set([r(), up + Math.random() * spread, r()], i * 3);
    this.c.set(color).convertLinearToSRGB(); this.col.set([this.c.r, this.c.g, this.c.b, 1], i * 4);
    this.size[i] = size; this.life[i] = this.max[i] = life;
  }
  clear() { this.life.fill(0); }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.col[i * 4 + 3] = 0; continue; }
      this.life[i] -= dt; this.vel[i * 3 + 1] -= 4 * dt;
      for (let a = 0; a < 3; a++) this.pos[i * 3 + a] += this.vel[i * 3 + a] * dt;
      this.col[i * 4 + 3] = Math.max(0, this.life[i] / this.max[i]) * 0.9;
    }
    for (const k of ['position', 'col', 'size']) this.points.geometry.attributes[k].needsUpdate = true;
  }
}

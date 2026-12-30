// LES ÉTINCELLES DES SORTS (gameplay/objects/magic.js, `Sparks`) : un seul nuage de points lumineux, dans le décor simple comme dans le réaliste.
import * as THREE from './three.js';

const MAX = 420;
const TS = 16;

/** Matière des points lumineux : ronds, doux au bord, ils s'ajoutent à ce qui est derrière. */
export function glowDots(size) {
  const spot = document.createElement('canvas');
  spot.width = spot.height = 32;
  const c = spot.getContext('2d');
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.25, 'rgba(255,255,255,.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  return new THREE.PointsMaterial({ size, map: new THREE.CanvasTexture(spot), vertexColors: true, transparent: true, depthWrite: false, blending: 2 /* THREE.AdditiveBlending */ });
}

export class SparkCloud {
  constructor(scene) {
    const g = new THREE.BufferGeometry();
    this.at = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
    this.tint = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
    g.setAttribute('position', this.at);
    g.setAttribute('color', this.tint);
    this.points = new THREE.Points(g, glowDots(0.26));
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
    this.points.visible = false;
    this.colors = new Map();
    scene.add(this.points);
  }

  color(css) {
    if (!this.colors.has(css)) this.colors.set(css, new THREE.Color(css));
    return this.colors.get(css);
  }

  /** @param {object[]} list  gerbes visibles en ce moment */
  show(list) {
    this.points.visible = list.length > 0;
    if (!list.length) return;
    let n = 0;
    for (const e of list) e.each((x, y, z, css, force, size) => {
      if (n >= MAX) return;
      const c = this.color(css);
      const k = force * size * 1.3;
      this.at.array.set([x / TS, z / TS, y / TS], n * 3);
      this.tint.array.set([c.r * k, c.g * k, c.b * k], n++ * 3);
    });
    this.points.geometry.setDrawRange(0, n);
    this.at.needsUpdate = this.tint.needsUpdate = true;
  }
}

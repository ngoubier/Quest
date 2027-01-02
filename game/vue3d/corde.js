// Ce qui se tend ou s'étale dans la vue 3D : la corde du grappin (`rope`) et le regard de celui qu'on suit (`fan`).
import * as THREE from './three.js';

const TS = 16;
const UP = new THREE.Vector3(0, 1, 0);
const MAX = 24; // rayons d'un éventail, au plus

export class Lines {
  constructor(scene) {
    const g = new THREE.CylinderGeometry(0.028, 0.028, 1, 6);
    g.translate(0, 0.5, 0);
    this.rope = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#d8b070' }));
    this.rope.castShadow = true;
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MAX + 1) * 3), 3));
    f.setAttribute('fade', new THREE.BufferAttribute(Float32Array.from({ length: MAX + 1 }, (_, i) => (i ? 0 : 1)), 1));
    f.setIndex(Array.from({ length: MAX - 1 }, (_, i) => [0, i + 1, i + 2]).flat());
    this.fan = new THREE.Mesh(f, new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float fade;varying float vF;void main(){vF=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 tint;varying float vF;void main(){gl_FragColor=vec4(tint,mix(0.16,0.55,vF));}',
    }));
    this.fan.renderOrder = 1;
    for (const m of [this.rope, this.fan]) (m.frustumCulled = m.visible = false), scene.add(m);
    this.a = new THREE.Vector3();
    this.b = new THREE.Vector3();
    this.cold = new THREE.Color('#ffd76a');
    this.hot = new THREE.Color('#ff4a2c');
  }

  show(world) {
    const { rope, fan, a, b } = this;
    rope.visible = fan.visible = false;
    for (const e of world.entities) {
      if (e.dead) continue;
      const r = e.rope;
      if (r) {
        a.set(r.from.x / TS, r.from.h / TS, r.from.y / TS);
        b.set(r.to.x / TS, r.to.h / TS, r.to.y / TS).sub(a);
        rope.position.copy(a);
        rope.scale.y = Math.max(0.01, b.length());
        rope.quaternion.setFromUnitVectors(UP, b.normalize());
        rope.visible = true;
      }
      const f = e.fan;
      if (!f) continue;
      const P = fan.geometry.attributes.position;
      P.setXYZ(0, f.x / TS, 0.1, f.y / TS);
      const n = Math.min(MAX, f.pts.length);
      for (let i = 0; i < n; i++) P.setXYZ(i + 1, f.pts[i][0] / TS, 0.1, f.pts[i][1] / TS);
      P.needsUpdate = true;
      fan.geometry.setDrawRange(0, (n - 1) * 3);
      fan.material.uniforms.tint.value.copy(this.cold).lerp(this.hot, Math.min(1, f.heat * 1.5));
      fan.visible = true;
    }
  }
}

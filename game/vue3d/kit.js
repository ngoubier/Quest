// Boîte à outils des modèles 3D : on assemble des formes rondes colorées, attachées à des articulations.
import * as THREE from './three.js';
import { lit } from './light.js';

const E = new THREE.Euler();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const M = new THREE.Matrix4();
export const tint = (hex, f) => { const c = new THREE.Color(hex); return `#${(f >= 0 ? c.lerp(new THREE.Color('#fff'), f) : c.multiplyScalar(1 + f)).getHexString()}`; };

/** Une articulation : ses formes tournent ensemble autour de son pivot. Coordonnées dans l'espace du modèle. */
class Part {
  constructor(name, pivot, parent) { Object.assign(this, { name, pivot, parent, solid: [], glow: [] }); }
  put(geo, color, pos, scale = [1, 1, 1], rot = [0, 0, 0], glow = false) {
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i));
    geo.deleteAttribute('uv');
    geo.applyMatrix4(M.compose(V.set(pos[0] - this.pivot[0], pos[1] - this.pivot[1], pos[2] - this.pivot[2]), Q.setFromEuler(E.set(...rot)), S.set(...scale)));
    const c = new THREE.Color(color);
    const n = geo.attributes.normal;
    const a = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const k = glow ? 1 : 0.88 + 0.12 * n.getY(i); a.set([c.r * k, c.g * k, c.b * k], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (glow ? this.glow : this.solid).push(geo);
    return this;
  }
  /** Boule (ou œuf) : centre, rayons. */
  ball(color, x, y, z, rx, ry = rx, rz = rx, rot, glow) { const r = Math.max(rx, ry, rz); const n = this.lite ? (r > 0.45 ? 14 : r > 0.25 ? 11 : r > 0.12 ? 8 : r > 0.06 ? 6 : 4) : r > 0.45 ? 24 : r > 0.18 ? 18 : r > 0.07 ? 12 : 8; return this.put(new THREE.SphereGeometry(1, n, this.lite && n < 6 ? 2 : Math.ceil(n * 0.6 + (this.lite ? 0 : n * 0.1))), color, [x, y, z], [rx, ry, rz], rot, glow); }
  _sides(r) { return this.lite ? (r > 0.3 ? 14 : r > 0.12 ? 10 : r > 0.03 ? 6 : 3) : r > 0.15 ? 18 : 10; }
  /** Cylindre ou cône (rayon haut, rayon bas, hauteur), centré. */
  cyl(color, x, y, z, r1, r0, h, rot, glow) { return this.put(new THREE.CylinderGeometry(r1, r0, h, this._sides(Math.max(r0, r1)), 1, this.lite && Math.max(r0, r1) < 0.03), color, [x, y, z], [1, 1, 1], rot, glow); }
  box(color, x, y, z, w, h, d, rot, r = 0.25, glow) { const c = Math.min(w, h, d) * r; return this.put(this.lite && c < 0.035 ? new THREE.BoxGeometry(w, h, d) : new THREE.RoundedBoxGeometry(w, h, d, this.lite ? 1 : 2, c), color, [x, y, z], [1, 1, 1], rot, glow); }
  ring(color, x, y, z, r, t, rot, glow) { return this.put(new THREE.TorusGeometry(r, t, this.lite ? 4 : 6, this.lite ? 12 : 20), color, [x, y, z], [1, 1, 1], rot, glow); }
  /** Forme de révolution : profil [[rayon, hauteur], ...] de bas en haut. */
  lathe(color, pts, z = 0, sx = 1, sz = 1) { return this.put(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20), color, [0, 0, z], [sx, 1, sz]); }
  /** Tuyau courbe qui s'affine. */
  tube(color, pts, r0, r1 = r0, glow) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const n = pts.length * (this.lite ? 2 : 4);
    const m = this.lite ? (r0 < 0.06 ? 3 : 5) : 8;
    const g = new THREE.TubeGeometry(curve, n, 1, m);
    const p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n); const r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; V.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, V.x, V.y, V.z); } }
    this.put(g, color, [0, 0, 0], [1, 1, 1], [0, 0, 0], glow);
    this.ball(color, ...pts[0], r0, r0, r0, undefined, glow);
    return this.ball(color, ...pts[pts.length - 1], r1, r1, r1, undefined, glow);
  }
  /** Deux yeux ronds : blanc, pupille, reflet. */
  eyes(y, z, dx, r, { white = '#ffffff', pupil = '#1a1a22', glow = false, look = 0.55 } = {}) {
    for (const s of [-1, 1]) {
      if (white) this.ball(white, s * dx, y, z, r, r * 1.1, r * 0.6, undefined, glow);
      const k = white ? look : 1;
      this.ball(pupil, s * dx, y, z + (white ? r * 0.38 : 0), r * k, r * k * 1.25, r * (white ? 0.4 : 0.5));
      this.ball('#ffffff', s * dx - r * 0.2, y + r * 0.35, z + r * (white ? 0.72 : 0.42), r * 0.2, r * 0.2, r * 0.15, undefined, true);
    }
    return this;
  }
  brows(color, y, z, dx, w, tilt) { for (const s of [-1, 1]) this.box(color, s * dx, y, z, w, w * 0.3, w * 0.4, [0, 0, s * tilt]); return this; }
}

export class Kit {
  /** `lite` : formes à peu de facettes, pour ce qu'on pose par dizaines (props.js). */
  constructor({ lite = false } = {}) { this.parts = []; this.lite = lite; }
  part(name, x = 0, y = 0, z = 0, parent = null) { const p = new Part(name, [x, y, z], parent); p.lite = this.lite; this.parts.push(p); return p; }
  done() {
    return this.parts.map((p) => ({ name: p.name, pivot: p.pivot, parent: p.parent, solid: p.solid.length ? THREE.mergeGeometries(p.solid) : null, glow: p.glow.length ? THREE.mergeGeometries(p.glow) : null }));
  }
}

// ------------------------------------------------------------------ matières communes
/** Lumière rasante sur les bords : les rondeurs se détachent du décor. */
const rim = { value: 0.34 };
/** Force de cette lumière : faible dans une grotte. */
export const setRim = (v) => (rim.value = v);
const withRim = (m) => { m.onBeforeCompile = (s) => { s.uniforms.rim = rim; s.fragmentShader = 'uniform float rim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += rim * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5) * (diffuseColor.rgb + 0.12);\n#include <opaque_fragment>'); }; return lit(m); };
/** Matière de silhouette : ne se dessine que derrière le décor, et jamais sous le sol. */
export function behind(o) {
  const m = new THREE.MeshBasicMaterial({ ...o, depthFunc: 6 /* GreaterDepth */, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying float vUp;\n${s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.0)).y;')}`;
    s.fragmentShader = `varying float vUp;\n${s.fragmentShader.replace('void main() {', 'void main() {\nif (vUp < 0.08) discard;')}`;
  };
  return m;
}
export const MAT = {
  solid: withRim(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
  glow: lit(new THREE.MeshBasicMaterial({ vertexColors: true })),
  glass: lit(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.38, shininess: 90, specular: '#ffffff', depthWrite: false })),
  ghost: withRim(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72 })),
  flash: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  behind: Object.fromEntries(Object.entries({ hero: '#b8f0a0', foe: '#ff9a8a', other: '#ffe9b0' }).map(([k, color]) => [k, behind({ color })])),
};

/** Fabrique un exemplaire posable dans la scène ; les géométries sont partagées. */
export function instance(parts, { glass = false } = {}) {
  const g = new THREE.Group();
  const j = {};
  for (const p of parts) {
    const o = new THREE.Group();
    const par = p.parent ? parts.find((q) => q.name === p.parent) : null;
    o.position.set(...p.pivot);
    if (par) o.position.sub(V.set(...par.pivot));
    o.userData.rest = o.position.clone();
    for (const [geo, mat] of [[p.solid, glass ? MAT.glass : MAT.solid], [p.glow, MAT.glow]]) {
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.userData.mat = mat;
      m.castShadow = !glass;
      m.receiveShadow = !glass && mat !== MAT.glow;
      o.add(m);
    }
    (par ? j[par.name] : g).add(o);
    j[p.name] = o;
  }
  return { group: g, j };
}

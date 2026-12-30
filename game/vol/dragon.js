// AZURINE EN VOL : un corps d'une seule pièce qui ondule du cou à la queue, deux grandes ailes articulées, et le héros sur son dos.
// Elle avance vers -z ; la droite est +x. La tête et les pattes sont celles de la dragonne du jeu.
import * as THREE from '../vue3d/three.js';
import { Kit, instance, tint } from '../vue3d/kit.js';
import { buildModel, humanAnim } from '../vue3d/models.js';
import '../vue3d/models2.js';

const { sin, cos, PI, max, min, abs, floor } = Math;
const mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SKIN = '#3f8ad0', DARK = '#285f9c', BELLY = '#f0e6b8', GOLD = '#ffce5a';

const RIM = 'outgoingLight += 0.42 * pow(max(0.0, 1.0 - saturate(dot(normalize(vViewPosition), normal))), 3.0) * (diffuseColor.rgb + 0.15);\n#include <opaque_fragment>';
/** Matière des personnages : couleurs du jeu, lumière rasante sur les bords. `scales` : des écailles. */
export const skinMat = ({ scales = false, thin = false } = {}) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: scales ? 0.5 : 0.72, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', thin ? 'outgoingLight += diffuseColor.rgb * 0.22;\n#include <opaque_fragment>' : RIM);
    if (!scales) return;
    s.vertexShader = `attribute vec2 skin; varying vec2 vSkin;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = skin;')}`;
    s.fragmentShader = `varying vec2 vSkin;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vSkin; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 f = vec2(fract(p.x) - 0.5, fract(p.y)); float d = length(vec2(f.x * 1.05, f.y * 0.62));
  float w = 1.0 - smoothstep(0.35, 1.0, fwidth(vSkin.y) * 1.6); diffuseColor.rgb *= 1.0 + w * (0.13 * (1.0 - smoothstep(0.2, 0.55, d)) - 0.2 * smoothstep(0.42, 0.6, d)); }`)}`;
  };
  m.customProgramCacheKey = () => `vol:${scales}:${thin}`;
  return m;
};
const solid = skinMat(), glow = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Un modèle du jeu, avec la matière du vol. */
export const actor = (parts) => { const a = instance(parts); a.group.traverse((o) => { if (o.isMesh) { o.material = o.userData.mat.isMeshBasicMaterial ? glow : solid; o.castShadow = true; o.receiveShadow = !o.userData.mat.isMeshBasicMaterial; } }); return a; };

// le dos, de la nuque à la pointe de la queue : [hauteur, profondeur, rayon]
const BACK = [[1.12, -3.05, 0.25], [0.98, -2.55, 0.27], [0.56, -1.85, 0.37], [0.12, -1.05, 0.58], [0, -0.1, 0.69], [0.02, 0.8, 0.58], [0.06, 1.6, 0.4], [0.02, 2.6, 0.27], [-0.02, 3.6, 0.17], [0, 4.6, 0.09], [0.06, 5.4, 0.035]];
const RINGS = 72, SIDES = 18;

export function dragon(who) {
  const root = new THREE.Group();
  // ---------------------------------------------------------------- le corps
  const rest = []; for (let i = 0; i <= RINGS; i++) { const t = (i / RINGS) * (BACK.length - 1), k = min(BACK.length - 2, floor(t)), f = t - k; const p = [k - 1, k, k + 1, k + 2].map((q) => BACK[max(0, min(BACK.length - 1, q))]);
    rest.push([0, 1, 2].map((n) => 0.5 * (2 * p[1][n] + (p[2][n] - p[0][n]) * f + (2 * p[0][n] - 5 * p[1][n] + 4 * p[2][n] - p[3][n]) * f * f + (3 * p[1][n] - p[0][n] - 3 * p[2][n] + p[3][n]) * f ** 3))); }
  const n = (RINGS + 1) * (SIDES + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  const c = new THREE.Color(), cs = new THREE.Color(SKIN), cd = new THREE.Color(DARK), cb = new THREE.Color(BELLY), ct = new THREE.Color(tint(SKIN, 0.2));
  let len = 0; for (let i = 0; i <= RINGS; i++) { if (i) len += Math.hypot(rest[i][0] - rest[i - 1][0], rest[i][1] - rest[i - 1][1]);
    for (let j = 0; j <= SIDES; j++) { const k = i * (SIDES + 1) + j, a = (j / SIDES) * PI * 2, up = cos(a); // a = 0 : le haut du dos
      c.copy(cs).lerp(cd, smooth(0.55, 1, up) * 0.55).lerp(ct, smooth(0.1, -0.4, up) * 0.5).lerp(cb, smooth(-0.52, -0.66, up)); if (up < -0.6) c.multiplyScalar(0.94 + 0.08 * (i % 3 === 0 ? -1 : 0.4));
      c.toArray(col, k * 3); uv[k * 2] = (j / SIDES) * 14; uv[k * 2 + 1] = len * 5.2;
      if (i < RINGS && j < SIDES) idx.push(k, k + 1, k + SIDES + 1, k + 1, k + SIDES + 2, k + SIDES + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skin', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const body = new THREE.Mesh(g, skinMat({ scales: true })); body.frustumCulled = false; body.castShadow = body.receiveShadow = true; root.add(body);

  // crête : des écailles dressées, plus petites vers la queue, avec une place pour le héros
  const cone = new THREE.ConeGeometry(0.5, 1, 7); cone.translate(0, 0.42, 0); cone.scale(0.32, 1, 1);
  const spines = []; for (let i = 3; i < RINGS - 2; i += 2) if (i < 19 || i > 31) spines.push(i);
  const crest = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.45 }), spines.length); crest.frustumCulled = false; crest.castShadow = true; root.add(crest);

  // ---------------------------------------------------------------- tête et pattes : le modèle du jeu
  const parts = buildModel('dragonne'), keep = (names) => { const a = actor(parts.filter((p) => names.includes(p.name)).map((p) => ({ ...p, parent: null }))); return a; };
  const head = new THREE.Group(), hm = keep(['head']); hm.j.head.position.set(0, -0.06, -0.06); hm.group.rotation.y = PI; hm.group.scale.setScalar(2.05); head.add(hm.group); root.add(head);
  const legs = keep(['a', 'b', 'c', 'd']); legs.group.rotation.y = PI; legs.group.scale.setScalar(1.75); legs.group.position.y = -0.78; root.add(legs.group);
  for (const [q, z] of [['a', 0.36], ['b', 0.36], ['c', -0.5], ['d', -0.5]]) { legs.j[q].position.z = z; legs.j[q].position.y = 0.4; }
  // la pointe de la queue
  const tipKit = new Kit(), tp = tipKit.part('tip'); tp.ball(GOLD, 0, 0, 0.3, 0.17, 0.05, 0.42).ball(GOLD, -0.16, 0, 0.18, 0.1, 0.045, 0.26, [0, -0.6, 0]).ball(GOLD, 0.16, 0, 0.18, 0.1, 0.045, 0.26, [0, 0.6, 0]); const tip = actor(tipKit.done()).group; root.add(tip);

  // ---------------------------------------------------------------- les ailes
  const N = 7, PATCH = 4, per = (N + 1) * (N + 1), wn = per * PATCH, wings = [];
  const wingSkin = skinMat({ thin: true });
  const wc = [new THREE.Color('#5f9fe0'), new THREE.Color('#a9dcff'), new THREE.Color('#c9b4ff')];
  for (const s of [-1, 1]) { const P = new Float32Array(wn * 3), C = new Float32Array(wn * 3), I = [];
    for (let k = 0; k < PATCH; k++) for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const q = k * per + a * (N + 1) + b, u = b / N, v = a / N; c.copy(wc[0]).lerp(wc[1], smooth(0, 0.75, v)).lerp(wc[2], smooth(0.7, 1, v) * 0.75).multiplyScalar(0.8 + 0.25 * sin(u * PI)); c.toArray(C, q * 3);
      if (a < N && b < N) { const f = [q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1]; I.push(...(s > 0 ? f : f.reverse())); } }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(C, 3)); w.setIndex(I); const m = new THREE.Mesh(w, wingSkin); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m); wings.push({ s, P, geo: w }); }
  const stick = new THREE.CylinderGeometry(0.5, 1, 1, 9); stick.translate(0, 0.5, 0);
  const bones = new THREE.InstancedMesh(stick, new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.55 }), 14), knobs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), bones.material, 6);
  for (const m of [bones, knobs]) { m.frustumCulled = false; m.castShadow = true; root.add(m); }

  // ---------------------------------------------------------------- le héros, en selle
  const seat = new THREE.Group(); root.add(seat);
  const sk = new Kit(), sp = sk.part('s'); sp.ball('#a83a6a', 0, 0, 0, 0.4, 0.13, 0.5).ring('#f4dc8a', 0, -0.02, 0, 0.42, 0.035, [PI / 2, 0, 0]).tube('#f4dc8a', [[-0.4, 0, -0.1], [-0.72, -0.3, -0.14], [-0.74, -0.7, -0.16]], 0.04).tube('#f4dc8a', [[0.4, 0, -0.1], [0.72, -0.3, -0.14], [0.74, -0.7, -0.16]], 0.04); seat.add(actor(sk.done()).group);
  const hero = actor(buildModel(who)); hero.group.rotation.y = PI; hero.group.position.set(0, -0.14, 0); hero.group.scale.setScalar(1.05); seat.add(hero.group);

  // ---------------------------------------------------------------- à chaque image
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  const line = Array.from({ length: RINGS + 1 }, () => new THREE.Vector3()); let phase = 0, sway = 0, lift = 0, up = 0;
  const bone = (i, a, b, r) => { D.copy(b).sub(a); const l = D.length() || 1; D.multiplyScalar(1 / l); Q.setFromUnitVectors(UP, D); M.compose(a, Q, S.set(r, l, r)); bones.setMatrixAt(i, M); };
  const v3 = () => new THREE.Vector3(), W = [0, 1].map(() => ({ S: v3(), E: v3(), W: v3(), T: [v3(), v3(), v3()], H: v3() }));
  /** `turn`, `climb` : -1 à 1 ; `beat` : force du battement (0 : elle plane). Renvoie la phase de l'aile (0 à 1). */
  const update = (time, dt, { turn = 0, climb = 0, beat = 1, fast = 0, joy = 0 } = {}) => {
    const was = phase; phase += dt * mix(2.6, 6.4, beat) * (1 + fast * 0.35); sway += (turn - sway) * min(1, dt * 2.4); lift += (climb - lift) * min(1, dt * 2.4); up += ((joy > 0 ? 1 : 0) - up) * min(1, dt * 8);
    const amp = mix(0.13, 0.62, beat), pump = -cos(phase) * amp * 0.16;
    for (let i = 0; i <= RINGS; i++) { const [y, z, r] = rest[i], back = max(0, z - 0.7), front = max(0, -z - 0.9);
      line[i].set(-sway * back * back * 0.062 + sway * front * front * 0.12 + sin(time * 1.7 - z * 0.8) * back * 0.045, y + pump + sin(phase - 1.1 - back * 0.75) * back * 0.055 * (0.5 + amp) - lift * back * back * 0.05 + lift * front * 0.2 - pump * front * 0.8, z); line[i].r = r; }
    for (let i = 0; i <= RINGS; i++) { D.copy(line[min(RINGS, i + 1)]).sub(line[max(0, i - 1)]).normalize(); A.set(0, 1, 0).cross(D).normalize(); B.copy(D).cross(A); const { r } = line[i], wide = 1 + 0.1 * smooth(0.45, 0.6, r);
      for (let j = 0; j <= SIDES; j++) { const k = (i * (SIDES + 1) + j) * 3, a = (j / SIDES) * PI * 2, x = -sin(a) * wide, y = cos(a) * (cos(a) < 0 ? 0.92 : 1); for (let q = 0; q < 3; q++) { const e = q === 0 ? 'x' : q === 1 ? 'y' : 'z', o = A[e] * x + B[e] * y; pos[k + q] = line[i][e] + o * r; nor[k + q] = o; } } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    spines.forEach((i, q) => { D.copy(line[i + 1]).sub(line[i - 1]).normalize(); E.set(Math.asin(max(-1, min(1, -D.y))) + 0.42, Math.atan2(D.x, D.z), 0, 'YXZ'); Q.setFromEuler(E); const r = line[i].r, h = 0.16 + r * 0.55; A.copy(line[i]); A.y += r * 0.9; M.compose(A, Q, S.set(h * 0.9, h, h * 0.8)); crest.setMatrixAt(q, M); }); crest.instanceMatrix.needsUpdate = true;
    head.position.copy(line[1]); head.rotation.set(-0.12 + lift * 0.22 + sin(time * 0.9) * 0.04, -sway * 0.35, -sway * 0.12);
    tip.position.copy(line[RINGS]); D.copy(line[RINGS]).sub(line[RINGS - 3]).normalize(); tip.rotation.set(-Math.asin(D.y), Math.atan2(D.x, D.z), 0, 'YXZ');
    for (const [q, a, o] of [['a', 1.25, 0], ['b', 1.25, 1], ['c', 1.5, 2], ['d', 1.5, 3]]) legs.j[q].rotation.x = a + sin(time * 1.8 + o) * 0.06; legs.group.position.y = -0.78 + pump;
    // ailes : l'épaule mène, le poignet puis les doigts suivent en retard
    W.forEach((w, q) => { const s = q ? 1 : -1, bank = -s * sway * 0.12, a1 = 0.24 + sin(phase) * amp + bank, a2 = 0.02 + sin(phase - 0.75) * amp * 1.05 + bank, a3 = -0.1 + sin(phase - 1.35) * amp * 1.15 + bank, fold = max(0, -cos(phase)) * 0.22 * beat;
      w.S.set(s * 0.44, 0.3 + pump, -0.85); w.E.set(cos(a1) * 1.35 * s, sin(a1) * 1.35, -0.42).add(w.S); w.W.set(cos(a2) * 1.75 * s, sin(a2) * 1.75, -0.3 + fold).add(w.E);
      [[0.12, 3.1], [0.62, 2.95], [1.12, 2.6]].forEach(([yaw, l], i) => { const y = yaw + fold * 0.9 + fast * 0.22, a = a3 - i * 0.07; w.T[i].set(cos(a) * cos(y) * l * s, sin(a) * cos(y) * l - 0.12 * i, sin(y) * l).add(w.W); }); w.H.set(s * 0.42, 0.12 + pump, 1.15);
      const { P, geo } = wings[q], puff = -cos(phase) * amp * 0.5 + 0.1, edge = [[w.T[0], w.T[1]], [w.T[1], w.T[2]], [w.T[2], w.E], [w.E, w.S]];
      for (let k = 0; k < PATCH; k++) for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const u = b / N, bow = 4 * u * (1 - u), v = (a / N) * (1 - 0.17 * bow * (k < 3 ? 1 : 0.6)); let r, e;
        if (k < 2) (r = w.W), (e = A.copy(edge[k][0]).lerp(edge[k][1], u));
        else if (k === 2) (r = B.copy(w.W).lerp(w.E, u)), (e = A.copy(w.T[2]).lerp(D.copy(w.H).lerp(w.T[2], 0.36), u));
        else (r = B.copy(w.E).lerp(w.S, u)), (e = A.copy(D.copy(w.H).lerp(w.T[2], 0.36)).lerp(w.H, u));
        const o = (k * per + a * (N + 1) + b) * 3; P[o] = mix(r.x, e.x, v); P[o + 1] = mix(r.y, e.y, v) + puff * bow * v * 0.5; P[o + 2] = mix(r.z, e.z, v); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      const o = q * 7; bone(o, w.S, w.E, 0.13); bone(o + 1, w.E, w.W, 0.1); w.T.forEach((t, i) => bone(o + 2 + i, w.W, t, 0.062 - i * 0.006)); bone(o + 5, w.W, A.copy(w.W).add(B.set(s * 0.1, 0.18, -0.4)), 0.05); bone(o + 6, w.E, A.copy(w.H).lerp(w.T[2], 0.36), 0.035);
      [[w.S, 0.17], [w.E, 0.105], [w.W, 0.095]].forEach(([p, r], i) => { M.compose(p, Q.set(0, 0, 0, 1), S.set(r, r, r)); knobs.setMatrixAt(q * 3 + i, M); }); });
    bones.instanceMatrix.needsUpdate = knobs.instanceMatrix.needsUpdate = true;
    // le héros se penche dans les virages, sa cape vole
    seat.position.set(0, 0.6 + pump, -0.72); const { j } = hero; humanAnim(j, { t: time, walk: 0, move: 0, arms: 0, attack: null, glide: 0, side: 0 });
    j.legL.rotation.set(-0.85, 0, -0.95); j.legR.rotation.set(-0.85, 0, 0.95); j.armL.rotation.x = j.armR.rotation.x = mix(-0.95, -2.75, up); j.armL.rotation.z = -0.35 * up; j.armR.rotation.z = 0.35 * up;
    hero.group.rotation.set(0.16 + fast * 0.2 - lift * 0.1, PI, 0); seat.rotation.z = -sway * 0.16; if (j.cape) (j.cape.rotation.x = 0.75 + sin(time * 9) * 0.09 + sin(time * 5.3) * 0.08 + fast * 0.3), (j.cape.rotation.z = sway * 0.3 + sin(time * 4) * 0.05); if (j.tip) j.tip.rotation.x = -0.35 + sin(time * 7) * 0.1; j.head.rotation.y = -sway * 0.3;
    return floor(phase / (2 * PI)) !== floor(was / (2 * PI)); // vrai une fois par battement
  };
  return { root, head, update, tips: () => W.map((w) => w.T[0]) };
}

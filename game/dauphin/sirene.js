// LA SIRÈNE (fille) ET LE TRITON (garçon) : le héros sous la mer. Son visage, ses cheveux libres, sa tunique verte, et une longue queue d'écailles qui ondule.
// Même contrat que `dolphin` (corps.js) : elle avance vers -z ; la droite est +x. Tout suit une seule ligne, du cou au bout de la queue.
import * as THREE from '../vue3d/three.js';
import { Kit, tint } from '../vue3d/kit.js';
import { PEOPLE } from '../vue3d/models.js';
import { mix, sea, smooth } from './lac.js';

const { sin, cos, PI, max, min, floor, abs, hypot } = Math;
/** Du cou au bout de la queue : [profondeur, hauteur, largeur, épaisseur]. */
const TORSO = [[-0.9, 0.08, 0.09, 0.09], [-0.8, 0.06, 0.14, 0.13], [-0.68, 0.03, 0.225, 0.18], [-0.48, 0.02, 0.25, 0.2], [-0.22, 0.02, 0.23, 0.185], [0.06, 0.02, 0.24, 0.2]];
const TAIL = [[-0.1, 0.02, 0.25, 0.21], [-0.03, 0.02, 0.268, 0.226], [0.16, 0.02, 0.292, 0.25], [0.45, 0.02, 0.285, 0.25], [0.8, 0.02, 0.235, 0.215], [1.2, 0.02, 0.165, 0.155], [1.55, 0.02, 0.1, 0.1], [1.82, 0.02, 0.06, 0.055], [1.95, 0.02, 0.03, 0.03]];
const END = 1.84, SHOULDER = -0.66, NECK = -0.86;
const LOOKS = {
  f: { from: '#ff6f9c', to: '#9a5ae0', fin: '#ffb8dc', hair: PEOPLE.heroine.hair, locks: 15, long: 1.25 },
  m: { from: '#2fc48a', to: '#1f7fc4', fin: '#c8f79a', hair: PEOPLE.player.hair, locks: 13, long: 0.5 },
};

/** Les écailles : une petite image qui se répète, multipliée par la couleur de la queue. */
const scales = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, 128, 128); // de la pointe vers la taille : chaque rang couvre le suivant
  for (let r = 4; r >= -1; r--) for (let i = -1; i < 3; i++) { const cx = i * 64 + (r & 1 ? 32 : 0) + 32, cy = r * 32, g = x.createRadialGradient(cx, cy, 4, cx, cy, 42); g.addColorStop(0, '#dcdcdc'); g.addColorStop(0.7, '#ffffff'); g.addColorStop(0.9, '#ffffff'); g.addColorStop(1, '#8e8e8e'); x.beginPath(); x.arc(cx, cy, 41, 0, PI * 2); x.fillStyle = g; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; return t; };
const material = (o, glow = 0.5) => { const m = sea(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), { lit: 0.2, dim: 0.8 }), f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('if(vAt.y<0.0){vec2 cp', `outgoingLight+=${glow.toFixed(2)}*pow(max(0.0,1.0-saturate(dot(normalize(vViewPosition),normal))),3.0)*(diffuseColor.rgb+0.25);\nif(vAt.y<0.0){vec2 cp`); }; m.customProgramCacheKey = () => `lac:sirene:${glow}`; return m; };

/** Courbe douce qui passe par les points d'un profil. */
const along = (prof, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (prof.length - 1), k = min(prof.length - 2, floor(t)), f = t - k, p = [k - 1, k, k + 1, k + 2].map((q) => prof[max(0, min(prof.length - 1, q))]); return [0, 1, 2, 3].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * f + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * f * f + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * f ** 3)); });

/** @param {{ sex?: 'f'|'m', scale?: number }} o */
export function mermaid({ sex = 'f', scale = 1.16 } = {}) {
  const look = LOOKS[sex === 'f' ? 'f' : 'm'], who = PEOPLE[sex === 'f' ? 'heroine' : 'player'], root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(scale);
  const SOFT = material({ roughness: 0.75 }, 0.3), SCALY = material({ roughness: 0.32, metalness: 0.15, map: scales() }, 0.75), FIN = material({ roughness: 0.35, transparent: true, opacity: 0.93 }, 0.8);
  const C = (h) => new THREE.Color(h), c = new THREE.Color(), cf = C(look.from), ct = C(look.to), cl = C(look.fin), gold = C('#ffcf4a');
  const add = (geo, mat, to = body) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.frustumCulled = false; to.add(m); return m; };
  const buffers = (n, idx) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3), 3), K = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', K); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx); return { g, P, K }; };

  // ---------------------------------------------------------------- la ligne du corps : `put` y pose un point, `seat` y pose un objet
  let phase = 0, bend = 0, arch = 0, amp = 0.05, reach = 0, time = 0;
  const mid = (z, y, out) => { const q = max(0, z + 0.25), f = max(0, -z - 0.25); return out.set(-bend * q * q * 0.15 + bend * f * f * 0.16, y + sin(phase - z * 1.5) * amp * (q ** 1.3 * 1.15 + 0.1) - arch * q * q * 0.13 + arch * f * f * 0.2 + sin(phase + 1.6) * amp * f * 0.3, z); };
  const o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3();
  const frame = (z, y) => { mid(z - 0.06, y, a); mid(z + 0.06, y, b); D.copy(b).sub(a).normalize(); R.set(0, 1, 0).cross(D).normalize(); N.copy(D).cross(R); return mid(z, y, o); };
  const seat = (g, z, y = 0.02) => { g.position.copy(frame(z, y)); g.rotation.set(-Math.asin(max(-1, min(1, D.y))), Math.atan2(D.x, D.z), 0, 'YXZ'); };

  // ---------------------------------------------------------------- le buste et la queue : deux tuyaux qui suivent la ligne
  const SIDES = 22, pipe = (prof, rings, mat, paint) => { const rest = along(prof, rings), idx = [], W = SIDES + 1; for (let i = 0; i < rings; i++) for (let j = 0; j < SIDES; j++) { const k = i * W + j; idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    const { g, P, K } = buffers((rings + 1) * W, idx), uv = new Float32Array((rings + 1) * W * 2); rest.forEach(([z], i) => { for (let j = 0; j <= SIDES; j++) { const k = i * W + j, u = (j / SIDES) * PI * 2; paint(c, z, cos(u)); c.toArray(K.array, k * 3); uv[k * 2] = (j / SIDES) * 7; uv[k * 2 + 1] = z * 4.2; } }); if (mat.map) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); add(g, mat);
    return () => { rest.forEach(([z, y, w, h], i) => { frame(z, y); for (let j = 0; j <= SIDES; j++) { const u = (j / SIDES) * PI * 2, x = -sin(u) * w, v = cos(u) * h; P.setXYZ(i * W + j, o.x + R.x * x + N.x * v, o.y + R.y * x + N.y * v, o.z + R.z * x + N.z * v); } }); P.needsUpdate = true; g.computeVertexNormals(); const Q = g.attributes.normal; for (let i = 0; i <= rings; i++) { const p = i * W, q = p + SIDES, x = Q.getX(p) + Q.getX(q), y = Q.getY(p) + Q.getY(q), z = Q.getZ(p) + Q.getZ(q), l = hypot(x, y, z) || 1; Q.setXYZ(p, x / l, y / l, z / l); Q.setXYZ(q, x / l, y / l, z / l); } }; };
  const tunic = C(who.body), dark = C(who.bodyDark), skin = C(who.skin);
  const torso = pipe(TORSO, 16, SOFT, (k, z, up) => (z < -0.79 ? k.copy(skin) : k.copy(dark).lerp(tunic, smooth(-0.7, 0.1, up))));
  const tail = pipe(TAIL, 46, SCALY, (k, z, up) => k.copy(cf).lerp(ct, smooth(0.1, 1.7, z)).lerp(cl, smooth(-0.35, -0.95, up) * 0.55));
  const belt = new THREE.Group(); body.add(belt); { const k = new Kit(), p = k.part('b'); p.ring('#ffcf4a', 0, 0, 0, 0.262, 0.03); for (let i = 0; i < 12; i++) { const u = (i / 12) * PI * 2; p.ball(i % 2 ? '#ffe9a0' : look.fin, sin(u) * 0.262, cos(u) * 0.262, 0.05, 0.044, 0.044, 0.07); } p.ball('#fff6e4', 0, -0.29, 0, 0.06, 0.05, 0.06); const m = add(k.done()[0].solid, SOFT, belt); m.scale.set(1, 0.84, 1); }
  const collar = new THREE.Group(); body.add(collar); { const k = new Kit(); k.part('c').ring('#e8d9a0', 0, 0, 0, 0.135, 0.022); add(k.done()[0].solid, SOFT, collar); }

  // ---------------------------------------------------------------- les voiles : la grande nageoire, celles des hanches. Ils continuent l'ondulation de la queue
  const veil = (s, shape, z0, rays, flex) => { const n = 12, m = 28, W = m + 1, idx = [], rest = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = i * W + j; idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); } const { g, P, K } = buffers((n + 1) * W, idx); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n, u = j / m, [x, y, z] = shape(t, u); rest.push([s * x, y, z, t, u]); const ray = 0.5 + 0.5 * cos(u * PI * 2 * rays); c.copy(ct).lerp(cl, smooth(0.05, 1, hypot(x, z) / 1.05) * 0.85).multiplyScalar(0.8 + 0.28 * ray); c.toArray(K.array, (i * W + j) * 3); } add(g, FIN);
    return () => { rest.forEach(([x, y, z, t], i) => { frame(z0 + z, 0.02); const lag = sin(phase - (z0 + z) * 1.5 - abs(x) * 1.9) * amp * flex * (abs(x) + z * 0.5); P.setXYZ(i, o.x + R.x * x + N.x * (y + lag), o.y + R.y * x + N.y * (y + lag), o.z + R.z * x + N.z * (y + lag)); }); P.needsUpdate = true; g.computeVertexNormals(); }; };
  const lobe = (t, u) => { const r = t ** 0.85, e = mix(1.62, 0.1, u), len = mix(0.42, 1, max(0, sin(min(1, 0.16 + u * 1.02) * PI)) ** 0.8) * 1.12 * (1 - 0.035 * (1 - cos(u * PI * 10)) * t); return [sin(e) * r * len * 0.9, 0, cos(e) * r * len * 0.95 - 0.06]; };
  const hip = (t, u) => [0.24 + t * mix(0.36, 0.14, u) , -0.04 - t * 0.1, mix(0, 0.3, u) + t * mix(0.2, 0.5, u) + sin(u * PI) * t * t * 0.12];
  const veils = [-1, 1].flatMap((s) => [veil(s, lobe, END, 5, 3.2), veil(s, hip, 0.1, 3, 2.2)]);

  // ---------------------------------------------------------------- la tête : le visage du héros, sans capuchon
  const head = new THREE.Group(), face = new THREE.Group(); body.add(head); head.add(face); face.rotation.y = PI; face.scale.setScalar(1.06);
  { const k = new Kit(), h = k.part('h'), sk = who.skin, hr = look.hair; h.ball(sk, 0, 0, 0, 0.3, 0.275, 0.275); h.eyes(0.005, 0.262, 0.105, 0.052, { white: null }).ball(tint(sk, -0.06), 0, -0.055, 0.285, 0.035, 0.03, 0.035);
    for (const s of [-1, 1]) { h.ball(tint(sk, -0.18), s * 0.295, -0.03, 0, 0.05, 0.065, 0.04); h.ball(tint(sk, -0.05).replace(/^#(..)..../, '#$17a70'), s * 0.175, -0.075, 0.205, 0.045, 0.028, 0.03, [0, s * 0.6, 0]); h.ball('#a8504a', s * 0.026, -0.113, 0.25, 0.032, 0.012, 0.018, [0, 0, s * 0.35]); }
    h.brows(tint(hr, -0.25), 0.085, 0.262, 0.105, 0.085, 0.04); h.ball(hr, 0, 0.045, -0.055, 0.325, 0.295, 0.29); for (const [x, y, r] of [[-0.19, 0.14, 0.1], [-0.07, 0.18, 0.105], [0.07, 0.175, 0.105], [0.19, 0.14, 0.1]]) h.ball(hr, x, y, 0.165 - abs(x) * 0.22, r, r * 0.62, r * 0.85, [0.5, 0, -x * 2]);
    if (sex === 'f') { for (const s of [-1, 1]) { h.ball(hr, s * 0.285, -0.03, 0.02, 0.07, 0.17, 0.1); for (const [dx, dy, q] of [[0.045, 0.03, -0.9], [0.052, 0.008, -1.25]]) h.box('#20160f', s * (0.105 + dx), 0.025 + dy, 0.263, 0.034, 0.011, 0.012, [0, s * 0.35, s * -q * 0.4]); } }
    for (let i = 0; i < 5; i++) { const q = i * PI * 0.4, [X, Y, Z] = [0.27, 0.19, 0.06]; h.ball('#ffd35a', X + sin(q) * 0.022, Y + cos(q) * 0.055, Z - sin(q) * 0.05, 0.028, 0.045, 0.03, [-q, 0, 0]); } // l'étoile de mer dans les cheveux
    add(k.done()[0].solid, SOFT, face); }

  // ---------------------------------------------------------------- les cheveux : des mèches qui flottent derrière
  const locks = (() => { const n = look.locks, S = 8, M = 6, idx = [], L = []; for (let l = 0; l < n; l++) { const q = (l / (n - 1) - 0.5) * 2, row = l % 3, base = l * (S + 1) * (M + 1); L.push({ x: sin(q * 1.25) * 0.25, y: 0.06 + cos(q * 1.25) * (0.06 + row * 0.07) , z: 0.02 + row * 0.05, q, row, len: look.long * (0.8 + 0.25 * sin(l * 2.3) - abs(q) * 0.12), r: sex === 'f' ? 0.092 - row * 0.008 : 0.1 }); for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const k = base + i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); } }
    const { g, P, K } = buffers(n * (S + 1) * (M + 1), idx), hc = C(look.hair), hi = C('#b8692c'); for (let l = 0, k = 0; l < n; l++) for (let i = 0; i <= S; i++) for (let j = 0; j <= M; j++) c.copy(hc).lerp(hi, 0.1 + 0.4 * (i / S) * (l % 2) + 0.1 * (l % 3)).toArray(K.array, k++ * 3); add(g, SOFT, head);
    return () => { let k = 0; for (const { x, y, z, q, row, len, r } of L) for (let i = 0; i <= S; i++) { const t = i / S, e = t * len, w = e * (sex === 'f' ? 0.17 : 0.1), px = x * (1 + t * 0.35) + sin(time * 2.1 + e * 3.4 + q * 2) * w * 0.55 - bend * e * e * 0.3, py = y - t * t * 0.02 + 0.06 * sin(min(1, t * 2.5) * PI / 2) * (look.long > 1 ? 1 : 0.4) + sin(time * 2.7 - e * 4 + row * 1.7 + q) * w * 0.6 - arch * e * e * 0.16, pz = z + e, rr = r * (1 - t ** 2.2) * (0.75 + 0.5 * sin(min(1, t * 2) * PI / 2)) + 0.004; for (let j = 0; j <= M; j++) { const u = (j / M) * PI * 2; P.setXYZ(k++, px + sin(u) * rr * 1.15, py + cos(u) * rr * 0.8, pz); } } P.needsUpdate = true; g.computeVertexNormals(); }; })();

  // ---------------------------------------------------------------- les bras : une brasse tranquille ; tendus devant pour filer et sauter
  const arms = [-1, 1].map((s) => { const g = new THREE.Group(), fore = new THREE.Group(), k = new Kit(), p = k.part('u'), f = k.part('f'); p.ball(who.body, 0, 0, 0, 0.095).tube(who.body, [[0, 0, 0], [0, 0, -0.13], [0, 0, -0.25]], 0.088, 0.078).ring('#e8d9a0', 0, 0, -0.25, 0.07, 0.016); f.tube(who.skin, [[0, 0, 0.02], [0, 0, -0.14], [0, 0, -0.27]], 0.06, 0.05).ring('#ffcf4a', 0, 0, -0.2, 0.052, 0.014).ball(who.skin, 0, 0, -0.34, 0.062, 0.042, 0.085).ball(who.skin, -s * 0.055, 0.005, -0.31, 0.024, 0.022, 0.045, [0, s * 0.5, 0]); const [U, F] = k.done(); add(U.solid, SOFT, g); add(F.solid, SOFT, fore); fore.position.z = -0.26; g.add(fore); const at = new THREE.Group(); at.add(g); body.add(at); g.position.x = s * 0.235; return { s, at, g, fore }; });

  /** `turn`, `lift` : -1 à 1 ; `beat` : force des coups de queue ; `fly` : elle saute hors de l'eau. Renvoie vrai à chaque battement. */
  const update = (t, dt, { turn = 0, lift = 0, beat = 0.5, fly = false } = {}) => {
    const was = phase, near = min(1, dt * 5); time = t; phase += dt * mix(2.6, 11, beat); bend += (turn - bend) * near; arch += (lift - arch) * near; amp += (mix(0.07, 0.17, beat) - amp) * min(1, dt * 4); reach += ((fly ? 1 : smooth(0.6, 0.85, beat)) - reach) * near;
    torso(); tail(); veils.forEach((f) => f()); seat(belt, -0.07); seat(collar, -0.8, 0.06);
    seat(head, NECK, 0.08); head.translateY(0.17); head.translateZ(-0.2); head.rotation.x += 0.16 + arch * 0.25 - reach * 0.05; head.rotation.y -= bend * 0.25; head.rotation.z = bend * -0.1; locks();
    const stroke = sin(phase * 0.5); for (const { s, at, g, fore } of arms) { seat(at, SHOULDER, 0.04); const out = mix(1.75 + stroke * 0.55 + bend * s * 0.35, 0.16, reach); g.rotation.set(0, -s * out, 0); g.rotation.x = mix(-0.25 - cos(phase * 0.5) * 0.14, 0.1, reach); fore.rotation.set(0, s * mix(0.5 - stroke * 0.3, 0.28, reach), 0); }
    return floor(phase / (2 * PI)) !== floor(was / (2 * PI)); };
  update(0, 1); return { root, body, update };
}

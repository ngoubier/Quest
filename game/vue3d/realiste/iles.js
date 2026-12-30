// Le ciel des îles volantes (étape 4 de Sylvelune) : sol découpé, falaises qui pendent dans le vide, ponts de nuages, grand vent, mer de nuages.
// Appelé par sylve.js, qui garde l'herbe, les arbres et les objets.
import * as THREE from '../three.js';
import { L } from './matieres.js';
import { fbm, hash, paint, range, smooth, vnoise, weld } from './atelier.js';

const { sin, cos, PI, hypot, floor, min, max } = Math;
const RIM = 0.6; // contour des îles dans la carte des zones : 0 au milieu de la terre, 1 en plein ciel
const FLOW = 26; // filets de vent
export const inAir = (n) => n === 'sky' || n === 'sky_rim' || n === 'cloud' || n === 'gale';

/** `s` : ce que sylve.js a déjà préparé (W, H, name, at, level, mats, env, add, many, world, root, mobile, nest). */
export function* isles(s) {
  const { W, H, name, at, level, mats, env, add, many, world, root, mobile } = s;
  const air = (x, z) => at(1, x, z), land = (x, y) => { const n = name(x, y); return n != null && !inAir(n); };
  const slope = (x, z) => { const e = 0.12, a = (air(x + e, z) - air(x - e, z)) / (2 * e), b = (air(x, z + e) - air(x, z - e)) / (2 * e); return [a, b, a * a + b * b]; };
  /** Ramène un point sur le bord arrondi de son île : [x, z, direction du vide]. */
  const snap = (x, z) => { let d = slope(x, z); for (let i = 0; i < 6; i++) { d = slope(x, z); const k = max(-0.25, min(0.25, (air(x, z) - RIM) / max(0.15, d[2]))); x -= d[0] * k; z -= d[1] * k; } const l = hypot(d[0], d[1]) || 1; return [x, z, d[0] / l, d[1] / l]; };

  // le dessus : une grille dont les points du bord sont ramenés sur le contour
  { const q = mobile ? 3 : 4, P = [], I = [], at0 = new Map(); for (let b = 0; b < H; b++, yield) for (let a = 0; a < W; a++) { if (!range(9).some((k) => land(a + (k % 3) - 1, b + floor(k / 3) - 1))) continue;
    const pt = (i, j) => { const key = j * (W * q + 1) + i; if (!at0.has(key)) { let x = i / q, z = j / q, y = level(x, z), v = air(x, z); if (v > RIM) { const d = slope(x, z); if (d[2] > 0.01) ([x, z] = snap(x, z)), (y = -0.03); } at0.set(key, [P.length / 3, v]); P.push(x, y, z); } return at0.get(key); };
    for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const [A, B, C, D] = [pt(a * q + i, b * q + j), pt(a * q + i + 1, b * q + j), pt(a * q + i, b * q + j + 1), pt(a * q + i + 1, b * q + j + 1)]; for (const t of [[A, C, B], [B, C, D]]) if (t.some((v) => v[1] <= RIM)) I.push(...t.map((v) => v[0])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, mats.soil, { cast: false }); yield; }

  // les falaises : de la terre, puis de la roche en gradins, qui se resserre vers le bas
  const edge = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (land(a, b)) for (const [u, v, p, o] of [[0, 1, [a, b + 1], [a + 1, b + 1]], [0, -1, [a + 1, b], [a, b]], [1, 0, [a + 1, b + 1], [a + 1, b]], [-1, 0, [a, b], [a, b + 1]]]) if (!land(a + u, b + v)) edge.push([p, o]);
  const rim = []; { const seg = mobile ? 3 : 4, rows = mobile ? 9 : 13, deep = (x, z) => 2.7 + fbm(x * 0.3, z * 0.3, 21) * 1.5, P = [], I = [], C = []; let n = 0;
    const col = new THREE.Color(), soilC = new THREE.Color('#5a4028'), rock = new THREE.Color('#8d8078'), dark = new THREE.Color('#5c5a72');
    for (const [p, o] of edge) { const k0 = P.length / 3; for (let i = 0; i <= seg; i++) { const [x, z, nx, nz] = snap(p[0] + (o[0] - p[0]) * i / seg, p[1] + (o[1] - p[1]) * i / seg); if (i < seg) rim.push([x, z, nx, nz]); const D = deep(x, z);
        for (let j = 0; j <= rows; j++) { const t = j / rows, y = -0.03 - D * t, w = (x + z) * 0.9 + (x - z) * 0.31, step = vnoise(w * 1.6, y * 2.4, 22) * 0.24 + vnoise(w * 4.1, y * 5.2, 23) * 0.09, out = j === 0 ? -0.12 : (0.05 + step * smooth(0, 0.15, t)) - t * t * 1.25 + (t < 0.16 ? 0.05 : 0);
          P.push(x + nx * out, y - (j === 0 ? 0.05 : 0) + (j === rows ? 0.2 : vnoise(w * 3, j, 24) * 0.05), z + nz * out);
          col.copy(soilC).lerp(rock, smooth(0.07, 0.17, t + vnoise(w * 3, 1, 25) * 0.04)).lerp(dark, smooth(0.35, 1, t) * 0.75).multiplyScalar(0.86 + vnoise(w * 2, y * 6, 26) * 0.2); C.push(col.r, col.g, col.b); } }
      for (let i = 0; i < seg; i++) for (let j = 0; j < rows; j++) { const k = k0 + i * (rows + 1) + j; I.push(k, k + 1, k + rows + 1, k + rows + 1, k + 1, k + rows + 2); } if (++n % 30 === 0) yield; }
    // sommets jumeaux recollés, sans perdre les couleurs
    const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setIndex(I); yield; const seen = new Map(); for (let i = 0; i < P.length; i += 3) { const k = `${P[i].toFixed(4)},${P[i + 1].toFixed(4)},${P[i + 2].toFixed(4)}`; if (!seen.has(k)) seen.set(k, i); } yield;
    const g = paint(weld(g0), '#ffffff', L.roche, 1), N = g.attributes.position, c = g.attributes.color; for (let i = 0; i < N.count; i++) { const k = seen.get(`${N.getX(i).toFixed(4)},${N.getY(i).toFixed(4)},${N.getZ(i).toFixed(4)}`); if (k != null) c.setXYZ(i, C[k], C[k + 1], C[k + 2]); } yield;
    mats.cliff = mats.solid.clone(); mats.cliff.onBeforeCompile = mats.solid.onBeforeCompile; mats.cliff.customProgramCacheKey = mats.solid.customProgramCacheKey; mats.cliff.side = THREE.DoubleSide; add(g, mats.cliff); yield; }
  // racines et mousse qui pendent du bord
  { const g = new THREE.CylinderGeometry(0.02, 0.005, 1, 4, 1); g.translate(0, -0.5, 0); const l = []; for (const [i, [x, z, nx, nz]] of rim.entries()) if (nz > 0.25 && hash(i, 1, 27) > 0.6) l.push([x + nx * 0.12, -0.12, z + nz * 0.12, 1.3, 0.25 + hash(i, 2, 27) ** 2 * 0.9, 1.3, 0, (hash(i, 3, 27) - 0.5) * 0.25, (hash(i, 4, 27) - 0.5) * 0.3, new THREE.Color(i % 3 ? '#5a7a3a' : '#6a4e34')]); yield* many(paint(g.toNonIndexed(), '#ffffff', L.feuillage), mats.solid, l, { cast: false }); }
  // le nid : des branches entrecroisées tout autour
  if (s.nest) { const g = new THREE.CylinderGeometry(0.035, 0.06, 1.5, 6, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + sin(P.getY(i) * 2.2) * 0.07); g.rotateZ(PI / 2); g.computeVertexNormals(); const l = []; for (const [i, [x, z, nx, nz]] of rim.entries()) for (const k of range(5)) { const h = (q) => hash(i * 5 + k, q, 28), off = -0.34 + h(1) * 0.42; l.push([x + nx * off, 0.0 + h(2) * 0.34, z + nz * off, 0.55 + h(3) * 0.35, 1.1, 1.1, Math.atan2(-nx, -nz) + (h(4) - 0.5) * 0.9, 0, (h(5) - 0.5) * 0.5, new THREE.Color(['#8a6a48', '#6e5238', '#a08058', '#7a6450'][k % 4])]); } yield* many(paint(g.toNonIndexed(), '#ffffff', L.ecorce, 1), mats.solid, l); }

  // ------------------------------------------------------------------ nuages
  mats.cloud = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMap: env, envMapIntensity: 0.55, emissive: '#6f86b4', emissiveIntensity: 0.34 });
  const puff = (seed) => { const g = new THREE.IcosahedronGeometry(1, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + fbm(x * 1.7 + seed * 5 + y, z * 1.7 + y * 1.3, seed) * 0.42; P.setXYZ(i, x * k, y * k, z * k); } g.deleteAttribute('uv'); return weld(g); };
  const puffs = []; for (const k of range(3)) { puffs.push(puff(k + 1)); yield; }
  // les ponts : le dessus est plat, juste au niveau des pieds. Ceux des moutons attendent, tout petits, d'être soufflés.
  const deck = [[], [], []], waits = [], growing = []; for (const e of world.entities) if (e.props?.to === 'cloud') for (const [x, y] of e.props.tiles) waits.push(y * W + x);
  const bank = (a, b, gale) => { const i = b * W + a, edgeOf = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([u, v]) => name(a + u, b + v) === 'sky' && !waits.includes((b + v) * W + a + u)); const put = (x, y, z, r, ry, k) => deck[floor(hash(x, z, 31) * 3)].push([x, y, z, r, ry, r, hash(x, z, 32) * 6.28, 0, 0, new THREE.Color(gale ? '#b9d2ee' : '#ffffff'), i || W * H, k]);
    for (const k of range(5)) put(a + 0.5 + (k ? (k % 2 ? 0.27 : -0.27) : 0), -0.2 + hash(a * 5 + k, b, 33) * 0.05, b + 0.5 + (k ? (k > 2 ? 0.27 : -0.27) : 0), 0.44, 0.235);
    for (const [u, v] of edgeOf) for (const q of [-0.3, 0.1, 0.42]) put(a + 0.5 + u * 0.5 + (v ? q : 0), -0.16 - hash(a + u, b * 3 + q * 9, 34) * 0.12, b + 0.5 + v * 0.5 + (u ? q : 0), 0.3 + hash(a * 3 + q * 9, b + v, 35) * 0.14, 0.25); };
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const n = name(a, b); if (n === 'cloud' || n === 'gale' || waits.includes(b * W + a)) bank(a, b, n === 'gale'); }
  yield; for (const [k, l] of deck.entries()) if (l.length) yield* many(puffs[k], mats.cloud, l, { cast: false });

  // la mer de nuages, loin en dessous
  { const far = [[], [], []], e = 20, cols = mobile ? 15 : 20, rows = mobile ? 11 : 15; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = -e + ((i + hash(i, j, 41)) / cols) * (W + e * 2), z = -e + ((j + hash(i, j, 42)) / rows) * (H + e * 2), r = 3.2 + hash(i, j, 43) * 3; far[floor(hash(i, j, 44) * 3)].push([x, -11.4 + hash(i, j, 45) * 1.6 + fbm(x * 0.12, z * 0.12, 46) * 1.4, z, r, r * 0.42, r * 0.85, hash(i, j, 47) * 6.28]); }
    mats.sea = new THREE.MeshStandardMaterial({ color: s.nest ? '#7c7ab4' : '#a9c4e6', roughness: 1, emissive: s.nest ? '#4a4a8c' : '#5f8fd0', emissiveIntensity: 0.3 }); for (const [k, l] of far.entries()) for (const m of yield* many(puffs[k], mats.sea, l, { cast: false, cell: 24 })) m.receiveShadow = false;
    mats.floor = new THREE.MeshBasicMaterial({ color: s.nest ? '#6c6cac' : '#7fb0e2' }); const g = new THREE.PlaneGeometry(W + 90, H + 90); g.rotateX(-PI / 2); g.translate(W / 2, -13, H / 2); add(g, mats.floor, { cast: false, recv: false }); yield; }
  // quelques cailloux qui flottent près des îles
  { const l = []; for (const [i, [x, z, nx, nz]] of rim.entries()) if (hash(i, 5, 48) > 0.95) { const d = 0.6 + hash(i, 6, 48) * 0.9, r = 0.09 + hash(i, 7, 48) * 0.2; if (air(x + nx * d, z + nz * d) > 0.97) l.push([x + nx * d, -0.6 - hash(i, 8, 48) * 1.6, z + nz * d, r, r * 0.8, r, i, i * 0.7, 0]); } yield* many(paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#8d8078', L.roche), mats.solid, l, { cast: false }); }

  // le grand vent : des filets d'air qui filent au-dessus du pont
  const gales = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (name(a, b) === 'gale') gales.push([a, b]);
  let wind = null; if (gales.length) { const g = new THREE.PlaneGeometry(1.7, 0.11, 16, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 1.7 + 0.5, w = sin(u * PI); P.setXYZ(i, P.getX(i), P.getY(i) * 0.4 + sin(u * 5.5) * 0.09, P.getY(i) * w); } g.rotateX(-0.5);
    mats.wind = new THREE.MeshBasicMaterial({ color: '#4f97cf', transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }); wind = new THREE.InstancedMesh(g, mats.wind, FLOW * (mobile ? 2 : 3)); wind.frustumCulled = false; wind.renderOrder = 6; root.add(wind); }
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
  /** À chaque image : le vent court, et les nuages soufflés gonflent. */
  const tick = (time, dt, still) => {
    if (wind) { for (let i = 0; i < wind.count; i++) { const life = (still ? 0.5 : time) * (0.55 + hash(i, 1, 51) * 0.4) + hash(i, 2, 52) * 9, turn = floor(life), q = life - turn, [a, b] = gales[floor(hash(i, turn, 53) * gales.length)]; V.set(a - 1.6 + q * 4.2, 0.18 + hash(i, turn, 54) * 0.95, b + hash(i, turn, 55)); S.setScalar(max(0.001, sin(q * PI)) * (0.7 + hash(i, 3, 56) * 0.6)); wind.setMatrixAt(i, M.compose(V, Q, S)); } wind.instanceMatrix.needsUpdate = true; }
    for (let i = growing.length - 1; i >= 0; i--) { const o = growing[i]; o.k = min(1, o.k + dt * 1.8); const e = o.k < 1 ? 1 + 2.2 * (o.k - 1) ** 3 + 1.2 * (o.k - 1) ** 2 : 1; for (const [m, n, home] of s.tagged[o.i] ?? []) { M.copy(home).scale(S.setScalar(max(0.001, e))); m.setMatrixAt(n, M); m.instanceMatrix.needsUpdate = true; } if (o.k >= 1) growing.splice(i, 1); }
  };
  const none = new THREE.Matrix4().makeScale(0, 0, 0); for (const i of waits) if (name(i % W, floor(i / W)) === 'sky') for (const [m, n] of s.tagged[i] ?? []) { m.setMatrixAt(n, none); m.instanceMatrix.needsUpdate = true; }
  return { tick, blow: (i) => { if (!waits.includes(i)) return false; growing.push({ i, k: 0 }); return true; } };
}

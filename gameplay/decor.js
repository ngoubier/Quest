// DÉCOR DES CARTES — ce qui habille un lieu sans rien changer au jeu : maisons, clôtures, fleurs, rochers…
//
//   carte.decor = {
//     place:   [['well', 12, 9], ['fence', 4, 8, 5]],   // [objet, colonne, ligne du coin haut gauche, répétition vers la droite]
//     scatter: [['flowers', 0.2], ['gears', 0.1, ['sol']]], // semé tout seul : part des cases libres ; toujours les mêmes cases
//     ground:  ['floor', 'floor_alt'],                   // sols où l'on peut semer
//     corners: ['barrel', 'crates'],                    // posés dans les coins des salles
//     clear:   [[x0, y0, x1, y1]],                       // zones où l'on ne sème rien de solide (tirs, blocs à pousser)
//     empty:   [[x0, y0, x1, y1]],                       // zones où l'on ne sème rien du tout
//   }
//   cfg.decor = { objet: { w, h, solid, span } }          // game/art/decor.js
//
// Un objet solide semé a toujours ses 8 voisines libres : il ne peut ni fermer un passage, ni coincer quelqu'un.
// Dans un donjon découpé en salles, pas d'objet solide semé là où il y a un boss, un bloc, un levier ou une cible.
// Rien n'est semé sur, ou contre, une porte, un coffre, un habitant, un monstre ou un mécanisme.

const PUZZLE = new Set(['boss', 'block', 'plate', 'lever', 'target', 'crystal', 'brazier', 'statue', 'locked']);

const mix = (x, y, n) => {
  let v = Math.imul(x + 71, 0x85ebca6b) ^ Math.imul(y + 137, 0xc2b2ae35) ^ Math.imul(n + 11, 0x9e3779b1);
  v = Math.imul(v ^ (v >>> 13), 0x27d4eb2d);
  v = Math.imul(v ^ (v >>> 15), 0x165667b1);
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
};
/** Bruit doux : les fleurs poussent par touffes, pas une par une. */
const patch = (x, y, n) => {
  const [a, b] = [x / 4, y / 4];
  const [i, j] = [Math.floor(a), Math.floor(b)];
  const [u, v] = [a - i, b - j];
  const row = (q) => mix(i, q, n) * (1 - u) + mix(i + 1, q, n) * u;
  return row(j) * (1 - v) + row(j + 1) * v;
};

/** Objets à poser sur une carte : [{ kind, x, y, w, h, dx, dy, solid, span }], du fond vers le devant. `x, y` : coin haut gauche. */
export function layDecor(def, kinds, tilemap, markers) {
  const d = def.decor;
  if (!d || !kinds) return [];
  const { width: W, height: H } = tilemap;
  const out = [];
  const taken = new Set(); // cases prises par un objet
  const hard = new Set(); // … qu'on ne traverse pas
  const near = new Set(); // cases d'un repère de la carte, et leurs voisines
  const at = new Set();
  for (const m of markers) {
    at.add(m.ty * W + m.tx);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) near.add((m.ty + b) * W + m.tx + a);
  }
  const put = (kind, x, y) => {
    const k = kinds[kind];
    if (!k) throw new Error(`Décor « ${kind} » inconnu`);
    // ce qui pousse au sol n'est pas aligné sur les cases
    const [dx, dy] = k.solid || k.w > 1 ? [0, 0] : [(mix(x, y, 7) - 0.5) * 0.5, (mix(x, y, 8) - 0.7) * 0.4];
    out.push({ kind, x, y, dx, dy, ...k });
    for (let b = y; b < y + k.h; b++) for (let a = x; a < x + k.w; a++) (taken.add(b * W + a), k.solid && hard.add(b * W + a));
  };
  for (const [kind, x, y, n = 1] of d.place ?? []) for (let i = 0; i < n; i++) put(kind, x + i * (kinds[kind]?.w ?? 1), y);

  // Coin de salle : deux murs qui se touchent, le reste libre. Aucun chemin n'y passe, aucun bloc n'y sert.
  const wall = (x, y) => !tilemap.inBounds(x, y) || tilemap.isSolidTile(x, y);
  const open = (x, y) => !wall(x, y) && !tilemap.propAt(x, y, 'pit') && !hard.has(y * W + x);
  if (d.corners) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    if (!d.ground.includes(tilemap.nameAt(x, y)) || taken.has(y * W + x) || near.has(y * W + x)) continue;
    if (!wall(x - a, y) || !wall(x, y - b) || ![[a, 0], [0, b], [a, b], [2 * a, 0], [0, 2 * b]].every(([i, j]) => open(x + i, y + j))) continue;
    put(d.corners[Math.floor(mix(x, y, 99) * d.corners.length)], x, y);
  }

  const inside = (zones, x, y) => (zones ?? []).some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const room = (x, y) => `${Math.floor(x / 16)},${Math.floor(y / 11)}`;
  const busy = new Set(def.camera === 'rooms' ? markers.filter((m) => PUZZLE.has(m.props?.type)).map((m) => room(m.tx, m.ty)) : []);
  const icy = (x, y) => tilemap.propAt(x, y, 'slippery') || tilemap.propAt(x, y, 'pit');
  (d.scatter ?? []).forEach(([kind, share, on = d.ground ?? ['floor', 'floor_alt']], n) => {
    const k = kinds[kind];
    if (!k) throw new Error(`Décor « ${kind} » inconnu`);
    const free = (x, y) => tilemap.inBounds(x, y) && on.includes(tilemap.nameAt(x, y)) && !inside(d.empty, x, y) && !(k.solid && (busy.has(room(x, y)) || inside(d.clear, x, y)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (mix(x, y, n) >= (k.solid ? share : share * 9 * Math.max(0, patch(x, y, n) - 0.42))) continue;
      let ok = true;
      for (let b = y; ok && b < y + k.h; b++) for (let a = x; ok && a < x + k.w; a++) ok = free(a, b) && !taken.has(b * W + a) && !at.has(b * W + a);
      if (ok && k.solid) for (let b = y - 1; ok && b <= y + k.h; b++) for (let a = x - 1; ok && a <= x + k.w; a++) ok = tilemap.inBounds(a, b) && !tilemap.isSolidTile(a, b) && !icy(a, b) && !hard.has(b * W + a) && !near.has(b * W + a);
      if (ok) put(kind, x, y);
    }
  });
  return out.sort((a, b) => a.y + a.h - (b.y + b.h));
}

/** Pose le décor sur la carte : les cases des objets solides sont bloquées. Renvoie la liste (pour la 3D et le plan). */
export function applyDecor(def, kinds, tilemap, markers) {
  const list = layDecor(def, kinds, tilemap, markers);
  for (const o of list) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) tilemap.block(a, b);
  return list;
}

function drawOne(r, o, img, { x, y, w }, ts) {
  if (!img) return;
  const c = r.ctx;
  if (o.solid) {
    c.fillStyle = 'rgba(16,14,40,.2)';
    c.beginPath();
    c.ellipse((o.x + o.w / 2) * ts + 1, (o.y + o.h) * ts - o.h * ts * 0.42, o.w * ts * 0.5, o.h * ts * 0.34, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, x, y, w, w);
  c.restore();
}

/** Les mêmes objets en 2D, prêts pour World.scenery (images decor/<objet>). */
export function decorSprites(list, pictures, ts) {
  return list.map((o) => {
    const s = o.span * ts;
    const box = { x: (o.x + o.dx + o.w / 2) * ts - s / 2, y: (o.y + o.dy + o.h) * ts - s + 0.12 * ts, w: s, h: s };
    return { box, sortY: o.solid ? (o.y + o.h) * ts - 2 : o.y * ts, draw: (r) => drawOne(r, o, pictures?.get(`decor/${o.kind}`), box, ts) };
  });
}

/** Case libre la plus proche de (x, y) en pixels, pour un héros enregistré là où il y a maintenant un meuble. Ou null. */
export function nearestFree(tilemap, x, y) {
  const ts = tilemap.tileSize;
  const [cx, cy] = [Math.floor(x / ts), Math.floor(y / ts)];
  for (let d = 0; d <= 4; d++) for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== d || tilemap.isSolidTile(cx + a, cy + b) || tilemap.propAt(cx + a, cy + b, 'pit')) continue;
    return { x: (cx + a) * ts + 3, y: (cy + b) * ts + 6 };
  }
  return null;
}

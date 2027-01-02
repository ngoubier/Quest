// Le décor des mondes en volume : fabriqué à partir de la vraie carte (mêmes tuiles, mêmes dessins).
// Les tuiles inconnues restent à plat : ajouter une carte = compléter HEIGHT, ROOF, FACADE.
import * as THREE from './three.js';
import { Renderer } from '../../engine/index.js';
import { TILE_LIGHTS } from '../ambience.js';
import { MAT } from './kit.js';
import { propShape } from './props.js';
import { FURNITURE as SHAPED, WIDE } from './furniture.js';
import { glowTexture, sunBeams, halos, lit, reliefTexture } from './light.js';
import { buildWater, isDeck, isWater, waterOf } from './water.js';
import { simpleSigns } from './pancartes.js';
import { treeCaps } from './realiste/voir.js';

const TS = 16;
export const PITCH = 0.86; // inclinaison de la caméra (radians sous l'horizon)
// ------------------------------------------------------------------ matières
const tex = (c, smooth = false) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
};
const lam = (o) => lit(new THREE.MeshLambertMaterial(o));
const flat = (color) => lam({ color, flatShading: true });


// Hauteur des tuiles pleines (en cases) ; [hauteur, irrégularité]
const HEIGHT = { wall: [1.1], cliff: [1.5, 0.5], shop_wall: [1.3], shelf: [1.2], cave_wall: [1.2], cave_torch: [1.2], ice_brick: [1.2], igloo_inwall: [1.3], counter: [0.65],
  // forêt, Bourg-Lanterne
  oak_bark: [2], oak_wall: [1.2], oak_hole: [0], leaf_wall: [1.1, 0.3], house_inwall: [1.3], bookshelf: [1.3], fireplace: [1.2], table: [0.5], bed: [0.35], stall: [0.8], crate: [0.7], fountain: [0.45], flowerbed: [0.2], sewer_wall: [1.1], tower_wall: [2.6], tower_clock: [2.6],
  // labyrinthe (murs bas : on voit toujours où l'on est), désert, Marées, Volcan Noir
  maze_wall: [0.45], cracked_wall: [0.45], hedge: [0.45], temple_wall: [1.2], temple_top: [1.7], boat: [0.4], reef: [1, 0.5], castle_wall: [1.8], castle_block: [1.2], secret_wall: [1.2], cracked_block: [1.2], tower_block: [1.3], tower_door: [0], cracked_rock: [0.9], forge: [0.8], anvil: [0.4] };
const ROOF = { roof_eave: 1, awning: 1, roof_brown: 1, roof_green: 1, roof_red: 1, roof_blue: 1, hut_roof: 1 };
const DOME = { igloo_roof: 1, igloo: 1, igloo_door: 1 }; // un groupe = un igloo rond
const FACADE = { shopfront: 1, shop_entrance: 1, cabin_wall: 1, door: 1, house_wall: 1, house_door: 1, door_blue: 1, door_red: 1, hut_wall: 1 };
const ROUND = new Set(['cave_rock', 'pine', 'peak', 'ice_pillar', 'lamp', 'pot', 'cactus', 'palm', 'dune', 'desert_rock', 'sea_rock', 'coral', 'algae', 'volcanic_rock', 'dead_tree', 'tent']); // en volume rond, pas en cube
const FURNITURE = new Set(['shelf', 'counter', 'bookshelf', 'fireplace', 'table', 'bed', 'stall', 'crate', 'fountain', 'boat', 'forge', 'anvil', 'tower_wall', 'tower_clock']); // garde sa hauteur même devant un passage
const LIQUID = new Set(['water', 'ice_water', 'river', 'canal', 'sea', 'sewer_water', 'lava', 'magma', 'boat' /* posé sur l'eau */]);
const HOT = new Set(['lava', 'magma']); // brille tout seul
const CROWN = { grand_arbre: 8, maison_elfe: 5.6, tour_sorcier: 7.2, hutte_sorciere: 4.6 };
const TALL = { house_elder: 2.8, house_red: 2.6, house_blue: 2.6, house_straw: 2.6, windmill: 2.8, well: 1.7, apple_tree: 1.7, saule_tordu: 2, column: 1.2, topiary: 1.2, statue: 1.1 }; // ce qui peut cacher le héros
const PROP_LIGHTS = { lantern: { y: 1.3, r: 4, color: '#ffd080' }, campfire: { y: 0.6, r: 4, color: '#ff9040' }, shrooms_glow: { y: 0.4, r: 2.5, color: '#8af0e0' } };
const shades = (kind) => !/^(flowers|tuft|pebbles|snow_tuft|gears|carpets|shells|starfish|ember|bones|dry_grass|fern|seagrass|roseaux)/.test(kind);
const hash = (x, y) => { let v = Math.imul(x + 917, 0x85ebca6b) ^ Math.imul(y + 313, 0xc2b2ae35); v = Math.imul(v ^ (v >>> 13), 0x27d4eb2d); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };

/** Regroupe des quads (4 coins, uv, normale) dans une seule géométrie. */
class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  add(a, b, c, d, n, uv) {
    const k = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) this.n.push(...n);
    const [u0, v0, u1, v1] = uv;
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  mesh(mat, { cast = false, receive = true } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}

/** Fabrique le décor d'une carte. Renvoie { root, cut(x, y), water... }. */
export function buildDecor(world, { mobile = false, shine = false, ripples = false } = {}) {
  const root = new THREE.Group();
  const tm = world.tilemap;
  const set = tm.tileset;
  const W = tm.width;
  const H = tm.height;
  const data = tm.layers[0].data;
  const nameAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name);
  const defAt = (x, y) => set.def(data[y * W + x]);

  // sol : la vraie carte, dessinée une fois (sans ce qui devient rond : arbres, buissons, pics, igloos...)
  const count = {};
  for (const id of data) if (!set.def(id).solid) count[id] = (count[id] || 0) + 1;
  const common = Number(Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? data[0]);
  const saved = data.slice();
  const isTree = (x, y) => set.hasCrown(saved[y * W + x]);
  // sous un meuble : le même sol qu'à côté
  const under = (i) => { for (const j of [i + W, i - 1, i + 1, i - W, i - 2, i + 2]) { const o = saved[j] === undefined ? null : set.def(saved[j]); if (o && !o.solid && !LIQUID.has(o.name)) return saved[j]; } return common; };
  for (let i = 0; i < data.length; i++) {
    const d = set.def(saved[i]);
    if (set.hasCrown(saved[i]) || d.name === 'bush' || ROUND.has(d.name) || SHAPED[d.name] || DOME[d.name]) data[i] = d.name === 'boat' ? set.ids.get('sea') : SHAPED[d.name] ? under(i) : d.props.blendAs ? set.ids.get(d.props.blendAs) ?? common : common;
  }
  const K = mobile || W * H > 1100 ? 2 : 3;
  const gc = document.createElement('canvas');
  const gr = new Renderer(gc, W * TS, H * TS);
  gr.resize(K);
  gr.begin();
  tm.draw(gr, { x: 0, y: 0, w: W * TS - 1, h: H * TS - 1 }, 0, { soft: false, blend: true });
  data.set(saved);
  const gt = tex(gc);
  const at = tex(set.image);
  const uvG = (x, y) => [x / W, 1 - (y + 1) / H, (x + 1) / W, 1 - y / H];
  const aw = set.image.width;
  const ah = set.image.height;
  const s = TS * set.detail;
  const uvT = (id, x = 0, y = 0) => { const d = set.def(id); const v = d.variants > 1 ? Math.floor(hash(x, y) * d.variants) : 0; const e = 0.4; return [(v * d.frames * s + e) / aw, 1 - ((id + 1) * s - e) / ah, ((v * d.frames + 1) * s - e) / aw, 1 - (id * s + e) / ah]; };

  const ground = new Quads();
  const pits = new Quads();
  const hot = new Quads();
  const banks = new Quads();
  const tops = new Quads();
  const trees = [];
  const bushes = [];
  const furniture = [];
  const spots = {}; // tuiles rondes : nom → cases
  const domes = [];
  const housed = new Uint8Array(W * H);

  // maisons : un groupe de toits + façade = une vraie maison avec un toit à deux pentes
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (housed[y * W + x] || !ROOF[nameAt(x, y)]) continue;
    let x1 = x;
    while (ROOF[nameAt(x1 + 1, y)]) x1++;
    let y1 = y;
    while (y1 + 1 < H && (ROOF[nameAt(x, y1 + 1)] || FACADE[nameAt(x, y1 + 1)] || FACADE[nameAt(x1, y1 + 1)])) y1++;
    let fy = y1;
    while (fy > y && !FACADE[nameAt(x, fy)] && !FACADE[nameAt(x1, fy)]) fy--;
    let f0 = fy;
    while (f0 - 1 > y && FACADE[nameAt(x, f0 - 1)]) f0--;
    for (let b = y; b <= y1; b++) for (let a = x; a <= x1; a++) housed[b * W + a] = 1;
    const h = 1.15 * (fy - f0 + 1);
    const zb = y + 0.1;
    const zf = fy + 0.75;
    const wallId = data[fy * W + (FACADE[nameAt(x, fy)] ? x : x1)];
    for (let a = x; a <= x1; a++) {
      for (let q = f0; q <= fy; q++) {
        const top = h - (q - f0) * 1.15;
        const id = FACADE[nameAt(a, q)] ? data[q * W + a] : wallId;
        tops.add([a, top - 1.15, zf], [a + 1, top - 1.15, zf], [a + 1, top, zf], [a, top, zf], [0, 0, 1], uvT(id, a, q));
      }
      tops.add([a + 1, 0, zb], [a, 0, zb], [a, h, zb], [a + 1, h, zb], [0, 0, -1], uvT(wallId, a, y));
    }
    const roofId = data[y * W + x];
    const zm = (zb + zf) / 2;
    const rh = Math.min(1.5, (zf - zb) * 0.5);
    const ov = 0.22;
    const n = 1 / Math.hypot(rh, zm - zb);
    const run = (zm - zb) * n;
    const rise = rh * n;
    const steps = Math.max(1, Math.round((zf - zb) / 2));
    for (const side of [1, -1]) {
      const ze = side > 0 ? zf + ov : zb - ov;
      const ye = h - ov * (rh / (zm - zb));
      for (let k = 0; k < steps; k++) for (let a = x; a <= x1; a++) {
        const p = (t) => [ye + (h + rh - ye) * t, ze + (zm - ze) * t];
        const [ya, za] = p(k / steps);
        const [yb, zc] = p((k + 1) / steps);
        const xa = a === x ? a - ov : a;
        const xb = a === x1 ? a + 1 + ov : a + 1;
        const uv = uvT(roofId, a, k);
        if (side > 0) tops.add([xa, ya, za], [xb, ya, za], [xb, yb, zc], [xa, yb, zc], [0, run, rise], uv);
        else tops.add([xb, ya, za], [xa, ya, za], [xa, yb, zc], [xb, yb, zc], [0, run, -rise], uv);
      }
    }
    // pignons
    for (const [xx, nx] of [[x, -1], [x1 + 1, 1]]) {
      const uv = uvT(wallId, xx, y);
      if (nx < 0) tops.add([xx, 0, zb], [xx, 0, zf], [xx, h, zf], [xx, h, zb], [-1, 0, 0], uv), tops.add([xx, h, zb], [xx, h, zf], [xx, h + rh, zm], [xx, h + rh, zm], [-1, 0, 0], uv);
      else tops.add([xx, 0, zf], [xx, 0, zb], [xx, h, zb], [xx, h, zf], [1, 0, 0], uv), tops.add([xx, h, zf], [xx, h, zb], [xx, h + rh, zm], [xx, h + rh, zm], [1, 0, 0], uv);
    }
  }

  // igloos : un groupe de tuiles = un dôme, avec sa porte s'il en a une
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (housed[y * W + x] || !DOME[nameAt(x, y)]) continue;
    let x1 = x;
    while (DOME[nameAt(x1 + 1, y)]) x1++;
    let y1 = y;
    while (DOME[nameAt(x, y1 + 1)]) y1++;
    let door = null;
    for (let b = y; b <= y1; b++) for (let a = x; a <= x1; a++) { housed[b * W + a] = 1; if (nameAt(a, b) === 'igloo_door') door = a; }
    domes.push({ x, w: x1 - x + 1, z: y, d: y1 - y + 1, door });
  }

  // On voit le monde depuis le sud : ce qui borde un passage au sud reste bas, pour ne cacher ni le héros ni une porte.
  const open = (x, y) => { const d = y < 0 || y >= H ? null : defAt(x, y); return !!d && (!d.solid || !!d.props.cuttable); };
  const hides = (x, y) => open(x, y - 1);
  const low = treeCaps(world.entities ?? []); // un arbre ne cache rien d'utile (terriers, objets, habitants)
  const roomH = world.camera.mode === 'rooms' ? world.camera.roomHeight / TS : 0;
  const heightOf = (x, y) => {
    const d = x < 0 || y < 0 || x >= W || y >= H ? null : defAt(x, y);
    if (!d || !d.solid || housed[y * W + x] || set.hasCrown(d.id) || LIQUID.has(d.name) || d.name === 'bush' || ROUND.has(d.name) || ROOF[d.name]) return 0;
    if (FACADE[d.name]) return 1.15;
    const h = HEIGHT[d.name] ?? (d.props.shadow ? [1.1] : [0.06]);
    if (y === H - 1 || (roomH && y % roomH === roomH - 1) || (!FURNITURE.has(d.name) && hides(x, y))) return Math.min(h[0], 0.45); // mur du bas (de la carte, d'une salle, d'un passage)
    return h[0] + (h[1] ? h[1] * (hash(x, y) - 0.3) : 0);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = defAt(x, y);
    if (SHAPED[d.name]) { // un meuble : sa forme, posée une fois par case ou par rangée
      const wide = WIDE[d.name];
      const same = (a, b) => nameAt(a, b) === d.name;
      if (!wide) furniture.push({ kind: d.name, x, y, w: 1, h: 1, dx: 0, dy: 0 });
      else if (!same(x - 1, y) && !same(x, y - 1)) { let w = 1; let h = 1; while (same(x + w, y)) w++; while (same(x, y + h)) h++; furniture.push({ kind: d.name, x, y, w, h, dx: 0, dy: 0, sx: w / wide }); }
    }
    if (LIQUID.has(d.name) || d.props.pit) {
      if (isWater(d.name)) continue; // water.js
      const dy = d.props.pit ? -1.2 : -0.22;
      (HOT.has(d.name) ? hot : pits).add([x, dy, y + 1], [x + 1, dy, y + 1], [x + 1, dy, y], [x, dy, y], [0, 1, 0], uvG(x, y));
      const low = (a, b) => { const n = nameAt(a, b); return n == null || LIQUID.has(n) || defAt(a, b).props.pit; };
      const uv = [0.001, 0.001, 0.002, 0.002];
      if (!low(x, y - 1)) banks.add([x, dy, y], [x + 1, dy, y], [x + 1, 0, y], [x, 0, y], [0, 0, 1], uv);
      if (!low(x - 1, y)) banks.add([x, dy, y + 1], [x, dy, y], [x, 0, y], [x, 0, y + 1], [1, 0, 0], uv);
      if (!low(x + 1, y)) banks.add([x + 1, dy, y], [x + 1, dy, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y], [-1, 0, 0], uv);
      continue;
    }
    if (isDeck(d.name)) continue; // pont, ponton : water.js
    ground.add([x, 0, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y], [x, 0, y], [0, 1, 0], uvG(x, y));
    if (housed[y * W + x]) continue;
    if (SHAPED[d.name]) continue;
    if (ROUND.has(d.name)) { (spots[d.name] ??= []).push([x, y]); continue; }
    if (isTree(x, y)) { trees.push([x, y]); continue; }
    if (d.name === 'bush') { bushes.push([x, y]); continue; }
    const h = heightOf(x, y);
    if (!h) continue;
    const uv = uvT(d.id, x, y);
    // dessus du mur : sans la torche, accrochée devant
    const top = d.name === 'cave_torch' ? uvT(set.id('cave_wall'), x, y) : uv;
    tops.add([x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y], [0, 1, 0], top);
    const side = (o, a, b, n) => {
      if (o >= h) return;
      const v = [uv[0], uv[1], uv[2], uv[1] + (uv[3] - uv[1]) * Math.min(1, h - o)];
      if (h - o > 1.4) {
        for (let q = o; q < h; q += 1) { const t = Math.min(h, q + 1); tops.add([a[0], q, a[1]], [b[0], q, b[1]], [b[0], t, b[1]], [a[0], t, a[1]], n, uv); }
      } else tops.add([a[0], o, a[1]], [b[0], o, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], n, v);
    };
    side(heightOf(x, y + 1), [x, y + 1], [x + 1, y + 1], [0, 0, 1]);
    side(heightOf(x + 1, y), [x + 1, y + 1], [x + 1, y], [1, 0, 0]);
    side(heightOf(x - 1, y), [x, y], [x, y + 1], [-1, 0, 0]);
    side(heightOf(x, y - 1), [x + 1, y], [x, y], [0, 0, -1]);
  }
  // cases où l'on peut encore être caché (derrière une maison, un arbre) : on y montre une silhouette (actors.js)
  const top = new Float32Array(W * H);
  for (const [x, y] of trees) top[y * W + x] = 1.9 * low(x, y, hides(x, y) ? 0.62 : 1);
  for (const l of Object.values(spots)) for (const [x, y] of l) top[y * W + x] = 1.2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) top[y * W + x] = Math.max(top[y * W + x], housed[y * W + x] ? 2.6 : heightOf(x, y));
  for (const o of world.decor ?? []) if (TALL[o.kind]) for (let a = o.x; a < o.x + o.w; a++) top[(o.y + o.h - 1) * W + a] = TALL[o.kind];
  // arbres-maisons et tour de Sylvelune : leur couronne dépasse d'une case de chaque côté, et cache loin derrière eux
  const crown = new Float32Array(W * H);
  for (const o of world.decor ?? []) if (CROWN[o.kind]) for (let a = Math.max(0, o.x - 1); a < Math.min(W, o.x + o.w + 1); a++) crown[(o.y + o.h - 1) * W + a] = CROWN[o.kind];
  // relief adouci : coins sombres au pied des murs, des arbres et des maisons (light.js), rives arrondies (water.js)
  const foot = Float32Array.from(top, (h, i) => (DOME[nameAt(i % W, Math.floor(i / W))] ? 0.5 : Math.min(1.7, h)));
  for (const o of world.decor ?? []) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) foot[b * W + a] = Math.max(foot[b * W + a], o.w * o.h >= 4 && /^(house|windmill)/.test(o.kind) ? 1.5 : 0.7);
  const reliefMap = reliefTexture(W, H, (x, y) => foot[y * W + x], (x, y) => !LIQUID.has(nameAt(x, y)) && !isDeck(nameAt(x, y)));
  const covered = (x, y) => { for (let k = 0; k < 8; k++) for (const a of [x - 0.3, x + 0.3]) { const i = Math.floor(a); if (i >= 0 && i < W && y + k >= 0 && y + k < H && Math.max(k < 3 ? top[(Math.floor(y) + k) * W + i] : 0, crown[(Math.floor(y) + k) * W + i]) > 0.35 + k * 1.1 - 0.2) return true; } return false; };
  const floor = lam({ map: gt });
  const water = buildWater({ W, H, nameAt, look: waterOf(world.adv?.mapId), canvas: gc, floor });
  if (water) root.add(water.root);
  root.add(ground.mesh(floor), pits.mesh(lam({ map: gt, side: THREE.DoubleSide })), hot.mesh(lit(new THREE.MeshBasicMaterial({ map: gt }))), banks.mesh(lam({ color: '#6e543a', side: THREE.DoubleSide })));
  root.add(tops.mesh(lam({ map: at, side: THREE.DoubleSide, alphaTest: 0.5 }), { cast: true }));

  // le sol se prolonge au-delà de la carte
  const one = document.createElement('canvas');
  one.width = one.height = 1;
  const oc = one.getContext('2d', { willReadFrequently: true });
  oc.drawImage(gc, 0, 0, gc.width, gc.height, 0, 0, 1, 1);
  const cd = document.createElement('canvas'); cd.width = cd.height = 8;
  cd.getContext('2d').drawImage(set.image, 0, common * s, s, s, 0, 0, 8, 8);
  const px = cd.getContext('2d').getImageData(0, 0, 8, 8).data;
  const av = [0, 1, 2].map((c) => { let t = 0; for (let i = c; i < px.length; i += 4) t += px[i]; return t / 64 / 255; });
  const far = new THREE.Mesh(new THREE.PlaneGeometry(W + 80, H + 80), lam({ color: FAR[world.adv?.mapId] ?? (world.adv && INSIDE.test(world.adv.mapId) ? skyOf(world.adv) : null) ?? new THREE.Color().setRGB(av[0], av[1], av[2], THREE.SRGBColorSpace) }));
  far.rotation.x = -Math.PI / 2;
  far.position.set(W / 2, -1.25, H / 2);
  root.add(far);

  // sources de lumière de la carte (torches), avec leur flamme devant le mur
  const lights = [];
  const flames = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = TILE_LIGHTS[nameAt(x, y)];
    const name = nameAt(x, y);
    if (!l || (HOT.has(name) && (x * 7 + y * 3) % 9)) continue; // une nappe de lave : quelques lumières suffisent
    const torch = name === 'cave_torch';
    lights.push({ x: x + 0.5, y: name === 'lamp' ? 1.5 : 0.95, z: y + (torch || name === 'fireplace' ? 1.35 : 0.5), r: Math.max(l.r / TS, 3), color: l.color, flat: HOT.has(name) });
    if (torch) flames.push([x + 0.5, y + 1.12]);
  }

  // mobilier : un seul envoi à la carte graphique par sorte d'objet
  const props = {};
  for (const o of [...(world.decor ?? []), ...furniture]) (props[o.kind] ??= []).push(o);
  // ce qui est semé partout part en trois bandes : seule la bande visible est dessinée
  const groups = Object.entries(props).flatMap(([kind, list]) => (list.length < 24 ? [[kind, list]] : [0, 1, 2].map((i) => [kind, list.filter((o) => Math.floor((o.x * 3) / W) === i)]).filter(([, l]) => l.length)));
  for (const [kind, list] of groups) {
    const { solid, glow } = propShape(kind);
    for (const [geo, mat] of [[solid, MAT.solid], [glow, MAT.glow]]) {
      if (!geo) continue;
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      m.userData.shared = true; // géométrie et matière gardées pour la carte suivante
      list.forEach((o, i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(o.sx ?? 1, 1, 1).setPosition(o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy)));
      m.castShadow = shades(kind) && mat !== MAT.glow;
      m.receiveShadow = mat !== MAT.glow;
      m.computeBoundingSphere?.();
      root.add(m);
    }
    const l = PROP_LIGHTS[kind];
    if (l) for (const o of list) lights.push({ x: o.x + o.w / 2, y: l.y, z: o.y + o.h - 0.5, r: l.r, color: l.color, prop: true });
  }

  // végétation en volume
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const inst = (geo, mat, list) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([px, py, pz, sx, sy, rot, tint], k) => {
      m.setMatrixAt(k, M.compose(new THREE.Vector3(px, py, pz), Q.setFromAxisAngle(UP, rot), new THREE.Vector3(sx, sy, sx)));
      m.setColorAt(k, new THREE.Color().setHSL(0, 0, tint ?? 1));
    });
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const trunk = [];
  const leaf = [];
  const bush = [];
  for (const [x, y] of trees) {
    const r = hash(x, y);
    const cx = x + 0.5;
    const cz = y + 0.55;
    const tint = 0.85 + r * 0.15;
    const k = 0.92 + r * 0.25;
    const v = low(x, y, hides(x, y) ? 0.62 : 1); // un petit arbre au bord d'un chemin
    trunk.push([cx, 0.45 * v, cz, 1, v, 0]);
    leaf.push([cx, 1.15 * k * v, cz, 0.56 * k, 0.55 * k * v, r * 6, tint], [cx + 0.18, 1.55 * k * v, cz - 0.08, 0.4 * k, 0.4 * k * v, r * 9, tint], [cx - 0.22, 1.42 * k * v, cz + 0.12, 0.36 * k, 0.34 * k * v, r * 3, tint]);
  }
  for (const [x, y] of bushes) {
    const r = hash(x, y);
    bush.push([x + 0.5, 0.26, y + 0.5, 0.45, 0.4, r * 6, 0.9 + r * 0.1], [x + 0.32, 0.2, y + 0.66, 0.28, 0.26, r * 4, 0.95]);
  }
  const ball = new THREE.IcosahedronGeometry(1, 1);
  inst(new THREE.CylinderGeometry(0.1, 0.15, 1, 6), flat('#7a5230'), trunk);
  inst(ball, flat('#4c9c3c'), leaf);
  inst(ball, flat('#8d8598'), (spots.cave_rock ?? []).flatMap(([x, y]) => { const r = hash(x, y); return [[x + 0.5, 0.3, y + 0.52, 0.47, 0.5, r * 6, 0.95], [x + 0.26, 0.16, y + 0.78, 0.22, 0.22, r * 9, 0.85], [x + 0.66, 0.55, y + 0.4, 0.27, 0.3, r * 4, 1]]; }));
  const bushMesh = inst(ball, flat('#58a83e'), bush);

  // Mont Givré : sapins, pics enneigés, colonnes de glace, igloos
  const cone = (n) => new THREE.ConeGeometry(1, 1, n);
  const pick = (list, f) => (list ?? []).flatMap(([x, y]) => f(x, y, hash(x, y)));
  inst(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 6), flat('#7a5230'), pick(spots.pine, (x, y) => [[x + 0.5, 0.2, y + 0.55, 1, 1, 0]]));
  inst(cone(7), flat('#3f8f78'), pick(spots.pine, (x, y, r) => [0, 1, 2].map((k) => [x + 0.5, 0.65 + k * 0.48, y + 0.55, 0.62 - k * 0.15, 0.75, r * 6 + k, 0.85 + r * 0.15])));
  inst(cone(7), flat('#f6faff'), pick(spots.pine, (x, y, r) => [[x + 0.5, 1.86, y + 0.55, 0.17, 0.4, r * 6 + 2]]));
  // la dernière rangée de pics reste basse : elle ne cache personne
  const tall = (x, y, r) => (y === H - 1 || hides(x, y) ? 0.6 : 1.3 + r * 1.1);
  inst(cone(6), flat('#7f8cab'), pick(spots.peak, (x, y, r) => [[x + 0.5, tall(x, y, r) / 2, y + 0.5, 0.86, tall(x, y, r), r * 6, 0.85 + r * 0.15]]));
  inst(cone(6), flat('#f6faff'), pick(spots.peak, (x, y, r) => [[x + 0.5, tall(x, y, r) * 0.79 + 0.02, y + 0.5, 0.385, tall(x, y, r) * 0.44, r * 6]]));
  inst(new THREE.CylinderGeometry(0.3, 0.42, 1, 6), flat('#8fd0f4'), pick(spots.ice_pillar, (x, y) => [[x + 0.5, 0.55, y + 0.5, 1, 1.1, 0]]));
  inst(cone(6), flat('#e2f6ff'), pick(spots.ice_pillar, (x, y) => [[x + 0.5, 1.2, y + 0.5, 0.3, 0.25, 0]]));
  // Bourg-Lanterne : réverbères (avec leur halo au sol), pots
  const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color, transparent: k < 1, opacity: k, depthWrite: k === 1 });
  const post = new THREE.CylinderGeometry(0.04, 0.07, 1, 6);
  inst(post, flat('#3a3444'), pick(spots.lamp, (x, y) => [[x + 0.5, 0.7, y + 0.5, 1, 1.4, 0]]));
  const bulbs = inst(new THREE.SphereGeometry(0.17, 10, 8), glow('#ffe0a0'), pick(spots.lamp, (x, y) => [[x + 0.5, 1.5, y + 0.5, 1, 1, 0]]));
  if (bulbs) {
    bulbs.castShadow = false;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const ray = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    ray.addColorStop(0, 'rgba(255,208,120,0.75)');
    ray.addColorStop(1, 'rgba(255,208,120,0)');
    g.fillStyle = ray;
    g.fillRect(0, 0, 64, 64);
    const halo = inst(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(c, true), transparent: true, depthWrite: false }), pick(spots.lamp, (x, y) => [[x + 0.5, 0.04, y + 0.5, 1, 1, 0]]));
    halo.castShadow = false;
  }
  inst(new THREE.LatheGeometry([[0.001, 0], [0.2, 0.02], [0.32, 0.25], [0.24, 0.46], [0.27, 0.54], [0.2, 0.54], [0.001, 0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 12), lam({ color: '#b8683a', side: THREE.DoubleSide }), pick(spots.pot, (x, y, r) => [[x + 0.5, 0, y + 0.55, 1, 1, r * 6, 0.9 + r * 0.1]]));

  // désert : dunes, cactus, palmiers, rochers
  inst(ball, flat('#e6c078'), pick(spots.dune, (x, y, r) => [[x + 0.5, 0.04, y + 0.5, 0.86, y === H - 1 || hides(x, y) ? 0.35 : 0.6 + r * 0.4, r * 6, 0.92 + r * 0.08]]));
  const rock = (list, color) => inst(ball, flat(color), pick(list, (x, y, r) => [[x + 0.5, 0.25, y + 0.52, 0.52, 0.5 + r * 0.25, r * 6, 0.88 + r * 0.12], [x + 0.25, 0.12, y + 0.75, 0.26, 0.26, r * 9, 0.95]]));
  rock(spots.desert_rock, '#c08a58');
  rock(spots.sea_rock, '#8a94a4');
  const stem = new THREE.CylinderGeometry(1, 1, 1, 8);
  inst(stem, flat('#4fa04a'), pick(spots.cactus, (x, y) => [[x + 0.5, 0.5, y + 0.55, 0.17, 1, 0], [x + 0.2, 0.62, y + 0.55, 0.09, 0.4, 0], [x + 0.8, 0.75, y + 0.55, 0.09, 0.4, 0]]));
  inst(ball, flat('#5cb054'), pick(spots.cactus, (x, y) => [[x + 0.5, 1, y + 0.55, 0.17, 0.17, 0], [x + 0.2, 0.82, y + 0.55, 0.09, 0.09, 0], [x + 0.8, 0.95, y + 0.55, 0.09, 0.09, 0], [x + 0.3, 0.45, y + 0.55, 0.13, 0.08, 0], [x + 0.7, 0.58, y + 0.55, 0.13, 0.08, 0]]));
  inst(new THREE.CylinderGeometry(0.07, 0.12, 1, 6), flat('#a8783c'), pick(spots.palm, (x, y, r) => [[x + 0.5, 0.8, y + 0.55, 1, 1.7, r * 6]]));
  const frond = new THREE.BoxGeometry(0.85, 0.04, 0.24).rotateZ(-0.35);
  inst(frond, flat('#4fae4a'), pick(spots.palm, (x, y, r) => Array.from({ length: 7 }, (_, k) => { const a = r * 6 + (k / 7) * Math.PI * 2; return [x + 0.5 + Math.cos(a) * 0.42, 1.62, y + 0.55 - Math.sin(a) * 0.42, 1, 1, a, 0.85 + r * 0.15]; })));

  // fond marin : coraux et algues
  for (const [q, color] of ['#ff7a8a', '#ffa04a', '#c878e8'].entries()) {
    const some = (spots.coral ?? []).filter(([x, y]) => Math.floor(hash(x, y) * 3) === q);
    inst(new THREE.CylinderGeometry(0.09, 0.05, 1, 6), flat(color), pick(some, (x, y, r) => [0, 1, 2, 3, 4].map((k) => [x + 0.5 + Math.cos(k * 1.26 + r * 6) * 0.22, 0.28 + (k % 3) * 0.08, y + 0.55 + Math.sin(k * 1.26 + r * 6) * 0.2, 1, 0.56 + (k % 3) * 0.16, 0])));
    inst(ball, flat(color), pick(some, (x, y, r) => [0, 1, 2, 3, 4].map((k) => [x + 0.5 + Math.cos(k * 1.26 + r * 6) * 0.22, 0.58 + (k % 3) * 0.16, y + 0.55 + Math.sin(k * 1.26 + r * 6) * 0.2, 0.12, 0.12, 0, 1])));
  }
  inst(cone(5), flat('#3fa05a'), pick(spots.algae, (x, y, r) => [0, 1, 2, 3].map((k) => [x + 0.25 + k * 0.17, 0.5 + (k % 2) * 0.12, y + 0.45 + (k % 2) * 0.2, 0.1, 1 + (k % 2) * 0.25, r * 6 + k, 0.85 + (k % 2) * 0.15])));

  // Volcan Noir : pointes de roche, arbres morts, tentes
  inst(cone(6), flat('#5a464c'), pick(spots.volcanic_rock, (x, y, r) => { const h = y === H - 1 || hides(x, y) ? 0.6 : 1.1 + r * 0.8; return [[x + 0.5, h / 2, y + 0.5, 0.82, h, r * 6, 0.8 + r * 0.2]]; }));
  inst(new THREE.CylinderGeometry(0.03, 0.12, 1, 5), flat('#4a3632'), pick(spots.dead_tree, (x, y, r) => [[x + 0.5, 0.75, y + 0.55, 1, 1.5, r * 6]]));
  inst(new THREE.CylinderGeometry(0.02, 0.05, 0.8, 5).rotateZ(0.9), flat('#4a3632'), pick(spots.dead_tree, (x, y, r) => [0, 1, 2].map((k) => { const a = r * 6 + k * 2.1; return [x + 0.5 - Math.cos(a) * 0.28, 0.85 + k * 0.2, y + 0.55 + Math.sin(a) * 0.28, 0.9, 0.9, a]; })));
  inst(new THREE.ConeGeometry(0.62, 0.95, 4).rotateY(Math.PI / 4), flat('#c8583a'), pick(spots.tent, (x, y) => [[x + 0.5, 0.47, y + 0.5, 1, 1, 0]]));

  if (domes.length) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#b9cde3';
    for (let q = 0; q < 4; q++) { g.fillRect(0, q * 16, 256, 2); for (let a = 0; a < 8; a++) g.fillRect(a * 32 + (q % 2) * 16, q * 16, 2, 16); }
    const snow = lam({ map: tex(c, true) });
    const half = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const tunnel = new THREE.CylinderGeometry(0.62, 0.62, 0.7, 16, 1, false, -Math.PI / 2, Math.PI);
    const hole = new THREE.CylinderGeometry(0.44, 0.44, 0.02, 16, 1, false, -Math.PI / 2, Math.PI);
    const add = (geo, mat, ...at) => { const m = new THREE.Mesh(geo, mat); m.position.set(...at); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
    for (const { x, w, z, d, door } of domes) {
      add(half, snow, x + w / 2, 0, z + d / 2).scale.set(w / 2, Math.min(1.9, w * 0.45), d / 2 + 0.1);
      if (door == null) continue;
      for (const [geo, mat, dz] of [[tunnel, snow, -0.1], [hole, new THREE.MeshBasicMaterial({ color: '#1c2a3c' }), 0.26]]) {
        const m = add(geo, mat, door + 0.5, 0, z + d + dz);
        m.rotation.x = -Math.PI / 2;
        m.scale.z = 1.45;
      }
    }
  }
  const flame = inst(new THREE.ConeGeometry(0.1, 0.34, 7), new THREE.MeshBasicMaterial({ color: '#ffc24a' }), flames.map(([x, z]) => [x, 0.98, z, 1, 1, 0]));
  inst(new THREE.CylinderGeometry(0.06, 0.03, 0.34, 6), flat('#7a5230'), flames.map(([x, z]) => [x, 0.66, z, 1, 1, 0]));
  if (flame) flame.castShadow = false;

  /** Un buisson coupé : on le retire sans tout refaire. Renvoie false si ce n'était pas un buisson. */
  const cut = (x, y) => {
    const k = bushes.findIndex((b) => b[0] === x && b[1] === y);
    if (k < 0) return false;
    M.makeScale(0, 0, 0);
    bushMesh.setMatrixAt(k * 2, M);
    bushMesh.setMatrixAt(k * 2 + 1, M);
    bushMesh.instanceMatrix.needsUpdate = true;
    return true;
  };
  const glowMap = shine ? glowTexture(W, H, lights, ripples) : null;
  const glows = lights.length ? halos(lights, PITCH) : null;
  if (glows) root.add(glows);
  const beams = ripples ? sunBeams(W, H, PITCH) : null;
  if (beams) root.add(beams);

  for (const m of simpleSigns(world.adv?.mapId)) root.add(m);

  const dispose = () => (reliefMap.dispose(), glowMap?.dispose(), water?.dispose(), root.traverse((o) => { if (o.userData.shared) return void o.dispose?.(); o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }));
  root.renderOrder = -2; // le décor d'abord, puis les silhouettes, puis les personnages
  return { root, cut, covered, top, water, lights, glows, beams, reliefMap, glowMap, size: [W, H], dispose };
}

const INSIDE = /_(shop|mairie|biblio|fernand|bleue|auberge|boulangerie|pelagie|bazar|chene|egouts|temple|arene|chateau|tour)$/; // lieux fermés : rien autour
const SKY = { sylve: '#9d92cc', sylve_marais: '#5c6a7c', sylve_plage: '#c4b8ec', sylve_iles: '#9cccf0', sylve_nid: '#8c98cc', sylve_malombre: '#1c1a40', sylve_cime: '#2a2c60', overworld: '#a6cfe6', shop: '#1e1408', cave: '#0e0a16', givre: '#cfe0f4', givre_shop: '#1c2a48', givre_temple: '#1c2a48', seve: '#7fae72', seve_chene: '#1e1408', aurore: '#2c2448', aurore_nuit: '#14143a', aurore_egouts: '#0a1410', temps: '#8f86b8', temps_arene: '#2a1c34', soleil: '#f0d49a', soleil_temple: '#1e1206', marees: '#a8dcec', marees_fond: '#2a74ac', volcan: '#4a2420', volcan_chateau: '#140810' };
export const isInside = (mapId) => mapId === 'shop' || INSIDE.test(mapId);
/** Couleur du ciel (au-delà de la carte). */
export const skyOf = ({ mapId, mapDef }) => SKY[mapId] ?? (INSIDE.test(mapId) ? '#1e1408' : SKY[mapDef?.level]) ?? SKY.overworld;
const FAR = { shop: SKY.shop, cave: SKY.cave, marees: '#2f86cc', sylve_plage: '#4a76c4', marees_fond: SKY.marees_fond };

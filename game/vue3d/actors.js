// Pose les personnages en volume là où le jeu dessine ses images. On écoute SpriteSheet.draw (SpriteSheet.spy) :
// l'image demandée dit quel modèle montrer (et une image non demandée = personnage caché ou qui clignote).
// Ce qui n'est pas un personnage (prénoms, repères, points de vie, étoiles) continue d'être dessiné en 2D.
import * as THREE from './three.js';
import { SpriteSheet } from '../../engine/index.js';
import { MODELS, buildModel } from './models.js';
import './models2.js';
import { MAT, behind, instance } from './kit.js';
import { lit } from './light.js';
import { poseOf, raised } from '../../gameplay/actors/pose.js';

const TS = 16;
const LEAN = -0.2; // léger recul : la caméra regarde d'en haut, on voit mieux les visages
const YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

// Objets : l'image est épaissie (profondeur en cases). LAID : posés à plat dans l'air (flèches...). Le reste reste une image.
const SPRITE = /^(plate|poof|glint|bubble|iris_\d)/;
const FLAT = /^(crumble|crumble_crack|spikes_down|block_\w+_down|geyser|geyser_warn)$/; // dessins au sol
const LAID = /^(arrow|knife|trident_|thorn|boomerang)/;
const DEEP = { chest: 0.62, chest_open: 0.62, block: 0.95, block_red: 0.95, block_blue: 0.95, trap: 0.95, statue: 0.6, log: 0.7, cage_gate: 0.2, lava_gate: 0.25, coral_gate: 0.3, clockgate: 0.4, bramble: 0.5, drum: 0.6, seal: 0.4, crystal: 0.35, shell: 0.35, target: 0.2, spikes_up: 0.8, well: 0.8, post: 0.2, locked: 0.4, gate: 0.2, ice_block: 0.95, icewall: 0.95, brazier: 0.5, bomb_0: 0.4, bomb_1: 0.4, lever_on: 0.35, lever_off: 0.35, sign: 0.14, lightdoor: 0.3 };
const CUBE = /^(block|block_red|block_blue|ice_block|icewall|trap_\w+)$/; // remplit sa case
const TURN = /^(coin|key|key_red|key_blue|heart|heart_container|stone_\w+|amulet|potion|iris_heart|pearl|nugget|hint)$/;

export const actors = new THREE.Group();
const nodes = new Map(); // entité → { group, kids, ... }
const cache = new Map();
const parts = (name) => { let p = cache.get(name); if (!p) cache.set(name, (p = buildModel(name))); return p; };
const modelOf = (f) => { const n = f.replace(/_(?:(?:down|up|side)_)?\d$/, ''); return MODELS[n] ? n : null; };
/** Prépare un modèle d'avance à chaque image : rien à fabriquer quand un monstre apparaît, et un chargement court. */
export function warm() {
  const name = Object.keys(MODELS).find((n) => !cache.has(n));
  if (name) parts(name);
  return !!name;
}

// ------------------------------------------------------------------ image épaissie
const slabMats = new Map();
const GLOW = /^lightdoor$/; // brille de lui-même, même dans une salle sombre
function slab(sheet, frame, depth) {
  const id = `${sheet.image.width}x${sheet.image.height}:${frame}`;
  let g = cache.get(id);
  if (!g) {
    const k = sheet.detail;
    const w = sheet.frameW * k;
    const h = sheet.frameH * k;
    const i = sheet.index(frame);
    const sx = (i % sheet.cols) * w;
    const sy = Math.floor(i / sheet.cols) * h;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(sheet.image, sx, sy, w, h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const on = (a, b) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] >= 150;
    const P = []; const N = []; const U = []; const I = [];
    const quad = (v, n, uv) => { const q = P.length / 3; v.forEach((p) => P.push(...p)); for (let j = 0; j < 4; j++) N.push(...n); U.push(...uv); I.push(q, q + 1, q + 2, q, q + 2, q + 3); };
    const X = (a) => (a / w - 0.5) * (sheet.frameW / TS);
    const Y = (b) => (1 - b / h) * (sheet.frameH / TS);
    const W = sheet.image.width; const H = sheet.image.height;
    const z = depth / 2;
    const u = (a) => (sx + a) / W; const v = (b) => 1 - (sy + b) / H;
    let low = 0;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (on(a, b)) low = b + 1;
    for (const s of [1, -1]) quad([[X(0), Y(h), z * s], [X(w), Y(h), z * s], [X(w), Y(0), z * s], [X(0), Y(0), z * s]], [0, 0, s], [u(0.05), v(h - 0.05), u(w - 0.05), v(h - 0.05), u(w - 0.05), v(0.05), u(0.05), v(0.05)] /* un rien en dedans : pas de trait venu de l'image voisine */);
    // tranches : on saute le contour noir pour prendre la couleur juste derrière
    const side = (a, b, da, db, len, along) => { let n = 0; while (n < 3 && on(a - da * n, b - db * n) && d[((b - db * n) * w + a - da * n) * 4] + d[((b - db * n) * w + a - da * n) * 4 + 1] + d[((b - db * n) * w + a - da * n) * 4 + 2] < 110) n++; if (!on(a - da * n, b - db * n)) n = 0; const uu = u(a - da * n + 0.5); const vv = v(b - db * n + 0.5); const x0 = da ? X(a + (da > 0)) : X(a); const x1 = da ? x0 : X(a + 1); const y0 = db ? Y(b + (db > 0)) : Y(b + 1); const y1 = db ? y0 : Y(b); quad(da ? [[x0, y0, z], [x0, y0, -z], [x0, y1, -z], [x0, y1, z]] : [[x0, y0, z], [x1, y0, z], [x1, y0, -z], [x0, y0, -z]], [da, -db, 0], [uu, vv, uu, vv, uu, vv, uu, vv]); };
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (!on(a, b)) continue; if (!on(a - 1, b)) side(a, b, -1, 0); if (!on(a + 1, b)) side(a, b, 1, 0); if (!on(a, b - 1)) side(a, b, 0, -1); if (!on(a, b + 1)) side(a, b, 0, 1); }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.userData.foot = Y(low);
    cache.set(id, g);
  }
  const glow = GLOW.test(frame);
  const key = glow ? `${id}:glow` : sheet.image;
  let m = slabMats.get(key);
  if (!m) {
    const t = new THREE.CanvasTexture(sheet.image);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    slabMats.set(key, (m = lit(new THREE[glow ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ map: t, alphaTest: 0.55, side: THREE.DoubleSide }), { misty: false })));
  }
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// ------------------------------------------------------------------ silhouettes
/** Double d'une forme, visible seulement à travers ce qui la cache. */
function ghost(mesh, mat) {
  const m = new THREE.Mesh(mesh.geometry, mat);
  m.renderOrder = -1; // après le décor, avant les personnages
  mesh.add(m);
  return m;
}
const slabBehind = new Map();
function behindOf(mat) {
  let m = slabBehind.get(mat);
  if (!m) slabBehind.set(mat, (m = behind({ map: mat.map, alphaTest: 0.55, side: THREE.DoubleSide }), { misty: false }));
  return m;
}
/** Le héros, un monstre ou un objet caché par le décor se voit en silhouette. Sauf les boss (ils sont grands) et les blocs. */
function showBehind(e, c, d, on) {
  if (!c.behind) {
    if (!on || d.sheet.frameH === 32 || CUBE.test(d.frame)) return;
    const mat = MAT.behind[e.has?.('hero') ? 'hero' : e.has?.('enemy') ? 'foe' : 'other'];
    c.behind = c.slab ? [ghost(c.group, behindOf(c.group.material))] : c.meshes.map((m) => ghost(m, mat));
  }
  for (const m of c.behind) m.visible = on;
}

// ------------------------------------------------------------------ écoute des dessins
/** Dessine l'entité en 2D en retenant les personnages et objets : la liste de ce qu'il faut montrer en volume. */
export function listen(draw) {
  const list = [];
  SpriteSheet.spy = (sheet, frame, x, y) => {
    if (typeof frame !== 'string') return false;
    if (/^sword_/.test(frame)) return true; // l'épée fait partie du modèle du héros
    const model = modelOf(frame);
    if (!model && (SPRITE.test(frame) || FLAT.test(frame))) { list.lies ||= FLAT.test(frame); return false; }
    // la même image deux fois : l'éclair d'un coup (voir hitFlash)
    if (!list.some((d) => d.frame === frame)) list.push({ sheet, frame, model, x, y });
    return true;
  };
  try { draw(); } finally { SpriteSheet.spy = null; }
  return list;
}

// ------------------------------------------------------------------ une image
/** Où regarde le héros (une des 8 directions) ou un habitant (une des 4). */
const headingOf = (e) => (e.aim ? Math.atan2(e.aim.x, e.aim.y) : YAW[e.facing] ?? 0);
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function kid(node, d) {
  const key = d.model ?? d.frame;
  let c = node.kids.get(key);
  if (c) return c;
  if (d.model) {
    c = { ...instance(parts(d.model), MODELS[d.model][2]), anim: MODELS[d.model][1] };
    c.group.scale.setScalar(MODELS[d.model][2]?.size ?? 1);
    c.meshes = [];
    c.group.traverse((o) => o.isMesh && c.meshes.push(o));
  } else c = { group: slab(d.sheet, d.frame, DEEP[d.frame] ?? DEEP[d.frame.split('_')[0]] ?? 0.14), slab: true };
  node.kids.set(key, c);
  (d.model && !/_shield2?$/.test(d.model) ? node.yaw : node.group).add(c.group);
  return c;
}

export function place(e, heardNow, world, dt, time, covered = null) {
  let n = nodes.get(e);
  if (!heardNow.length) { if (n) n.group.visible = false; return; }
  if (!n) {
    n = { group: new THREE.Group(), yaw: new THREE.Group(), kids: new Map(), walk: Math.random() * 6, move: 0, x: e.x, y: e.y, a: null, t0: Math.random() * 6 };
    n.group.add(n.yaw);
    actors.add(n.group);
    nodes.set(e, n);
  }
  n.seen = true;
  n.group.visible = true;
  const dx = e.x - n.x;
  const dy = e.y - n.y;
  n.x = e.x; n.y = e.y;
  const step = Math.hypot(dx, dy);
  const v = dt > 0 && step < 12 ? step / dt : 0;
  n.move += ((v > 4 && !e.knock ? Math.min(1, v / 35) : 0) - n.move) * Math.min(1, dt * 12);
  n.walk += Math.min(step, 4) * 0.36;
  // où regarde-t-il ? héros et habitants : leur direction ; compagnon et monstres : leur marche, sinon le héros
  const h = world.adv?.hero;
  let want;
  if (e.has?.('hero') || e.has?.('npc')) want = e.show ? 0 : headingOf(e);
  else if (e.has?.('projectile') || MODELS[heardNow[0].model]?.[2]?.fixed) want = 0;
  else if (h && heardNow[0].sheet.frameH === 32) want = Math.atan2(h.cx - e.cx, h.cy - e.cy); // un boss regarde toujours le héros
  else if (v > 6 && !e.knock) want = Math.atan2(dx, dy);
  else if (h && e !== h && Math.hypot(h.cx - e.cx, h.cy - e.cy) < 90) want = Math.atan2(h.cx - e.cx, h.cy - e.cy);
  else want = n.a ?? 0.5;
  n.a = n.a == null ? want : turnTo(n.a, want, Math.min(1, dt * (e.has?.('hero') ? 18 : 9)));

  const bottom = e.y + e.h;
  for (const c of n.kids.values()) c.group.visible = false;
  let main = null;
  const hidden = !!covered?.(e.cx / TS, Math.floor((bottom - 2) / TS));
  for (const d of heardNow) {
    const c = kid(n, d);
    c.group.visible = true;
    showBehind(e, c, d, hidden);
    if (c.slab) {
      const m = c.group;
      m.position.set((d.x + d.sheet.frameW / 2) / TS - e.cx / TS, -m.geometry.userData.foot, 0);
      m.rotation.set(0, 0, 0);
      if (e.show) { m.position.y += 0.35 + 1.25 * raised(e); continue; } // un trésor levé au-dessus de la tête
      if (LAID.test(d.frame)) { m.rotation.x = -Math.PI / 2; m.position.set(0, 0.5, 0.5); if (/side$/.test(d.frame)) { const q = -Math.atan2(e.vy, e.vx); m.rotation.z = q; m.position.x = Math.sin(q) / 2; m.position.z = Math.cos(q) / 2; } } else if (TURN.test(d.frame)) { m.rotation.y = Math.sin(time * 2 + n.t0) * 0.85; m.position.y += 0.12 + Math.sin(time * 3 + n.t0) * 0.05; m.rotation.x = -0.25; } else m.rotation.x = DEEP[d.frame] || DEEP[d.frame.split('_')[0]] ? 0 : -0.3;
      continue;
    }
    if (!main) main = d;
    const s = { t: time + n.t0, walk: n.walk, move: n.move, attack: e.attack ? e.attack.t / (e.attackTime || 0.24) : null, arms: raised(e) };
    c.anim?.(c.j, s);
    const mat = e.hitFlash > 0 ? MAT.flash : MODELS[d.model][2]?.ghost ? MAT.ghost : null;
    if (c.mat !== mat) { c.mat = mat; for (const m of c.meshes) m.material = mat ?? m.userData.mat; }
  }
  // saut, enfoncement : l'écart entre l'image et la case de collision
  const flying = e.has?.('projectile');
  const lift = main && !flying && !/_(shield2?|under)$/.test(main.model) ? (bottom - main.y - main.sheet.frameH) / TS : 0;
  n.yaw.rotation.y = n.a;
  n.group.rotation.x = main && !flying ? LEAN * (main.sheet.frameH === 32 ? 0.6 : 1) : 0;
  const cube = heardNow.some((d) => CUBE.test(d.frame)); // un bloc remplit sa case
  // un boss qui prépare un coup tremble ; un bloc qui tombe du ciel a sa hauteur
  const shiver = e.move_?.wind > 0 && main ? (main.x + main.sheet.frameW / 2 - e.cx) / TS : 0;
  const drop = e.has?.('hazard') && !main ? Math.max(0, (bottom - heardNow[0].y - heardNow[0].sheet.frameH) / TS) : 0;
  n.group.position.set(e.cx / TS + shiver, drop > 0.3 ? drop : Math.abs(lift) < 0.07 ? 0 : lift, cube ? e.cy / TS : (bottom - (main ? 3 : 4)) / TS);
  // les gestes : il s'avance, bascule, se tasse
  const p = poseOf(e);
  n.group.rotation.z = p ? -p.tx : 0;
  n.group.scale.set(p?.sx ?? 1, p?.sy ?? 1, p?.sx ?? 1);
  if (!p) return;
  n.group.rotation.x += p.ty;
  n.group.position.x += p.x / TS;
  n.group.position.y += p.z / TS;
  n.group.position.z += p.y / TS;
}
/** Oublie les entités disparues (`world` null : toutes). */
export function sweep(world) {
  for (const [e, n] of nodes) {
    if (!n.seen) n.group.visible = false;
    n.seen = false;
    if (e.dead || !world || e.world !== world) { actors.remove(n.group); nodes.delete(e); }
  }
}

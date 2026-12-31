// Du donjon dessiné à la carte jouable, et la vérification : peut-on atteindre le trésor ?
// Tout est calcul : ni écran, ni partie. Coordonnées du plan entier : 3 x 3 salles, murs compris.
import { COLS, DOORS, EMPTY, GRID, LOOKS, ROWS, THINGS } from '../data/donjons.js';

export const PX = COLS + 1; // d'une salle à la suivante
export const PY = ROWS + 1;
export const WIDE = GRID * PX + 1;
export const HIGH = GRID * PY + 1;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const roomId = (rx, ry) => `${rx},${ry}`;
const parse = (id) => id.split(',').map(Number);
export const signAt = (d, id, cx, cy) => d.rooms[id]?.[cy]?.[cx] ?? EMPTY;
export function setSign(d, id, cx, cy, ch) {
  const row = d.rooms[id][cy];
  d.rooms[id][cy] = row.slice(0, cx) + ch + row.slice(cx + 1);
}

/** Les 4 portes possibles d'une salle : { key, dir, to } (`to` : la salle voisine, posée ou non). */
export function doorsOf(id) {
  const [x, y] = parse(id);
  return [
    { dir: 'right', key: `r:${x},${y}`, to: [x + 1, y] },
    { dir: 'left', key: `r:${x - 1},${y}`, to: [x - 1, y] },
    { dir: 'down', key: `b:${x},${y}`, to: [x, y + 1] },
    { dir: 'up', key: `b:${x},${y - 1}`, to: [x, y - 1] },
  ].filter(({ to: [a, b] }) => a >= 0 && b >= 0 && a < GRID && b < GRID).map((o) => ({ ...o, to: roomId(...o.to) }));
}
/** Les deux salles d'une porte, et sa case. */
export function doorAt(key) {
  const [x, y] = parse(key.slice(2));
  return key[0] === 'r'
    ? { rooms: [roomId(x, y), roomId(x + 1, y)], x: (x + 1) * PX, y: y * PY + (ROWS + 1) / 2 }
    : { rooms: [roomId(x, y), roomId(x, y + 1)], x: x * PX + (COLS + 1) / 2, y: (y + 1) * PY };
}
const liveDoors = (d) => Object.entries(d.doors).filter(([key, kind]) => DOORS[kind] && kind !== 'wall' && doorAt(key).rooms.every((id) => d.rooms[id]));

/** Toutes les choses posées : [{ ch, thing, room, cx, cy, x, y }]. */
export function placed(d) {
  const out = [];
  for (const [room, rows] of Object.entries(d.rooms)) {
    const [rx, ry] = parse(room);
    rows.forEach((row, cy) => [...row].forEach((ch, cx) => THINGS[ch] && out.push({ ch, thing: THINGS[ch], room, cx, cy, x: rx * PX + 1 + cx, y: ry * PY + 1 + cy })));
  }
  return out;
}
/** Case du plan -> { room, cx, cy }, ou null dans un mur du tour. */
export function cellOf(x, y) {
  const [cx, cy] = [(x % PX) - 1, (y % PY) - 1];
  return cx < 0 || cy < 0 ? null : { room: roomId(Math.floor(x / PX), Math.floor(y / PY)), cx, cy };
}

/** De quelle salle on arrive à chaque porte : la plus proche du départ, en comptant les salles. */
function roomSteps(d, from) {
  const steps = { [from]: 0 };
  const queue = [from];
  for (const id of queue) for (const [key] of liveDoors(d)) {
    const { rooms } = doorAt(key);
    if (!rooms.includes(id)) continue;
    const next = rooms.find((r) => r !== id);
    if (!(next in steps)) (steps[next] = steps[id] + 1), queue.push(next);
  }
  return steps;
}
/** Salle dont il faut battre les monstres pour ouvrir cette porte. */
export function killRoom(d, key) {
  const start = placed(d).find((p) => p.ch === 'S');
  const [a, b] = doorAt(key).rooms;
  if (!start) return a;
  const steps = roomSteps(d, start.room);
  return (steps[b] ?? 99) < (steps[a] ?? 99) ? b : a;
}

// ------------------------------------------------------------------ la carte jouable
/** Carte au format du jeu (data/index.js). `origin` : case du plan qui devient la case 0,0. */
export function toMap(d) {
  const look = LOOKS[d.look] ?? LOOKS.labyrinthe;
  const ids = Object.keys(d.rooms).map(parse);
  const min = (k) => Math.min(...ids.map((r) => r[k]));
  const max = (k) => Math.max(...ids.map((r) => r[k]));
  const [x0, y0, x1, y1] = [min(0) * PX, min(1) * PY, (max(0) + 1) * PX, (max(1) + 1) * PY];
  const grid = Array.from({ length: y1 - y0 + 1 }, () => Array(x1 - x0 + 1).fill('#'));
  const put = (x, y, c) => (grid[y - y0][x - x0] = c);
  const uid = (p) => `donjon:${p.x - x0},${p.y - y0}`;
  const objects = {};
  let code = 0x4e00; // un signe à part pour chaque objet : ils ont tous leurs propres réglages
  const add = (x, y, o) => { const c = String.fromCharCode(code++); objects[c] = { tile: look.floor, ...o }; put(x, y, c); };
  const decor = [];

  for (const [id, rows] of Object.entries(d.rooms)) {
    const [rx, ry] = parse(id);
    rows.forEach((row, cy) => [...row].forEach((c, cx) => put(rx * PX + 1 + cx, ry * PY + 1 + cy, '_')));
  }
  const all = placed(d);
  const foes = all.filter((p) => p.thing.monster || p.thing.boss);
  const boss = all.find((p) => p.thing.boss);
  const flags = { L: 'levier', d: 'dalle' };
  const allOf = (ch) => ({ all: all.filter((p) => p.ch === ch).map((p) => `${flags[ch]}:${p.x},${p.y}`) });
  for (const p of all) {
    const t = p.thing;
    if (t.hero) put(p.x, p.y, 'S');
    else if (t.wall) put(p.x, p.y, '#');
    else if (t.tile) put(p.x, p.y, t.tile === 'pit' ? 'o' : 'l');
    else if (t.decor) decor.push([t.decor, p.x - x0, p.y - y0]);
    else {
      const o = { ...t.object };
      if (flags[p.ch]) o.flag = `${flags[p.ch]}:${p.x},${p.y}`;
      if (t.boss) o.flag = 'donjon_boss';
      if (p.ch === 'T' && boss) o.appearWhen = 'donjon_boss';
      add(p.x, p.y, o);
    }
  }
  for (const [key, kind] of liveDoors(d)) {
    const { x, y } = doorAt(key);
    const door = DOORS[kind];
    if (kind === 'open') put(x, y, '_');
    else if (kind === 'bomb') put(x, y, 'k');
    else if (kind === 'key') add(x, y, { type: 'locked' });
    else if (kind === 'ice') add(x, y, { type: 'icewall' });
    else if (kind === 'quiz') add(x, y, { type: 'dungeon_guard' });
    else {
      const room = kind === 'kill' && killRoom(d, key);
      const openWhen = kind === 'kill' ? { all: foes.filter((p) => p.room === room).map((p) => `killed:${uid(p)}`) } : allOf(kind === 'lever' ? 'L' : 'd');
      add(x, y, { type: 'dungeon_gate', openWhen, sprite: door.icon, hint: door.hint });
    }
  }
  return {
    name: d.name, level: look.level, region: look.region, camera: 'follow', origin: [x0, y0],
    legend: { '#': look.wall, _: look.floor, o: 'pit', l: 'lava', k: look.cracked, S: { tile: look.floor, marker: 'start' } },
    rows: grid.map((r) => r.join('')), objects, decor: { place: decor },
  };
}

// ------------------------------------------------------------------ peut-on gagner ?
const RANGED = ['bow', 'boomerang'];

/**
 * Cherche un chemin du départ au trésor, clés, armes et mécanismes compris.
 * Renvoie { ok, problem, warning } ; chacun : { text, at: { room, cx, cy } | null, door } ou null.
 */
export function verify(d) {
  const all = placed(d);
  const at = (p) => p && { room: p.room, cx: p.cx, cy: p.cy };
  const fail = (text, p = null, door = null) => ({ ok: false, problem: { text, at: at(p), door }, warning: null });
  const start = all.find((p) => p.thing.hero);
  const goal = all.find((p) => p.ch === 'T');
  if (!start) return fail('Il manque le départ du héros (onglet Trésors).');
  if (!goal) return fail('Il manque le trésor (onglet Trésors).');
  const boss = all.find((p) => p.thing.boss);
  const doors = liveDoors(d).map(([key, kind]) => ({ key, kind, ...doorAt(key) }));
  const steps = roomSteps(d, start.room);
  if (!(goal.room in steps)) return fail('Aucune porte ne mène à la salle du trésor. Touche un mur entre deux salles pour y mettre une porte.', goal);

  const thing = new Map(all.map((p) => [p.y * WIDE + p.x, p]));
  const doorOn = new Map(doors.map((o) => [o.y * WIDE + o.x, o]));
  const inRoom = (x, y) => { const c = cellOf(x, y); return !!c && !!d.rooms[c.room]; };
  const foes = all.filter((p) => p.thing.monster || p.thing.boss);
  const levers = all.filter((p) => p.ch === 'L');
  const plates = all.filter((p) => p.ch === 'd');
  const blocks = (room) => all.filter((p) => p.ch === 'b' && p.room === room);

  /** Tout ce qu'on atteint quand ces portes à clé sont ouvertes. */
  const explore = (opened) => {
    let have = new Set();
    let seen;
    for (;;) {
      seen = new Set([start.y * WIDE + start.x]);
      const near = (p) => seen.has(p.y * WIDE + p.x) || SIDES.some(([a, b]) => seen.has((p.y + b) * WIDE + p.x + a));
      const rooms = new Set();
      const can = {
        beat: (p) => (!p.thing.boss || !p.thing.need || have.has(p.thing.need)) && (p.ch === 'N' ? rooms.has(p.room) : near(p) || (rooms.has(p.room) && RANGED.some((i) => have.has(i)))),
        lever: (p) => near(p) || (rooms.has(p.room) && RANGED.some((i) => have.has(i))),
        plate: (p) => near(p) && blocks(p.room).filter(near).length >= plates.filter((q) => q.room === p.room).length,
      };
      const isOpen = (o) => ({
        open: () => true, quiz: () => true, key: () => opened.has(o.key), bomb: () => have.has('bomb'), ice: () => have.has('fire_staff'),
        kill: () => foes.filter((p) => p.room === killRoom(d, o.key)).every(can.beat), lever: () => levers.every(can.lever), plate: () => plates.every(can.plate),
      })[o.kind]();
      const free = (x, y) => {
        const o = doorOn.get(y * WIDE + x);
        if (o) return isOpen(o);
        if (!inRoom(x, y)) return false;
        const t = thing.get(y * WIDE + x)?.thing;
        if (!t || t.hero || t.monster || t.boss || t.soft) return true;
        if (t.tile === 'lava') return have.has('stone_givre');
        return !(t.wall || t.tile || t.decor || t.chest || t.star || ['lever', 'arrowtrap'].includes(t.object?.type));
      };
      // on avance tant qu'une porte de plus s'ouvre
      for (let more = true; more;) {
        const before = seen.size;
        const queue = [...seen];
        for (const n of queue) {
          const [x, y] = [n % WIDE, Math.floor(n / WIDE)];
          const c = cellOf(x, y);
          if (c) rooms.add(c.room);
          for (const [a, b] of SIDES) {
            const k = (y + b) * WIDE + x + a;
            if (!seen.has(k) && free(x + a, y + b)) seen.add(k), queue.push(k);
          }
        }
        more = seen.size > before;
      }
      const found = new Set(all.filter((p) => p.thing.chest && near(p)).map((p) => p.thing.item));
      if (found.size > have.size) { have = found; continue; }
      const keys = all.filter((p) => p.ch === 'k' && seen.has(p.y * WIDE + p.x)).length;
      const touch = (o) => near(o);
      return { have, near, touch, isOpen, keys, bossDown: !boss || can.beat(boss), won: near(goal) && (!boss || can.beat(boss)) };
    }
  };

  // Les clés servent à n'importe quelle porte : on essaie tous les ordres.
  const tried = new Map();
  const ends = [];
  const visit = (opened) => {
    const id = [...opened].sort().join(' ');
    if (tried.has(id) || tried.size > 400) return;
    const e = explore(opened);
    tried.set(id, e);
    if (e.won) return void ends.push(e);
    const next = e.keys > opened.size ? doors.filter((o) => o.kind === 'key' && !opened.has(o.key) && e.touch(o)) : [];
    if (!next.length) return void ends.push(e);
    for (const o of next) visit(new Set([...opened, o.key]));
  };
  visit(new Set());
  const bad = ends.filter((e) => !e.won);
  if (!bad.length) return { ok: true, problem: null, warning: advice(d, all, doors) };

  if (bad.length < ends.length) {
    const p = all.find((q) => q.ch === 'k');
    return { ok: true, problem: null, warning: { text: 'Attention : si on ouvre la mauvaise porte à clé en premier, on reste coincé. Ajoute une clé.', at: at(p), door: null } };
  }
  const e = bad[0];
  if (boss && !e.bossDown && boss.thing.need && !e.have.has(boss.thing.need)) {
    const arm = all.find((p) => p.thing.item === boss.thing.need);
    const { name } = Object.values(THINGS).find((t) => t.item === boss.thing.need);
    return fail(arm ? `${boss.thing.name} : on ne peut pas prendre l’arme qu’il craint (${name}) avant lui.` : `${boss.thing.name} : cache d’abord l’arme qu’il craint (${name}) dans le donjon.`, arm ?? boss);
  }
  const shut = doors.find((o) => !e.isOpen(o) && e.touch(o));
  if (shut) {
    const why = {
      key: 'Il manque une clé avant cette porte.', bomb: 'Il faut trouver les bombes avant ce mur fissuré.', ice: 'Il faut trouver le bâton de feu avant cette porte de glace.',
      kill: 'On ne peut pas battre tous les monstres de cette salle : l’un d’eux est enfermé.', lever: 'On ne peut pas atteindre tous les leviers avant cette porte.',
      plate: 'Il faut un bloc à pousser pour chaque dalle, dans la même salle.',
    }[shut.kind];
    return fail(why, null, shut.key);
  }
  return fail(boss && !e.near(boss) ? `${boss.thing.name} est enfermé : on ne peut pas l’atteindre.` : 'Le trésor est enfermé : des murs, des trous ou de la lave bloquent le chemin.', boss && !e.near(boss) ? boss : goal);
}

/** Le donjon est faisable ; un détail à signaler quand même ? */
function advice(d, all, doors) {
  for (const o of doors) {
    if (o.kind === 'kill' && !all.some((p) => (p.thing.monster || p.thing.boss) && p.room === killRoom(d, o.key))) return { text: 'Cette porte des monstres est déjà ouverte : mets un monstre dans la salle d’avant.', at: null, door: o.key };
    if (o.kind === 'lever' && !all.some((p) => p.ch === 'L')) return { text: 'Cette porte à leviers est déjà ouverte : il n’y a pas de levier.', at: null, door: o.key };
    if (o.kind === 'plate' && !all.some((p) => p.ch === 'd')) return { text: 'Cette porte à dalles est déjà ouverte : il n’y a pas de dalle.', at: null, door: o.key };
  }
  return null;
}

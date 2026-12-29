// Décors : ils habillent les cartes sans jamais gêner le jeu (gameplay/decor.js, game/data/decor.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { Tilemap, buildTileset } from '../engine/index.js';
import { applyDecor, layDecor, nearestFree } from '../gameplay/decor.js';
import { MAPS, LEGEND } from '../game/data/index.js';
import { DECOR } from '../game/data/decor.js';
import { DECOR_KINDS } from '../game/art/decor.js';
import { THEME, ROLES } from '../game/themes.js';
import { PROPS, propShape } from '../game/vue3d/props.js';

const tileset = buildTileset(THEME, ROLES);
const build = (id) => {
  const def = MAPS[id];
  const legend = { ...LEGEND, ...def.legend };
  for (const [ch, o] of Object.entries(def.objects ?? {})) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };
  return { def, ...Tilemap.fromAscii({ rows: def.rows, legend, tileset }) };
};
const STANDS = new Set(['npc', 'sign', 'chest', 'lever', 'target', 'brazier', 'statue', 'crystal', 'pet']); // on s'en sert depuis la case d'à côté
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Zones reliées : numéro de zone de chaque case où l'on marche. */
const zones = (tm, stand) => {
  const zone = new Map();
  let n = 0;
  for (let y = 0; y < tm.height; y++) for (let x = 0; x < tm.width; x++) {
    if (zone.has(y * tm.width + x) || tm.isSolidTile(x, y) || stand.has(y * tm.width + x)) continue;
    const todo = [[x, y]];
    zone.set(y * tm.width + x, ++n);
    while (todo.length) {
      const [a, b] = todo.pop();
      for (const [dx, dy] of SIDES) {
        const [u, v] = [a + dx, b + dy];
        const k = v * tm.width + u;
        if (u < 0 || v < 0 || u >= tm.width || v >= tm.height || zone.has(k) || tm.isSolidTile(u, v) || stand.has(k)) continue;
        zone.set(k, n);
        todo.push([u, v]);
      }
    }
  }
  return zone;
};

test('Décor : chaque objet a son modèle 3D et son image 2D, et rien de plus', () => {
  const kinds = Object.keys(DECOR_KINDS).sort();
  assert.deepEqual(Object.keys(PROPS).sort(), kinds);
  assert.deepEqual(readdirSync(new URL('../game/img/decor/', import.meta.url)).sort(), kinds.map((k) => `${k}.webp`).sort());
  for (const k of kinds) assert.ok(propShape(k).solid || propShape(k).glow, k);
});

test('Décor : rien sur un mur, un coffre, une porte ou un habitant ; les objets ne se chevauchent pas', () => {
  for (const id of Object.keys(DECOR)) {
    const { def, tilemap: tm, markers } = build(id);
    const at = new Map(markers.map((m) => [m.ty * tm.width + m.tx, m.char]));
    const used = new Map();
    const list = layDecor(def, DECOR_KINDS, tm, markers);
    assert.ok(list.length > 0, id);
    for (const o of list) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
      const k = y * tm.width + x;
      const where = `${id} : ${o.kind} en ${x},${y}`;
      assert.ok(tm.inBounds(x, y) && !tm.isSolidTile(x, y), `${where} (${tm.nameAt(x, y)})`);
      assert.ok(!at.has(k), `${where} sur « ${at.get(k)} »`);
      assert.ok(!used.has(k), `${where} sur ${used.get(k)}`);
      if (o.solid) assert.ok(!/path|bridge|pier|basalt|ice$|quicksand/.test(tm.nameAt(x, y)), `${where} : sur le chemin`);
      used.set(k, o.kind);
    }
  }
});

test('Décor : aucun passage fermé, tout ce qui se touche reste accessible', () => {
  for (const id of Object.keys(DECOR)) {
    const { def, tilemap: tm, markers } = build(id);
    const key = (m) => m.ty * tm.width + m.tx;
    const stand = new Set(markers.filter((m) => STANDS.has(m.props?.type)).map(key));
    const before = zones(tm, stand);
    const sides = (m) => SIDES.map(([dx, dy]) => (m.ty + dy) * tm.width + m.tx + dx);
    const usable = markers.map((m) => [m, sides(m).filter((k) => before.has(k)).length]);
    applyDecor(def, DECOR_KINDS, tm, markers);
    const after = zones(tm, stand);
    const twin = new Map(); // zone d'avant => zone d'après
    for (const [k, z] of after) {
      const old = before.get(k);
      if (!twin.has(old)) twin.set(old, z);
      assert.equal(twin.get(old), z, `${id} : la case ${k % tm.width},${Math.floor(k / tm.width)} est coupée du reste`);
    }
    for (const [m, n] of usable) if (n) assert.ok(sides(m).filter((k) => after.has(k)).length >= Math.min(2, n), `${id} : « ${m.char} » en ${m.tx},${m.ty} est encerclé`);
  }
});

test('Décor : toujours le même ; une partie enregistrée sous un nouveau meuble reprend juste à côté', () => {
  const { def, tilemap: tm, markers } = build('overworld');
  assert.deepEqual(layDecor(def, DECOR_KINDS, tm, markers), layDecor(def, DECOR_KINDS, tm, markers));
  applyDecor(def, DECOR_KINDS, tm, markers);
  const ts = tm.tileSize;
  const well = DECOR.overworld.place.find(([k]) => k === 'well');
  assert.ok(tm.isSolidTile(well[1], well[2]));
  const spot = nearestFree(tm, (well[1] + 0.5) * ts, (well[2] + 0.5) * ts);
  assert.ok(spot && !tm.rectHitsSolid(spot.x, spot.y, 10, 8));
  assert.ok(Math.hypot(spot.x / ts - well[1], spot.y / ts - well[2]) < 3);
});

test('Décor : à Prébois, un champignon dans l’herbe est toujours à ramasser', () => {
  const { def, tilemap, markers } = build('overworld');
  assert.ok(!layDecor(def, DECOR_KINDS, tilemap, markers).some((o) => /shroom/.test(o.kind)));
});

// L'atelier des donjons : les cartes dessinées marchent dans le jeu, et la vérification dit vrai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLS, DOORS, LOOKS, MODELS, ROWS, TABS, THINGS, blankRoom, thingsOf } from '../game/data/donjons.js';
import { killRoom, placed, setSign, toMap, verify } from '../game/atelier/plan.js';
import { DungeonStore, MAX, best } from '../game/atelier/garder.js';
import { ITEMS } from '../game/data/index.js';
import { THEME } from '../game/themes.js';
import { standardFactory } from '../gameplay/index.js';

const memory = () => { const m = new Map(); return { save: (k, data) => (m.set(k, structuredClone({ data })), true), load: (k) => structuredClone(m.get(k) ?? null) }; };
const make = (door, extra = {}) => {
  const d = { id: 'x', name: 'Essai', by: 'Zoé', look: 'labyrinthe', rooms: { '0,0': blankRoom(), '1,0': blankRoom() }, doors: { 'r:0,0': door }, proven: false, plays: [] };
  setSign(d, '0,0', 1, 3, 'S');
  setSign(d, '1,0', 7, 3, 'T');
  for (const [at, ch] of Object.entries(extra)) { const [room, x, y] = at.split('/'); setSign(d, room === 'a' ? '0,0' : '1,0', Number(x), Number(y), ch); }
  return d;
};

test('Atelier : chaque chose a un nom, un onglet, et un objet que le jeu connaît', () => {
  const factory = standardFactory();
  const own = ['dungeon_treasure', 'dungeon_gate', 'dungeon_guard'];
  const listed = TABS.flatMap((t) => thingsOf(t.id));
  assert.equal(new Set(listed).size, listed.length);
  for (const [ch, t] of Object.entries(THINGS)) {
    assert.equal(ch.length, 1);
    assert.ok(t.name && (listed.includes(ch) || t.like), ch);
    if (t.object) assert.ok(factory.has(t.object.type) || own.includes(t.object.type), `${ch} ${t.object.type}`);
    if (t.item) assert.ok(ITEMS[t.item], t.item);
    if (t.need) assert.ok(Object.values(THINGS).some((o) => o.item === t.need), `${t.name} : ${t.need} se pose`);
    if (t.turn) assert.equal(THINGS[t.turn].object.type, 'arrowtrap');
  }
});

test('Atelier : les donjons d’exemple sont possibles, et leur carte est bien formée dans chaque décor', () => {
  for (const m of MODELS) for (const look of Object.keys(LOOKS)) {
    const d = { ...structuredClone(m), look };
    assert.deepEqual(verify(d), { ok: true, problem: null, warning: null }, m.name);
    for (const rows of Object.values(d.rooms)) assert.ok(rows.length === ROWS && rows.every((l) => l.length === COLS), m.name);
    const map = toMap(d);
    for (const row of map.rows) {
      assert.equal(row.length, map.rows[0].length);
      for (const c of row) {
        const tile = map.objects[c]?.tile ?? map.legend[c]?.tile ?? map.legend[c];
        assert.ok(THEME.tiles[tile], `${m.name} ${c} ${tile}`);
      }
    }
    assert.ok([...map.rows[0], ...map.rows.at(-1), ...map.rows.map((l) => l[0] + l.at(-1)).join('')].every((c) => c === '#'), 'fermé tout autour');
  }
});

test('Atelier : la vérification suit chaque porte, avec et sans ce qu’il faut pour l’ouvrir', () => {
  const need = { open: {}, quiz: {}, key: { 'a/3/3': 'k' }, bomb: { 'a/3/3': 'O' }, ice: { 'a/3/3': 'F' }, plate: { 'a/3/3': 'b', 'a/5/3': 'd' } };
  for (const [door, extra] of Object.entries(need)) assert.equal(verify(make(door, extra)).ok, true, door);
  for (const door of ['key', 'bomb', 'ice', 'wall']) assert.equal(verify(make(door)).ok, false, door);
  assert.equal(verify(make('plate', { 'a/5/3': 'd' })).ok, false, 'une dalle sans bloc');
  assert.equal(verify(make('lever', { 'a/3/3': 'L' })).ok, true);
  assert.equal(verify(make('lever', { 'b/3/3': 'L' })).problem.door, 'r:0,0', 'levier derrière sa porte');
  assert.equal(verify(make('kill', { 'a/3/3': 'M' })).ok, true);
  assert.match(verify(make('kill')).warning.text, /déjà ouverte/);
  assert.equal(killRoom(make('kill'), 'r:0,0'), '0,0');
  assert.deepEqual(Object.keys(DOORS).length, 9);
});

test('Atelier : trésor enfermé, départ manquant, boss sans l’arme qu’il craint : le problème est dit', () => {
  const lava = make('open');
  for (let y = 0; y < ROWS; y++) setSign(lava, '1,0', 4, y, 'l');
  assert.match(verify(lava).problem.text, /enfermé/);
  setSign(lava, '0,0', 3, 3, 'G');
  assert.equal(verify(lava).ok, true, 'avec la Pierre de Givre');
  assert.match(verify(make('open', { 'a/1/3': '.' })).problem.text, /départ/);
  assert.match(verify(make('open', { 'b/3/3': 'X' })).problem.text, /Bâton de feu/);
  const yeti = make('open', { 'b/3/3': 'X', 'a/3/3': 'F' });
  assert.equal(verify(yeti).ok, true);
  assert.ok(Object.values(toMap(yeti).objects).some((o) => o.type === 'dungeon_treasure' && o.appearWhen === 'donjon_boss'));
  // deux portes, une clé : la mauvaise porte d'abord, et l'on reste coincé
  const two = make('key', { 'a/3/3': 'k' });
  two.rooms['0,1'] = blankRoom();
  two.doors['b:0,0'] = 'key';
  assert.match(verify(two).warning.text, /mauvaise porte/);
});

test('Atelier : les donjons gardés, leurs essais et les meilleurs temps', () => {
  const store = new DungeonStore(memory());
  const d = store.create(MODELS[1], 'Zoé', true);
  assert.equal(d.name, MODELS[1].name);
  assert.equal(d.proven, false);
  setSign(d, '0,1', 0, 0, '#');
  store.save(d);
  assert.notEqual(MODELS[1].rooms['0,1'][0][0], '#', 'l’exemple ne change pas');
  for (const p of [{ who: 'Léo', won: true, time: 50 }, { who: 'Léo', won: true, time: 40 }, { who: 'Zoé', won: true, time: 45 }, { who: 'Ana', won: false, time: 3 }]) store.addPlay(d.id, p);
  assert.deepEqual(best(store.get(d.id)).map((p) => [p.who, p.time]), [['Léo', 40], ['Zoé', 45]]);
  for (let k = 0; k < 60; k++) store.addPlay(d.id, { who: 'Léo', won: false, time: 1 });
  assert.equal(store.get(d.id).plays.length, 30);
  for (let k = store.list().length; k < MAX; k++) store.create(MODELS[0], 'Zoé');
  assert.ok(store.isFull);
  assert.equal(new Set(store.list().map((x) => x.id)).size, MAX);
  store.remove(d.id);
  assert.equal(store.get(d.id), null);
  assert.ok(placed(store.list()[0]).length === 2);
});

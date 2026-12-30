// Tous les mondes : chaque lieu des cartes s'ouvre, équipé, et reste à faire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS, KINGDOM, SYLVELUNE, equip, stepsBefore } from '../game/data/libre.js';
import { SYLVE_NODES, WORLD_NODES } from '../game/data/worldmap.js';
import { ITEMS, MAPS, QUESTS } from '../game/data/index.js';
import { GameState, check } from '../gameplay/index.js';

const nodes = [...WORLD_NODES, ...SYLVE_NODES];
const arrive = (id) => { const st = new GameState({ maxHp: 6 }); equip(st, id); return st; };

test('Tous les mondes : chaque lieu des deux cartes a son équipement', () => {
  for (const n of nodes) assert.ok(stepsBefore(n.id), n.id);
  assert.throws(() => arrive('nulle_part'));
});

test('Tous les mondes : avec cet équipement, le lieu serait ouvert dans l’aventure', () => {
  for (const n of nodes) assert.ok(check(n.open, arrive(n.id)), n.id);
});

test('Tous les mondes : on arrive avant le boss et la fin du lieu', () => {
  for (const n of nodes) {
    const st = arrive(n.id);
    if (n.boss) assert.ok(!st.flag(n.boss), `${n.id} : boss déjà vaincu`);
    if (n.done) assert.ok(!check(n.done, st), `${n.id} : déjà fini`);
    for (const q of n.quests ?? []) if (QUESTS.find((d) => d.id === q).kind === 'main') assert.equal(st.questStatus(q), 'none', `${n.id} ${q}`);
  }
});

test('Tous les mondes : objets, quêtes et drapeaux existent', () => {
  for (const i of ALL_ITEMS) assert.ok(ITEMS[i], i);
  const source = JSON.stringify([MAPS, QUESTS]);
  for (const s of [...KINGDOM, ...SYLVELUNE]) {
    for (const i of s.items ?? []) assert.ok(ITEMS[i], i);
    for (const q of s.quests ?? []) assert.ok(QUESTS.some((d) => d.id === q), q);
    for (const f of s.flags ?? []) if (!f.startsWith('fill:')) assert.ok(source.includes(`"${f}"`), f);
  }
});

test('Tous les mondes : avec tous les objets, le monde choisi n’est toujours pas fini', () => {
  for (const n of nodes) {
    const st = arrive(n.id);
    for (const i of ALL_ITEMS) if (i !== `stone_${n.id}`) st.items[i] = 1;
    if (n.done) assert.ok(!check(n.done, st), n.id);
  }
});

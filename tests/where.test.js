import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdventureScene, GameState, QuestSystem, planMarks, doorTo } from '../gameplay/index.js';
import { MAPS, QUESTS } from '../game/data/index.js';
import { WORLD_MAP, WORLD_NODES, STONES } from '../game/data/worldmap.js';

function adventure(mapId = 'overworld') {
  const state = new GameState();
  const quests = new QuestSystem({ state, toast() {}, collect: (i, n) => state.give(i, n), game: { audio: { play() {} }, events: { emit() {} } } }, QUESTS);
  return { __proto__: AdventureScene.prototype, state, quests, mapId, mapDef: MAPS[mapId], cfg: { maps: MAPS, worldMap: WORLD_MAP }, game: { debug: {} } };
}

test('Quêtes : chacune a son monde, avec un nom clair', () => {
  const adv = adventure('givre_shop');
  for (const q of QUESTS) assert.ok(adv.questPlace(q.id)?.name, q.id);
  assert.deepEqual(adv.questPlace('wool'), { name: 'Le Mont Givré', here: true });
  assert.deepEqual(adv.questPlace('marees'), { name: 'Les Abysses de Corail', here: false });
});

test('Prochaine aventure et repères de la carte du royaume', () => {
  const adv = adventure();
  assert.equal(adv.nextPlace, null, 'pas encore de carte');
  adv.state.setFlag('world_open');
  assert.equal(adv.nextPlace.id, 'givre');
  assert.equal(adv.placeMarks().givre.kind, '!');
  adv.quests.start('givre');
  adv.quests.start('wool');
  adv.quests.start('harvest');
  assert.equal(adv.nextPlace, null, 'une quête principale est en cours');
  assert.deepEqual(adv.placeMarks(), { prebois: { kind: '?', text: '1 quête en cours' }, givre: { kind: '?', text: '2 quêtes en cours' } });
  const end = adventure();
  end.state.setFlag('world_open');
  for (const k of STONES) end.state.give(`stone_${k}`, 1);
  assert.equal(end.nextPlace.id, 'volcan');
  end.state.setFlag('alia_free');
  assert.equal(end.nextPlace, null);
});

test('Plan : chaque monde a le sien, consultable depuis toutes ses cartes', () => {
  for (const [id, def] of Object.entries(MAPS)) {
    const out = adventure(id).outsideMap;
    assert.ok(MAPS[out]?.worldExit, id);
    if (id !== out) assert.ok(doorTo(MAPS, out, id), `${id} : porte depuis ${out}`);
    assert.equal(WORLD_NODES.filter((n) => n.id === def.region).length, 1, id);
  }
  const s = new GameState();
  const kinds = (id) => planMarks(MAPS, id, s).map((m) => m.kind);
  for (const n of WORLD_NODES) assert.ok(kinds(n.mapId).includes('!') && kinds(n.mapId).includes('exit'), n.id);
  // Une boutique ou une quête derrière une porte se voit sur la porte.
  assert.ok(kinds('givre').includes('shop'));
  const before = kinds('aurore').filter((k) => k === '!').length;
  s.quests.bread = { status: 'active', step: 0 };
  assert.equal(kinds('aurore').filter((k) => k === '!').length, before - 1);
  // Le labyrinthe et la tempête restent un mystère, jusqu'au plan de Lulu et à la victoire sur le Ver.
  const at = (id, ch) => planMarks(MAPS, id, s).some((m) => MAPS[id].rows[m.ty][m.tx] === ch);
  assert.deepEqual([at('temps', 'W'), at('temps', 'Q'), at('soleil', 'Z'), at('soleil', 'd')], [false, true, false, true]);
  s.give('maze_map', 1);
  s.setFlag('worm_defeated');
  assert.deepEqual([at('temps', 'W'), at('soleil', 'Z')], [true, true]);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdventureScene, GameState, WorldMapScene, fallenMonsters, reviveMonsters } from '../gameplay/index.js';
import { MAPS } from '../game/data/index.js';
import { SYLVE_MAP, SYLVE_NODES, WORLD_MAP, WORLD_NODES } from '../game/data/worldmap.js';

// Faire revenir les monstres d'un monde, une fois son boss vaincu.

/** Tous les drapeaux « vaincu » d'un monde, comme si on y avait tout battu. */
function beatAll(state, region) {
  const seen = { enemy: 0, boss: 0, ofBoss: 0 };
  for (const [id, m] of Object.entries(MAPS)) {
    if (m.region !== region) continue;
    m.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const o = m.objects?.[ch];
      if (o?.type !== 'enemy' && o?.type !== 'boss') return;
      state.setFlag(`killed:${id}:${x},${y}`);
      seen[o.ofBoss ? 'ofBoss' : o.type]++;
      if (o.type === 'boss') state.setFlag(o.flag);
    }));
  }
  return seen;
}

function adventure(state, mapId) {
  const loaded = [];
  return {
    __proto__: AdventureScene.prototype, state, mapId, mapDef: MAPS[mapId], entry: { mapId, x: 1, y: 2 }, loaded, saved: 0,
    cfg: { maps: MAPS, worldMap: WORLD_MAP }, game: { scenes: { fade: (f) => f() } },
    loadMap: (...a) => loaded.push(a), toast() {}, autosave() { this.saved++; },
  };
}

test('Chaque monde : le bouton attend le boss, puis tous les monstres reviennent, sauf le boss', () => {
  for (const node of WORLD_NODES) {
    const state = new GameState();
    const { region } = MAPS[node.mapId];
    const seen = beatAll(state, region);
    assert.equal(seen.boss, 1, node.id);
    const adv = adventure(state, node.id === 'prebois' ? 'givre' : 'overworld');
    assert.equal(adv.canRevive(node), true, node.id);
    state.setFlag(node.boss, false);
    assert.equal(adv.canRevive(node), false, `${node.id} : boss pas encore vaincu`);
    state.setFlag(node.boss);
    for (const f of ['opened:x:1,1', 'cave_hall_cleared']) state.setFlag(f);
    assert.equal(fallenMonsters(MAPS, state, region).length, seen.enemy);
    assert.equal(adv.reviveWorld(node), false);
    assert.equal(adv.saved, 1, 'gardé tout de suite');
    assert.equal(Object.keys(state.flags).filter((f) => f.startsWith('killed:')).length, seen.boss + seen.ofBoss, 'boss toujours vaincu');
    for (const f of [node.boss, 'opened:x:1,1', 'cave_hall_cleared']) assert.equal(state.flag(f), true, f);
    assert.equal(adv.canRevive(node), false, 'plus rien à faire revenir');
  }
});

test('Sylvelune : chaque lieu fait revenir ses propres monstres', () => {
  const state = new GameState();
  const { enemy, boss } = beatAll(state, 'sylve');
  assert.equal(boss, 2);
  const adv = adventure(state, 'sylve');
  const places = SYLVE_NODES.filter((n) => n.boss);
  const counts = places.map((n) => fallenMonsters(MAPS, state, n.maps).length);
  assert.equal(counts.reduce((a, b) => a + b), enemy, 'aucun monstre oublié');
  const isles = places.find((n) => n.id === 'sy_iles');
  assert.equal(adv.reviveWorld(isles), false, 'le héros est dans la forêt : il ne bouge pas');
  assert.deepEqual(places.map((n) => adv.canRevive(n)), places.map((n) => n !== isles));
  assert.equal(SYLVE_MAP.nodes, SYLVE_NODES);
});

test('Un seul monde change, et une vieille partie ne gêne pas', () => {
  const state = new GameState();
  beatAll(state, 'givre');
  const { enemy } = beatAll(state, 'seve');
  for (const f of ['killed:disparue:1,1', 'killed:givre:999,999', 'killed:bizarre']) state.setFlag(f);
  assert.equal(reviveMonsters(MAPS, state, 'seve'), enemy);
  assert.equal(fallenMonsters(MAPS, state, 'seve').length, 0);
  assert.ok(fallenMonsters(MAPS, state, 'givre').length > 0);
});

test('Dans ce monde : on repart de l’entrée de la carte, ou devant la sortie d’où on regardait', () => {
  const state = new GameState();
  beatAll(state, 'givre');
  const node = WORLD_NODES.find((n) => n.id === 'givre');
  const adv = adventure(state, 'givre_temple');
  assert.equal(adv.reviveWorld(node), true);
  assert.deepEqual(adv.loaded, [['givre_temple', adv.entry]]);
  const out = adventure(state, 'givre');
  out.reviveWorld(node, { back: [19, 22] });
  assert.deepEqual(out.loaded, [['givre', { tx: 19, ty: 22, facing: 'up' }]]);
});

test('Carte du royaume : les deux boutons tiennent dans le panneau sans se toucher', () => {
  for (const [width, height] of [[192, 310], [192, 216], [256, 180], [320, 192]]) {
    const map = Object.assign(new WorldMapScene({ ...WORLD_MAP, state: new GameState(), current: 'prebois', canRevive: (n) => n.id === 'prebois' }), { game: { renderer: { width, height } } });
    const [a, b, p] = [map.reviveButton, map.button, map.panel];
    assert.ok(a.y + a.h <= b.y || a.x + a.w <= b.x, `${width} x ${height}`);
    for (const k of [a, b]) assert.ok(k.x > 90 && k.y >= p.y && k.y + k.h <= height && k.x + k.w <= width);
    map.index = 1;
    assert.equal(map.reviveButton, null);
  }
});

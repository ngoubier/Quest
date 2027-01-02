import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameState, check, gainHeart, meansOf, restartWorld, worldParts, worldStarted } from '../gameplay/index.js';
import { ITEMS, MAPS, QUESTS } from '../game/data/index.js';
import { KINGDOM, equip } from '../game/data/libre.js';
import { RESTART, WORLD_NODES } from '../game/data/worldmap.js';

// Recommencer un seul monde de l'aventure : il est neuf, le reste ne bouge pas.

const cfg = { maps: MAPS, quests: QUESTS, items: ITEMS };
const restart = (state, region) => restartWorld(cfg, state, region, RESTART);

/** Une partie où tout est fini : quêtes, coffres, monstres, boss de chaque monde. */
function finished() {
  const state = new GameState({ maxHp: 6 });
  equip(state, 'volcan');
  for (const { id } of KINGDOM) {
    const p = worldParts(cfg, id, RESTART);
    for (const f of p.flags) state.flags[f] = true;
    for (const c of p.counters) state.counters[c] = 4;
    for (const q of p.quests) state.quests[q] = { status: 'done' };
    for (const h of p.hearts) if (h.flag) state.flags[h.flag] = true;
    for (const m of p.maps) for (const k of ['opened', 'killed', 'fill', 'intro']) state.flags[`${k}:${m}:1,1`] = true;
    state.counters[`${p.maps[0]}:2,3:x`] = 5;
  }
  Object.assign(state.items, { iris_heart: 1, iris_armor: 1, coin: 128, tr_flocon: 1, treasure_map: 1 });
  for (const f of ['diploma_1', 'bought:givre:heart_container', 'spun', 'game_finished']) state.flags[f] = true;
  return state;
}

test('Chaque monde repart à neuf, et lui seul', () => {
  for (const { id } of KINGDOM) {
    const state = finished();
    const before = state.toJSON();
    restart(state, id);
    const p = worldParts(cfg, id, RESTART);
    assert.equal(worldStarted(cfg, state, id, RESTART), false, id);
    const gone = Object.keys(before.flags).filter((f) => !state.flags[f]);
    const mine = (f) => p.flags.has(f) || p.maps.some((m) => f.includes(`:${m}:`));
    assert.ok(gone.length > 4 && gone.every(mine), id);
    for (const q of QUESTS) assert.equal(state.questStatus(q.id), q.region === id ? 'none' : (before.quests[q.id]?.status ?? 'none'), q.id);
    assert.equal(state.maxHp, before.maxHp);
    for (const i of ['coin', 'tr_flocon', 'potion', 'hint', 'bomb']) assert.equal(state.count(i), before.items[i], i);
    for (const f of ['diploma_1', 'bought:givre:heart_container', 'spun']) assert.equal(state.flag(f), true, f);
    assert.equal(state.flag('game_finished'), id !== 'volcan');
  }
});

test('Les armes et les pierres servent toujours, mais les quêtes les cherchent à nouveau', () => {
  for (const w of KINGDOM) {
    const state = finished();
    restart(state, w.id);
    const means = meansOf(state);
    for (const i of [...RESTART.lasting, 'iris_armor']) assert.equal(means.count(i) > 0, true, `${w.id} : ${i}`);
    for (const i of w.items ?? []) if (i !== 'bomb') assert.equal(state.count(i), 0, i);
    for (const n of WORLD_NODES) assert.equal(check(n.open, means), true, `${n.id} reste ouvert`);
    assert.equal(check('world_open', means), true, 'la carte du royaume reste ouverte');
  }
});

test('Aucune quête n’est finie d’avance, sauf ce qui se garde exprès', () => {
  const free = [];
  for (const { id } of KINGDOM) {
    const state = finished();
    restart(state, id);
    for (const q of QUESTS.filter((k) => k.region === id)) q.steps.forEach((s, i) => check(s.done, state) && free.push(`${q.id}:${i}`));
  }
  assert.deepEqual(free, ['temps:0', 'volcan:0', 'volcan:1']); // les bombes ; l'armure, payée 300 euros
});

test('Un cœur déjà gagné n’est pas donné deux fois, même en recommençant encore', () => {
  const state = finished();
  const { maxHp } = state;
  for (let turn = 0; turn < 3; turn++) {
    restart(state, 'givre');
    assert.equal(state.kept.hearts.length, 2);
    state.setFlag('wool_given');
    assert.equal(gainHeart(state), false);
    if (turn < 2) {
      state.quests.givre = { status: 'done' };
      assert.equal(gainHeart(state), false);
    }
    assert.equal(state.maxHp, maxHp);
  }
  assert.equal(gainHeart(state), true, 'un cœur d’ailleurs (boutique, autre monde) compte');
  assert.equal(state.maxHp, maxHp + 2);
});

test('Un cœur pas encore gagné se gagne après avoir recommencé', () => {
  const state = new GameState();
  state.quests.givre = { status: 'active', step: 1 };
  restart(state, 'givre');
  state.quests.givre = { status: 'done' };
  assert.equal(gainHeart(state), true);
});

test('Ce qui est gardé reste dans la sauvegarde ; une vieille partie n’a rien de gardé', () => {
  const state = finished();
  restart(state, 'seve');
  const copy = new GameState();
  copy.load(JSON.parse(JSON.stringify(state.toJSON())));
  assert.equal(meansOf(copy).count('bow'), 1);
  const old = finished().toJSON();
  delete old.kept;
  copy.load(old);
  assert.equal(copy.kept, null);
  assert.equal(meansOf(copy), copy);
});

test('Tout ce qu’un monde donne pour toujours est rangé : gardé, laissé, ou à retrouver', () => {
  const spent = new Set(); // objets qu'on rapporte, ou clés
  const see = (v, seen = new Set()) => {
    if (v == null || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    if (v.take) spent.add(v.take);
    if (v.type && v.key) spent.add(v.key);
    Object.values(v).forEach((k) => see(k, seen));
  };
  see(MAPS);
  for (const { id } of KINGDOM) for (const i of worldParts(cfg, id, RESTART).found) assert.ok([...RESTART.lasting, ...RESTART.stay].includes(i) || spent.has(i), `${id} : ${i}`);
});

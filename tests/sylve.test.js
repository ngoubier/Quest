// Sylvelune : la baguette, les ponts de lianes, les arbres-lanternes, l'arbre-maison, et l'aventure de bout en bout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tilemap, buildTileset } from '../engine/index.js';
import { AdventureScene, Apparition, GameState, LampTree, QuestSystem, Sparks, Sprout, StarPlot, castSpell, runActions } from '../gameplay/index.js';
import { applyDecor } from '../gameplay/decor.js';
import { DECOR_KINDS } from '../game/art/decor.js';
import { ITEMS, LEGEND, MAPS, QUESTS } from '../game/data/index.js';
import { HIDDEN } from '../game/data/treasures.js';
import { ROLES, THEME } from '../game/themes.js';

const def = MAPS.sylve;
const tileset = buildTileset(THEME, ROLES);
function land() {
  const legend = { ...LEGEND, ...def.legend };
  for (const [ch, o] of Object.entries(def.objects)) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };
  const { tilemap, markers } = Tilemap.fromAscii({ rows: def.rows, legend, tileset });
  applyDecor(def, DECOR_KINDS, tilemap, [...markers, ...HIDDEN.filter((t) => t.map === 'sylve').map((t) => ({ tx: t.at[0], ty: t.at[1] }))]);
  return { tilemap, markers };
}

const KINDS = { sprout: Sprout, lamptree: LampTree, starplot: StarPlot, apparition: Apparition };
/** Le lieu avec ses objets magiques, sans écran. */
function village(state = new GameState()) {
  const { tilemap, markers } = land();
  const said = [];
  const adv = {
    mapId: 'sylve', state, said, toasts: [], warping: false,
    game: { audio: { play() {} }, events: { emit() {} } },
    toast: (t) => adv.toasts.push(t),
    say: (t) => said.push(t),
    collect: (i, n) => state.give(i, n),
    fillTile: (x, y, to) => (tilemap.set('ground', x, y, to), state.setFlag(`fill:sylve:${x},${y}`)),
    actionContext: () => adv.ctx,
  };
  adv.quests = new QuestSystem(adv, QUESTS);
  adv.ctx = { state, quests: adv.quests, adv, collect: adv.collect, announce: (...a) => a.at(-1)?.(), say: (pages, { onClose } = {}) => (said.push(...[pages].flat()), onClose?.()), ask: () => {}, give: (i, n) => state.give(i, n), toast: adv.toast, audio: adv.game.audio };
  const world = (adv.world = { adv, tilemap, game: adv.game, entities: [], add(e) { e.world = world; world.entities.push(e); e.added?.(); return e; } });
  for (const [i, m] of markers.entries()) if (KINDS[m.name]) world.add(new KINDS[m.name]({ x: m.tx * 16, y: m.ty * 16, uid: `sylve:${i}`, props: m.props }));
  adv.hero = { x: 0, y: 0, w: 10, h: 10, facing: 'up', toolCooldown: 0, get cx() { return this.x + 5; }, get cy() { return this.y + 5; } };
  adv.at = (x, y, facing = 'up') => Object.assign(adv.hero, { x: x * 16 + 3, y: y * 16 + 5, facing, toolCooldown: 0 });
  adv.run = (s) => { for (let t = 0; t < s; t += 0.05) { for (const e of [...world.entities]) e.update?.(0.05); world.entities = world.entities.filter((e) => !e.dead); } };
  adv.cast = () => castSpell(adv, adv.hero, 'grow');
  return adv;
}

/** Cases où l'on va à pied, buissons coupés compris. */
function walk(tm, from, extra = []) {
  const seen = new Set([String(from)]);
  const shut = new Set(extra.map(String));
  const todo = [from];
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [u, v] = [x + a, y + b];
      if (seen.has(`${u},${v}`) || shut.has(`${u},${v}`) || !tm.inBounds(u, v) || (tm.isSolidTile(u, v) && !tm.propAt(u, v, 'cuttable'))) continue;
      seen.add(`${u},${v}`);
      todo.push([u, v]);
    }
  }
  return seen;
}
const beside = (seen, { tx, ty }) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].some(([a, b]) => seen.has(`${tx + a},${ty + b}`));

test('Sylvelune : la rivière et le lac arrêtent, puis les deux lianes ouvrent tout le passage', () => {
  const adv = village();
  const { markers } = land();
  const north = markers.filter((m) => m.ty < 18 && !m.props?.sprite?.includes('rock') && m.name !== 'apparition');
  const people = markers.filter((m) => ['npc', 'sign', 'lamptree'].includes(m.name)).map((m) => [m.tx, m.ty]);
  let seen = walk(adv.world.tilemap, [22, 29], people);
  assert.ok(!north.some((m) => beside(seen, m)), 'le nord est fermé au départ');
  for (const m of markers.filter((o) => o.ty > 19)) assert.ok(beside(seen, m), `village : ${m.name} en ${m.tx},${m.ty}`);
  adv.at(27, 21);
  assert.equal(adv.cast(), true);
  adv.run(2);
  assert.equal(adv.world.tilemap.nameAt(28, 18), 'vine_bridge');
  seen = walk(adv.world.tilemap, [22, 29], people);
  const isle = markers.find((m) => m.name === 'lamptree' && m.tx === 5);
  for (const m of north) assert.equal(beside(seen, m), m !== isle, `${m.name} en ${m.tx},${m.ty}`);
  adv.at(12, 11, 'left');
  adv.cast();
  adv.run(3);
  assert.ok(beside(walk(adv.world.tilemap, [22, 29], people), isle), 'l’île du lac');
});

test('Croissance : seulement devant soi, pas trop vite, et une liane commencée est entière au retour', () => {
  const adv = village();
  adv.at(27, 21, 'down');
  adv.cast();
  adv.run(1);
  assert.equal(adv.state.flag('fill:sylve:27,19'), false, 'dos à la graine');
  adv.at(27, 21);
  adv.cast();
  assert.equal(adv.cast(), false, 'il faut attendre un peu');
  adv.run(0.6);
  assert.ok(adv.state.flag('fill:sylve:27,19'));
  const again = village(adv.state);
  assert.equal(again.world.tilemap.nameAt(28, 18), 'vine_bridge');
  assert.ok(adv.world.entities.some((e) => e instanceof Sparks));
  adv.run(4);
  assert.ok(!adv.world.entities.some((e) => e instanceof Sparks), 'les étincelles s’éteignent');
});

test('Arbres-lanternes : la graine cachée attend qu’on coupe son buisson ; réveillés, ils le restent', () => {
  const adv = village();
  const lamps = adv.world.entities.filter((e) => e instanceof LampTree);
  const hidden = lamps.find((e) => e.props.seed);
  assert.equal(hidden.asleep, true);
  adv.at(41, 12);
  adv.cast();
  assert.equal(hidden.lit, false);
  adv.world.tilemap.set('ground', 41, 11, 'floor');
  adv.at(41, 12);
  adv.cast();
  assert.equal(hidden.lit, true);
  assert.ok(hidden.solid && hidden.light);
  assert.equal(adv.state.counter('sy_lamps'), 1);
  hidden.onSpell('grow');
  assert.equal(adv.state.counter('sy_lamps'), 1, 'compté une seule fois');
  const back = village(adv.state);
  assert.equal(back.world.tilemap.nameAt(41, 11), 'floor', 'pas de buisson sur un arbre qui a poussé');
});

test('Sylvelune : l’aventure, de la reine à l’arbre-maison', () => {
  const adv = village();
  const { state, quests } = adv;
  const step = () => (quests.evaluate(), state.quests.sylve.step);
  const queen = () => {
    const page = def.objects.Q.dialogue.find((d) => !d.when || (d.when.status === 'none' ? !state.quests.sylve : state.quests.sylve?.status === 'active' && state.quests.sylve.step === d.when.step));
    runActions(page.do, adv.ctx, () => {});
  };
  queen();
  assert.equal(state.count('spell_grow'), 1);
  assert.equal(step(), 0);
  adv.at(27, 21);
  adv.cast();
  adv.run(2);
  for (const e of adv.world.entities.filter((o) => o instanceof LampTree)) e.onSpell('grow');
  const ghost = adv.world.entities.find((e) => e instanceof Apparition);
  adv.run(2);
  assert.equal(ghost.visible, false, 'trop loin');
  adv.at(24, 14);
  adv.run(3);
  assert.ok(state.flag('sy_malombre') && adv.said.some((t) => t.includes('mes lanternes')));
  const n = adv.said.length;
  adv.run(3);
  assert.equal(adv.said.length, n, 'une seule fois');
  const plot = adv.world.entities.find((e) => e instanceof StarPlot);
  plot.talk();
  assert.equal(state.flag('sy_home'), false, 'pas encore de graine');
  state.give('star_seed', 1);
  adv.at(17, 23);
  plot.talk();
  plot.talk();
  adv.run(1);
  assert.ok(state.flag('sy_home') && !state.count('star_seed'));
  state.hp = 1;
  plot.talk();
  assert.equal(state.hp, state.maxHp, 'on s’y repose');
});

test('Les colliers de Brin : assez de pétales, et une question par âge avec une seule bonne réponse', () => {
  const rows = def.rows.join('');
  assert.equal([...rows].filter((c) => c === 'p').length, 6);
  assert.equal(ITEMS.moon_petal.max, 6);
  const text = JSON.stringify(def.objects.G.dialogue);
  for (const t of ['4 pétales', '3 colliers', '15 perles']) assert.ok(text.includes(t), t);
});

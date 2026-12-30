import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, makePuzzle, levelFor, same, polyKey } from '../gameplay/logic/puzzles.js';
import { createRng } from '../engine/core/math.js';

test('jeux de logique : 300 énigmes par jeu et par niveau, une seule bonne réponse', () => {
  const rng = createRng(7);
  for (const kind of Object.keys(KINDS)) for (let level = 0; level <= 5; level++) for (let k = 0; k < 300; k++) {
    const p = makePuzzle(kind, level, rng);
    const where = `${kind} ${level} ${JSON.stringify(p)}`;
    const count = kind === 'intrus' ? (level ? 6 : 4) : level === 0 ? 3 : 4;
    assert.equal(p.options.length, count, where);
    assert.ok(p.options[p.answer], where);
    assert.ok(p.clue && p.why && p.prompt, where);
    assert.ok(!/undefined|NaN|null/.test([p.prompt, p.clue, p.why].join()), where);
    p.options.forEach((o, i) => {
      assert.ok(o.v == null || (Number.isInteger(o.v) && o.v >= 0), where);
      if (i !== p.answer) assert.ok(!same(o, p.options[p.answer]), where);
    });
    if (kind !== 'intrus') assert.equal(new Set(p.options.map((o) => JSON.stringify(o))).size, count, where);
    if (kind === 'tourne' && level) assert.deepEqual(p.options.map((o) => polyKey(o.poly) === polyKey(p.view.cell.poly)), p.options.map((_, i) => i === p.answer), where);
  }
});

test('intrus en images : aucune autre image ne se fait remarquer', () => {
  const rng = createRng(3);
  for (const level of [0, 1, 2]) for (let k = 0; k < 400; k++) {
    const p = makePuzzle('intrus', level, rng);
    if (p.options[0].v != null) continue;
    for (const a of ['s', 'c', 'f']) p.options.forEach((o, i) => {
      const alone = p.options.filter((x) => x[a] === o[a]).length === 1;
      if (alone) assert.equal(i, p.answer, `${level} ${a} ${JSON.stringify(p.options)}`);
    });
  }
});

test('grille : une seule réponse complète la règle, et les balances sont justes', () => {
  const rng = createRng(5);
  for (let k = 0; k < 400; k++) {
    const p = makePuzzle('balance', 5, rng);
    const [one, two] = p.view.scales;
    assert.equal(p.options[p.answer].v, two.r.length - one.r.length / 2);
    const q = makePuzzle('balance', 3, rng);
    assert.equal(q.options[q.answer].v, q.view.scales[0].r.length * q.view.scales[1].r.length);
  }
});

test('le niveau suit la classe, monte en fin de série et baisse après deux erreurs', () => {
  assert.equal(levelFor(6, 0, []), 0);
  assert.equal(levelFor(8, 3, [true, true, true]), 3);
  assert.equal(levelFor(8, 3, [true, false, true]), 2);
  assert.equal(levelFor(8, 3, [true, false, false]), 1);
  assert.equal(levelFor(10, 4, [true, true, true, true]), 5);
});

test('table des énigmes : étoiles gardées dans la partie, pièces, objets et pouvoirs', async () => {
  const { GameState, AdventureScene, Pickup, PuzzleTable, ENCHANTED } = await import('../gameplay/index.js');
  const { finishSeries } = await import('../gameplay/logic/rewards.js');
  const { ITEMS, MAPS } = await import('../game/data/index.js');
  const { THEME } = await import('../game/themes.js');
  const { CHARMS } = await import('../game/art/pictures.js');
  const { existsSync } = await import('node:fs');
  assert.ok(Object.values(MAPS.overworld.objects).some((o) => o.type === 'puzzletable'));
  for (const { id } of Object.values(ENCHANTED)) {
    assert.ok(ITEMS[id].quest && THEME.sprites.objects.frames.includes(id) && CHARMS.includes(id), id);
    assert.ok(existsSync(new URL(`../game/img/moments/${id}.webp`, import.meta.url)), id);
  }
  const state = new GameState();
  let menu, saved = 0;
  const adv = Object.assign(Object.create(AdventureScene.prototype), {
    state, cfg: { items: ITEMS, tileSize: 16, powers: { magnet: { item: 'ench_magnet' }, lens: { item: 'ench_lens' } }, hidden: { list: [{ map: 'm', item: 'x', at: [5, 5] }] } },
    game: { audio: { play() {} }, scenes: { push: (s) => (menu = s) } }, toasts: [], autosave: () => saved++, format: (t) => t, mapId: 'm',
  });
  new PuzzleTable({ x: 0, y: 0, props: {} }).verb;
  adv.openLogic();
  const good = [0, 0, 0, 0, 1];
  for (let k = 0; k < 3; k++) menu.onWin(finishSeries(menu.progress, 'tourne', good));
  assert.equal(state.count('coin'), 27);
  assert.equal(state.count('ench_gem'), 1);
  assert.equal(state.maxHp, 8);
  assert.equal(saved, 3);
  menu.onWin(finishSeries(menu.progress, 'tourne', good)); // l'objet ne se gagne qu'une fois
  assert.equal(state.maxHp, 8);
  assert.equal(state.count('coin'), 32);
  const again = new GameState();
  const kept = state.toJSON();
  again.load(kept);
  assert.equal(again.logic.stars.tourne, 3);
  delete kept.logic; // partie d'avant
  again.load(kept);
  assert.deepEqual(again.logic, { stars: {} });
  // l'aimant attire le butin, pas les objets posés sur la carte
  adv.hero = { x: 0, y: 0, w: 10, h: 10, cx: 5, cy: 5 };
  const at = (props) => { const p = new Pickup({ x: 40, y: 0, props }); p.world = { game: adv.game, scene: adv, tilemap: null }; Object.defineProperty(p, 'adv', { value: adv }); p.t = 1; p.update(0.1); return p.x; };
  assert.equal(at({ item: 'coin', lifetime: 10 }), 43);
  state.give('ench_magnet');
  assert.ok(at({ item: 'coin', lifetime: 10 }) < 43);
  assert.equal(at({ item: 'coin' }), 43);
  // la loupe prévient une fois en arrivant
  state.give('ench_lens');
  Object.assign(adv.hero, { cx: 60, cy: 60 });
  adv._updateLens(); adv._updateLens();
  assert.equal(adv.toasts.length, 1);
});

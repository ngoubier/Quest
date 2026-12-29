import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdventureScene, GameState, QuestSystem, RecapScene, runActions } from '../gameplay/index.js';
import { LightDoor } from '../gameplay/objects/objects.js';
import { Input } from '../engine/index.js';
import { ITEMS, LEGEND, MAPS, QUESTS } from '../game/data/index.js';
import { ARMOR_PIECES, PIECE_PRICE } from '../game/data/volcan.js';
import { THEME } from '../game/themes.js';
import { WORLD_MAP } from '../game/data/worldmap.js';

// Sortir après un boss, armure en trois morceaux, « La dernière fois… ».

const tileAt = (map, [x, y]) => {
  const def = MAPS[map];
  const ch = def.rows[y][x];
  const o = def.objects?.[ch];
  const l = { ...LEGEND, ...def.legend }[ch];
  return { type: o?.type, tile: o ? o.tile ?? 'floor' : typeof l === 'string' ? l : l.tile };
};

test('Porte de lumière : une par salle de boss avec un trésor, sur une case libre, vers un extérieur libre', () => {
  const doors = Object.entries(MAPS).filter(([, m]) => m.lightDoor);
  assert.deepEqual(doors.map(([id]) => id).sort(), ['aurore_egouts', 'cave', 'givre_temple', 'marees_kraken', 'seve_chene', 'soleil_dune', 'temps_arene']);
  for (const [id, m] of doors) {
    const d = m.lightDoor;
    // arrivée déjà utilisée par la vraie sortie (au bout du pont réparé, par exemple) : elle est bonne
    const known = Object.values(m.objects).some((o) => o.type === 'warp' && o.to === d.to && String(o.at) === String(d.at));
    for (const [map, at] of known ? [[id, d.tile]] : [[id, d.tile], [d.to, d.at]]) {
      const t = tileAt(map, at);
      assert.notEqual(t.type, 'warp', `${map} ${at}`);
      assert.ok(!t.type, `${map} ${at} : ${t.type}`);
      assert.ok(THEME.tiles[t.tile] && !THEME.tiles[t.tile].solid, `${map} ${at} : ${t.tile}`);
    }
    assert.ok(MAPS[d.to].worldExit, d.to);
    // elle est dans la même salle que le trésor
    const y = m.rows.findIndex((r) => [...r].some((ch) => /_defeated$/.test(m.objects[ch]?.appearWhen ?? '')));
    const x = [...m.rows[y]].findIndex((ch) => /_defeated$/.test(m.objects[ch]?.appearWhen ?? ''));
    assert.deepEqual([Math.floor(d.tile[0] / 16), Math.floor(d.tile[1] / 11)], [Math.floor(x / 16), Math.floor(y / 11)], id);
  }
});

test('Porte de lumière : fermée avant la pierre, elle attend la fin du geste, puis ramène dehors', () => {
  const state = new GameState();
  const hero = { cx: 8, cy: 40 };
  const seen = [];
  const adv = { state, hero, toast: (t) => seen.push(t), warp: (w) => seen.push(w) };
  const world = { adv, game: { audio: { play() {} } }, add() {} };
  hero.world = world;
  const door = new LightDoor({ x: 0, y: 0, uid: 'x:lightdoor', props: { when: { item: 'stone_seve' }, to: 'seve', at: [19, 6] } });
  door.world = world;
  door.added();
  assert.equal(door.visible, false);
  hero.cy = 10; // dessus, porte fermée : rien
  door.update();
  assert.deepEqual(seen, []);
  state.give('stone_seve', 1);
  hero.show = {};
  door.update();
  assert.equal(door.visible, false, 'le trésor est encore levé');
  hero.show = null;
  door.update();
  door.update();
  assert.equal(door.visible, true);
  assert.equal(seen.length, 1, 'une phrase, mais pas de départ tant qu’on n’a pas bougé');
  hero.cy = 40;
  door.update();
  hero.cy = 10;
  door.update();
  assert.deepEqual(seen[1], { to: 'seve', at: [19, 6], facing: 'down' });
});

function volcano(step, items = {}) {
  const state = new GameState();
  const ctx = { state, toast() {}, collect: (i, n) => state.give(i, n, ITEMS[i].max ?? Infinity), game: { audio: { play() {} }, events: { emit() {} } } };
  const quests = new QuestSystem(ctx, QUESTS);
  Object.assign(state.items, items);
  state.quests.volcan = { status: 'active', step, hints: 0 };
  quests.evaluate();
  return { state, quests };
}

test('Armure d’Iris : trois morceaux à 100 pièces, dans n’importe quel ordre, qui s’assemblent', () => {
  assert.equal(PIECE_PRICE * ARMOR_PIECES.length, 300);
  for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
    const { state, quests } = volcano(0);
    order.forEach((k, n) => {
      assert.equal(state.count('iris_armor'), 0);
      assert.equal(state.quests.volcan.step, n ? 1 : 0);
      if (n) assert.match(quests.goalText(quests.currentStep('volcan')), n === 1 ? /2 autres/ : /dernier/);
      state.give(ARMOR_PIECES[k], 1);
      quests.evaluate();
    });
    assert.equal(state.quests.volcan.step, 2);
    assert.equal(state.count('iris_armor'), 1);
    assert.deepEqual(ARMOR_PIECES.map((p) => state.count(p)), [0, 0, 0]);
  }
});

test('Armure d’Iris : les parties d’avant continuent', () => {
  // 250 pièces, rien acheté ; 300 pièces réunies ; armure entière déjà achetée
  assert.equal(volcano(0, { coin: 250 }).state.quests.volcan.step, 0);
  const rich = volcano(1, { coin: 300 });
  assert.match(rich.quests.goalText(rich.quests.currentStep('volcan')), /les 3 morceaux/);
  for (const step of [0, 1]) {
    const old = volcano(step, { iris_armor: 1 });
    assert.equal(old.state.quests.volcan.step, 2);
    assert.equal(old.state.count('iris_armor'), 1);
  }
});

function adventure(mapId = 'overworld') {
  const { state, quests } = volcano(0);
  delete state.quests.volcan;
  const pushed = [];
  return { __proto__: AdventureScene.prototype, state, quests, pushed, mapId, mapDef: MAPS[mapId], cfg: { maps: MAPS, worldMap: WORLD_MAP }, game: { debug: {}, themes: { word: (k) => k }, scenes: { push: (s) => pushed.push(s) } } };
}

test('« La dernière fois… » : réussite, objectif et lieu', () => {
  const adv = adventure();
  assert.deepEqual(adv.recap().map((l) => l.title), ['Tu as réussi', 'Maintenant']);
  adv.state.setFlag('world_open');
  adv.state.give('stone_givre', 1);
  adv.state.quests.givre = { status: 'done' };
  let r = adv.recap();
  assert.match(r[0].text, /Yéti/);
  assert.equal(r[0].item, 'stone_givre');
  assert.match(r[1].text, / : la Pierre de Sève t’attend/);
  assert.match(r[2].text, /Forêt des Murmures, sur la carte/);
  adv.quests.start('seve');
  adv.state.lastQuest = 'wool';
  r = adv.recap();
  assert.match(r[0].text, /^Tu as fini la quête « /);
  assert.equal(r[0].item, null);
  assert.match(r[1].text, /rondins\.$/);
  adv.mapDef = MAPS.seve;
  assert.match(adv.recap()[2].text, /tu y es déjà/);
  for (const q of QUESTS.filter((x) => x.kind === 'main')) assert.ok(q.won, q.id);
});

test('« La dernière fois… » : une seule fois, et la dernière quête finie est gardée dans la partie', () => {
  const adv = adventure();
  assert.equal(adv._offerRecap(), false);
  adv._recapCheck = true;
  assert.equal(adv._offerRecap(), true);
  assert.equal(adv._offerRecap(), false);
  assert.equal(adv.pushed.length, 1);
  adv.state.lastQuest = 'givre';
  const again = new GameState();
  again.load(adv.state.toJSON());
  assert.equal(again.lastQuest, 'givre');
  const old = adv.state.toJSON();
  delete old.lastQuest;
  again.load(old);
  assert.equal(again.lastQuest, null);
});

test('« La dernière fois… » tient dans l’écran, téléphone droit et couché', () => {
  const lines = [{ title: 'Tu as réussi', text: 'Tu as vaincu le Ver des Dunes et trouvé la Pierre du Soleil.', icon: 'star' }, { title: 'Maintenant', text: 'Acheter les 2 autres morceaux de l’Armure d’Iris à Brasier (100/100 pièces).', icon: 'scroll' }, { title: 'Où aller', text: 'Le Labyrinthe des Mille Portes, sur la carte du royaume.', icon: 'map' }];
  for (const [width, height] of [[192, 276], [256, 176], [200, 400]]) {
    const scene = new RecapScene(lines);
    const input = new Input({ target: { addEventListener() {} } });
    let closed = false;
    scene.game = { input, style: {}, audio: { play() {} }, pictures: null };
    scene.close = () => (closed = true);
    const r = { width, height, ctx: new Proxy({}, { get: () => () => ({}), set: () => true }), measure: (t, k) => String(t).length * k * 0.55, withAlpha: (a, f) => f(), rect() {}, strokeRect() {}, text() {}, fitText() {} };
    scene.draw(r);
    assert.ok(scene.button.y + scene.button.h <= height - 2, `${width}x${height}`);
    input.setVirtual('action', true);
    input.update();
    scene.update();
    assert.ok(closed);
  }
});

test('Brasier annonce l’armure complète en fermant la forge', () => {
  const state = new GameState();
  const said = [];
  const list = MAPS.volcan.objects.N.dialogue.at(-1).do[0].choices[0].do;
  const ctx = { state, say: (t, o) => (said.push(t), o.onClose()), shop: (spec, done) => done() };
  runActions(list, ctx);
  assert.equal(said.length, 0);
  state.give('iris_armor', 1);
  runActions(list, ctx);
  assert.match(said[0], /complète/);
});

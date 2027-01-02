import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MinusculeScene, keepGarden } from '../game/minuscule/MinusculeScene.js';
import { ArbresScene, keepNest } from '../game/arbres/ArbresScene.js';
import { CiteScene, keepCity } from '../game/cite/CiteScene.js';
import { LivreScene, keepBook } from '../game/livre/LivreScene.js';
import { GeantScene, keepGiant } from '../game/geant/GeantScene.js';
import { ForetScene, keepForest } from '../game/foret/ForetScene.js';
import { MaisonScene, keepHouse } from '../game/maison/MaisonScene.js';
import { AdventureScene, GameState, QuestSystem, WorldMapScene, planMarks, doorTo } from '../gameplay/index.js';
import { MAPS, QUESTS } from '../game/data/index.js';
import { VolScene, keepFlight } from '../game/vol/VolScene.js';
import { WORLD_MAP, WORLD_NODES, SYLVE_MAP, SYLVE_NODES, STONES, worldOf } from '../game/data/worldmap.js';
import { OmbresScene, keepShadow } from '../game/ombres/OmbresScene.js';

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
  assert.equal(end.nextPlace.id, 'sylve', 'après la fin, Sylvelune reste à découvrir');
  end.quests.start('sylve');
  assert.equal(end.nextPlace, null);
});

test('Plan : chaque monde a le sien, consultable depuis toutes ses cartes', () => {
  for (const [id, def] of Object.entries(MAPS)) {
    const out = adventure(id).outsideMap;
    assert.ok(MAPS[out]?.worldExit, id);
    if (id !== out) assert.ok(doorTo(MAPS, out, id), `${id} : porte depuis ${out}`);
    assert.ok(worldOf(def.region), id);
  }
  const s = new GameState();
  const kinds = (id) => planMarks(MAPS, id, s).map((m) => m.kind);
  for (const n of [...WORLD_NODES, SYLVE_NODES[0]]) assert.ok(kinds(n.mapId).includes('!') && kinds(n.mapId).includes('exit'), n.id);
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

test('Sylvelune a sa propre carte : ses lieux, ses quêtes, et un bouton entre les deux cartes', async () => {
  const { check } = await import('../gameplay/index.js');
  assert.ok(!WORLD_NODES.some((n) => n.mapId?.startsWith('sylve')), 'pas sur la carte du royaume d’Iris');
  const quests = QUESTS.filter((q) => q.region === 'sylve').map((q) => q.id);
  assert.deepEqual(SYLVE_NODES.flatMap((n) => n.quests).sort(), [...quests].sort(), 'chaque quête a un lieu et un seul');
  assert.deepEqual(SYLVE_NODES.flatMap((n) => n.maps).sort(), Object.keys(MAPS).filter((id) => MAPS[id].region === 'sylve').sort());
  for (const n of SYLVE_NODES) {
    if (!n.mapId) assert.equal(check(n.open, new GameState()), false, n.id);
    else assert.ok(!'T~b'.includes(MAPS[n.mapId].rows[n.at[1]][n.at[0]]), `${n.id} : arrivée sur une case libre`);
  }
  const opened = (adv, o) => {
    const pushed = [];
    adv.game = { debug: {}, audio: { play() {} }, scenes: { push: (s) => pushed.push(s), fade: (f) => f() } };
    adv.openWorldMap(o);
    return pushed;
  };
  // à Prébois, sans pierre : le bouton est là, fermé
  const home = adventure();
  home.state.setFlag('world_open');
  let [map] = opened(home);
  assert.equal(map.cfg.title, 'Royaume d’Iris');
  map.onLink = true;
  assert.equal(map.action, 'shut');
  for (const k of STONES.slice(0, 3)) home.state.give(`stone_${k}`, 1);
  assert.equal(map.action, 'link');
  // dans le royaume des elfes : sa carte d'abord, puis celle d'Iris, et le voyage reste possible
  const elf = adventure('sylve_marais');
  elf.state = home.state;
  elf.quests.start('marais');
  const seen = opened(elf);
  assert.equal(seen[0].cfg.title, 'Sylvelune');
  assert.equal(seen[0].cfg.current, 'sy_marais');
  assert.equal(seen[0].cfg.marks.sy_marais.kind, '?');
  seen[0].cfg.onLink();
  assert.equal(seen[1].cfg.title, 'Royaume d’Iris');
  assert.equal(seen[1].cfg.current, null, 'le héros n’est pas sur cette carte');
  assert.equal(seen[1].cfg.link.mark, '?', 'une quête attend sur l’autre carte');
  assert.equal(seen[1].cfg.travel, true);
  assert.deepEqual(elf.questPlace('marais'), { name: 'Le marais aux chaudrons (Sylvelune)', here: true, on: 'Sylvelune' });
});

test('Minuscule : un lieu de la carte de Sylvelune, « Nouveau » tant qu’on n’y est pas entré ; il se rejoue', () => {
  const garden = SYLVE_NODES.find((n) => n.id === 'sy_jardin');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 300, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_jardin;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.quests.sylve = { status: 'done', step: 9 };
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  const at = [adv.hero.x, adv.hero.y, adv.mapId];
  scenes.pop().cfg.onTravel(garden);
  assert.ok(scenes.at(-1) instanceof MinusculeScene);
  assert.deepEqual([adv.hero.x, adv.hero.y, adv.mapId, adv.warping], [...at, false], 'le héros est resté où il était');
  assert.equal(marks().kind, '?');
  assert.equal(keepGarden(state, { lights: 90, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.minuscule.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepGarden(state, { lights: 40, stars: 1 }), 0);
  assert.deepEqual([state.counter('mini_lights'), state.counter('mini_stars'), state.counter('vol_stars')], [90, 2, 0]);
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(garden);
  assert.ok(scenes.at(-1) instanceof MinusculeScene, 'on y retourne quand on veut');
});

test('Arbres géants : « Nouveau » dès que la reine est aidée ; Plumeau au nid finit la quête, une meilleure partie rapporte encore', () => {
  const trees = SYLVE_NODES.find((n) => n.id === 'sy_arbres');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 300, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_arbres;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.quests.sylve = { status: 'done', step: 9 };
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(trees);
  assert.ok(scenes.at(-1) instanceof ArbresScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepNest(state, { lights: 90, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.arbres.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepNest(state, { lights: 150, stars: 3 }), 10);
  assert.deepEqual([state.counter('arbres_lights'), state.counter('arbres_stars'), state.counter('mini_stars')], [150, 3, 0]);
});

test('Lac de lune : la cité s’ouvre quand le petit d’Étoile est retrouvé, « Nouveau », et se rejoue', () => {
  const lake = SYLVE_NODES.find((n) => n.id === 'sy_lac');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_lac;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.setFlag('sy_foal');
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(lake);
  assert.ok(scenes.at(-1) instanceof CiteScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepCity(state, { lights: 30, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.cite.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepCity(state, { lights: 60, stars: 3 }), 10);
  assert.deepEqual([state.counter('cite_lights'), state.counter('cite_stars')], [60, 3]);
});

test('Maison à l’envers : elle s’ouvre quand le marais est libre, « Nouveau », et se rejoue', () => {
  const house = SYLVE_NODES.find((n) => n.id === 'sy_maison');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_maison;
  assert.equal(marks(), undefined, 'fermée : aucun repère');
  state.quests.marais = { status: 'done', step: 9 };
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(house);
  assert.ok(scenes.at(-1) instanceof MaisonScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepHouse(state, { lights: 6, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.maison.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepHouse(state, { lights: 12, stars: 3 }), 10);
  assert.equal(keepHouse(state, { lights: 0, stars: 1 }), 0, 'une partie moins bonne ne retire rien');
  assert.deepEqual([state.counter('maison_lights'), state.counter('maison_stars')], [12, 3]);
});

test('Forêt musicale : elle s’ouvre quand le marais est sauvé, « Nouveau », et se rejoue', () => {
  const forest = SYLVE_NODES.find((n) => n.id === 'sy_foret');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_foret;
  assert.equal(marks(), undefined, 'fermée : aucun repère');
  state.setFlag('sy_marsh');
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(forest);
  assert.ok(scenes.at(-1) instanceof ForetScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepForest(state, { lights: 20, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.foret.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepForest(state, { lights: 45, stars: 3 }), 10);
  assert.equal(keepForest(state, { lights: 3, stars: 1 }), 0, 'une partie moins bonne ne retire rien');
  assert.deepEqual([state.counter('foret_lights'), state.counter('foret_stars')], [45, 3]);
});

test('Géant endormi : il s’ouvre quand le marais est libéré, « Nouveau », et se rejoue', () => {
  const giant = SYLVE_NODES.find((n) => n.id === 'sy_geant');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_geant;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.setFlag('sy_marsh');
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(giant);
  assert.ok(scenes.at(-1) instanceof GeantScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepGiant(state, { lights: 40, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.geant.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepGiant(state, { lights: 90, stars: 3 }), 10);
  assert.equal(keepGiant(state, { lights: 5, stars: 1 }), 0, 'une partie moins bonne ne retire rien');
  assert.deepEqual([state.counter('geant_lights'), state.counter('geant_stars')], [90, 3]);
});

test('Livre magique : il s’ouvre quand les livres de Luciole sont rapportés, « Nouveau », et se rejoue', () => {
  const book = SYLVE_NODES.find((n) => n.id === 'sy_livre');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_livre;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.setFlag('sy_books');
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(book);
  assert.ok(scenes.at(-1) instanceof LivreScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepBook(state, { lights: 1, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.livre.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepBook(state, { lights: 5, stars: 3 }), 10);
  assert.equal(keepBook(state, { lights: 0, stars: 1 }), 0, 'une partie moins bonne ne retire rien');
  assert.deepEqual([state.counter('livre_lights'), state.counter('livre_stars')], [5, 3]);
});

test('Grand vol : son point s’ouvre après la tour, « Nouveau » jusqu’au premier envol, et il se refait', () => {
  const flight = SYLVE_NODES.find((n) => n.id === 'sy_vol');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 300, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_vol;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.quests.tour = { status: 'done', step: 9 };
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(flight);
  assert.ok(scenes.at(-1) instanceof VolScene);
  assert.deepEqual([adv.hero.x, adv.hero.y, adv.mapId, adv.warping], [300, 200, 'sylve', false], 'le héros est resté où il était');
  assert.equal(marks().kind, '?');
  assert.equal(keepFlight(state, { lights: 90, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.vol.status, 'done');
  assert.equal(marks(), undefined);
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(flight);
  assert.ok(scenes.at(-1) instanceof VolScene, 'on y retourne quand on veut');
});

test('Dauphin : la plage de Perline s’ouvre et se repère quand le petit d’Étoile est retrouvé', () => {
  const adv = adventure('sylve'), { state } = adv, mark = () => adv.placeMarks(SYLVE_MAP).sy_plage;
  state.setFlag('world_open');
  assert.equal(mark(), undefined);
  state.setFlag('sy_foal');
  assert.deepEqual(mark(), { kind: '!', text: 'Nouveau' });
  state.quests.dauphin = { status: 'active', step: 0 };
  assert.equal(mark().kind, '?');
  state.quests.dauphin = { status: 'done', step: 1 };
  state.quests.tresor_perline = { status: 'done', step: 1 };
  assert.equal(mark(), undefined);
});

test('Carte de Sylvelune : la croix atteint tous les lieux', () => {
  for (const [width, height] of [[192, 310], [192, 216], [256, 180], [320, 192]]) {
    const map = Object.assign(new WorldMapScene({ ...SYLVE_MAP, state: new GameState(), current: 'sylve' }), { game: { renderer: { width, height } } });
    const seen = new Set([0]);
    for (const i of seen) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (map.neighbour(dx, dy, i) >= 0) seen.add(map.neighbour(dx, dy, i));
    assert.equal(seen.size, SYLVE_NODES.length, `${width} x ${height}`);
  }
});

test('Carte du royaume : la croix atteint tous les lieux, téléphone droit et écran large', () => {
  for (const [width, height] of [[192, 310], [192, 216], [256, 180], [320, 192]]) {
    const map = Object.assign(new WorldMapScene({ ...WORLD_MAP, state: new GameState(), current: 'prebois' }), { game: { renderer: { width, height } } });
    const seen = new Set([map.index]);
    for (const i of seen) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (map.neighbour(dx, dy, i) >= 0) seen.add(map.neighbour(dx, dy, i));
    assert.equal(seen.size, WORLD_NODES.length, `${width} x ${height}`);
  }
});

test('Carte du royaume : la prochaine aventure est choisie ; le bouton dit ce qu’il fait', () => {
  const state = new GameState();
  const open = (o) => new WorldMapScene({ ...WORLD_MAP, state, current: 'prebois', travel: true, ...o });
  const map = open({ marks: { givre: { kind: '!', text: 'Ta prochaine aventure' } } });
  assert.equal(map.nodes[map.index].id, 'givre');
  assert.equal(map.action, 'go');
  assert.match(map.statusOf(map.nodes[map.index]), /Pierre de Givre à trouver · Ta prochaine aventure/);
  map.index = map.nodes.findIndex((n) => n.id === 'volcan');
  assert.equal(map.action, 'shut');
  assert.equal(open().action, 'stay', 'le lieu où on est déjà');
  const look = open({ travel: false });
  look.index = 1;
  assert.equal(look.action, 'far', 'depuis une grotte, on regarde seulement');
});

test('Théâtre des ombres : il s’ouvre quand les dragons sont sauvés, « Nouveau », et se rejoue', () => {
  const theatre = SYLVE_NODES.find((n) => n.id === 'sy_ombres');
  const adv = adventure('sylve');
  const { state } = adv;
  state.setFlag('world_open');
  const scenes = [];
  adv.hero = { x: 100, y: 200 };
  adv.parentSettings = () => ({});
  adv.game = { ...adv.game, debug: {}, audio: { play() {} }, scenes: { push: (s) => scenes.push(s), fade: (f) => f() } };
  const marks = () => adv.placeMarks(SYLVE_MAP).sy_ombres;
  assert.equal(marks(), undefined, 'fermé : aucun repère');
  state.setFlag('sy_skies');
  assert.deepEqual(marks(), { kind: '!', text: 'Nouveau' });
  adv.openWorldMap();
  scenes.pop().cfg.onTravel(theatre);
  assert.ok(scenes.at(-1) instanceof OmbresScene);
  assert.equal(marks().kind, '?');
  assert.equal(keepShadow(state, { lights: 8, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.ombres.status, 'done');
  assert.equal(marks(), undefined);
  assert.equal(keepShadow(state, { lights: 17, stars: 3 }), 10);
  assert.equal(keepShadow(state, { lights: 0, stars: 1 }), 0, 'une partie moins bonne ne retire rien');
  assert.deepEqual([state.counter('ombres_lights'), state.counter('ombres_stars')], [17, 3]);
});

test('Parchemin du haut : une quête du monde où l’on est, jamais celle d’un autre', async () => {
  const { currentGoal } = await import('../gameplay/ui/Hud.js');
  const at = (id, adv) => Object.assign(adv, { mapId: id, mapDef: MAPS[id], game: { debug: {}, themes: { word: (k) => k } } });
  const ids = (adv) => adv.questsHere.map((q) => q.id);
  const adv = at('givre', adventure());
  adv.state.setFlag('world_open');
  adv.quests.start('marees');
  adv.quests.start('harvest');
  assert.equal(currentGoal(adv), null, 'la quête principale est ailleurs');
  assert.match(adv.hereAdvice, /cherche le « ! »/);
  adv.quests.start('wool');
  assert.match(currentGoal(adv), /pelotes/);
  adv.quests.start('givre');
  assert.deepEqual(ids(adv), ['givre', 'wool'], 'la principale d’abord');
  assert.deepEqual(ids(at('givre_temple', adv)), ['givre', 'wool'], 'aussi dans les maisons et les temples');
  assert.deepEqual(ids(at('marees_fond', adv)), ['marees']);
  assert.deepEqual(ids(at('overworld', adv)), ['harvest']);
  // monde fini, d'autres quêtes ailleurs
  for (const q of QUESTS.filter((d) => d.region === 'temps')) adv.state.quests[q.id] = { status: 'done' };
  at('temps', adv);
  assert.equal(currentGoal(adv), null);
  assert.equal(adv.hereAdvice, 'Plus de quête ici : pars vers un autre monde !');
  // Sylvelune : un seul monde ; à importance égale, la quête du lieu où l'on est passe devant
  adv.quests.start('licornes');
  adv.quests.start('marais');
  adv.quests.start('crapotins');
  assert.deepEqual(ids(at('sylve_marais', adv)), ['marais', 'licornes', 'crapotins']);
  assert.deepEqual(ids(at('sylve_tour', adv)), ['licornes', 'marais', 'crapotins']);
});

test('Liste des quêtes : ce monde à l’ouverture, tous les mondes à un toucher', async () => {
  const { QuestLogScene } = await import('../gameplay/index.js');
  const adv = adventure('givre');
  adv.game.themes = { word: (k) => k };
  const out = [];
  const style = { accent: '#a', text: '#b', dim: '#c', box: '#d', border: '#e', good: '#f' };
  const r = { width: 192, height: 416, ctx: new Proxy({}, { get: () => () => {}, set: () => true }), measure: (t, k) => t.length * k * 0.5, withAlpha: (a, f) => f(), rect() {}, strokeRect() {}, text: (t) => out.push(t), fitText: (t) => out.push(t) };
  const log = new QuestLogScene(adv);
  log.manager = { game: { style, audio: { play() {} }, width: 192, height: 416, time: 0 } };
  Object.defineProperty(log, 'game', { value: log.manager.game });
  const seen = () => ((out.length = 0), log.draw(r), out.join('\n'));
  adv.quests.start('givre');
  adv.quests.start('wool');
  assert.match(seen(), /QUÊTES À FAIRE \(2\)/);
  assert.equal(log.tabs.length, 0, 'rien ailleurs : pas d’onglets');
  adv.quests.start('harvest');
  adv.state.quests.relic = { status: 'done' };
  let t = seen();
  assert.match(t, /Mont Givré \(2\)/);
  assert.match(t, /Tous \(3\)/);
  assert.doesNotMatch(t, /cuisinière|carte du royaume/);
  log.show(true);
  t = seen();
  assert.ok(t.indexOf('Mont Givré (tu y es)') < t.indexOf('La recette de la cuisinière'), 'ce monde d’abord');
  assert.match(t, /✓ La carte du royaume/);
});

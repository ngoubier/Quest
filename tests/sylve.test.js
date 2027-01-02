// Sylvelune : la baguette, les ponts de lianes, les arbres-lanternes, l'arbre-maison, et l'aventure de bout en bout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tilemap, buildTileset } from '../engine/index.js';
import { AdventureScene, Apparition, Boss, Boulder, BrewScene, Burrow, Cauldron, CloudSheep, FEATHER, STONE, changeShape, check, diveTick, shapeTick, Chest, FlyingBook, GameState, Hero, LampTree, LynxEyes, Mount, Npc, Pickup, PressurePlate, brew, callMount, dismount, drinkLynx, QuestSystem, Sparks, Sprout, StarPlot, castSpell, runActions } from '../gameplay/index.js';
import { applyDecor } from '../gameplay/decor.js';
import { DECOR_KINDS } from '../game/art/decor.js';
import { ITEMS, LEGEND, MAPS, QUESTS } from '../game/data/index.js';
import { AZURINE_TOUR } from '../game/data/sylve-azurine.js';
import { VolScene, keepFlight } from '../game/vol/VolScene.js';
import { MinusculeScene } from '../game/minuscule/MinusculeScene.js';
import { ArbresScene } from '../game/arbres/ArbresScene.js';
import { CiteScene } from '../game/cite/CiteScene.js';
import { LivreScene } from '../game/livre/LivreScene.js';
import { GeantScene } from '../game/geant/GeantScene.js';
import { ForetScene } from '../game/foret/ForetScene.js';
import { MaisonScene } from '../game/maison/MaisonScene.js';
import { questionsFor } from '../game/vol/calculs.js';
import * as parcours from '../game/vol/parcours.js';
import { readFileSync } from 'node:fs';
import { SFX } from '../game/sounds.js';
import { HIDDEN } from '../game/data/treasures.js';
import { ROLES, THEME } from '../game/themes.js';
import { DauphinScene, keepSea } from '../game/dauphin/DauphinScene.js';
import { EXIT, GATE, bubblesAt, ceilAt, floorAt, room } from '../game/dauphin/lac.js';
import { OmbresScene } from '../game/ombres/OmbresScene.js';
import * as ombres from '../game/ombres/regles.js';

const def = MAPS.sylve;
const tower = MAPS.sylve_tour;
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
    game: { time: 0, audio: { play() {} }, events: { emit() {} } },
    has: (i) => state.count(i) > 0,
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
  const north = markers.filter((m) => m.ty < 18 && !(m.name === 'boulder' && m.ty === 5) && m.ty > 5 && m.name !== 'apparition');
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

// ------------------------------------------------------------------ étape 2 : le sorcier et les licornes
const MORE = { ...KINDS, boulder: Boulder, flybook: FlyingBook, plate: PressurePlate, pickup: Pickup, mount: Mount, burrow: Burrow, cloudsheep: CloudSheep, npc: Npc };
/** Une carte avec tous ses objets, et un vrai héros. */
function place(mapId, at, state = new GameState()) {
  const map = MAPS[mapId];
  const legend = { ...LEGEND, ...map.legend };
  for (const [ch, o] of Object.entries(map.objects)) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };
  const { tilemap, markers } = Tilemap.fromAscii({ rows: map.rows, legend, tileset });
  applyDecor(map, DECOR_KINDS, tilemap, markers);
  const adv = village(state);
  Object.assign(adv, { mapId, mapDef: map, check: undefined, power: () => false, itemName: (i) => i, freezeTile() {}, warps: markers.filter((m) => m.name === 'warp').map((m) => ({ rect: { x: m.x, y: m.y, w: 16, h: m.props.edge ?? 16 } })) });
  Object.assign(adv.game, { input: { pressed: () => false, down: () => false, axis: () => ({ x: 0, y: 0 }), consume() {} }, scenes: { push: (s) => (adv.scene = s) }, themes: { current: { sprites: { chars: { has: () => true } } } } });
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const world = (adv.world = {
    adv, tilemap, game: adv.game, entities: [], camera: { shake() {} },
    add(e) { e.world = world; e.dead = false; world.entities.push(e); e.added?.(); return e; },
    remove(e) { e.dead = true; },
    query: (r, f) => world.entities.filter((e) => !e.dead && hit(r, e) && (!f || f(e))),
    byTag: (t) => world.entities.filter((e) => !e.dead && e.has(t)),
    isBlocked: (x, y, w, h, self) => tilemap.rectHitsSolid(x, y, w, h) || tilemap.rectNeeds(x, y, w, h, self?.treads) || world.entities.some((e) => e !== self && e.solid && !e.dead && hit({ x, y, w, h }, e)),
    moveEntity: () => ({}),
  });
  for (const m of markers) if (MORE[m.name]) world.add(new MORE[m.name]({ x: m.x, y: m.y, uid: `${mapId}:${m.tx},${m.ty}`, props: m.props }));
  adv.hero = world.add(new Hero(at[0] * 16 + 3, at[1] * 16 + 6));
  adv.run = (s) => { for (let t = 0; t < s; t += 0.05) { for (const e of [...world.entities]) if (e !== adv.hero && !e.dead) e.update?.(0.05); world.entities = world.entities.filter((e) => !e.dead); } };
  adv.cast = (spell = 'lift') => castSpell(adv, adv.hero, spell);
  adv.rock = (x, y) => world.entities.find((e) => e instanceof Boulder && Math.round(e.x / 16) === x && Math.round(e.y / 16) === y);
  return adv;
}

test('Tour d’Ondin : la porte reste fermée tant que les lanternes dorment, puis mène à la salle', () => {
  const door = def.objects.W;
  assert.deepEqual(door.requires, { quest: 'sylve' });
  assert.equal(MAPS[door.to], tower);
  const back = tower.objects.D;
  assert.equal(MAPS[back.to], def);
  assert.equal(def.rows[back.at[1] - 1][back.at[0]], 'W', 'on ressort devant la porte');
  assert.ok(tower.rows.every((r) => r.length === 32) && tower.rows.length === 11);
});

test('Lévitation : le rocher s’envole droit devant, se pose, et le grand reste où on l’a mis', () => {
  const adv = place('sylve_tour', [26, 3]);
  const rock = adv.rock(27, 3);
  adv.at(26, 3, 'right');
  adv.cast('grow');
  assert.ok(rock.t == null && adv.toasts.at(-1).includes('Croissance'), 'le mauvais sort s’explique');
  adv.at(26, 3, 'right');
  adv.cast();
  adv.run(0.6);
  assert.ok(rock.up > 15 && !rock.solid, 'en l’air, on passe dessous');
  adv.run(1.2);
  assert.deepEqual([rock.x / 16, rock.y / 16, rock.up, rock.solid], [30, 3, 0, true]);
  const again = place('sylve_tour', [26, 3], adv.state);
  assert.ok(again.rock(30, 3), 'toujours là au retour');
  // pas la place : il retombe où il était
  adv.at(30, 4, 'up');
  adv.cast();
  adv.run(2);
  assert.ok(adv.rock(30, 1) || adv.rock(30, 2), 'il va jusqu’au mur');
});

test('Lévitation : aucun rocher ne peut enfermer le héros ni bloquer le passage du nord', () => {
  const adv = place('sylve', [11, 6]);
  adv.at(11, 6, 'up');
  adv.cast();
  adv.run(2);
  assert.ok(adv.rock(11, 2));
  for (const e of adv.world.entities.filter((o) => o instanceof Boulder)) {
    const ways = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter((d) => e.landing(d));
    assert.ok(ways.length, `${e.uid} peut toujours bouger`);
  }
  const people = land().markers.filter((m) => ['npc', 'sign', 'lamptree', 'mount'].includes(m.name)).map((m) => [m.tx, m.ty]);
  for (const [x, y] of [[27, 18], [28, 18], [27, 19], [28, 19]]) adv.world.tilemap.set('ground', x, y, 'vine_bridge');
  const seen = walk(adv.world.tilemap, [22, 29], [...people, [11, 2]]);
  for (const m of land().markers.filter((o) => ['boulder', 'chest', 'mount'].includes(o.name) || o.props?.item === 'star_berry' || o.props?.sprite === 'licorneau')) assert.ok(beside(seen, m), `${m.name} en ${m.tx},${m.ty}`);
});

test('Énigme de la dalle : deux vols, et la grille s’ouvre pour toujours', () => {
  const adv = place('sylve_tour', [19, 5]);
  adv.at(19, 5, 'right');
  adv.cast();
  adv.run(2);
  assert.ok(adv.rock(23, 5));
  adv.at(23, 4, 'down');
  adv.cast();
  adv.run(2);
  assert.ok(adv.rock(23, 8) && adv.state.flag('sy_plate'));
  assert.ok(place('sylve_tour', [19, 5], adv.state).state.flag('sy_plate'));
});

test('Ingrédients : assez pour chaque recette, et tout repousse', () => {
  const count = (m) => land().markers.filter((o) => o.props?.item === m || o.props?.hides === m).length;
  for (const r of tower.objects.C.recipes) for (const [item, n] of Object.entries(r.needs)) {
    assert.ok(count(item) >= n, `${r.name} : ${item}`);
    assert.ok(ITEMS[item].max >= n);
  }
  const adv = place('sylve', [9, 9]);
  adv.at(9, 9, 'up');
  adv.cast();
  adv.run(2);
  assert.ok(adv.world.entities.some((e) => e instanceof Pickup && e.props.item === 'moon_shroom'), 'le champignon était dessous');
  assert.ok(place('sylve', [9, 9], adv.state).rock(9, 8), 'le petit rocher revient à sa place');
});

test('Potions : à chaque âge des mesures entières, une explication utile, jamais la réponse', () => {
  for (const r of [...tower.objects.C.recipes, ...marsh.objects.C.recipes]) for (const age of [6, 7, 8, 9, 10, 11]) for (let turn = 0; turn < 5; turn++) {
    const m = brew.measure(r, age, turn);
    assert.ok(m.good.every((n) => Number.isInteger(n) && n > 0 && n <= 24), `${r.id} ${age} ans : ${m.good}`);
    assert.notEqual(m.from, m.want);
    if (age < 8) assert.ok(m.from === 1 && m.want <= 3);
    if (age === 8 || age === 9) assert.ok(m.from === m.want * 2 || m.want === m.from * 2, 'la moitié ou le double');
    if (age >= 10) assert.ok(m.base.every((n) => n % m.from === 0), 'une fiole, compte rond');
    for (const i of [0, 1]) for (const tries of [1, 3]) {
      const text = brew.explain(r, m, m.good.map((n, k) => (k === i ? n + 1 : n)), tries);
      assert.ok(text.length < 130, text);
      assert.ok(!text.includes(brew.amount(r.parts[i], m.good[i])) || m.good[i] === m.base[i] / m.from, `${text} donne la réponse ${m.good[i]}`);
    }
  }
});

test('Chaudron : une erreur ne coûte rien ; réussi, les ingrédients deviennent une potion', () => {
  const adv = place('sylve_tour', [7, 5]);
  const { state } = adv;
  const pot = adv.world.add(new Cauldron({ x: 112, y: 64, uid: 'c', props: tower.objects.C }));
  pot.talk();
  assert.ok(adv.said.at(-1).includes('bulles'), 'pas encore de recette');
  state.quests.licornes = { status: 'active', step: 2 };
  pot.talk();
  assert.match(adv.said.at(-1), /manque : 6 star_berry et 3 moon_shroom/);
  state.give('star_berry', 7);
  state.give('moon_shroom', 3);
  state.profile = { age: 7 };
  pot.talk();
  const s = adv.scene;
  assert.ok(s instanceof BrewScene);
  Object.assign(s, { game: adv.game, close() { this.closed = true; } });
  s.change(0, 1);
  s.mix();
  assert.equal(s.state, 'cloud');
  assert.match(s.message, /Une fiole/);
  assert.deepEqual([state.count('star_berry'), state.count('moon_shroom')], [7, 3], 'rien n’est perdu');
  for (const [i, n] of s.m.good.entries()) while (s.values[i] < n) s.change(i, 1);
  s.mix();
  assert.equal(s.state, 'done');
  s.finish(true);
  assert.deepEqual([state.count('star_berry'), state.count('moon_shroom'), state.count('friend_potion')], [1, 0, 2]);
});

test('Étoile : le philtre la réveille ; on monte, rien ne blesse, on descend, et elle attend là', () => {
  const adv = place('sylve', [15, 13]);
  const { state, hero, world } = adv;
  const star = world.byTag('mount')[0];
  assert.equal(star.verb, 'talk');
  assert.equal(callMount(adv, hero, { far: 'trop loin' }), true);
  assert.equal(adv.toasts.at(-1), 'trop loin', 'pas encore apprivoisée');
  state.setFlag('sy_etoile');
  star.update(0.1);
  assert.deepEqual([star.verb, star.props.sprite], ['ride', 'licornevive']);
  star.talk(hero);
  assert.ok(hero.ride === star && star.dead);
  assert.equal(hero.nextAction === 'strike', false);
  const hp = state.hp;
  const foe = { cx: 0, cy: 0, has: (t) => t === 'enemy', hurt: () => (foe.out = true) };
  assert.equal(hero.hurt(1, foe), false);
  assert.ok(foe.out && state.hp === hp);
  Object.assign(hero, { x: 20 * 16 + 3, y: 24 * 16 + 6 });
  assert.equal(dismount(hero), true);
  assert.ok(!hero.ride && !star.dead && star.solid && star.x === 20 * 16 + 3);
  assert.ok(!world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero), 'le héros est à côté, libre');
  const back = place('sylve', [15, 13], state).world.byTag('mount')[0];
  assert.deepEqual([back.x, back.y], [star.x, star.y], 'elle est restée là');
  hero.toolCooldown = 0;
  callMount(adv, hero, { far: '' });
  assert.equal(hero.ride, star, 'la flûte l’appelle');
});

test('Partie reprise en selle : Étoile se décale, le héros n’est pas coincé', () => {
  const state = new GameState();
  state.setFlag('sy_etoile');
  ['x', 'y'].forEach((k, i) => state.setCounter(`sylve:15,12:${k}`, [20 * 16 + 3, 24 * 16 + 6][i]));
  const { world, hero } = place('sylve', [20, 24], state);
  const star = world.byTag('mount')[0];
  assert.deepEqual([star.uid, star.x, star.y], ['sylve:15,12', hero.x, hero.y]);
  star.update(0.05);
  assert.ok(!world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero));
});

test('Potion de lynx : elle montre les trésors cachés, et ne se boit pas pour rien', () => {
  const adv = place('sylve', [15, 13]);
  assert.equal(drinkLynx(adv), false);
  const chest = adv.world.add(new Chest({ x: 160, y: 200, uid: 'tresor:tr_lune', props: { item: 'tr_lune' } }));
  assert.match(drinkLynx(adv), /Un trésor caché brille/);
  adv.run(1);
  assert.ok(adv.world.entities.some((e) => e instanceof LynxEyes));
  adv.state.setFlag(`opened:${chest.uid}`);
  adv.run(1.5);
  assert.ok(!adv.world.entities.some((e) => e instanceof LynxEyes), 'plus rien à chercher');
});

test('Livres envolés : cinq, visibles seulement pendant la quête, et une seule bonne réponse par âge', () => {
  const adv = place('sylve_tour', [18, 4]);
  const books = adv.world.entities.filter((e) => e instanceof FlyingBook);
  assert.equal(books.length, 5);
  assert.ok(books.every((b) => b.asleep));
  adv.state.quests.livres = { status: 'active', step: 0 };
  adv.at(18, 3, 'up');
  adv.cast();
  adv.run(1.5);
  assert.equal(adv.state.count('lost_book'), 1);
  assert.equal(place('sylve_tour', [18, 4], adv.state).world.entities.filter((e) => e instanceof FlyingBook && !e.dead).length, 4);
  const sort = (l) => [...l].sort((a, b) => a.localeCompare(b, 'fr'));
  const all = [];
  JSON.stringify(tower.objects.A.dialogue, (k, v) => (v?.ask?.startsWith('« ') && all.push(v), v));
  assert.equal(all.length, 3);
  for (const q of all) {
    const words = sort(q.ask.match(/« ([^»]+) »/g).map((w) => w.slice(2, -2)));
    assert.equal(q.choices.filter((c) => c.label === words.join(', ') || c.label === words[0]).length, 1, q.ask);
  }
});

// ------------------------------------------------------------------ étape 3 : le marais aux chaudrons
/** Cases où l'on va, et à combien de pas. `treads` : ce que le héros peut fouler ; les terriers s'il est renard. */
function roam({ world, state }, from, treads = {}, shut = []) {
  const tm = world.tilemap;
  const holes = world.entities.filter((e) => e instanceof Burrow);
  const tile = (e) => [Math.floor(e.cx / 16), Math.floor(e.cy / 16)];
  const out = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const walls = new Set([...shut, ...holes.map(tile), ...world.entities.filter((e) => e instanceof Cauldron).map(tile)].map(String));
  const seen = new Map([[String(from), 0]]);
  const todo = [from];
  while (todo.length) {
    const [x, y] = todo.shift();
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]);
    if (treads.fox && !treads.feather) for (const h of holes) if (!h.shut && next.some((n) => String(n) === String(tile(h)))) { const o = h.other, [a, b] = tile(o); next.push([a + out[o.props.out][0], b + out[o.props.out][1]]); if (o.props.shutBy) state.setFlag(o.props.shutBy); }
    for (const [u, v] of next) {
      const need = tm.inBounds(u, v) && tm.propAt(u, v, 'needs');
      if (seen.has(`${u},${v}`) || walls.has(`${u},${v}`) || !tm.inBounds(u, v) || tm.propAt(u, v, 'pit') || (need && !treads[need]) || (tm.isSolidTile(u, v) && !tm.propAt(u, v, 'cuttable'))) continue;
      seen.set(`${u},${v}`, seen.get(`${x},${y}`) + 1);
      todo.push([u, v]);
    }
  }
  return seen;
}
const marsh = MAPS.sylve_marais;
const spots = (item) => marsh.rows.flatMap((r, y) => [...r].flatMap((c, x) => (marsh.objects[c]?.item === item || c === item ? [[x, y]] : [])));
const near = (seen, [x, y]) => beside(seen, { tx: x, ty: y });

test('Marais : à pied la rive seulement ; en renard les nénuphars et les terriers ; léger comme une plume, la vase', () => {
  const adv = place('sylve_marais', [1, 14]);
  const people = ['R', 'B', 'S'].flatMap((c) => spots(c));
  const foot = roam(adv, [1, 14], {}, people);
  for (const c of ['R', 'B', 'S', 'C', '1', '6']) assert.ok(spots(c).some((s) => near(foot, s)), c);
  for (const item of ['silver_lily', 'gold_moss']) for (const s of spots(item)) assert.ok(!foot.has(String(s)), `${item} ${s} : à pied`);
  const fox = roam(adv, [1, 14], { fox: true }, people);
  for (const [item, n] of [['silver_lily', 5], ['gold_moss', 3], ['toadlet', 5]]) {
    assert.equal(spots(item).length, n, item);
    for (const s of spots(item)) assert.ok(fox.has(String(s)), `${item} ${s} : en renard`);
  }
  assert.ok(!fox.has('36,13'), 'la vase arrête le renard');
  assert.equal(adv.state.flag('sy_shortcut'), false);
  // de la rive du milieu à l'autre : la potion dure assez, avec de la marge
  const light = roam(adv, [24, 13], { fox: true, feather: true }, people);
  const need = (light.get('33,13') * 16) / adv.hero.speed;
  assert.ok(need < FEATHER * 0.72, `${need.toFixed(1)} s pour ${FEATHER} s`);
  assert.ok(need > FEATHER * 0.25, 'un vrai détour');
  // de l'autre côté sans potion : le raccourci ramène à la cabane, et reste ouvert
  assert.ok(roam(adv, [36, 13], { fox: true }, people).has('8,11') || roam(adv, [36, 13], { fox: true }, people).has('7,12'));
  assert.equal(adv.state.flag('sy_shortcut'), true);
  assert.ok(roam(adv, [1, 14], { fox: true }, people).has('36,13'), 'ouvert dans les deux sens');
  // la carte de la forêt mène au marais, avec la baguette seulement
  assert.deepEqual(def.objects.Y.requires, { item: 'spell_fox' });
  assert.ok([...walk(land().tilemap, [40, 14])].includes('45,14'));
});

test('Métamorphose : pas sur Étoile, pas au milieu de l’eau ; un terrier mène à l’autre, le raccourci s’ouvre de l’intérieur', () => {
  const adv = place('sylve_marais', [9, 6]);
  const { hero, state, world } = adv;
  state.give('spell_fox', 1);
  const [one, two, back, shut] = ['1', '2', '5', '6'].map((c) => world.entities.find((e) => e instanceof Burrow && [Math.floor(e.cx / 16), Math.floor(e.cy / 16)].join() === spots(c)[0].join()));
  one.talk(hero);
  assert.match(adv.said.at(-1), /Métamorphose/);
  hero.ride = {};
  changeShape(adv, hero);
  assert.ok(!hero.fox, 'pas sur la licorne');
  hero.ride = null;
  hero.toolCooldown = 0;
  changeShape(adv, hero);
  assert.ok(hero.fox);
  assert.equal(hero.nextAction, 'human');
  one.talk(hero);
  for (let t = 0; t < 1.5; t += 0.05) diveTick(hero, 0.05);
  assert.ok(!hero.dive && Math.hypot(hero.cx - two.cx, hero.cy - two.cy) < 22 && !world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero), 'sorti de l’autre côté');
  // au milieu de l'eau : il reste renard
  adv.at(16, 11);
  assert.equal(world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero), false);
  hero.toolCooldown = 0;
  changeShape(adv, hero);
  assert.ok(hero.fox);
  assert.match(adv.toasts.at(-1), /Pas ici/);
  // reprise d'une partie sur un nénuphar : renard tout de suite
  Object.assign(hero, { fox: false, landed: false });
  shapeTick(hero, 0.05);
  assert.ok(hero.fox);
  shut.talk(hero);
  assert.match(adv.said.at(-1), /de l’intérieur/);
  assert.ok(!hero.dive);
  back.talk(hero);
  for (let t = 0; t < 1.5; t += 0.05) diveTick(hero, 0.05);
  assert.ok(state.flag('sy_shortcut') && !shut.shut);
  assert.ok(!world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero));
});

test('Potion de plume : on flotte sur la vase, puis on revient sur la terre ferme, sans blessure', () => {
  const adv = place('sylve_marais', [24, 13]);
  const { hero, state, world } = adv;
  const hp = state.hp;
  shapeTick(hero, 0.05);
  assert.equal(typeof ITEMS.feather_potion.use(adv), 'string');
  adv.at(27, 13);
  assert.equal(world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero), false);
  assert.ok(hero.up > 0);
  for (let t = 0; t < FEATHER + 1; t += 0.05) shapeTick(hero, 0.05);
  assert.ok(!hero.feather && hero.up === 0);
  assert.deepEqual([Math.floor(hero.cx / 16), Math.floor(hero.cy / 16)], [24, 13]);
  assert.equal(state.hp, hp);
  // partie reprise au milieu de la vase : la terre la plus proche
  adv.at(27, 13);
  Object.assign(hero, { landed: false, dry: null });
  shapeTick(hero, 0.05);
  assert.equal(world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero), false);
});

test('Gobe-Lune : l’épée rebondit, Lévitation pose la question, puis il flotte sans défense et retombe', () => {
  const adv = place('sylve_mare', [5, 5]);
  const { hero, world } = adv;
  adv.ctx.input = null;
  Object.assign(world.camera, { view: { x: 0, y: 0, w: 256, h: 176 }, mode: 'follow' });
  const boss = world.add(new Boss({ x: 144, y: 80, uid: 'g', ...MAPS.sylve_mare.objects.G, intro: null }));
  adv.noQuestions = true; // comme dans l'Arène : une bonne réponse, tout de suite
  const hp = boss.hp;
  boss.onSwordHit(hero);
  assert.equal(boss.hp, hp);
  assert.equal(boss.onSpell('grow', hero), false, 'seulement Lévitation');
  assert.equal(boss.onSpell('lift', hero), true);
  assert.ok(!boss.shield && boss.floaty);
  boss.update(0.05);
  for (let k = 0; k < 6; k++) boss.update(0.05);
  assert.ok(boss.lift > 6, 'il flotte');
  boss.onSwordHit(hero);
  assert.equal(boss.hp, hp - 1);
  for (let k = 0; k < 400 && !boss.shield; k++) boss.update(0.05);
  for (let k = 0; k < 40; k++) (boss.move_ = null), (boss.moveTimer = 9), boss.update(0.05);
  assert.ok(boss.shield && !boss.floaty, 'il retombe');
  assert.ok(MAPS.sylve_mare.objects.A.appearWhen === 'gobelune_defeated');
});

test('Petits crapauds : un calcul à chaque âge', () => {
  const text = JSON.stringify(marsh.objects.B.dialogue);
  for (const t of ['60 mouches', '20 pattes', '3 petits']) assert.ok(text.includes(t), t);
});

test('texte : « 4/4 » même quand on en a cueilli plus', async () => {
  const { formatText } = await import('../gameplay/script/text.js');
  const at = (n) => formatText('({item:lily/4}) {item:lily}', { state: { count: () => n }, word: () => '' });
  assert.equal(at(3), '(3/4) 3');
  assert.equal(at(5), '(4/4) 5');
});

// ------------------------------------------------------------------ étape 4 : les îles volantes
const isles = MAPS.sylve_iles;
const at = (ch, map = isles) => map.rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === ch ? [[x, y]] : [])))[0];
const LANDING = [22, 28];
/** Les îles, avec le grimoire de sorts, et un pont de mouton-nuage soufflé quand on le demande. */
function sky(from = LANDING, flags = []) {
  const state = new GameState();
  for (const f of flags) state.setFlag(f);
  for (const s of ['spell_lift', 'spell_fox', 'spell_echo']) state.give(s, 1);
  const adv = place('sylve_iles', from, state);
  adv.fillTile = (x, y, to) => (adv.world.tilemap.set('ground', x, y, to), state.setFlag(`fill:sylve_iles:${x},${y}`));
  adv.reach = (treads = {}, start = from) => roam(adv, start, treads, state.flag('sy_sky_plate') ? [] : [at('H')]);
  adv.near = (ch, treads, start) => near(adv.reach(treads, start), at(ch));
  return adv;
}

test('Îles volantes : ce qu’on atteint à pied, puis avec les ponts, le renard, la dalle et la potion de pierre', () => {
  const adv = sky();
  for (const c of ['P', 'Z', 'C', 'S', 'L', 'u', 'z', 'x', 'y', 'E']) assert.ok(adv.near(c), `${c} : à pied`);
  for (const c of ['1', '2', '3', 'v', 'X']) assert.ok(!adv.near(c, { fox: true }), `${c} : pas encore`);
  const wool = isles.rows.flatMap((r, y) => [...r].flatMap((c, x) => ('km'.includes(c) ? [[x, y, c]] : [])));
  const foot = adv.reach();
  assert.ok(wool.filter(([x, y, c]) => c === 'k' && foot.has(`${x},${y}`)).length >= 3 && wool.filter(([x, y, c]) => c === 'm' && foot.has(`${x},${y}`)).length >= 2, 'assez d’ingrédients pour la potion');
  // le mouton-nuage de l'ouest
  const sheep = adv.world.entities.filter((e) => e instanceof CloudSheep).sort((a, b) => a.x - b.x);
  assert.equal(sheep[0].onSpell('lift'), false);
  assert.equal(sheep[0].onSpell('echo'), true);
  adv.run(6);
  assert.ok(adv.near('1'), 'le pont mène au premier bébé');
  assert.ok(sheep[0].grown && sheep[0].x < 11 * 16, 'le mouton est passé de l’autre côté');
  // le terrier, puis la dalle
  assert.ok(!adv.near('R') && adv.near('R', { fox: true }), 'le nord-ouest : seulement en renard');
  assert.ok(!adv.near('3', { fox: true }), 'la grille est fermée');
  adv.at(12, 5, 'right');
  adv.cast('lift');
  adv.run(3);
  assert.equal(adv.state.flag('sy_sky_plate'), true, 'le rocher s’est posé sur la dalle, sur l’autre île');
  assert.ok(adv.near('3', { fox: true }), 'la grille est ouverte');
  // le grand vent
  assert.ok(!adv.near('2', { fox: true }), 'le vent arrête aussi un renard');
  const heavy = adv.reach({ stone: true });
  assert.ok(near(heavy, at('2')) && near(heavy, at('v')));
  const need = ((heavy.get('39,14') - heavy.get('28,14')) * 16) / adv.hero.speed;
  assert.ok(need < STONE * 0.72, `${need.toFixed(1)} s pour ${STONE} s`);
  // sans potion pour rentrer : le deuxième mouton fait un pont
  assert.ok(!roam(adv, [39, 14]).has(String(LANDING)));
  sheep[1].onSpell('echo');
  adv.run(6);
  assert.ok(roam(adv, [39, 14]).has(String(LANDING)), 'on peut toujours revenir');
});

test('Îles volantes : une chute ne blesse pas, et le héros revient sur l’île', () => {
  const adv = sky();
  const { hero, state } = adv;
  hero._checkPit(0.05);
  const hp = state.hp;
  adv.at(16, 22);
  assert.equal(hero._checkPit(0.05), true);
  assert.equal(state.hp, hp);
  assert.deepEqual([Math.floor(hero.cx / 16), Math.floor(hero.cy / 16)], LANDING);
  // potion de pierre finie au milieu du vent, dans une partie reprise : jamais au-dessus du vide
  adv.at(31, 12);
  Object.assign(hero, { landed: false, dry: null });
  shapeTick(hero, 0.05);
  const [x, y] = [Math.floor(hero.cx / 16), Math.floor(hero.cy / 16)];
  assert.ok(!adv.world.tilemap.propAt(x, y, 'pit') && !adv.world.tilemap.propAt(x, y, 'needs'), `${x},${y}`);
});

test('Le phénix emmène aux îles et en ramène ; le nid attend les trois bébés', () => {
  const trips = (o) => [...JSON.stringify(o).matchAll(/"travel":\{"to":"(\w+)","at":\[(\d+),(\d+)\]/g)].map(([, to, x, y]) => [to, +x, +y]);
  const [go] = trips(def.objects.K);
  assert.deepEqual(go, ['sylve_iles', ...LANDING]);
  assert.ok(trips(isles.objects.P).length > 0);
  for (const [to, x, y] of [go, ...trips(isles.objects.P)]) assert.ok(!'T~b'.includes(MAPS[to].rows[y][x]), to);
  const state = new GameState();
  assert.equal(check(def.objects.K.showWhen, state), false);
  assert.equal(check(isles.objects.E.requires, state), false);
  state.quests.iles = { status: 'active', step: 3 };
  assert.equal(check(isles.objects.E.requires, state), true);
});

test('La voix des dragons : du grimoire de Zéphyrin à l’écaille d’Azurine', () => {
  const adv = sky(LANDING, ['sy_feather']);
  const { state, quests } = adv;
  quests.start('iles');
  const who = (name) => adv.world.entities.find((e) => e instanceof Npc && e.props.name.startsWith(name) && e.present);
  const echo = (name) => {
    adv.run(0.1);
    const e = who(name);
    assert.ok(e, `${name} est là`);
    assert.equal(e.onSpell('grow', adv.hero), false);
    assert.ok(e.onSpell('echo', adv.hero), name);
    quests.update?.();
  };
  const step = () => state.quests.iles.step;
  state.take?.('spell_echo', 1);
  who('Zéphyrin').speak(adv.hero, isles.objects.Z.dialogue);
  quests.update?.();
  assert.equal(state.count('spell_echo'), 1);
  assert.equal(step(), 1);
  echo('Azurine');
  assert.equal(step(), 2);
  state.setFlag('sy_sky_plate');
  for (const n of ['Braisille', 'Rafale', 'Pépin']) echo(n);
  assert.equal(state.counter('sy_babies'), 3);
  assert.equal(step(), 3);
  adv.run(0.1);
  const [ax, ay] = at('L');
  for (const n of ['Braisille', 'Rafale', 'Pépin']) assert.ok(Math.hypot(who(n).cx / 16 - ax, who(n).cy / 16 - ay) < 6, `${n} est près de sa maman`);
  state.setFlag('orageon_defeated');
  quests.update?.();
  echo('Azurine');
  assert.equal(state.count('dragon_scale'), 1);
  assert.equal(state.questStatus('iles'), 'done');
});

test('Qui a brouté la queue du phénix ? À chaque âge, un seul numéro va avec les trois indices', () => {
  const digits = (n) => [...String(n)].reduce((a, b) => a + +b, 0);
  const RULES = {
    6: [9, (n) => n > 3, (n) => n < 6, (n) => n !== 4],
    8: [20, (n) => n % 2 === 0, (n) => n > 10 && n < 16, (n) => n % 3 === 0],
    10: [60, (n) => n % 5 === 0, (n) => n > 30 && n < 50, (n) => digits(n) === 9],
  };
  const text = JSON.stringify(isles.objects.P.echo);
  for (const [age, [max, ...rules]] of Object.entries(RULES)) {
    const good = Array.from({ length: max }, (_, i) => i + 1).filter((n) => rules.every((r) => r(n)));
    assert.equal(good.length, 1, `${age} ans`);
    assert.ok(text.includes(`"label":"Le numéro ${good[0]}","do":[{"say":["Le numéro ${good[0]} !`), `${age} ans : ${good[0]}`);
  }
  for (const c of ['x', 'y', 'z']) assert.equal(isles.objects[c].echo[0].when.quest, 'brouteur');
});

test('Orageon : l’épée passe au travers, Écho pose la question, puis il est sans défense ; le bord du nid arrête', () => {
  const nest = MAPS.sylve_nid;
  const adv = place('sylve_nid', [7, 7]);
  const { hero, world } = adv;
  adv.ctx.input = null;
  Object.assign(world.camera, { view: { x: 0, y: 0, w: 256, h: 176 }, mode: 'follow' });
  const boss = world.add(new Boss({ x: 112, y: 64, uid: 'g', ...nest.objects.G, intro: null }));
  adv.noQuestions = true;
  const hp = boss.hp;
  boss.onSwordHit(hero);
  assert.equal(boss.hp, hp);
  assert.equal(boss.onSpell('lift', hero), false, 'seulement Écho');
  assert.equal(boss.onSpell('echo', hero), true);
  assert.ok(!boss.shield);
  boss.update(0.05);
  boss.onSwordHit(hero);
  assert.equal(boss.hp, hp - 1);
  assert.equal(world.isBlocked(0, 5 * 16, 10, 10, hero), true, 'le bord tressé');
  assert.ok(!nest.rows.some((r, y) => [...r].some((c, x) => world.tilemap.propAt(x, y, 'pit'))), 'aucun trou pendant le combat');
});

// ------------------------------------------------------------------ étape 5 : la tour de Malombre
const keep = MAPS.sylve_malombre;
const TERRACE = [7, 50];
/** La tour, avec tous les sorts. `flags` : ce qui est déjà fait. */
function inTower(from = TERRACE, flags = []) {
  const state = new GameState();
  for (const f of flags) state.setFlag(f);
  for (const s of ['spell_grow', 'spell_lift', 'spell_fox', 'spell_echo']) state.give(s, 1);
  const adv = place('sylve_malombre', from, state);
  adv.fillTile = (x, y, to) => (adv.world.tilemap.set('ground', x, y, to), state.setFlag(`fill:sylve_malombre:${x},${y}`));
  const shut = () => ['A', 'G', 'H', 'D'].filter((c) => !check(keep.objects[c].openWhen ?? 'sy_password', state)).map((c) => at(c, keep));
  adv.reach = (treads = {}, start = from) => roam(adv, start, treads, shut());
  adv.near = (ch, treads, start) => near(adv.reach(treads, start), at(ch, keep));
  return adv;
}

test('Tour de Malombre : un sort ouvre chaque étage, dans l’ordre, du bas jusqu’à la cime', () => {
  const adv = inTower();
  const { state } = adv;
  assert.ok(adv.near('Z') && adv.near('U') && adv.near('V') && adv.near('C'), 'la terrasse, Lueur, la graine et le laboratoire : à pied');
  assert.ok(!adv.near('L'), 'le vide coupe le 1er étage');
  adv.at(7, 42, 'up');
  adv.cast('grow');
  adv.run(4);
  assert.ok(adv.near('L') && !adv.near('R'));
  adv.world.entities.find((e) => e instanceof LampTree).onSpell('grow');
  assert.ok(state.flag('sy_tw_lamp') && adv.near('R') && !adv.near('8'), '2e étage');
  // deux rochers, trois vols
  for (const [x, y, dir] of [[7, 26, 'left'], [9, 24, 'down'], [8, 29, 'right']]) {
    assert.ok(adv.reach().has(`${x},${y}`), `${x},${y}`);
    adv.at(x, y, dir);
    adv.cast('lift');
    adv.run(3);
  }
  assert.ok(state.flag('sy_tw_plate_1') && state.flag('sy_tw_plate_2'));
  assert.equal(state.counter('sy_tw_rocks'), 2);
  assert.ok(adv.near('8') && !adv.near('Q') && !adv.near('3'), '3e étage');
  // en renard : les terriers
  assert.ok(adv.near('Q', { fox: true }) && adv.near('X', { fox: true }));
  state.setFlag('sy_tw_fox');
  assert.ok(roam(adv, [13, 13], { fox: true }, []).has('12,18') || roam(adv, [13, 13], { fox: true }, []).has('7,17'), 'on ressort de la salle de la dalle');
  for (const c of ['1', '2', '3']) assert.ok(adv.near(c), `corbeau ${c}`);
  assert.ok(!adv.near('E'));
  state.setFlag('sy_password');
  assert.ok(adv.near('E'));
  assert.ok(adv.reach().has(String(TERRACE)), 'et on peut toujours redescendre');
});

test('Petites lumières : la plume, la pierre et le courage ; le laboratoire a de quoi faire les potions', () => {
  const adv = inTower([7, 27], ['sy_tw_lamp', 'sy_tw_plate_1', 'sy_tw_plate_2', 'sy_tw_fox']);
  const lights = keep.rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === 'j' ? [[x, y]] : []))).sort((a, b) => b[1] - a[1]);
  assert.equal(lights.length, 3);
  const can = (treads) => lights.map((l) => near(adv.reach(treads), l));
  assert.deepEqual(can({}), [false, false, true], 'à pied : seulement la salle noire');
  assert.deepEqual(can({ fox: true }), [false, false, true]);
  assert.equal(can({ stone: true })[1], true);
  const windy = adv.reach({ stone: true });
  assert.ok(((windy.get('26,15') - windy.get('18,15')) * 16) / adv.hero.speed < STONE * 0.6, 'la potion dure assez');
  const n = (ch) => keep.rows.join('').split(ch).length - 1;
  assert.ok(n('a') >= 4 && n('c') >= 2 && n('d') >= 3 && n('e') >= 2);
  assert.equal(keep.objects.C.recipes.length, 2);
});

test('Tour : une chute ne blesse pas ; les terrasses n’ont aucun trou dehors', () => {
  const adv = inTower([9, 42]);
  const { hero, state } = adv;
  hero._checkPit(0.05);
  const hp = state.hp;
  adv.at(10, 39);
  assert.equal(hero._checkPit(0.05), true);
  assert.equal(state.hp, hp);
  assert.deepEqual([Math.floor(hero.cx / 16), Math.floor(hero.cy / 16)], [9, 42]);
  assert.match(keep.caught, /Azurine/);
  const top = place('sylve_cime', [7, 8]);
  assert.equal(top.world.isBlocked(0, 5 * 16, 10, 10, top.hero), true, 'le parapet');
  assert.ok(!MAPS.sylve_cime.rows.some((r, y) => [...r].some((c, x) => top.world.tilemap.propAt(x, y, 'pit'))), 'aucun trou pendant le combat');
});

test('Mot de passe : à chaque âge, un seul ordre va avec les trois corbeaux', () => {
  const orders = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((o) => [x, ...o])));
  const RULES = {
    6: [['soleil', 'lune', 'étoile'], (p) => p('soleil') === 0, (p) => p('étoile') === 2, (p) => p('lune') === 1],
    8: [['soleil', 'lune', 'étoile'], (p) => p('lune') < p('étoile'), (p) => p('soleil') > 0, (p) => p('étoile') !== 1],
    10: [['soleil', 'lune', 'étoile', 'comète'], (p) => p('soleil') === p('comète') + 1, (p) => p('étoile') < p('comète'), (p) => p('lune') === 3],
  };
  for (const [age, [signs, ...rules]] of Object.entries(RULES)) {
    const good = orders(signs).filter((o) => rules.every((r) => r((s) => o.indexOf(s))));
    assert.equal(good.length, 1, `${age} ans`);
    for (let i = 0; i < 3; i++) assert.ok(orders(signs).filter((o) => rules.every((r, k) => k === i || r((s) => o.indexOf(s)))).length > 1 || +age === 6, `${age} ans : l’indice ${i + 1} est utile`);
    const label = good[0].join(', ').replace(/^./, (c) => c.toUpperCase());
    const text = JSON.stringify(keep.objects.D.dialogue);
    assert.ok(text.includes(`"label":"${label}","do":[{"say":["C’est... c’est juste`), `${age} ans : ${label}`);
  }
});

test('Malombre : un sort par partie du combat, puis il est sans défense', () => {
  const adv = place('sylve_cime', [7, 8]);
  adv.ctx.input = null;
  Object.assign(adv.world.camera, { view: { x: 0, y: 0, w: 256, h: 176 }, mode: 'follow' });
  adv.noQuestions = true;
  adv.format = (s) => s;
  const boss = adv.world.add(new Boss({ x: 112, y: 64, uid: 'm', ...MAPS.sylve_cime.objects.M, intro: null }));
  boss.update(0.05);
  const used = [];
  for (let turn = 0; turn < 30 && !boss.dead && !adv.state.flag('malombre_defeated'); turn++) {
    const spell = boss.meltWith;
    if (used.at(-1) !== spell) used.push(spell);
    const hp = boss.hp;
    boss.onSwordHit(adv.hero);
    assert.equal(boss.hp, hp, 'l’épée ne passe pas les ombres');
    for (const s of ['grow', 'lift', 'echo']) if (s !== spell) assert.equal(boss.onSpell(s, adv.hero), false, `${s} pendant ${spell}`);
    assert.equal(boss.onSpell(spell, adv.hero), true, spell);
    for (let i = 0; i < 40 && !boss.shield && boss.hp > 0 && boss.meltWith === spell; i++) (boss.update(0.1), (boss.invuln = 0), boss.onSwordHit(adv.hero));
  }
  assert.deepEqual(used, ['grow', 'lift', 'echo']);
  assert.ok(boss.hp <= 0);
});

test('Fin de Sylvelune : Malombre rend la lumière, le bâton choisit le bon sort, et il habite au village', () => {
  const adv = place('sylve_cime', [7, 8]);
  const { state, quests } = adv;
  quests.start('tour');
  for (const f of ['sy_tower', 'sy_tw_lamp', 'sy_tw_plate_1', 'sy_tw_plate_2', 'sy_tw_fox', 'sy_password', 'malombre_defeated']) (state.setFlag(f), quests.update?.());
  assert.equal(state.quests.tour.step, 6);
  adv.ctx.ask = (q, { choices }) => choices[0].onSelect();
  const freed = MAPS.sylve_cime.objects.F;
  assert.equal(check(freed.showWhen, state), true);
  runActions(freed.dialogue[0].do, adv.ctx);
  quests.update?.();
  assert.ok(state.flag('sy_freed') && state.count('star_staff') === 1);
  assert.equal(state.quests.tour.step, 7);
  // le bâton : Croissance devant une graine, Lévitation devant un rocher
  const t = inTower([7, 42]);
  t.at(7, 42, 'up');
  ITEMS.star_staff.tool(t, t.hero);
  t.run(4);
  assert.equal(t.state.flag('fill:sylve_malombre:7,38'), true, 'la liane pousse');
  t.at(7, 26, 'left');
  t.hero.toolCooldown = 0;
  ITEMS.star_staff.tool(t, t.hero);
  t.run(3);
  assert.equal(t.state.flag('sy_tw_plate_1'), true, 'le rocher s’envole');
  // au village, seulement après la fête
  const { j, k } = def.objects;
  for (const o of [j, k]) {
    assert.equal(check(o.showWhen, state), false);
    state.setFlag('sy_feast');
    assert.equal(check(o.showWhen, state), true);
    state.setFlag('sy_feast', false);
  }
});

test('L’écaille d’Azurine : elle vient dehors à Sylvelune, nulle part ailleurs ; ses vols se posent sur du sol', () => {
  const { use, keep: stays } = ITEMS.dragon_scale;
  assert.ok(stays, 'elle ne s’use pas');
  const blow = (mapId) => { const adv = place(mapId, mapId === 'sylve' ? [32, 12] : TERRACE); adv.mapDef = MAPS[mapId]; let asked = null; const { actionContext } = adv; adv.actionContext = (o) => ({ ...actionContext(o), ask: (q, { choices }) => (asked = choices) }); return [use(adv, null), asked]; };
  assert.match(blow('sylve_tour')[0], /dehors/);
  assert.match(use({ mapDef: MAPS.givre }), /Sylvelune/);
  const [done, choices] = blow('sylve');
  assert.equal(done, false);
  assert.equal(choices.length, 3);
  const trips = (o) => [...JSON.stringify(o).matchAll(/"travel":\{"to":"(\w+)","at":\[(\d+),(\d+)\]/g)].map(([, to, x, y]) => [to, +x, +y]);
  const flights = [...trips(AZURINE_TOUR), ...trips(keep.objects.Z), ...trips(MAPS.sylve_cime.objects.Z)];
  assert.ok(flights.length >= 7);
  for (const [to, x, y] of flights) assert.ok('.=_'.includes(MAPS[to].rows[y][x]), `${to} ${x},${y} : ${MAPS[to].rows[y][x]}`);
});

test('Forêt musicale : ses modules reçoivent ce qu’il faut (l’âge de l’enfant), la musique baisse quand il joue, et ses bruitages existent', async () => {
  let opts = null, record = null;
  const state = new GameState();
  state.profile = { age: 7 };
  state.quiz.level = { maths: 2 };
  state.setCounter('foret_lights', 30);
  state.setCounter('foret_stars', 2);
  const scene = new ForetScene({ state, load: async () => [{ openScreen: (o) => ((record = o), { root: {}, host: { remove() {} } }) }, { playForest: (r, o) => ((opts = o), { musicLevel: 0.12, close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.update();
  assert.equal(scene.musicLevel, 1);
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 7);
  assert.deepEqual(record, { best: 30, stars: 2 });
  scene.update();
  assert.equal(scene.musicLevel, 0.12);
  const code = readFileSync(new URL('../game/foret/foret.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(forest_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 10);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Forêt musicale : à chaque âge, les airs se jouent avec les cinq notes, sans deux notes au même moment, et l’escalier se monte', async () => {
  const { DANCE, NOTES, RHYTHM, SHAPES, SONGBOOK, flowers, lullabies, writing } = await import('../game/foret/notes.js');
  const { LEDGE, STEPS } = await import('../game/foret/decor.js');
  const { starsFor } = await import('../game/foret/foret.js');
  assert.equal(NOTES.length, 5);
  for (const k of ['name', 'color', 'shape', 'freq']) assert.equal(new Set(NOTES.map((n) => n[k])).size, 5, k);
  for (const n of NOTES) assert.ok(SHAPES[n.shape]);
  const known = (l) => l.every((k) => NOTES[k]);
  for (const l of [...flowers(), ...SONGBOOK.map((s) => s.notes), ...DANCE.map((r) => r.map(([k]) => k))]) assert.ok(l.length && known(l));
  for (let age = 6; age <= 10; age++) {
    assert.ok(RHYTHM[age].bpm);
    assert.equal(lullabies(age).length, 3);
    for (const [i, l] of lullabies(age).entries()) { assert.ok(known(l)); assert.ok(['formes', 'couleurs', 'noires'].includes(writing(age, i))); }
    // la fenêtre pour jouer une note ne déborde pas sur la suivante (à 6 et 7 ans, la chanson attend l'enfant)
    if (!RHYTHM[age].wait) for (const r of DANCE) for (let i = 1; i < r.length; i++) assert.ok(((r[i][1] - r[i - 1][1]) * 60) / RHYTHM[age].bpm > RHYTHM[age].win, `${age} ans, note ${i}`);
  }
  for (const [i, s] of [...STEPS.slice(1), LEDGE].entries()) assert.ok((s.high ?? s.y) - STEPS[i].high <= 1.95, `marche ${i + 1}`);
  assert.deepEqual([starsFor(0, 1), starsFor(4, 0.55), starsFor(4, 0.2), starsFor(20, 0.5), starsFor(20, 0.2)], [3, 3, 2, 2, 1]);
});

test('Livre magique : ses modules reçoivent ce qu’il faut (l’âge en français), et ses bruitages existent', async () => {
  let opts = null, record = null;
  const state = new GameState();
  state.quiz.level = { francais: 2, maths: -2 };
  state.setCounter('livre_lights', 3);
  state.setCounter('livre_stars', 2);
  const scene = new LivreScene({ state, load: async () => [{ openScreen: (o) => ((record = o), { root: {}, host: { remove() {} } }) }, { openBook: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 10);
  assert.deepEqual(record, { best: 3, stars: 2 });
  const code = readFileSync(new URL('../game/livre/livre.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(book_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 15);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Livre magique : chaque mot a son dessin et ses lettres, et trois étoiles demandent quatre mots secrets', async () => {
  // les matières de papier se dessinent sur une toile : ici, une fausse
  const paint = new Proxy({}, { get: (o, k) => (k === 'getImageData' || k === 'createImageData' ? (_x, _y, w = _x, h = _y) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k in o ? o[k] : () => paint) });
  globalThis.document ??= { createElement: () => ({ getContext: () => paint, style: {} }) };
  const { DRAWINGS, FREE, lookup, plain } = await import('../game/livre/objets.js');
  const { default: letters } = await import('../game/livre/lettres.js');
  const { WORDS, LAST, SECRETS } = await import('../game/livre/pages.js');
  const { starsFor } = await import('../game/livre/livre.js');
  const story = [...WORDS.filter((w) => w?.mot), LAST];
  assert.deepEqual(story.map((w) => w.mot), ['PONT', 'ÉCHELLE', 'LUNE', 'GOMME', 'AMI']);
  assert.deepEqual(story.flatMap((w) => (w.secrets ?? []).map(([m]) => m)).sort(), [...SECRETS].sort());
  for (const w of [...story.map((s) => s.mot), ...SECRETS, ...FREE]) {
    assert.ok(DRAWINGS[w]().length > 0, `dessin de ${w}`);
    for (const c of w) assert.ok(c === ' ' || letters[c], `lettre ${c} de ${w}`);
  }
  for (const w of FREE) assert.equal(lookup(plain(w)), w, `${w} sans accent`);
  assert.deepEqual([starsFor(0, 5), starsFor(0, 1), starsFor(2, 5), starsFor(4, 9), starsFor(5, 0)], [1, 2, 2, 3, 3]);
});

test('Grand vol : Azurine le propose après la tour ; il se refait, et ne paie que les nouvelles étoiles', () => {
  const adv = place('sylve', [32, 12]);
  adv.mapDef = MAPS.sylve;
  const { state } = adv;
  const { actionContext } = adv;
  let asked = null;
  const scenes = [];
  adv.actionContext = (o) => ({ ...actionContext(o), state, quests: adv.quests, toast() {}, game: { ...adv.game, scenes: { push: (s) => scenes.push(s) } }, ask: (q, { choices }) => (asked = choices) });
  ITEMS.dragon_scale.use(adv, null);
  assert.equal(asked.some((c) => /grand vol/.test(c.label)), false, 'pas avant la tour');
  state.quests.tour = { status: 'done', step: 8 };
  ITEMS.dragon_scale.use(adv, null);
  asked.find((c) => /grand vol/.test(c.label)).onSelect();
  assert.ok(scenes[0] instanceof VolScene);
  assert.equal(state.quests.vol.status, 'active');
  assert.equal(keepFlight(state, { lights: 100, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.vol.status, 'done');
  assert.equal(keepFlight(state, { lights: 60, stars: 1 }), 0);
  assert.equal(keepFlight(state, { lights: 200, stars: 3 }), 10);
  assert.deepEqual([state.counter('vol_lights'), state.counter('vol_stars')], [200, 3]);
});

test('Grand vol : sans 3D, on revient au jeu avec un mot d’explication ; fermé, il ne laisse rien ouvert', async () => {
  const run = async (load) => {
    const log = [];
    const scene = new VolScene({ state: new GameState(), toast: (t) => log.push(t), onDone: () => log.push('retour'), load });
    const manager = { stack: [scene], get top() { return this.stack.at(-1); }, pop() { this.stack.pop().exit(); } };
    Object.assign(scene, { game: { audio: {} }, manager });
    const { warn } = console;
    console.warn = () => {};
    try { scene.enter(); await new Promise((ok) => setTimeout(ok, 5)); } finally { console.warn = warn; }
    return { log, scene, manager };
  };
  const bad = await run(() => Promise.reject(new Error('webgl')));
  assert.match(bad.log[0], /3D/);
  assert.equal(bad.log[1], 'retour');
  assert.equal(bad.manager.stack.length, 0);
  let removed = 0, closed = 0, opts = null;
  const good = await run(async () => [{ openScreen: () => ({ root: {}, host: { remove: () => removed++ } }) }, { fly: (r, o) => ((opts = o), { close: () => closed++ }) }]);
  assert.equal(opts.age, 8);
  opts.onFinish({ lights: 90, stars: 1 });
  opts.leave();
  assert.deepEqual([removed, closed, good.manager.stack.length], [1, 1, 0]);
  assert.match(good.log[0], /10 euros/);
});

test('Minuscule : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null;
  const scene = new MinusculeScene({ state: new GameState(), load: async () => [{ openScreen: () => ({ root: {}, host: { remove() {} } }) }, { shrink: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 8);
  assert.match(opts.portrait, /apprentie\.webp$/);
  const code = readFileSync(new URL('../game/minuscule/minuscule.js', import.meta.url), 'utf8');
  for (const [, name] of code.matchAll(/'((?:mini|fly)_\w+)'/g)) assert.ok(SFX[name], name);
});

test('Arbres géants : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null;
  const scene = new ArbresScene({ state: new GameState(), load: async () => [{ openScreen: () => ({ root: {}, host: { remove() {} } }) }, { climbTrees: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 8);
  assert.match(opts.portrait, /elfette\.webp$/);
  const code = readFileSync(new URL('../game/arbres/arbres.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(tree_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 10);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Cité sous le lac : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null;
  const scene = new CiteScene({ state: new GameState(), load: async () => [{ openScreen: () => ({ root: {}, host: { remove() {} } }) }, { visitCity: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 8);
  assert.match(opts.portrait, /licornevive\.webp$/);
  const code = readFileSync(new URL('../game/cite/cite.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(city_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 10);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Cité sous le lac : à la porte, une seule bonne réponse, jamais deux fois à la même hauteur', async () => {
  const { quizFor } = await import('../game/cite/cite.js');
  for (let age = 6; age <= 10; age++) for (let n = 0; n < 60; n++) {
    const [a, b] = quizFor(age);
    assert.ok(a.k > 0, 'il faut faire monter l’eau');
    assert.notEqual(a.k, b.k);
    for (const q of [a, b]) { assert.equal(q.at[q.k], q.answer); assert.equal(new Set(q.at).size, 3, q.text); }
  }
});

test('Maison à l’envers : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null, record = null;
  const state = new GameState();
  state.quiz.level = { francais: 2, maths: -2 };
  state.setCounter('maison_lights', 7);
  state.setCounter('maison_stars', 2);
  const scene = new MaisonScene({ state, load: async () => [{ openScreen: (o) => ((record = o), { root: {}, host: { remove() {} } }) }, { openHouse: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, state.effectiveAge('maths'));
  assert.deepEqual(record, { best: 7, stars: 2 });
  const code = readFileSync(new URL('../game/maison/maison.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(house_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 15);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Maison à l’envers : la bille arrive toujours, les heures suivent l’âge, douze chaussettes', async () => {
  const paint = new Proxy({}, { get: (o, k) => (k === 'getImageData' || k === 'createImageData' ? (_x, _y, w = _x, h = _y) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k in o ? o[k] : () => paint) });
  globalThis.document ??= { createElement: () => ({ getContext: () => paint, style: {} }) };
  const { LABY, ROOMS, SOCKS, HEURES, hoursFor } = await import('../game/maison/pieces.js');
  const { solve } = await import('../game/maison/bille.js');
  const { starsFor } = await import('../game/maison/maison.js');
  const { best, dead } = solve(new Set(LABY.murs), LABY.but, LABY.depart);
  assert.deepEqual({ best, dead }, { best: 5, dead: 0 }, 'cinq leviers au plus court, aucune impasse');
  assert.equal(SOCKS.length, 12);
  assert.equal(ROOMS.reduce((n, r) => n + r.socks.length, 0), 12);
  for (const age of [6, 7, 8, 9, 10]) for (const list of HEURES[age]) for (const [h, m, text] of list) {
    assert.ok(h >= 1 && h <= 12 && m % 5 === 0 && m < 60, text);
    if (age === 6) assert.equal(m, 0, 'des heures pile à 6 ans');
    const now = /Il est (\d+) h (\d+)\..* dans (\d+) min/.exec(text), said = /^(\d+) h (\d+)$/.exec(text);
    if (now) { const t = +now[1] * 60 + +now[2] + +now[3]; assert.deepEqual([Math.floor(t / 60) % 12, t % 60], [h % 12, m], text); }
    if (said) assert.deepEqual([said[1] % 12, +said[2]], [h % 12, m], text);
  }
  assert.equal(hoursFor(14).length, 2, 'un âge hors du tableau marche aussi');
  assert.deepEqual([0, 5, 6, 10, 11, 12].map(starsFor), [1, 1, 2, 2, 3, 3]);
});

test('Géant endormi : ses modules reçoivent ce qu’il faut (âge, record), et ses bruitages existent', async () => {
  let opts = null, record = null;
  const state = new GameState();
  state.quiz.level = { maths: -2 };
  state.setCounter('geant_lights', 90);
  state.setCounter('geant_stars', 2);
  const scene = new GeantScene({ state, load: async () => [{ openScreen: (o) => ((record = o), { root: {}, host: { remove() {} } }) }, { climbGiant: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, state.effectiveAge('maths'));
  assert.equal(opts.best, 90);
  assert.deepEqual(record, { best: 90, stars: 2 });
  const code = readFileSync(new URL('../game/geant/geant.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(giant_\w+)'/g)].map((m) => m[1]);
  assert.ok(new Set(names).size >= 15);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Géant endormi : la peau dessinée est bien celle sur laquelle on marche (sinon : node tools/build-geant.mjs)', async () => {
  const { dist } = await import('../game/geant/corps.js');
  const { carve } = await import('../game/geant/peau.js');
  const { default: sculpture } = await import('../game/geant/sculpture.js');
  const { n, pos, index } = carve(sculpture);
  assert.ok(n > 50000 && index.length > n * 5);
  for (let i = 0; i < n; i += 11) assert.ok(Math.abs(dist(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], false)) < 0.3, `point ${i}`);
  assert.ok(index.every((i) => i < n));
});

test('Grand vol : tout est à portée d’Azurine, et chaque calcul a une seule bonne réponse', () => {
  const { RINGS, LIGHTS, CLOUDS, SUMS, REACH, STORM, NOTES, TOTAL, starsFor } = parcours;
  for (const o of [...RINGS, ...LIGHTS, ...CLOUDS]) assert.ok(Math.abs(o.u) <= REACH.u && o.v >= REACH.low && o.v <= REACH.high, JSON.stringify(o));
  for (const c of CLOUDS) assert.ok(c.s > STORM[0] && c.s < STORM[1], 'les nuages noirs sont dans l’orage, où l’on peut souffler');
  for (const s of SUMS) assert.ok(!RINGS.some((r) => r.s > s - 60 && r.s < s + 5 && r.s > s - 30), `la voie est libre devant le calcul ${s}`);
  for (let i = 1; i < NOTES.length; i++) assert.ok(NOTES[i][0] > NOTES[i - 1][0]);
  assert.deepEqual([0, TOTAL / 2, TOTAL].map(starsFor), [1, 2, 3]);
  for (let age = 6; age <= 10; age++) for (let k = 0; k < 60; k++) for (const q of questionsFor(age, SUMS.length)) {
    assert.equal(new Set(q.choices).size, 3, q.text);
    assert.equal(q.choices.filter((c) => c === q.answer).length, 1);
    assert.ok(q.choices.every((c) => c > 0));
    const [a, op, b] = q.text.split(' ');
    assert.equal({ '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b }[op], q.answer, q.text);
  }
});

test('Dauphin : Perline attend dans la mer, au bord de sa plage ; on devient sirène ou triton ; son trident, au bout du ponton, fait monter sur son dos', () => {
  const beach = MAPS.sylve_plage, legend = { ...LEGEND, ...beach.legend };
  for (const [ch, o] of Object.entries(beach.objects)) legend[ch] = { tile: o.tile ?? 'sand', marker: o.type, props: o };
  const { tilemap, markers } = Tilemap.fromAscii({ rows: beach.rows, legend, tileset });
  applyDecor(beach, DECOR_KINDS, tilemap, markers);
  const perline = markers.find((m) => m.props.sprite === 'perline' && !m.props.object), trident = markers.find((m) => m.props.object === 'ride_trident'), state = new GameState();
  assert.ok(!land().markers.some((m) => m.props.sprite === 'perline'), 'elle n’est plus au lac de lune');
  assert.equal(tilemap.nameAt(perline.tx, perline.ty), 'sea', 'elle est dans l’eau');
  assert.equal(tilemap.nameAt(trident.tx, trident.ty), 'pier', 'il est sur le ponton');
  assert.ok(Math.hypot(trident.tx - perline.tx, trident.ty - perline.ty) > 4, 'deux entrées bien séparées');
  const shore = walk(tilemap, [14, 14]);
  for (const m of markers) assert.ok(beside(shore, m), `${m.name} en ${m.tx},${m.ty}`);
  const adv = village(state), scenes = [];
  let asked = null;
  Object.assign(adv.ctx, { ask: (q, { choices }) => (asked = choices), game: { ...adv.game, scenes: { push: (s) => scenes.push(s) } } });
  const talk = (who = perline) => runActions(who.props.dialogue.find((r) => !r.when || check(r.when, state)).do, adv.ctx);
  talk(trident);
  assert.equal(state.quests.tresor_perline.status, 'active', 'sans attendre Plouf');
  asked[1].onSelect();
  delete state.quests.tresor_perline;
  talk();
  assert.equal(state.quests.dauphin.status, 'active', 'même si on répond « Pas maintenant »');
  assert.equal(asked.length, 2, 'd’abord, retrouver Plouf');
  asked[1].onSelect();
  assert.equal(scenes.length, 0);
  talk();
  asked[0].onSelect();
  assert.ok(scenes[0] instanceof DauphinScene);
  assert.equal(scenes[0].ride, false);
  assert.equal(keepSea(state, { lights: 80, stars: 2 }), 20);
  adv.quests.evaluate();
  assert.equal(state.quests.dauphin.status, 'done');
  talk();
  assert.equal(asked.length, 2, 'Perline ne propose que la plongée');
  asked[0].onSelect();
  talk(trident);
  assert.equal(state.quests.tresor_perline.status, 'active');
  asked[0].onSelect();
  assert.deepEqual(scenes.map((s) => s.ride), [false, false, true]);
  assert.equal(keepSea(state, { lights: 50, stars: 1 }, true), 10);
  adv.quests.evaluate();
  assert.equal(state.quests.tresor_perline.status, 'done');
  assert.equal(keepSea(state, { lights: 60, stars: 1 }), 0);
  assert.deepEqual(['dolphin_lights', 'dolphin_stars', 'ride_lights', 'ride_stars'].map((n) => state.counter(n)), [80, 2, 50, 1], 'un record par niveau');
});

test('Dauphin : les trois bulles de chaque calcul sont dans l’eau libre, jamais dans la roche', () => {
  for (const o of [GATE, EXIT]) {
    const l = bubblesAt(o);
    l.forEach(([x, y, z], i) => {
      for (const d of [-1.2, 0, 1.2]) assert.ok(room(x + d, z) > 3, `bulle ${i} de la grille ${o.z}`);
      assert.ok(y - 1.7 > floorAt(x, z) && y + 1.7 < ceilAt(x, z), `hauteur de la bulle ${i}, grille ${o.z}`);
      if (i) assert.ok(x - l[i - 1][0] > 4);
    });
  }
});

test('Dauphin : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null;
  const scene = new DauphinScene({ state: new GameState(), load: async () => [{ openScreen: () => ({ root: {}, host: { remove() {} } }) }, { dive: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, 8);
  const code = ['dauphin', 'trident', 'sirene'].map((n) => readFileSync(new URL(`../game/dauphin/${n}.js`, import.meta.url), 'utf8')).join('\n');
  const names = [...code.matchAll(/'((?:lac|fly)_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 6);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Théâtre des ombres : ses modules reçoivent ce qu’il faut, et ses bruitages existent', async () => {
  let opts = null, record = null;
  const state = new GameState();
  state.quiz.level = { francais: 2, maths: -2 };
  state.setCounter('ombres_lights', 9);
  state.setCounter('ombres_stars', 2);
  const scene = new OmbresScene({ state, load: async () => [{ openScreen: (o) => ((record = o), { root: {}, host: { remove() {} } }) }, { openTheatre: (r, o) => ((opts = o), { close() {} }) }] });
  Object.assign(scene, { game: { audio: {} }, manager: { stack: [scene] } });
  scene.enter();
  await new Promise((ok) => setTimeout(ok, 5));
  assert.equal(opts.age, state.effectiveAge('maths'));
  assert.deepEqual(record, { best: 9, stars: 2 });
  const code = readFileSync(new URL('../game/ombres/theatre.js', import.meta.url), 'utf8');
  const names = [...code.matchAll(/'(shade_\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 9);
  for (const name of names) assert.ok(SFX[name], name);
});

test('Théâtre des ombres : l’ombre grandit quand la lanterne approche, et chaque salle demande de la déplacer', () => {
  const { ROOMS, cast, shadows, ledges, wolfBig, heartGap, allStars, starsFor } = ombres;
  const width = (z) => { const s = shadows(ROOMS[1], { x: 32, z })[0]; return s.x1 - s.x0; };
  assert.ok(width(5.8) > 1.8 * width(10.6));
  assert.deepEqual(cast(3, 1, 0, { x: 9, z: 7 }), [3, 1], 'contre le mur, l’ombre est à la taille de l’objet');
  const best = (r, L) => ledges(shadows(r, { x: L[0], z: L[1] }, 1)).reduce((n, l) => Math.max(n, l.x1 - l.x0), 0);
  assert.ok(best(ROOMS[1], ROOMS[1].key({})) > 4.5, 'le pont remplit le trou');
  assert.ok(best(ROOMS[1], ROOMS[1].lamp.at) < 3, 'pas au départ');
  assert.ok(wolfBig({ x: 86, z: ROOMS[3].lamp.at[1] }) && !wolfBig({ x: 86, z: ROOMS[3].key({})[1] }));
  assert.ok(heartGap({ x: ROOMS[5].heart.L[0], z: ROOMS[5].heart.L[1] }) < 0.01, 'le cœur est entier');
  assert.ok(heartGap({ x: ROOMS[5].lamp.at[0], z: ROOMS[5].lamp.at[1] }) > 2);
  for (const r of ROOMS) for (const S of [{ x: r.x0 + 1 }, { x: r.x0 + 9, friend: true }]) { const [x, z] = r.key(S); assert.ok(x >= r.lamp.x[0] && x <= r.lamp.x[1] && z >= r.lamp.z[0] && z <= r.lamp.z[1], `${r.name} : la bonne place est accessible`); }
  assert.equal(allStars().length, 17);
  assert.deepEqual([0, 6, 7, 12, 13, 17].map(starsFor), [1, 1, 2, 2, 3, 3]);
});

// Trésors cachés, monstre doré, coup tournoyant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tilemap, buildTileset } from '../engine/index.js';
import { AdventureScene, Chest, Enemy, GameState, Golden, Hero, Hideout, spotNear } from '../gameplay/index.js';
import { placeHidden } from '../gameplay/objects/Hideout.js';
import { applyDecor } from '../gameplay/decor.js';
import { DECOR_KINDS } from '../game/art/decor.js';
import { GOLDEN, HIDDEN, hiddenCount } from '../game/data/treasures.js';
import { ITEMS, LEGEND, MAPS } from '../game/data/index.js';
import { WORLD_NODES, worldOf } from '../game/data/worldmap.js';
import { ROLES, THEME } from '../game/themes.js';

const tileset = buildTileset(THEME, ROLES);

test('Trésors : trois par monde, avec un nom, un dessin, un modèle et un indice', async () => {
  const { objectOf } = await import('../game/vue3d/objects.js');
  assert.equal(HIDDEN.length, 27);
  assert.equal(new Set(HIDDEN.map((t) => t.item)).size, 27);
  assert.equal(new Set(HIDDEN.map((t) => t.name)).size, 27);
  for (const id of [...WORLD_NODES.map((n) => n.id), 'sylve']) assert.equal(HIDDEN.filter((t) => t.world === id).length, 3, id);
  const frames = new Set(THEME.sprites.objects.frames);
  for (const t of HIDDEN) {
    assert.ok(ITEMS[t.item] && frames.has(t.item) && objectOf(t.item) && t.clue, t.item);
    assert.equal(MAPS[t.map].region ?? 'prebois', t.world, t.item);
    if (!t.wall) assert.ok(frames.has(`hide_${t.cover}${t.look && `_${t.look}`}`), t.item);
  }
});

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Cases où l'on peut aller à pied depuis l'entrée (portes, blocs et grilles comptés comme ouverts), comme dans buildTilemap. */
function walk(id, closed = []) {
  const def = MAPS[id];
  const legend = { ...LEGEND, ...def.legend };
  for (const [ch, o] of Object.entries(def.objects ?? {})) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };
  const { tilemap: tm, markers } = Tilemap.fromAscii({ rows: def.rows, legend, tileset });
  const mine = HIDDEN.filter((t) => t.map === id);
  const light = def.lightDoor ? [def.lightDoor.tile] : [];
  applyDecor(def, DECOR_KINDS, tm, [...markers, ...[...light, ...mine.map((t) => t.at)].map(([tx, ty]) => ({ tx, ty }))]);
  for (const t of mine) if (t.wall) tm.set('ground', ...t.wall, tm.propAt(...t.wall, 'bombable'));
  const key = (x, y) => `${x},${y}`;
  const shut = new Set([...closed.map(([x, y]) => key(x, y)), ...markers.filter((m) => ['npc', 'sign', 'chest'].includes(m.name)).map((m) => key(m.tx, m.ty))]);
  const start = markers.find((m) => m.name === 'start');
  const seen = new Set([key(start.tx, start.ty)]);
  const todo = [[start.tx, start.ty]];
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [a, b] of SIDES) {
      const [u, v] = [x + a, y + b];
      const k = key(u, v);
      const passes = !tm.isSolidTile(u, v) || ['bombable', 'cuttable', 'fillable'].some((p) => tm.propAt(u, v, p)) || tm.nameAt?.(u, v) === 'bridge_broken';
      if (!tm.inBounds(u, v) || seen.has(k) || shut.has(k) || !passes) continue;
      seen.add(k);
      todo.push([u, v]);
    }
  }
  return { tm, markers, seen, mine };
}

test('Trésors : chaque cachette est sur une case libre, on l’atteint à pied, et elle ne ferme aucun passage', () => {
  for (const id of new Set(HIDDEN.map((t) => t.map))) {
    const open = walk(id);
    const solid = open.mine.filter((t) => t.cover !== 'mound'); // on marche sur la terre remuée
    const closed = walk(id, solid.map((t) => t.at));
    for (const t of open.mine) {
      const [x, y] = t.at;
      assert.ok(!open.tm.isSolidTile(x, y), `${t.item} : case occupée`);
      assert.ok(!open.markers.some((m) => m.tx === x && m.ty === y), `${t.item} : sur un objet`);
      assert.ok(SIDES.some(([a, b]) => closed.seen.has(`${x + a},${y + b}`)), `${t.item} : hors d’atteinte`);
    }
    assert.equal(closed.seen.size, open.seen.size - solid.length, `${id} : une cachette ferme un passage`);
  }
});

/** Une petite aventure, sans écran. */
function adventure({ mapId = 'overworld', hidden = HIDDEN } = {}) {
  const state = new GameState();
  const { tm } = walk(mapId);
  const said = [];
  const adv = {
    __proto__: AdventureScene.prototype, state, mapId, mapDef: MAPS[mapId], toasts: [], said, warping: false, power: () => false, game: { audio: { play() {} }, events: { emit() {} } },
    cfg: { items: ITEMS, maps: MAPS, hidden: { list: hidden, coins: 10, placeName: (w) => worldOf(w).name }, golden: { def: GOLDEN, life: 5, first: 10, every: [100, 100] } },
    actionContext: () => ({ state, collect: (i, n) => adv.collect(i, n, { force: true }), announce: (i, n, next) => (said.push(i), next()), say: (t, o) => (said.push(t), o?.onClose?.()) }),
  };
  Object.defineProperty(adv, 'bossHere', { value: null });
  const world = {
    adv, game: adv.game, tilemap: tm, entities: [], camera: { view: { x: 0, y: 0, w: 640, h: 384 } },
    add(e) { e.world = this; e.dead = false; this.entities.push(e); e.added?.(this); return e; },
    solidsOver: () => [],
    moveEntity: (e, dx, dy) => ((e.x += dx), (e.y += dy), { hitX: false, hitY: false }),
    query(r, f) { return this.entities.filter((e) => !e.dead && r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h && f(e)); },
  };
  adv.world = world;
  return adv;
}

test('Trésors : le bon outil ouvre la cachette, le coffre donne le trésor et 10 pièces ; le troisième ajoute un cœur', () => {
  const adv = adventure();
  placeHidden(adv, adv.world, 'overworld', 16);
  const mine = HIDDEN.filter((t) => t.map === 'overworld');
  const of = (C, t) => adv.world.entities.find((e) => e instanceof C && e.props.item === t.item && !e.dead);
  const hp = adv.state.maxHp;
  mine.forEach((t, k) => {
    const cover = of(Hideout, t);
    const chest = of(Chest, t);
    assert.equal(chest.present, false);
    if (t.cover !== 'leaves') {
      cover.onSwordHit();
      assert.ok(!cover.dead && adv.toasts.length, `${t.item} : l’épée ne suffit pas, et on le dit`);
    }
    ({ leaves: () => cover.onSwordHit(), rock: () => cover.onBomb(), mound: () => cover.onDig(), ice: () => cover.onProjectile({ kind: 'fire' }) })[t.cover]();
    assert.ok(cover.dead && chest.present, t.item);
    chest.talk();
    assert.equal(adv.state.count(t.item), 1);
    assert.equal(adv.state.count('coin'), 10 * (k + 1));
    assert.equal(adv.state.maxHp, hp + (k === 2 ? 2 : 0));
    assert.equal(chest.canTalk(), false);
  });
  assert.deepEqual(hiddenCount(adv.state, 'prebois'), { found: 3, of: 3 });
  assert.deepEqual(hiddenCount(adv.state), { found: 3, of: 27 });
  // une cachette ouverte le reste
  const again = adventure();
  again.state.load(adv.state.toJSON());
  placeHidden(again, again.world, 'overworld', 16);
  assert.equal(again.world.entities.filter((e) => e instanceof Hideout && !e.dead).length, 0);
  assert.equal(again.questItems().length + again.bagItems().length, 0, 'les trésors n’encombrent pas le sac');
});

test('Monstre doré : il attend son heure, ne revient pas tout de suite, et disparaît s’il s’échappe', () => {
  const adv = adventure();
  adv.hero = adv.world.add(new Hero(12 * 16, 9 * 16));
  const golden = new Golden(adv);
  const foe = () => adv.world.entities.find((e) => e.kind === 'goldblob' && !e.dead);
  golden.update(0.1);
  assert.ok(!foe());
  adv.state.playTime = 11;
  golden.update(0.1);
  assert.ok(foe());
  assert.ok(Math.hypot(foe().cx - adv.hero.cx, foe().cy - adv.hero.cy) > 24); // trois pas au moins, parfois en biais
  for (let k = 0; k < 60; k++) golden.update(0.1);
  assert.ok(!foe(), 'parti');
  new Golden(adv).update(0.1);
  assert.ok(!foe(), 'revenir sur la carte n’en refait pas venir');
  assert.equal(adv.state.counter('golden_at'), 111);
  adv.mapDef = MAPS.cave;
  adv.state.playTime = 500;
  golden.update(0.1);
  assert.ok(!foe(), 'dehors seulement');
});

test('Monstre doré : une case où il pourra fuir, ou rien', () => {
  const adv = adventure();
  adv.hero = adv.world.add(new Hero(12 * 16, 9 * 16));
  for (let k = 0; k < 20; k++) {
    const s = spotNear(adv, () => k / 20);
    assert.ok(!adv.world.tilemap.isSolidTile(s.x / 16, s.y / 16));
  }
  adv.world.camera.view = { x: 0, y: 0, w: 40, h: 40 };
  assert.equal(spotNear(adv), null);
});

test('Monstre doré : il s’enfuit, ne blesse pas, et lâche dix pièces', () => {
  const adv = adventure();
  const hero = (adv.hero = adv.world.add(new Hero(12 * 16, 9 * 16)));
  const e = adv.world.add(new Enemy({ x: hero.x + 20, y: hero.y - 6, ...GOLDEN }));
  const gap = () => Math.hypot(e.cx - hero.cx, e.cy - hero.cy);
  const before = gap();
  for (let k = 0; k < 30; k++) e.update(1 / 60);
  assert.ok(gap() > before + 8);
  [e.x, e.y] = [hero.x, hero.y];
  const { hp } = adv.state;
  e.update(1 / 60);
  assert.equal(adv.state.hp, hp);
  e.onSwordHit(hero);
  assert.ok(e.dead);
  assert.equal(adv.world.entities.filter((o) => o.props?.item === 'coin').length, 10);
});

test('Coup tournoyant : appui gardé, puis relâché ; un appui court frappe comme avant', () => {
  const adv = adventure();
  const hero = adv.world.add(new Hero(12 * 16, 9 * 16, 'right'));
  const pot = (dx, dy) => adv.world.add({ x: hero.cx + dx - 4, y: hero.cy + dy - 4, w: 8, h: 8, cx: hero.cx + dx, cy: hero.cy + dy, n: 0, dmg: 0, has: () => false, onSwordHit(h) { this.n++; this.dmg = h.swordDamage; } });
  const back = pot(-18, 0);
  const far = pot(-48, 0);
  let down = false;
  let edge = false;
  adv.game.input = { axis: () => ({ x: 0, y: 0 }), down: (a) => a === 'action' && down, pressed: (a) => a === 'action' && edge, consume: () => (edge = false) };
  const hold = (s) => { for (let k = 0; k < s * 60; k++) hero.update(1 / 60); };
  const press = (s) => { (down = edge = true), hold(s), (down = false), hold(0.6); };
  press(0.2);
  assert.equal(back.n, 0);
  assert.equal(hero.windup, null);
  press(1.2);
  assert.deepEqual([back.n, back.dmg, far.n], [1, 2, 0]);
  assert.equal(hero.attack, null);
  assert.ok(adv.state.flag('spun'));
  assert.equal(hero.swordDamage, 1);
});

// Un objet apparaît sur le héros (tambour déterré, coffre, personnage...) : il ne doit jamais rester coincé dedans.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Tilemap, World, buildTileset, rectsOverlap } from '../engine/index.js';
import { Drum, GameState, Hero, LampTree, standardFactory } from '../gameplay/index.js';
import { applyDecor } from '../gameplay/decor.js';
import { DECOR_KINDS } from '../game/art/decor.js';
import { LEGEND, MAPS } from '../game/data/index.js';
import { ROLES, THEME } from '../game/themes.js';

const tileset = buildTileset(THEME, ROLES);
const factory = standardFactory();
const DT = 1 / 60;
const WAYS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/** Une vraie carte du jeu, avec le vrai moteur de collisions, sans écran. */
function place(mapId, state = new GameState(), decor = true) {
  const def = MAPS[mapId];
  const legend = { ...LEGEND, ...def.legend };
  for (const [ch, o] of Object.entries(def.objects ?? {})) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };
  const { tilemap, markers } = Tilemap.fromAscii({ rows: def.rows, legend, tileset });
  if (decor) applyDecor(def, DECOR_KINDS, tilemap, markers);
  const keys = { x: 0, y: 0 };
  const input = { axis: () => keys, pressed: () => false, down: () => false, consume() {} };
  const game = { time: 0, input, audio: { play() {} }, events: { emit() {} } };
  const camera = { view: { x: 0, y: 0, w: 9999, h: 9999 }, shake() {}, update() {} };
  const world = new World({ game, tilemap, camera, viewport: {} });
  const adv = (world.adv = { world, game, state, mapId, mapDef: def, cfg: { maps: MAPS }, warps: [], toasts: [], toast: (t) => adv.toasts.push(t), power: () => false, tools: () => [], has: () => false });
  for (const m of markers) {
    if (['start', 'warp'].includes(m.name)) continue;
    world.add(factory.create({ type: m.name, x: m.x, y: m.y, tx: m.tx, ty: m.ty, uid: `${mapId}:${m.tx},${m.ty}`, props: m.props }, adv));
  }
  const hero = (adv.hero = world.add(new Hero(0, 0)));
  const go = (dir, s) => {
    Object.assign(keys, dir ? { x: WAYS[dir][0], y: WAYS[dir][1] } : { x: 0, y: 0 });
    for (let t = 0; t < s; t += DT) hero.update(DT);
    Object.assign(keys, { x: 0, y: 0 });
  };
  return { adv, world, hero, tilemap, go };
}

test('Désert : un tambour déterré sous le héros ne le retient pas', () => {
  const { world, hero, go } = place('soleil_dune');
  const drum = world.entities.find((e) => e instanceof Drum);
  const inside = () => rectsOverlap(hero, drum);
  const on = () => Object.assign(hero, { x: drum.cx - 5, y: drum.cy - 4 });
  on();
  drum.onDig();
  drum.update(DT);
  assert.ok(drum.solid && inside());
  for (const dir of Object.keys(WAYS)) {
    on();
    go(dir, 0.5);
    assert.ok(!inside(), `il sort vers : ${dir}`);
  }
  on();
  go(null, 0.5);
  assert.ok(!inside(), 'sans rien toucher, il glisse à côté');
  assert.ok(!world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero));
  // une fois sorti, le tambour est un obstacle comme un autre
  Object.assign(hero, { x: drum.cx - 5, y: drum.y - 20 });
  go('down', 1);
  assert.ok(!inside() && hero.y < drum.y, 'on ne traverse pas le tambour');
});

test('Tous les mondes : là où un objet peut apparaître sur le héros, il peut toujours en sortir', () => {
  let n = 0;
  for (const mapId of Object.keys(MAPS)) {
    const { world, hero } = place(mapId);
    /** Par où le héros, posé en `spot`, peut s'éloigner de `e`. */
    const exits = (e, spot) => Object.values(WAYS).filter(([dx, dy]) => {
      Object.assign(hero, spot);
      for (let k = 0; k < 30 && rectsOverlap(hero, e); k++) hero.move(dx * 1.2, dy * 1.2);
      return !rectsOverlap(hero, e);
    });
    for (const e of world.entities) {
      if (e === hero || e.has('enemy')) continue;
      const was = e.solid;
      for (let y = e.y - 6; y < e.y + e.h; y += 5) for (let x = e.x - 8; x < e.x + e.w; x += 6) {
        e.solid = false;
        if (world.isBlocked(x, y, hero.w, hero.h, hero)) continue;
        const before = exits(e, { x, y });
        e.solid = true;
        assert.deepEqual(exits(e, { x, y }), before, `${mapId} : coincé dans ${e.constructor.name} (${e.uid}) en ${x},${y}`);
        n += before.length > 0;
      }
      e.solid = was;
    }
  }
  assert.ok(n > 1000, `${n} positions essayées`);
});

test('Un arbre qui pousse contre un mur ne pousse pas le héros dans le mur', () => {
  const { world, hero } = place('sylve');
  const tree = world.entities.find((e) => e instanceof LampTree && e.props.seed);
  const tm = world.tilemap;
  const [tx, ty] = [Math.floor(tree.cx / 16), Math.floor(tree.cy / 16)];
  tm.set('ground', tx, ty, 'floor');
  tm.block(tx, ty + 1); // un mur juste au sud
  Object.assign(hero, { x: tree.cx - 5, y: tree.cy - 4 });
  tree.onSpell('grow');
  assert.ok(!rectsOverlap(hero, tree));
  assert.ok(!tm.rectHitsSolid(hero.x, hero.y, hero.w, hero.h));
});

test('Un monstre ne traverse pas le héros', () => {
  const { world, hero } = place('overworld');
  const foe = world.entities.find((e) => e.has('enemy'));
  Object.assign(hero, { x: foe.x + 2, y: foe.y + 2 });
  const { x } = foe;
  foe.move(2, 0);
  assert.equal(foe.x, x, 'le héros posé sur lui l’arrête toujours');
});

for (const mapId of ['aurore', 'sylve']) test(`${MAPS[mapId].name} : aucun décor ne bouche un pont ni un passage`, () => {
  const def = MAPS[mapId];
  const bare = place(mapId, new GameState(), false).tilemap;
  const { tilemap } = place(mapId);
  const open = (tm, x, y) => !tm.isSolidTile(x, y);
  const shut = [];
  for (let y = 1; y < tilemap.height - 1; y++) for (let x = 1; x < tilemap.width - 1; x++) for (const [a, b] of [[1, 0], [0, 1]]) {
    // passage d'une seule case de large : un obstacle de chaque côté, libre devant et derrière
    const narrow = open(tilemap, x, y) && !open(bare, x + b, y + a) && !open(bare, x - b, y - a) && open(bare, x + a, y + b) && open(bare, x - a, y - b);
    if (narrow && !(open(tilemap, x + a, y + b) && open(tilemap, x - a, y - b))) shut.push(`${x},${y}`);
  }
  assert.deepEqual(shut, [], def.name);
});

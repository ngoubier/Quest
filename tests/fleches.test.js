import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hero, Projectile, Brazier, IceWall, Hideout } from '../gameplay/index.js';
import { ITEMS } from '../game/data/index.js';

const DEFS = {
  '.': {}, '~': { solid: true, low: true }, '#': { solid: true }, k: { solid: true, bombable: true },
  p: { solid: true, cuttable: true, cutTo: 'house_floor' }, b: { solid: true, cuttable: true, cutTo: 'floor' },
};

/** Une rangée de cases ; le héros est dans la première et regarde à droite. */
function setup(row, objects = []) {
  const cells = [...row].map((c) => ({ c, def: DEFS[c] }));
  const at = (x, y) => (y === 0 ? cells[x] : null);
  const cut = [];
  const entities = [...objects];
  const flags = {};
  const adv = {
    onTileCut: (x) => cut.push(x), toast() {}, power: () => false,
    state: { difficulty: { combat: 0 }, flag: (f) => !!flags[f], setFlag: (f, v = true) => (flags[f] = v) },
  };
  const world = {
    adv, entities, game: { time: 0, audio: { play() {} } }, add: (e) => ((e.world = world), entities.push(e)),
    tilemap: {
      tileSize: 16, width: cells.length, height: 1,
      propAt: (x, y, p) => at(x, y)?.def[p], isSolidTile: (x, y) => !!at(x, y)?.def.solid,
      set: (_, x, y, tile) => (cells[x] = { c: tile, def: {} }),
    },
    query: (r, f) => entities.filter((e) => !e.dead && r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h && f(e)),
  };
  for (const e of objects) e.world = world;
  const hero = new Hero(3, 5, 'right');
  hero.world = world;
  const fire = (use) => {
    hero.toolCooldown = 0;
    use(hero);
    const p = entities.at(-1);
    for (let i = 0; i < 200 && !p.dead; i++) p.update(1 / 60);
    assert.ok(p.dead);
  };
  return { arrow: () => fire((h) => ITEMS.bow.tool(adv, h)), fire, cells, cut, flags, hero, world, tiles: () => cells.map((t) => t.c) };
}

test('Flèche : elle casse un pot ou un buisson de loin, même par-dessus l’eau, et s’y arrête', () => {
  const t = setup('..~~pb.');
  t.arrow();
  assert.deepEqual(t.tiles(), ['.', '.', '~', '~', 'house_floor', 'b', '.'], 'un seul objet par flèche');
  assert.deepEqual(t.cut, [4], 'même butin qu’à l’épée');
  t.arrow();
  assert.equal(t.tiles()[5], 'floor');
});

test('Flèche : ni les murs ni les murs fissurés ne cèdent, et rien derrière eux', () => {
  for (const wall of ['#', 'k']) {
    const t = setup(`..${wall}p.`);
    t.arrow();
    assert.deepEqual(t.tiles(), ['.', '.', wall, 'p', '.']);
  }
});

test('Flèche : le brasero, la glace, le rocher fissuré attendent toujours leur outil', () => {
  const at = { x: 48, y: 0, props: {} };
  const brazier = new Brazier({ ...at, uid: 'a' });
  const ice = new IceWall({ ...at, uid: 'b' });
  const rock = new Hideout({ ...at, props: { item: 'z', cover: 'rock' } });
  for (const o of [brazier, ice, rock]) {
    const t = setup('.......', [o]);
    t.arrow();
    assert.ok(!o.dead);
    assert.deepEqual(Object.values(t.flags).filter(Boolean), []);
  }
});

test('Seules les flèches du héros cassent : pas le feu, pas les pièges', () => {
  const t = setup('..p.');
  t.fire((h) => h.shoot('fire'));
  t.fire((h) => h.world.add(new Projectile({ x: 16, y: 8, dir: { x: 1, y: 0 }, kind: 'arrow', hostile: true, owner: h })));
  assert.equal(t.tiles()[2], 'p');
});

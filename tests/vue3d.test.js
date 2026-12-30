// Vue 3D (essai) : le choix 2D / 3D, sans carte graphique (view.js n'est pas chargé ici).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ViewSwitch } from '../game/vue3d/switch.js';
import { MAPS } from '../game/data/index.js';
import { SpriteSheet } from '../engine/index.js';

const memory = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v), o });
const scene = (mapId) => ({ mapId, toasts: [], toast(t) { this.toasts.push(t); } });
const later = () => new Promise((r) => setTimeout(r));
const fakeView = () => ({ on: false, drawn: 0, show(v) { this.on = v; }, draw() { this.drawn++; } });

test('Vue 3D : vue de départ ; le choix 2D est gardé sur l’appareil', async () => {
  const storage = memory();
  let loads = 0;
  const view = fakeView();
  const load = async () => (loads++, view);
  const s = new ViewSwitch({ storage, load });
  const adv = scene('overworld');
  assert.equal(s.draw({}, adv), false, 'pendant le chargement : 2D');
  await later();
  assert.equal(s.draw({}, adv), true);
  assert.ok(view.on && view.drawn === 1 && loads === 1);
  s.toggle();
  assert.equal(s.draw({}, adv), false);
  assert.equal(view.on, false, 'canvas 3D caché');
  assert.equal(new ViewSwitch({ storage, load }).on, false);
  assert.equal(new ViewSwitch({ storage, load, search: '?3d' }).on, true);
  assert.equal(new ViewSwitch({ storage: memory(), load, search: '?2d' }).on, false);
});

test('Vue 3D : appareil trop lent, retour en 2D une fois pour toutes ; jamais contre un choix', async () => {
  const run = async (ms, storage, before = () => {}) => {
    let t = 0;
    const s = new ViewSwitch({ storage, load: async () => fakeView(), now: () => (t += ms) });
    before(s);
    const adv = scene('overworld');
    s.draw({}, adv);
    await later();
    for (let i = 0; i < 900; i++) s.draw({}, adv);
    return { s, adv };
  };
  const storage = memory();
  const slow = await run(90, storage);
  assert.equal(slow.s.on, false);
  assert.equal(slow.adv.toasts.length, 1);
  assert.equal(new ViewSwitch({ storage, load: async () => fakeView() }).on, false);
  assert.equal((await run(17, memory())).s.on, true);
  assert.equal((await run(90, memory(), (s) => (s.toggle(), s.toggle()))).s.on, true, 'choisie dans les réglages : on la garde');
});

test('Vue 3D : dans tous les lieux du jeu', async () => {
  const view = fakeView();
  const s = new ViewSwitch({ storage: memory(), search: '?3d', load: async () => view });
  s.draw({}, scene('overworld'));
  await later();
  for (const id of Object.keys(MAPS)) assert.equal(s.draw({}, scene(id)), true, id);
});

test('Vue 3D : tous les habitants et monstres ont un modèle, qui se construit et s’anime', async () => {
  await import('../game/vue3d/models2.js');
  await import('../game/vue3d/objects.js');
  const { MODELS, buildModel } = await import('../game/vue3d/models.js');
  const { instance } = await import('../game/vue3d/kit.js');
  const { LEGEND } = await import('../game/data/index.js');
  const wanted = new Set();
  const visit = (o) => {
    if (!o || typeof o !== 'object') return;
    const sprite = o.props?.sprite ?? o.sprite;
    if (sprite && ['npc', 'enemy', 'boss'].includes(o.type)) wanted.add(sprite);
    Object.values(o).forEach(visit);
  };
  visit(MAPS);
  visit(LEGEND);
  assert.ok(wanted.size > 40, `${wanted.size} trouvés`);
  for (const name of wanted) assert.ok(MODELS[name], `modèle manquant : ${name}`);
  for (const [name, [, anim, opt]] of Object.entries(MODELS)) {
    const { j } = instance(buildModel(name), opt);
    assert.doesNotThrow(() => anim(j, { t: 1, walk: 1, move: 1, attack: 0.5, arms: 0 }), name);
  }
});

test('Vue 3D : chaque objet du jeu et chaque meuble a son vrai modèle (plus d’image épaissie)', async () => {
  const { objectOf, OBJECT_NAMES } = await import('../game/vue3d/objects.js');
  const { MODELS, buildModel } = await import('../game/vue3d/models.js');
  const { TALL } = await import('../game/vue3d/sylve.js');
  await import('../game/vue3d/models2.js');
  const { FURNITURE, WIDE } = await import('../game/vue3d/furniture.js');
  const { propShape } = await import('../game/vue3d/props.js');
  const { THEME } = await import('../game/themes.js');
  // restent des images : éclats, dessins au sol, et ce qui se dessine avec le héros (épée, armure essayée)
  const image = /^(poof|glint|sword_|wear_|crumble|spikes_down)/;
  const { chars, objects, boss } = THEME.sprites;
  for (const f of [...chars.frames, ...objects.frames, ...boss.frames]) {
    if (image.test(f)) continue;
    assert.ok(objectOf(f) || MODELS[f.replace(/_(?:(?:down|up|side)_)?\d$/, '')], `modèle manquant : ${f}`);
  }
  for (const n of OBJECT_NAMES) {
    const parts = buildModel(n);
    let tris = 0;
    for (const g of parts.flatMap((p) => [p.solid, p.glow])) if (g) { g.computeBoundingBox(); tris += g.index.count / 3; assert.ok(g.boundingBox.min.y > -0.12 && g.boundingBox.max.y < (TALL.has(n) ? 3.6 : n === 'lightdoor' ? 2 : 1.35), `${n} : sort de sa case`); }
    assert.ok(tris > 0 && tris < 5000, `${n} : ${tris} triangles`);
  }
  for (const n of Object.keys(FURNITURE)) {
    const { solid } = propShape(n);
    solid.computeBoundingBox();
    const { min, max } = solid.boundingBox;
    assert.ok(max.x - min.x <= (WIDE[n] ?? 1) + 0.15 && min.y > -0.3, `${n} : déborde`);
  }
});

test('Vue 3D : si elle ne marche pas, on reste en 2D et on le dit', async () => {
  const quiet = console.warn;
  console.warn = () => {};
  try {
    const adv = scene('overworld');
    const s = new ViewSwitch({ storage: memory(), search: '?3d', load: async () => { throw new Error('pas de WebGL'); } });
    s.draw({}, adv);
    await later();
    assert.equal(s.draw({}, adv), false);
    assert.equal(adv.toasts.length, 1);
    assert.equal(s.on, false);
  } finally {
    console.warn = quiet;
  }
});

test('Héros : 8 directions, à la même vitesse', async () => {
  const { Hero } = await import('../gameplay/actors/Hero.js');
  for (const [x, y] of [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]) {
    const h = new Hero(100, 100);
    h.world = { game: { input: { axis: () => ({ x, y }), pressed: () => false } }, adv: { mapDef: {}, power: () => false }, tilemap: { tileSize: 16, propAt: () => undefined, rectHits: () => false }, query: () => [] };
    let went;
    h.move = (dx, dy) => ((went = [dx, dy]), {});
    h.update(1 / 60);
    assert.deepEqual(went.map(Math.sign).map((v) => v + 0), [x, y]);
    assert.ok(Math.abs(Math.hypot(...went) - h.speed / 60) < 1e-9);
    assert.deepEqual({ ...h.aim }, { x, y });
  }
});

test('Héros : épée, projectiles et boomerang en diagonale', async () => {
  const { Hero } = await import('../gameplay/actors/Hero.js');
  const added = [];
  const h = new Hero(100, 100, 'right');
  const pot = (x, y) => ({ x, y, w: 10, h: 10, n: 0, has: () => false, onSwordHit() { this.n++; } });
  const corner = pot(h.cx + 6, h.cy + 6);
  const front = pot(h.cx + 8, h.cy - 5);
  const back = pot(h.cx - 16, h.cy - 16);
  const all = [corner, front, back];
  h.world = {
    adv: { state: { difficulty: { combat: 0 } }, power: () => false }, entities: [], add: (e) => added.push(e),
    game: { audio: { play() {} } }, tilemap: { tileSize: 16, propAt: () => undefined },
    query: (r, f) => all.filter((e) => r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h && f(e)),
  };
  const strike = () => { h.startAttack(); h._swordHits(); h._swordHits(); };
  strike();
  assert.deepEqual([corner.n, front.n, back.n], [0, 1, 0], 'coup droit : inchangé');
  h._turn(1, 1, 1 / 60);
  strike();
  assert.deepEqual([corner.n, front.n, back.n], [1, 2, 0], 'diagonale : le coin et devant, une fois par coup');
  h.toolCooldown = 0;
  h.shoot('arrow', { speed: 200 });
  h.throwBoomerang();
  for (const p of added) assert.ok(p.vx > 0 && Math.abs(p.vx - p.vy) < 1e-9 && p.slant);
  assert.ok(Math.abs(Math.hypot(added[0].vx, added[0].vy) - 200) < 1e-9, 'même vitesse');
  // touches lâchées l'une après l'autre : la diagonale tient ; une vraie marche droite l'oublie
  h._turn(1, 0, 0.03);
  assert.deepEqual({ ...h.aim }, { x: 1, y: 1 });
  h._turn(1, 0, 0.06);
  assert.deepEqual({ ...h.aim }, { x: 1, y: 0 });
  h._turn(1, 1, 0.01);
  h.facing = 'up';
  assert.deepEqual({ ...h.aim }, { x: 0, y: -1 }, 'tourné par une porte : la diagonale ne compte plus');
});

test('SpriteSheet.spy : une image prise en charge n’est pas dessinée en 2D', () => {
  const drawn = [];
  const sheet = new SpriteSheet({ width: 16, height: 16 }, 16, 16, ['a']);
  const r = { image: () => drawn.push(1) };
  SpriteSheet.spy = (s, frame) => frame === 'a';
  try { sheet.draw(r, 'a', 0, 0); } finally { SpriteSheet.spy = null; }
  assert.equal(drawn.length, 0);
  sheet.draw(r, 'a', 0, 0);
  assert.equal(drawn.length, 1);
});

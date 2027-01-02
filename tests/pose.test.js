import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hero } from '../gameplay/actors/Hero.js';
import { BEHAVIORS } from '../gameplay/actors/Enemy.js';
import { BRACE, Fallen, IceMark, REEL, SHOW, gliding, poseOf, raised, tickPose } from '../gameplay/actors/pose.js';

const world = (fx = true) => ({ adv: { fx, mapDef: {}, power: () => false }, added: [], add(e) { this.added.push(e); e.world = this; }, query: () => [], solidsOver: () => [], tilemap: { tileSize: 16, propAt: () => undefined, rectHits: () => false }, game: { audio: { play() {} }, input: { axis: () => ({ x: 0, y: 0 }), pressed: () => false } } });
const hero = (fx) => Object.assign(new Hero(100, 100, 'right'), { world: world(fx) });

test('Gestes : aucune pose au repos, ni sans les effets', () => {
  const h = hero();
  assert.equal(poseOf(h), null);
  h.startAttack();
  tickPose(h, 0.1);
  assert.ok(poseOf(h).x > 0, 'il s’avance');
  tickPose(h, 1);
  assert.equal(poseOf(h), null, 'puis s’arrête');
  const calm = hero(false);
  calm.startAttack();
  tickPose(calm, 0.1);
  assert.equal(poseOf(calm), null);
  assert.equal(calm.world.added.length, 0, 'pas de trace');
});

test('Gestes : le héros touché bascule, puis clignote', () => {
  const h = hero();
  h.invuln = 0.55; // un moment où il clignoterait
  assert.equal(h.flashing, Math.floor(0.55 * 20) % 2 === 0);
  h.invuln = 0.5;
  assert.ok(h.flashing);
  h.react = { t: 0.1, x: -1, y: 0 };
  assert.ok(!h.flashing && poseOf(h).tx < 0);
  tickPose(h, REEL);
  assert.ok(h.flashing);
});

test('Trésor : le message vient une seule fois, après le geste, et rien ne blesse le héros', () => {
  const h = hero();
  let said = 0;
  h.showItem('key', () => said++);
  h.update(SHOW / 2);
  assert.equal(said, 0);
  assert.ok(raised(h) > 0.9);
  assert.equal(h.hurt(1, { cx: 0, cy: 0 }), false);
  for (let i = 0; i < 60; i++) h.update(1 / 60);
  assert.equal(said, 1);
  assert.equal(h.show, null);
});

test('Monstre qui fonce : il se tasse d’abord, sans bouger', () => {
  let moved = 0;
  const e = { cx: 0, cy: 0, speed: 20, adv: { hero: { cx: 50, cy: 0 } }, move: (x) => ((moved += x), {}) };
  BEHAVIORS.charger(e, 0.01);
  for (let t = 0; t < BRACE - 0.02; t += 0.01) BEHAVIORS.charger(e, 0.01);
  assert.ok(e.brace && !e.charge && moved === 0);
  for (let i = 0; i < 5; i++) BEHAVIORS.charger(e, 0.01);
  assert.ok(e.charge && moved > 0);
});

test('Monstre vaincu : il bascule puis disparaît tout seul', () => {
  const w = world();
  const f = new Fallen({ x: 0, y: 0, w: 12, h: 10, shadow: 6, anim: { frame: 'blob_0' } }, { x: 1, y: 0 });
  w.add(f);
  f.update(0.3);
  assert.ok(f.fall().tx > 1 && !f.dead);
  f.update(0.3);
  assert.ok(f.dead && w.added.length > 1, 'étincelles');
  assert.ok(!f.has('enemy') && !f.solid);
});

test('Glace : il prend la pose en glissant, laisse des traces, bute et se redresse', () => {
  const h = hero();
  const w = h.world;
  w.tilemap.propAt = (x, y, p) => p === 'slippery' || undefined;
  h.game.input.axis = () => ({ x: 1, y: 0 });
  let wall = false;
  h.move = () => ({ hitX: wall });
  for (let i = 0; i < 30; i++) h.update(1 / 60);
  assert.equal(gliding(h), 1);
  assert.ok(w.added.some((e) => e instanceof IceMark));
  wall = true; // contre le rocher, touche toujours appuyée : il se redresse quand même
  h.update(1 / 60);
  assert.ok(h.glide.bump && gliding(h) > 0.5);
  for (let i = 0; i < 30; i++) h.update(1 / 60);
  assert.equal(gliding(h), 0);
  assert.equal(h.glide, null);
});

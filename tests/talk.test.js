import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Hero } from '../gameplay/index.js';

/** Le héros regarde à droite, le personnage est décalé de (dx, dy) ; `others` : autres entités autour. */
function press(dx, dy, { facing = 'right', others = [], tile = () => undefined, tag = 'npc' } = {}) {
  const h = new Hero(100, 100, facing);
  let talked = 0;
  const who = { x: 100 + dx, y: 100 + dy, w: 10, h: 8, has: (t) => t === tag, talk: () => talked++ };
  const all = [h, who, ...others];
  h.world = {
    tilemap: { tileSize: 16, propAt: tile },
    query: (r, f) => all.filter((e) => r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h && f(e)),
  };
  assert.equal(h.interact(), talked === 1);
  return talked ? h.facing : null;
}
const thing = (dx, dy, o) => ({ x: 100 + dx, y: 100 + dy, w: 10, h: 10, has: () => false, ...o });

test('Parler : un personnage proche répond même un peu à côté, et le héros se tourne vers lui', () => {
  assert.equal(press(12, 0), 'right', 'pile en face');
  assert.equal(press(14, 10), 'right', 'devant, décalé');
  assert.equal(press(10, 14), 'down', 'en diagonale');
  assert.equal(press(0, -12), 'up', 'sur le côté');
  assert.equal(press(-14, 0), null, 'dans le dos : non');
  assert.equal(press(12, 24), null, 'trop loin : non');
  assert.equal(press(0, -12, { tag: 'sign' }), null, 'panneaux et coffres : toujours en face');
});

test('Parler à côté : l’épée garde la priorité quand elle sert', () => {
  assert.equal(press(0, -12, { others: [thing(30, 0, { has: (t) => t === 'enemy' })] }), null, 'monstre proche');
  assert.equal(press(0, -12, { others: [thing(14, 0, { onSwordHit() {} })] }), null, 'levier devant');
  assert.equal(press(0, -12, { tile: (x, y, p) => p === 'cuttable' }), null, 'buisson devant');
  assert.equal(press(12, 0, { others: [thing(30, 0, { has: (t) => t === 'enemy' })] }), 'right', 'pile en face : on parle toujours');
});

test('Parler par-dessus un comptoir, même un peu à côté', () => {
  const tile = (x, y, p) => p === 'counter';
  assert.equal(press(8, -30, { facing: 'up', tile }), 'up');
  assert.equal(press(8, -30, { facing: 'up' }), null, 'sans comptoir : trop loin');
});

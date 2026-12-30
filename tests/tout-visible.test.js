// Rien d'utile ne se cache derrière un arbre : ni les terriers, ni les objets, ni les habitants.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { treeCaps } from '../game/vue3d/realiste/voir.js';

const thing = (tx, ty, more = {}) => ({ cx: tx * 16 + 8, cy: ty * 16 + 8, has: () => false, ...more });

test('un arbre planté devant une chose utile devient un arbuste', () => {
  const low = treeCaps([thing(10, 10)]);
  assert.ok(low(10, 11, 1) <= 0.2, 'juste devant');
  assert.ok(low(9, 11, 1) < 0.4 && low(11, 11, 1) < 0.4, 'de chaque côté');
  assert.ok(low(10, 12, 1) <= 0.5, 'deux rangées devant');
  assert.equal(low(10, 9, 1), 1, 'derrière : il garde sa taille');
  assert.equal(low(10, 14, 1), 1, 'plus loin : il garde sa taille');
  assert.equal(low(10, 11, 0.1), 0.1, 'jamais plus grand que prévu');
});

test('les monstres, les cachettes secrètes et les objets déjà pris ne comptent pas', () => {
  const low = treeCaps([thing(5, 5, { has: (t) => t === 'enemy' }), thing(8, 5, { hidden: true }), thing(12, 5, { dead: true })]);
  for (const x of [5, 8, 12]) assert.equal(low(x, 6, 1), 1);
});

test('tous les décors à grands arbres suivent la règle', () => {
  for (const f of ['decor.js', 'realiste/prebois.js', 'realiste/seve.js', 'realiste/sylve.js']) assert.match(readFileSync(new URL(`../game/vue3d/${f}`, import.meta.url), 'utf8'), /treeCaps\(world\.entities/, f);
});

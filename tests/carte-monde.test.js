import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTINENTS } from '../content/quiz/cartes.js';

const inside = ([x, y], str) => {
  const p = str.split(' ').map((s) => s.split(',').map(Number));
  let on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
  return on;
};
const where = (at) => Object.keys(CONTINENTS).filter((k) => CONTINENTS[k].some((s) => inside(at, s))).join();

test('carte du monde : la Russie est coupée à l’Oural', () => {
  assert.equal(where([37.6, 55.7]), 'europe', 'Moscou');
  assert.equal(where([56.2, 58]), 'europe', 'Perm');
  assert.equal(where([61.4, 55.2]), 'asie', 'Tcheliabinsk');
  assert.equal(where([82.9, 55]), 'asie', 'Novossibirsk');
  assert.equal(where([131.9, 43.4]), 'asie', 'Vladivostok');
});

test('carte du monde : chaque lieu est sur son continent', () => {
  for (const [at, id] of [[[2.35, 48.86], 'europe'], [[32, 39.9], 'asie'], [[31, 29], 'afrique'], [[-53, 4], 'ameriqueSud'], [[-84, 10], 'ameriqueNord'], [[-42, 70], 'ameriqueNord'], [[134, -25], 'oceanie'], [[138, -4.5], 'oceanie'], [[145, -6], 'oceanie'], [[90, -78], 'antarctique']]) assert.equal(where(at), id, String(at));
});

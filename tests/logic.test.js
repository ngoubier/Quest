import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, makePuzzle, levelFor, same, polyKey } from '../gameplay/logic/puzzles.js';
import { createRng } from '../engine/core/math.js';

test('jeux de logique : 300 énigmes par jeu et par niveau, une seule bonne réponse', () => {
  const rng = createRng(7);
  for (const kind of Object.keys(KINDS)) for (let level = 0; level <= 5; level++) for (let k = 0; k < 300; k++) {
    const p = makePuzzle(kind, level, rng);
    const where = `${kind} ${level} ${JSON.stringify(p)}`;
    const count = kind === 'intrus' ? (level ? 6 : 4) : level === 0 ? 3 : 4;
    assert.equal(p.options.length, count, where);
    assert.ok(p.options[p.answer], where);
    assert.ok(p.clue && p.why && p.prompt, where);
    assert.ok(!/undefined|NaN|null/.test([p.prompt, p.clue, p.why].join()), where);
    p.options.forEach((o, i) => {
      assert.ok(o.v == null || (Number.isInteger(o.v) && o.v >= 0), where);
      if (i !== p.answer) assert.ok(!same(o, p.options[p.answer]), where);
    });
    if (kind !== 'intrus') assert.equal(new Set(p.options.map((o) => JSON.stringify(o))).size, count, where);
    if (kind === 'tourne' && level) assert.deepEqual(p.options.map((o) => polyKey(o.poly) === polyKey(p.view.cell.poly)), p.options.map((_, i) => i === p.answer), where);
  }
});

test('intrus en images : aucune autre image ne se fait remarquer', () => {
  const rng = createRng(3);
  for (const level of [0, 1, 2]) for (let k = 0; k < 400; k++) {
    const p = makePuzzle('intrus', level, rng);
    if (p.options[0].v != null) continue;
    for (const a of ['s', 'c', 'f']) p.options.forEach((o, i) => {
      const alone = p.options.filter((x) => x[a] === o[a]).length === 1;
      if (alone) assert.equal(i, p.answer, `${level} ${a} ${JSON.stringify(p.options)}`);
    });
  }
});

test('grille : une seule réponse complète la règle, et les balances sont justes', () => {
  const rng = createRng(5);
  for (let k = 0; k < 400; k++) {
    const p = makePuzzle('balance', 5, rng);
    const [one, two] = p.view.scales;
    assert.equal(p.options[p.answer].v, two.r.length - one.r.length / 2);
    const q = makePuzzle('balance', 3, rng);
    assert.equal(q.options[q.answer].v, q.view.scales[0].r.length * q.view.scales[1].r.length);
  }
});

test('le niveau suit la classe, monte en fin de série et baisse après deux erreurs', () => {
  assert.equal(levelFor(6, 0, []), 0);
  assert.equal(levelFor(8, 3, [true, true, true]), 3);
  assert.equal(levelFor(8, 3, [true, false, true]), 2);
  assert.equal(levelFor(8, 3, [true, false, false]), 1);
  assert.equal(levelFor(10, 4, [true, true, true, true]), 5);
});

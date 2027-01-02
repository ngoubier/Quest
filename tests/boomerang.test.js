import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAINT, blade, paintBoomerang } from '../game/art/boomerang.js';

test('Boomerang : une lame symétrique, peinte pareil des deux côtés, qui tient dans sa case', () => {
  const pts = blade();
  for (const [x, y] of pts) {
    assert.ok(Math.abs(x) <= 0.56 && Math.abs(y) <= 0.5);
    assert.ok(pts.some(([a, b]) => Math.abs(a + x) < 1e-6 && Math.abs(b - y) < 1e-6), 'symétrique');
  }
  for (const [a, b, col] of PAINT) assert.ok(PAINT.some(([c, d, k]) => c === -b && d === -a && k === col));
});

test('Boomerang : la petite image reste dans sa case, dans les deux sens', () => {
  for (const name of ['boomerang_0', 'boomerang_1']) {
    const seen = [];
    assert.ok(paintBoomerang({ fillRect: (x, y) => seen.push([x, y]) }, name));
    assert.ok(seen.length > 50 && seen.every(([x, y]) => x >= 0 && x < 16 && y >= 0 && y < 16), name);
  }
  assert.equal(paintBoomerang({}, 'bow'), false);
});

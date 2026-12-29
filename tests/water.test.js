// L'eau de la vue 3D : réglages, distance à la rive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, LEGEND } from '../game/data/index.js';
import { WATERS, isWater, shoreline } from '../game/vue3d/water.js';

const nameOf = (def, ch) => { const t = def.legend?.[ch] ?? LEGEND[ch]; return typeof t === 'string' ? t : t?.tile; };

test('Eau : chaque lieu qui a de l’eau a ses réglages, complets', () => {
  const wet = Object.entries(MAPS).filter(([, def]) => def.rows.some((r) => [...r].some((ch) => isWater(nameOf(def, ch))))).map(([id]) => id);
  assert.ok(wet.length >= 7);
  for (const id of wet) {
    const w = WATERS[id];
    assert.ok(w, `${id} : pas de réglage`);
    for (const k of ['deep', 'bed', 'sky', 'cloud']) assert.match(w[k], /^#[0-9a-f]{6}$/, `${id}.${k}`);
    for (const k of ['slope', 'mirror', 'foam', 'wave', 'glint']) assert.ok(Number.isFinite(w[k]), `${id}.${k}`);
    assert.equal(w.soak.length, 3, id);
  }
});

test('Eau : distance à la rive juste, et case de terre la plus proche', () => {
  // étang de 4 × 3 cases dans une carte de 8 × 7, comparé au calcul direct
  const dry = (x, y) => !(x >= 2 && x < 6 && y >= 2 && y < 5);
  const s = shoreline(8, 7, dry, { n: 4, reach: 9 });
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let best = Infinity;
    for (let b = 0; b < s.h; b++) for (let a = 0; a < s.w; a++) if (dry(Math.floor(a / 4), Math.floor(b / 4))) best = Math.min(best, Math.hypot(a - x, b - y));
    const want = best === 0 ? 0 : (best - 0.5) / 4;
    assert.ok(Math.abs(s.dist[y * s.w + x] - want) < 0.05, `${x},${y}`);
    const c = s.cell[y * s.w + x];
    assert.ok(dry(c % 8, Math.floor(c / 8)));
  }
});

test('Eau : une carte sans terre reste au large partout', () => {
  const s = shoreline(3, 3, () => false);
  assert.ok(s.dist.every((d) => d === 2.5) && s.cell.every((c) => c === -1));
});

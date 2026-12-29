// La lumière des mondes (vue 3D) : un réglage par lieu, le relief adouci, les matières.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, lit, lookOf, relief } from '../game/vue3d/light.js';
import { isInside } from '../game/vue3d/decor.js';
import { ambienceFor } from '../game/ambience.js';
import { MAPS } from '../game/data/index.js';

test('Lumière : chaque lieu a ses réglages, complets', () => {
  for (const [id, def] of Object.entries(MAPS)) {
    const look = lookOf(id, def, isInside(id));
    if (def.level !== 'prebois') assert.notEqual(look, LOOKS.prebois, `${id} : réglage de Prébois par défaut`);
    for (const k of ['sun', 'sky', 'ground', 'haze', 'cool', 'warm']) assert.match(look[k], /^#[0-9a-f]{6}$/, `${id}.${k}`);
    for (const k of ['power', 'fill', 'mist', 'patches', 'halo', 'rim', 'lamp', 'glow']) assert.ok(Number.isFinite(look[k]), `${id}.${k}`);
    assert.ok(look.from[1] > 0 && look.from[2] > 0, `${id} : le soleil vient d’en haut et de devant, les visages sont éclairés`);
  }
  assert.equal(lookOf('shop', MAPS.shop, isInside('shop')), LOOKS.interieur);
});

test('Lumière : les lieux sombres gardent la lanterne du héros', () => {
  const channel = (h) => { const c = parseInt(h, 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  for (const [id, def] of Object.entries(MAPS)) {
    const a = ambienceFor(id, def)?.ambient ?? '#ffffff';
    const dark = (channel(a.slice(1, 3)) + channel(a.slice(3, 5)) + channel(a.slice(5, 7))) / 3 < 0.32;
    assert.equal(lookOf(id, def, isInside(id)).lamp > 0, dark, id);
  }
});

test('Lumière : dans la grotte de Prébois, toutes les torches éclairent', () => {
  const look = lookOf('cave', MAPS.cave, isInside('cave'));
  assert.ok(look.glow > 0 && look.lamp > LOOKS.aurore_egouts.lamp);
});

test('Lumière : le relief est doux au pied d’un mur, nul au loin', () => {
  const { w, h, high, land } = relief(9, 9, (x, y) => (x === 4 && y === 4 ? 1.5 : 0), (x) => x > 0);
  const at = (a, x, y) => a[Math.floor(y * 6) * w + Math.floor(x * 6)];
  assert.equal(high.length, w * h);
  assert.ok(at(high, 4.5, 4.5) > at(high, 5.2, 4.5) && at(high, 5.2, 4.5) > 0.05);
  assert.ok(Math.abs(at(high, 8.5, 8.5)) < 1e-4);
  assert.ok(at(land, 0.2, 4) < 0.2 && at(land, 5, 4) > 0.99);
});

test('Lumière : deux matières différentes ne partagent pas leur programme', () => {
  const make = (type, extra = () => {}) => ({ type, onBeforeCompile: extra });
  const keys = [lit(make('A')), lit(make('A'), { misty: false }), lit(make('B')), lit(make('A', () => 'bord'))].map((m) => m.customProgramCacheKey());
  assert.equal(new Set(keys).size, keys.length);
});

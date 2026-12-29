// Sous l'eau : la jauge d'air se voit, et le fond de la mer est éclairé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawAirBar } from '../gameplay/ui/Hud.js';
import { LOOKS, lookOf } from '../game/vue3d/light.js';
import { MAPS } from '../game/data/index.js';

/** Un faux dessin qui note textes et couleurs. */
function paint(air, opts = { height: 44, tall: true }, under = 0) {
  const seen = { texts: [], colors: [], ys: [] };
  const ctx = new Proxy({}, {
    get: (_, k) => (k === 'arc' ? (x, y) => seen.ys.push(y) : () => {}),
    set: (_, k, v) => (k === 'fillStyle' && seen.colors.push(v), true),
  });
  const r = { width: 192, ctx, measure: (t, size) => t.length * size * 0.5, text: (t) => seen.texts.push(t) };
  return { ...seen, h: drawAirBar(r, { air, airMax: 180, game: { style: { font: 'x' } } }, opts, under) };
}

test('Jauge d’air : absente hors de l’eau, sinon sous le bandeau avec les secondes', () => {
  const dry = paint(null);
  assert.equal(dry.h, 0);
  assert.equal(dry.colors.length, 0);
  const p = paint(119.2);
  assert.ok(p.h > 0 && p.ys.every((y) => y > 44));
  assert.deepEqual(p.texts, ['Air', '120 s']);
  assert.ok(paint(100, { height: 44, tall: true }, 25).ys[0] > 44 + 25, 'sous la vie du boss');
});

test('Jauge d’air : la couleur prévient sous 60 s, puis sous 20 s', () => {
  const [full, mid, low, none] = [180, 50, 15, 0].map((a) => paint(a).colors);
  assert.notDeepEqual(full, mid);
  assert.notDeepEqual(mid, low);
  assert.equal(none.length, low.length - 1, 'plus d’air : barre vide');
});

test('Fond de la mer : rayons et reflets du soleil, dans les deux cartes', () => {
  for (const id of ['marees_fond', 'marees_kraken']) {
    const look = lookOf(id, MAPS[id]);
    assert.equal(look, LOOKS.marees_fond);
    assert.ok(look.ripples && look.glow > 0 && look.beams > 0);
    assert.ok(MAPS[id].underwater.veil <= 0.1, 'presque plus de voile bleu');
  }
});

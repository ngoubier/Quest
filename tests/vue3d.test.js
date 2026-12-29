// Vue 3D (essai) : le choix 2D / 3D, sans carte graphique (view.js n'est pas chargé ici).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ViewSwitch, MAPS_3D } from '../game/vue3d/switch.js';
import { MAPS } from '../game/data/index.js';
import { SpriteSheet } from '../engine/index.js';

const memory = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v), o });
const scene = (mapId) => ({ mapId, toasts: [], toast(t) { this.toasts.push(t); } });
const later = () => new Promise((r) => setTimeout(r));
const fakeView = () => ({ on: false, drawn: 0, show(v) { this.on = v; }, draw() { this.drawn++; } });

test('Vue 3D : 2D par défaut, rien n’est chargé ; le choix est gardé sur l’appareil', async () => {
  const storage = memory();
  let loads = 0;
  const view = fakeView();
  const load = async () => (loads++, view);
  const s = new ViewSwitch({ storage, load });
  const adv = scene('overworld');
  assert.equal(s.draw({}, adv), false);
  assert.equal(loads, 0);
  s.toggle(adv);
  assert.equal(s.draw({}, adv), false, 'pendant le chargement : 2D');
  await later();
  assert.equal(s.draw({}, adv), true);
  assert.ok(view.on && view.drawn === 1 && loads === 1);
  assert.equal(new ViewSwitch({ storage, load }).on, true);
  assert.equal(new ViewSwitch({ storage, load, search: '?2d' }).on, false);
  s.toggle(adv);
  assert.equal(s.draw({}, adv), false);
  assert.equal(view.on, false, 'canvas 3D caché');
});

test('Vue 3D : seulement à Prébois', async () => {
  for (const id of MAPS_3D) assert.equal(MAPS[id].level, 'prebois', id);
  const view = fakeView();
  const s = new ViewSwitch({ storage: memory(), search: '?3d', load: async () => view });
  s.draw({}, scene('overworld'));
  await later();
  assert.equal(s.draw({}, scene('overworld')), true);
  assert.equal(s.draw({}, scene('cave')), false);
  assert.equal(view.on, false);
  assert.equal(s.draw({}, scene('shop')), true);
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

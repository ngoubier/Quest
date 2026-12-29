// Chiot : il rapporte les pièces accessibles. Tenues : achat unique, gardé dans la partie, sans effet sur les combats.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AdventureScene, GameState } from '../gameplay/index.js';
import { Companion } from '../gameplay/actors/Companion.js';
import { Pickup } from '../gameplay/objects/objects.js';
import { OUTFITS, OUTFIT_ART } from '../game/outfits.js';
import { THEME } from '../game/themes.js';

function scene({ wall = () => false, coin = [60, 0], item = 'coin' } = {}) {
  const state = new GameState();
  const hero = { x: 0, y: 0, w: 10, h: 8, cx: 5, cy: 4 };
  const adv = { state, hero, petName: 'Filou', toast() {}, collect: (i, n) => (state.give(i, n), true) };
  const tilemap = { tileSize: 16, isSolidAt: (x, y) => wall(x, y), propAt: () => null };
  const world = { adv, tilemap, entities: [], camera: { view: { x: -200, y: -200, w: 400, h: 400 } }, game: { audio: { play() {} } } };
  const pet = new Companion(hero);
  const p = new Pickup({ x: coin[0], y: coin[1], uid: null, props: { item, persist: false, lifetime: 10 } });
  for (const e of [pet, p]) (world.entities.push(e), (e.world = world));
  const run = (sec) => {
    for (let t = 0; t < sec; t += 1 / 60) for (const e of world.entities) if (!e.dead) e.update(1 / 60);
  };
  return { state, pet, p, run };
}

test('Le chiot rapporte une pièce proche', () => {
  const { state, pet, run } = scene();
  run(4);
  assert.equal(state.count('coin'), 1);
  assert.equal(pet.fetch, null);
});

test('Le chiot laisse : pièce derrière un mur, trop loin, ou un autre objet', () => {
  for (const o of [{ wall: (x) => x > 30 && x < 40 }, { coin: [150, 0] }, { item: 'heart' }]) {
    const { state, pet, run } = scene(o);
    run(3);
    assert.equal(state.count('coin') + state.count('heart'), 0);
    assert.equal(pet.fetch, null);
  }
});

test('Tenue : payée une seule fois, mise tout de suite, sauvegardée', () => {
  const s = new GameState();
  s.profile = { age: 8 };
  const adv = Object.assign(Object.create(AdventureScene.prototype), { state: s, autosave() {} });
  const o = OUTFITS[0];
  s.give('coin', o.price - 1, 999);
  assert.equal(adv.buyOutfit(o), false, 'pas assez');
  s.give('coin', 11, 999);
  assert.equal(adv.buyOutfit(o), true);
  assert.equal(adv.buyOutfit(o), false, 'déjà à lui');
  assert.equal(s.count('coin'), 10);
  const s2 = new GameState();
  s2.load(s.toJSON());
  assert.equal(s2.outfit, o.id);
  assert.ok(s2.flag(`outfit:${o.id}`));
});

test('Chaque tenue a ses six images dans la planche des personnages', () => {
  assert.deepEqual(OUTFIT_ART.chars, OUTFITS.map((o) => o.id));
  for (const o of OUTFITS) for (const d of ['down', 'up', 'side']) for (const k of [0, 1]) assert.ok(THEME.sprites.chars.frames.includes(`${o.id}_${d}_${k}`));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DigitLockScene } from '../gameplay/index.js';
import { CHESTS } from '../game/art/pictures.js';

const STEP = 1 / 60;
/** Le cadenas, avec un faux jeu ; press('up') ou tap(rectangle, part de sa hauteur) puis un pas. */
function open(width, height, code = '42') {
  const log = { sounds: [], done: 0, closed: 0 };
  const scene = new DigitLockScene({ title: 'Coffre', hint: 'Cherche.', check: (v) => v === code, onOk: () => log.done++ });
  let pressed = new Set();
  const input = {
    taps: [],
    pressed: (a) => pressed.has(a),
    consume: (a) => pressed.delete(a),
    consumeTaps: () => (input.taps = []),
    validated: () => pressed.has('action'),
    cancelled: () => pressed.has('secondary'),
    takeTap: (b) => input.taps.some((t) => t.x >= b.x && t.x < b.x + b.w && t.y >= b.y && t.y < b.y + b.h) && ((input.taps = []), true),
  };
  scene.game = { input, width, height, renderer: { width, height }, audio: { play: (s) => log.sounds.push(s) } };
  scene.close = () => log.closed++;
  const press = (...a) => ((pressed = new Set(a)), scene.update(STEP), (pressed = new Set()));
  const tap = (b, part = 0.5) => ((input.taps = [{ x: b.x + b.w / 2, y: b.y + b.h * part }]), scene.update(STEP));
  const wait = (s) => { for (let t = 0; t < s; t += STEP) scene.update(STEP); };
  return { scene, log, press, tap, wait };
}

test('Coffre à code : un mauvais code garde les chiffres, le bon ouvre une seule fois', () => {
  const { scene, log, press, wait } = open(192, 372);
  press('down');
  assert.deepEqual(scene.values, [9, 0], 'sous 0, il y a 9');
  press('action');
  assert.equal(log.sounds.at(-1), 'menu_no');
  assert.match(scene.message, /pas le bon code.*Cherche/);
  assert.deepEqual([scene.values, log.closed], [[9, 0], 0]);
  for (let i = 0; i < 5; i++) press('up');
  press('right');
  press('up');
  press('up');
  assert.deepEqual(scene.values, [4, 2]);
  press('action');
  press('action');
  press('secondary');
  assert.equal(log.done, 0, 'le couvercle se lève d’abord');
  while (!log.closed) wait(STEP);
  assert.deepEqual([log.done, log.sounds.includes('unlock'), log.sounds.includes('chest')], [1, true, true]);
});

test('Coffre à code : au doigt, flèches et bouton répondent sur tous les écrans, et rien ne dépasse', () => {
  for (const [w, h] of [[192, 372], [192, 268], [240, 180], [256, 180], [288, 192]]) {
    const { scene, tap } = open(w, h);
    tap(scene.arrow(0, 1));
    tap(scene.arrow(1, -1));
    assert.deepEqual(scene.values, [1, 9], `${w} × ${h}`);
    const b = scene.okButton;
    assert.ok(b.y + b.h <= h && scene.chest.top >= 20 && scene.chest.x >= 0, `${w} × ${h}`);
    tap(b);
    assert.match(scene.message, /pas le bon code/);
  }
});

test('Coffre à code : toutes les images existent', () => {
  for (const n of CHESTS) assert.ok(fs.existsSync(new URL(`../game/img/coffre/${n}.webp`, import.meta.url)), n);
});

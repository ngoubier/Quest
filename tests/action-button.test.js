// GRAND BOUTON : quand il change d'action, ça se voit (couleur, un seul bond), sans bouger tout le temps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TouchControls } from '../engine/input/TouchControls.js';
import { ACTION_COLORS, ACTION_WORDS } from '../gameplay/index.js';

function button() {
  const moves = [];
  const node = () => ({ style: {}, append() {}, remove() {}, animate: (...a) => (moves.push(a), {}) });
  const pad = Object.create(TouchControls.prototype);
  const el = node();
  pad.buttons = new Map([['action', { el }]]);
  globalThis.document = { createElement: node };
  globalThis.matchMedia = () => ({ matches: false });
  return { pad, el, moves };
}

test('Bouton d’action : chaque action a une couleur, et l’épée une couleur à elle seule', () => {
  for (const id of Object.keys(ACTION_WORDS)) assert.match(ACTION_COLORS[id], /^#[0-9a-f]{6}$/, id);
  for (const id of Object.keys(ACTION_WORDS)) if (id !== 'strike') assert.notEqual(ACTION_COLORS[id], ACTION_COLORS.strike);
});

test('Bouton d’action : un seul bond quand une action devient possible, aucun au bord ni au retour à l’épée', () => {
  const { pad, el, moves } = button();
  const talk = () => pad.setAction('action', 'Parler', null, { color: ACTION_COLORS.talk, signal: true });
  const strike = () => pad.setAction('action', 'Frapper', null, { color: ACTION_COLORS.strike });
  strike();
  assert.equal(moves.length, 0);
  talk();
  talk();
  assert.equal(moves.length, 2, 'le bouton et son anneau, une fois');
  assert.equal(el.style.backgroundColor, ACTION_COLORS.talk);
  strike();
  assert.equal(el.style.backgroundColor, ACTION_COLORS.strike);
  talk(); // tout de suite après : on oscille au bord de la personne
  assert.equal(moves.length, 2);
  pad.setAction('action', 'Lire', null, { color: ACTION_COLORS.read, signal: true });
  assert.equal(moves.length, 4);
});

test('Commandes cachées : tout bouton est relâché, sauf celui que la liste des armes garde sous le doigt', () => {
  const held = (o) => {
    const down = new Set(['item', 'action', 'left']);
    const pad = Object.assign(Object.create(TouchControls.prototype), {
      overlay: true, shown: true, _visible() {},
      buttons: new Map(['item', 'action'].map((a) => [a, { el: { style: {} } }])),
      input: { setVirtual: (a, on) => on || down.delete(a) },
    });
    pad.show(false, o);
    return [...down];
  };
  assert.deepEqual(held(), []);
  assert.deepEqual(held({ hold: 'item' }), ['item']);
});

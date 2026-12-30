import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AdventureScene, GameState, Hero, ToolScene, InventoryScene, setButtons, buttonText, formatText } from '../gameplay/index.js';
import { Input } from '../engine/index.js';
import { ITEMS } from '../game/data/index.js';

function setup(items = {}) {
  const input = new Input({ target: { addEventListener() {} } });
  const stack = [];
  const used = [];
  const defs = Object.fromEntries(Object.entries(ITEMS).map(([id, d]) => [id, d.tool ? { ...d, tool: () => (used.push(id), true) } : d]));
  const game = {
    input, width: 192, height: 276, audio: { play() {} },
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 384, height: 552 }) },
    scenes: { push: (s) => ((s.game = game), (s.manager = { get top() { return stack.at(-1); }, pop: () => stack.pop() }), stack.push(s), s.enter?.()) },
    themes: { word: (k) => k, current: { def: { words: {} }, sprites: { objects: { draw() {} } } } },
    style: {},
  };
  const state = new GameState();
  Object.assign(state.items, items);
  const adv = { __proto__: AdventureScene.prototype, state, cfg: { items: defs, bagSize: 10 }, game, toasts: [] };
  const hero = { __proto__: Hero.prototype, adv };
  const r = { width: 192, height: 276, ctx: new Proxy({}, { get: () => () => ({}), set: () => true }), measure: (t, k) => String(t).length * k * 0.5, withAlpha: (a, f) => f(), rect() {}, strokeRect() {}, text() {}, fitText() {}, textBlock() {} };
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      input.update();
      if (stack.length) stack.at(-1).update(1 / 60);
      else hero._toolButton(input, 1 / 60);
      stack.at(-1)?.draw(r);
    }
  };
  return { r, adv, state, input, stack, used, step };
}
const TOOLS = { fire_staff: 1, bow: 1, bomb: 5 };

test('Bouton Objet : un appui court utilise l’outil, même très bref', () => {
  const t = setup(TOOLS);
  t.state.equipped = 'bow';
  t.input.setVirtual('item', true);
  t.step(5);
  assert.deepEqual(t.used, []);
  t.input.setVirtual('item', false);
  t.step();
  assert.deepEqual(t.used, ['bow']);
  t.input.setVirtual('item', true);
  t.input.setVirtual('item', false);
  t.step();
  assert.deepEqual(t.used, ['bow', 'bow']);
});

test('Un seul outil : il sert dès l’appui', () => {
  const t = setup({ bow: 1 });
  t.state.equipped = 'bow';
  t.input.setVirtual('item', true);
  t.step();
  assert.deepEqual(t.used, ['bow']);
});

test('Bouton Objet gardé appuyé : glisser jusqu’à un outil et lâcher l’équipe, sans l’utiliser', () => {
  const t = setup(TOOLS);
  t.state.equipped = 'fire_staff';
  t.input.finger = { x: 200, y: 700 };
  t.input.setVirtual('item', true);
  t.step(30);
  const scene = t.stack[0];
  assert.ok(scene instanceof ToolScene);
  const c = scene.cells[scene.tools.indexOf('bomb')];
  t.input.finger = { x: (c.x + c.w / 2) * 2, y: (c.y + c.h / 2) * 2 };
  t.input.setVirtual('item', false);
  t.step();
  assert.equal(t.stack.length, 0);
  assert.equal(t.state.equipped, 'bomb');
  t.step(5);
  assert.deepEqual(t.used, []);
});

test('Lâcher sans glisser laisse le choix ouvert ; toucher un outil l’équipe, toucher à côté ne change rien', () => {
  const t = setup(TOOLS);
  t.state.equipped = 'fire_staff';
  const open = () => {
    t.input.setVirtual('item', true);
    t.step(30);
    t.input.setVirtual('item', false);
    t.step(3);
    assert.equal(t.stack.length, 1);
    return t.stack[0];
  };
  open();
  t.input.addTap(5, 5);
  t.step();
  assert.equal(t.stack.length, 0);
  assert.equal(t.state.equipped, 'fire_staff');
  const s = open();
  const c = s.cells[s.tools.indexOf('bow')];
  t.input.addTap(c.x + 4, c.y + 4);
  t.step();
  assert.equal(t.state.equipped, 'bow');
});

test('Liste des armes : chaque arme a un usage, un rôle court et un dessin, et toutes tiennent dans l’écran', () => {
  const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].tool);
  const pictures = readdirSync(new URL('../game/img/moments/', import.meta.url));
  for (const id of ids) {
    assert.ok(['fight', 'explore', 'magic'].includes(ITEMS[id].family), id);
    assert.ok(ITEMS[id].role?.length > 5 && ITEMS[id].role.length <= 38, id);
    assert.ok(pictures.includes(`${id}.webp`), id);
  }
  for (const [w, h] of [[192, 384], [192, 276], [320, 180], [256, 180], [256, 192], [352, 192]]) {
    for (const own of [ids, ids.slice(0, 2), ids.slice(0, 5)]) {
      const t = setup(Object.fromEntries(own.map((id) => [id, 1])));
      t.state.equipped = own[0];
      Object.assign(t.adv.game, { width: w, height: h });
      Object.assign(t.r, { width: w, height: h });
      t.adv.openTools();
      t.step();
      const s = t.stack[0];
      assert.deepEqual([...s.tools].sort(), [...own].sort());
      assert.equal(s.cells.length, own.length);
      for (const c of s.cells) assert.ok(c.h >= 14 && c.x >= 0 && c.x + c.w <= w && c.y >= 15 && c.y + c.h <= h, `${w}x${h}`);
    }
  }
});

test('Liste sur deux colonnes : Droite passe d’une colonne à l’autre ; la croix ferme sans changer', () => {
  const t = setup({ ...TOOLS, spell_grow: 1, spell_lift: 1 });
  t.state.equipped = 'bow';
  Object.assign(t.adv.game, { width: 320, height: 180 });
  Object.assign(t.r, { width: 320, height: 180 });
  t.adv.openTools();
  t.step();
  const s = t.stack[0];
  t.input.setVirtual('right', true);
  t.step();
  assert.equal(s.tools[s.sel], 'spell_lift');
  t.input.addTap(s.closeBox.x + 10, s.closeBox.y + 8);
  t.step();
  assert.equal(t.stack.length, 0);
  assert.equal(t.state.equipped, 'bow');
});

test('Clavier : garder E, Droite, lâcher', () => {
  const t = setup(TOOLS);
  t.state.equipped = 'fire_staff';
  t.input.keys.add('KeyE');
  t.step(30);
  t.input.setVirtual('right', true);
  t.step();
  t.input.setVirtual('right', false);
  t.input.keys.delete('KeyE');
  t.step();
  assert.equal(t.state.equipped, 'bow');
});

test('Sac : les outils et objets de quête ne prennent pas de place, la clé de bronze entre toujours', () => {
  const all = Object.fromEntries(Object.entries(ITEMS).filter(([id, d]) => d.quest && d.bag !== false && id !== 'key_bronze').map(([id]) => [id, 1]));
  const { adv, state, step, stack, r } = setup({ ...all, apple: 3, cake: 1 });
  assert.equal(adv.bagItems().length, 2);
  assert.ok(adv.canStore('key_bronze'));
  assert.ok(Object.values(ITEMS).filter((d) => !d.instant && d.bag !== false && !d.quest && !d.tool).length <= 10, 'le sac ne peut pas se remplir');
  // Tout tient dans l'écran du téléphone, et chaque objet a sa case.
  for (const [size, w, h] of [[10, 192, 276], [20, 192, 276], [10, 192, 180], [10, 256, 180], [10, 320, 192]]) {
    Object.assign(adv.game, { width: w, height: h });
    Object.assign(r, { width: w, height: h });
    state.bagSize = size;
    adv.openBag();
    step();
    const bag = stack.at(-1);
    assert.ok(bag instanceof InventoryScene);
    assert.equal(bag.cells.length, size + Object.keys(all).length);
    for (const c of bag.cells) assert.ok(c.y + c.h < bag.panel.y + bag.panel.h - 40 && bag.panel.y + bag.panel.h <= h && c.x + c.w <= bag.panel.x + bag.panel.w);
    for (let k = 0; k < 12; k++) (bag._moveRow(1), assert.ok(bag.sel >= 0 && bag.sel < bag.cells.length));
    stack.pop();
  }
});

test('Textes : le bouton nommé est celui de l’appareil, et aucun texte du jeu ne nomme une touche en dur', () => {
  const t = 'Pose-la ({b:item}). {B:item} !';
  setButtons('touch');
  assert.equal(formatText(t, { state: new GameState() }), 'Pose-la (bouton de l’outil). Bouton de l’outil !');
  setButtons('keys');
  assert.equal(buttonText(t), 'Pose-la (touche E). Touche E !');
  for (const f of readdirSync(new URL('../game/data/', import.meta.url))) {
    const src = readFileSync(new URL(`../game/data/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(src, /[Tt]ouche E\b|bouton (X|Objet|Action)/, f);
  }
});

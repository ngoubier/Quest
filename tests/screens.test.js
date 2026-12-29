import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Camera, Input, SceneManager, Scene } from '../engine/index.js';
import { Hero } from '../gameplay/index.js';
import { PauseScene } from '../gameplay/ui/PauseScene.js';
import { SettingsScene, ON_OFF } from '../gameplay/ui/SettingsScene.js';
import { ICONS, PORTRAITS, HEROES, POSTERS } from '../game/art/pictures.js';

const names = (dir) => readdirSync(new URL(`../game/img/${dir}/`, import.meta.url)).map((f) => f.replace(/\.webp$/, '')).sort();
const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
const fakeRenderer = (width, height) => ({
  width, height, ctx, measure: (t, k) => String(t).length * k * 0.5, withAlpha: (a, f) => f(),
  rect() {}, strokeRect() {}, text() {}, fitText() {}, textBlock: () => 10,
});

test('Images de l’interface : chaque nom de la liste a son fichier, et rien de plus', () => {
  assert.deepEqual(names('icons'), [...ICONS].sort());
  assert.deepEqual(names('portraits'), [...PORTRAITS].sort());
  assert.deepEqual(names('heros'), [...HEROES].sort());
  assert.deepEqual(names('accueil'), [...POSTERS].sort());
});

test('Bouton Action : il annonce ce qu’il va faire, sans tourner le héros ni parler', () => {
  let talked = 0;
  const npc = { verb: 'talk', talk: () => talked++ };
  const hero = { __proto__: Hero.prototype, facing: 'up', diagonal: 'x', frontEntity: () => null, _besideNpc: () => ({ target: npc, facing: 'left' }), world: { tilemap: { tileSize: 16, propAt: () => false } } };
  Object.defineProperties(hero, { cx: { value: 8 }, cy: { value: 8 } });
  assert.equal(hero.nextAction, 'talk');
  assert.equal(hero.facing, 'up');
  assert.equal(hero.diagonal, 'x');
  assert.equal(talked, 0);
  hero._besideNpc = () => null;
  assert.equal(hero.nextAction, 'strike');
});

test('Caméra : en bas de la carte, le héros reste au-dessus des boutons', () => {
  const cam = new Camera({ width: 192, height: 416, bounds: { w: 640, h: 640 } });
  cam.insets = { top: 44, bottom: 100 };
  cam.follow({ x: 300, y: 620, w: 10, h: 10, cx: 305, cy: 625 });
  const onScreen = 625 - cam.y;
  assert.ok(onScreen <= 416 - 100, `${onScreen}`);
  assert.ok(onScreen >= 44, `${onScreen}`);
});

test('Croix rouge : la toucher ferme la fenêtre du dessus', () => {
  const input = new Input({ target: { addEventListener() {} } });
  const events = [];
  const sm = new SceneManager({ input, events: { emit: (n, s) => events.push([n, s]) } });
  class Win extends Scene {
    constructor() { super(); this.closable = true; }
    update() { if (this.game.input.pressed('secondary')) this.manager.pop(); }
    draw(r) { r.biggest = { x: 20, y: 40, w: 150, h: 200 }; }
  }
  const back = sm.push(new Scene());
  const win = sm.push(new Win());
  sm.draw(fakeRenderer(192, 416));
  assert.equal(sm.cross.scene, win);
  input.addTap(100, 150); // au milieu : rien
  input.update();
  sm.update(1 / 60);
  assert.equal(sm.top, win);
  sm.draw(fakeRenderer(192, 416));
  input.addTap(sm.cross.x, sm.cross.y);
  input.update();
  sm.update(1 / 60);
  assert.equal(sm.top, back);
  assert.equal(events.at(-1)[1], back);
});

test('Menu pause : toutes les cases tiennent dans l’écran, sans se chevaucher', () => {
  const adv = {
    state: { album: [1, 2], count: () => 3 }, bagItems: () => [], bagCapacity: () => 10, outsideMap: true, hasWorldMap: true,
    cfg: { daily: true, questionBank: {}, hidden: { list: [{ item: 'a' }] } }, dailyDone: false,
  };
  for (const [w, h] of [[192, 416], [192, 300], [320, 180], [356, 192]]) {
    const menu = new PauseScene(adv);
    menu.game = { style: { font: 'x' }, audio: { play() {} } };
    const r = fakeRenderer(w, h);
    menu.draw(r);
    assert.equal(menu.hits.length, menu.items.length);
    for (const b of menu.hits) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${w}x${h} ${menu.items[b.index].label}`);
    for (const a of menu.hits) for (const b of menu.hits) if (a.index < b.index) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    // au clavier : bas depuis « Reprendre », puis on atteint chaque ligne
    menu.index = 0;
    menu._go(0, 1);
    assert.notEqual(menu.index, 0);
    menu._go(0, -1);
    assert.equal(menu.index, 0);
  }
});

test('Réglages : tout tient dans l’écran ; on touche la réponse voulue, on change aussi au clavier', () => {
  const made = () => {
    const v = { a: 2, b: 0 };
    const closed = [];
    const row = (group, k, choices, more) => ({ group, icon: 'note', label: k, choices, value: () => v[k] ?? 0, set: (n) => (v[k] = n), ...more });
    const items = [
      row('Son', 'a', ['Coupé', 'Doux', 'Normal']), row('Son', 'b', ON_OFF), row('Son', 'c', ['Coupé', 'Doux', 'Normal']),
      row('Image', 'd', ['2D', '3D']), row('Image', 'e', ON_OFF, { enabled: () => false }), row('Image', 'f', ON_OFF),
      { label: 'Sauvegarder', kind: 'main', onSelect: () => closed.push('s') }, { label: 'Revenir' }, { label: 'Quitter' },
    ];
    const menu = new SettingsScene({ items });
    const input = new Input({ target: { addEventListener() {} } });
    menu.game = { input, style: { font: 'x' }, audio: { play() {} } };
    const step = () => (input.update(), menu.update(1));
    const tap = (z) => (input.addTap(z.x + z.w / 2, z.y + z.h / 2), step());
    const press = (k) => (input.update(), input.justPressed.add(k), menu.update(1));
    return { v, closed, menu, tap, press };
  };
  for (const [w, h] of [[192, 415], [192, 300], [240, 180], [320, 192], [356, 192]]) {
    const { v, closed, menu, tap, press } = made();
    menu.draw(fakeRenderer(w, h));
    const rows = menu.hits.filter((b) => b.choice === undefined);
    assert.equal(rows.length, menu.items.length);
    for (const b of menu.hits) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${w}x${h} ${b.index}`);
    for (const b of rows) assert.ok(b.h >= 11, `${w}x${h} : ligne ${b.index} haute de ${b.h}`);
    for (const a of rows) for (const b of rows) if (a.index < b.index) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${w}x${h} ${a.index}/${b.index}`);
    const answer = (index, choice) => menu.hits.find((b) => b.index === index && b.choice === choice);
    tap(answer(0, 0));
    assert.equal(v.a, 0, 'réponse touchée, sans passer par les autres');
    tap(rows.find((b) => b.index === 1));
    assert.equal(v.b, 1, 'interrupteur : toute la ligne');
    tap(rows.find((b) => b.index === 4));
    assert.equal(v.e, undefined, 'réglage sans effet : ne bouge pas');
    tap(rows.find((b) => b.index === 6));
    assert.deepEqual(closed, ['s']);
    menu.index = 0;
    press('right');
    assert.equal(v.a, 1);
    press('down');
    assert.equal(menu.index, 1);
    press('left');
    assert.equal(v.b, 0);
  }
});

test('Couleurs des fenêtres : elles suivent l’ambiance, remise à chaque partie chargée', () => {
  const main = readFileSync(new URL('../game/main.js', import.meta.url), 'utf8');
  assert.match(main, /themes\.register\(\{ \.\.\.THEME, ui: \{ \.\.\.THEME\.ui, \.\.\.UI_COLORS \} \}\)/);
});

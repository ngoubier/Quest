import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Input, SaveStore } from '../engine/index.js';
import { formatText, Hero, HeroChoiceScene, ProfileStore, backupData, restore, autoSlot } from '../gameplay/index.js';
import { MAPS } from '../game/data/index.js';
import { INTRO_STORY, END_STORY } from '../game/data/story.js';
import { TitleScene } from '../game/accueil.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const store = () => new SaveStore('essai', memory());
const word = (k) => k;

test('Textes : ils s’accordent avec le personnage ; anciennes parties au masculin', () => {
  const t = 'Te voilà {g:réveillé|réveillée}, {player} !';
  assert.equal(formatText(t, { state: { profile: { name: 'Zoé', sex: 'f' } }, word }), 'Te voilà réveillée, Zoé !');
  assert.equal(formatText(t, { state: { profile: { name: 'Léo', sex: 'g' } }, word }), 'Te voilà réveillé, Léo !');
  assert.equal(formatText(t, { state: { profile: { name: 'Sam' } }, word }), 'Te voilà réveillé, Sam !');
});

test('Textes du jeu : chaque accord a ses deux formes', () => {
  const all = JSON.stringify([MAPS, INTRO_STORY, END_STORY]);
  const found = all.match(/\{g:[^}]*\}/g) ?? [];
  assert.ok(found.length >= 7, `${found.length}`);
  for (const f of found) assert.match(f, /^\{g:[^|{}]+\|[^|{}]+\}$/, f);
});

test('Héroïne : son dessin remplace celui du héros, sauf en scaphandre', () => {
  const hero = (sex, underwater = false) => ({
    __proto__: Hero.prototype,
    world: { game: { themes: { current: { sprites: { chars: { has: () => true } } } } } },
    adv: { state: { profile: { sex } }, mapDef: { underwater } },
  });
  assert.equal(hero('f').frameName('player_side_1'), 'heroine_side_1');
  assert.equal(hero('g').frameName('player_side_1'), 'player_side_1');
  assert.equal(hero(undefined).frameName('player_down_0'), 'player_down_0');
  assert.equal(hero('f', true).frameName('player_down_0'), 'diver_down_0');
});

test('Profil : le personnage suit les copies ; les anciens profils restent sans', () => {
  const saves = store();
  const profiles = new ProfileStore(saves);
  const zoe = profiles.add({ name: 'Zoé', age: 8, sex: 'f' });
  const old = profiles.add({ name: 'Sam', age: 9 });
  assert.equal('sex' in old, false);
  saves.save(autoSlot(profiles.slot(zoe.id)), { state: { profile: zoe, playTime: 60 } });
  const there = store();
  const others = new ProfileStore(there);
  restore(backupData(saves, profiles), there, others);
  assert.equal(others.list()[0].sex, 'f');
});

const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
function stage(width, height) {
  const input = new Input({ target: { addEventListener() {} } });
  const r = { width, height, ctx, measure: (t, k) => String(t).length * k * 0.5, withAlpha: (a, f) => f(), rect() {}, strokeRect() {}, text() {}, fitText() {}, textBlock: () => 10 };
  const stack = [];
  const audio = { play() {}, music: { play() {} } };
  const game = { input, width, height, time: 0, style: { font: 'x' }, audio, pictures: { preload() {}, get: () => null } };
  game.scenes = { push: (s) => ((s.game = game), (s.manager = { get top() { return stack.at(-1); }, pop: () => stack.pop() }), stack.push(s), s.enter?.()) };
  const step = () => (input.update(), stack.at(-1)?.update(1 / 60), stack.at(-1)?.draw(r));
  const tap = (b) => (input.addTap(b.x + b.w / 2, b.y + b.h / 2), step());
  return { game, stack, step, tap, r };
}

test('Fille ou garçon : on doit choisir avant de valider ; tout tient à l’écran', () => {
  for (const [w, h] of [[192, 416], [192, 300], [320, 180], [320, 192]]) {
    const { game, stack, step, tap } = stage(w, h);
    const got = [];
    const scene = new HeroChoiceScene({ onOk: (s) => got.push(s) });
    game.scenes.push(scene);
    step();
    for (const b of [...scene.cards, scene.ok]) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${w}x${h}`);
    tap(scene.ok);
    assert.deepEqual(got, [], 'rien n’est choisi');
    tap(scene.cards[0]);
    tap(scene.ok);
    assert.deepEqual(got, ['f']);
    assert.equal(stack.length, 0);
  }
});

test('Accueil : « Jouer » reprend la partie du dernier joueur ; un nouveau venu crée son personnage', () => {
  const saves = store();
  const profiles = new ProfileStore(saves);
  const { game, stack, step } = stage(192, 416);
  const title = new TitleScene({ makeAdventure: () => ({ saves, profiles }) });
  game.scenes.push(title);
  step();
  assert.deepEqual(title.buttons.map((b) => b.id), ['play', 'copy']);
  const a = profiles.add({ name: 'Léo', age: 7, sex: 'g' });
  const b = profiles.add({ name: 'Zoé', age: 8, sex: 'f' });
  saves.save(autoSlot(profiles.slot(a.id)), { state: {} }, 1, '2026-12-28T10:00:00Z');
  saves.save(autoSlot(profiles.slot(b.id)), { state: {} }, 1, '2026-12-27T10:00:00Z');
  assert.equal(title.last.name, 'Léo');
  const started = [];
  title.start = (p, load) => started.push([p.name, load]);
  title.buttons.find((b) => b.id === 'play').go();
  assert.deepEqual(started, [['Léo', true]]);
  step();
  for (const h of title.hits) assert.ok(h.x >= 0 && h.x + h.w <= 192 && h.y + h.h <= 416);
  assert.equal(stack.length, 1);
});

test('Accueil : la barre du bas tient à l’écran, sans que deux boutons se chevauchent ; le lieu de la partie est dit', () => {
  for (const [w, h] of [[192, 416], [192, 300], [224, 180], [320, 192]]) for (const due of [false, true]) {
    const saves = store();
    const profiles = new ProfileStore(saves);
    const { game, step, tap } = stage(w, h);
    const title = new TitleScene({ makeAdventure: () => ({ saves, profiles }) });
    game.scenes.push(title);
    const fits = (n) => {
      assert.equal(title.hits.length, n);
      for (const b of title.hits) assert.ok(b.x >= 0 && b.y >= 0 && b.h >= 18 && b.x + b.w <= w && b.y + b.h <= h, `${w}x${h} ${JSON.stringify(b)}`);
      for (const a of title.hits) for (const b of title.hits) if (a.index < b.index) assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y || b.y + b.h <= a.y, `${w}x${h} ${JSON.stringify([a, b])}`);
    };
    step();
    fits(2);
    const p = profiles.add({ name: 'Zoé', age: 8, sex: 'f' });
    assert.equal(title.buttons.find((b) => b.id === 'play').sub, '');
    saves.save(autoSlot(profiles.slot(p.id)), { state: {}, mapId: 'givre' }, 1, '2026-12-28T10:00:00Z');
    title.backupDue = due;
    step();
    fits(due ? 7 : 6);
    assert.equal(title.buttons.find((b) => b.id === 'play').sub, 'Continuer : Le Mont Givré');
    let opened = 0;
    title.arena = () => opened++;
    tap(title.hits.find((b) => title.buttons[b.index].id === 'arena'));
    assert.equal(opened, 1);
  }
});

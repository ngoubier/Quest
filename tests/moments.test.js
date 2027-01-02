// GRANDS MOMENTS : trésor, pierre, boss, quête, défaite et fin ont chacun leur écran, sans jamais couper le fil du jeu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MomentScene, GameOverScene, EndScene, QuestSystem, GameState } from '../gameplay/index.js';
import { isTreasure, treasureMoment, questMoment } from '../gameplay/ui/moments.js';
import { AudioEngine } from '../engine/audio/Audio.js';
import { TREASURES, BEATEN, MOMENTS } from '../game/art/pictures.js';
import { ITEMS, MAPS } from '../game/data/index.js';
import { STONES } from '../game/data/worldmap.js';
import { SFX } from '../game/sounds.js';
import { fakeAudioCtx } from './fake-audio.js';

const fakeCtx = () => new Proxy({}, { get: (o, k) => o[k] ?? (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => ((o[k] = v), true) });
const fakeRenderer = (width, height) => ({ width, height, ctx: fakeCtx(), rect() {}, text() {}, fitText() {}, withAlpha: (a, f) => f(), measure: (t, s) => String(t).length * s * 0.52 });
const fakeAdv = (over = {}) => {
  const state = new GameState({ maxHp: 6 });
  return { state, cfg: { items: ITEMS, moments: { treasures: TREASURES, stones: STONES } }, questsHere: [], quests: { journal: () => [] }, itemDef: (i) => ITEMS[i] ?? {}, itemIcon: (i) => i, itemName: (i) => ITEMS[i].name ?? i, hasSave: () => false, game: null, ...over };
};
const show = (scene, played = []) => {
  const pressed = new Set();
  scene.game = { style: { font: 'x' }, time: 0, audio: { play: (n) => played.push(n) }, themes: { word: (k) => k } };
  scene.manager = { pop: () => played.push('fermé'), top: scene };
  const input = { taps: [], pressed: (a) => pressed.has(a), tappedIn: (b) => input.taps.some((t) => t.x >= b.x && t.x < b.x + b.w && t.y >= b.y && t.y < b.y + b.h), consumeTaps: () => (input.taps = []), consume: (a) => pressed.delete(a), validated: () => pressed.has('action'), cancelled: () => pressed.has('secondary') };
  Object.defineProperty(scene, 'input', { value: input });
  scene.enter();
  return { played, pressed, input };
};

test('Chaque trésor, chaque boss et chaque personnage a son image', () => {
  for (const m of MOMENTS) assert.ok(existsSync(new URL(`../game/img/moments/${m}.webp`, import.meta.url)), m);
  for (const t of TREASURES) assert.ok(ITEMS[t], `objet ${t}`);
  for (const [id, d] of Object.entries(ITEMS)) if (d.tool) assert.ok(TREASURES.includes(id), `outil ${id}`);
  for (const m of Object.values(MAPS)) for (const o of Object.values(m.objects ?? {})) if (o.type === 'boss') assert.ok(BEATEN.includes(o.sprite ?? 'boss'), o.sprite);
});

test('Trésor : grand écran la première fois seulement ; les cœurs de vie à chaque fois ; rien sans le réglage', () => {
  const adv = fakeAdv();
  adv.state.give('bomb', 10);
  assert.equal(isTreasure(adv, 'bomb', 10), true);
  adv.state.give('bomb', 2);
  assert.equal(isTreasure(adv, 'bomb', 2), false, 'il en avait déjà');
  assert.equal(isTreasure(adv, 'heart_container'), true);
  assert.equal(isTreasure(adv, 'apple'), false);
  assert.equal(isTreasure({ ...adv, cfg: {} }, 'bow'), false);
});

test('Pierre magique : le rang montre celles qu’on a', () => {
  const adv = fakeAdv();
  adv.state.give('stone_givre', 1);
  adv.state.give('stone_seve', 1);
  const m = treasureMoment(adv, 'stone_seve');
  assert.deepEqual(m.stones, ['givre', 'seve']);
  assert.match(m.text, /2 pierres sur 6/);
});

test('Un seul bouton : la suite du jeu reprend une fois, et pas avant d’avoir vu l’écran', () => {
  const adv = fakeAdv();
  let next = 0;
  const m = treasureMoment(adv, 'royal_map', () => next++);
  const { played, pressed } = show(m);
  assert.deepEqual(played, ['moment_treasure']);
  pressed.add('action');
  m.update(0.3);
  assert.equal(next, 0, 'trop tôt : le coup d’épée en cours ne ferme pas l’écran');
  m.update(0.5);
  assert.equal(next, 1);
  assert.ok(played.includes('fermé'));
});

test('Tous les écrans tiennent sur téléphone (droit, couché) et ordinateur, boutons compris', () => {
  const adv = fakeAdv();
  const scenes = [
    ...TREASURES.map((t) => () => treasureMoment(adv, t)),
    () => questMoment(adv, { title: 'La Pierre d’Aurore volée', reward: 'Rose te donne 20 pièces et un gâteau !' }),
    () => new GameOverScene(adv),
    () => new EndScene(adv, { title: 'Alia est libre !', message: 'Tu as sauvé le royaume d’Iris.', pic: 'moments/alia' }),
    () => new MomentScene(adv, { title: 'Victoire !', tone: 'boss', duo: 'beaten', name: 'Morgor, le Seigneur des Cendres, est vaincu !', next: 'Et maintenant : délivrer Alia' }),
  ];
  for (const [w, h] of [[192, 416], [192, 300], [234, 176], [356, 180], [256, 192]]) {
    for (const make of scenes) {
      const m = make();
      show(m);
      m.t = 1;
      m.draw(fakeRenderer(w, h));
      assert.equal(m.hits.length, m.buttons.length);
      for (const b of m.hits) assert.ok(b.x >= 0 && b.y >= 20 && b.x + b.w <= w && b.y + b.h <= h, `${m.title} ${m.name} ${w}x${h} ${JSON.stringify([b.y, b.h])}`);
    }
  }
});

test('Défaite : on ne peut pas l’annuler, « Réessayer » repart de l’entrée', () => {
  let again = 0;
  const m = new GameOverScene(fakeAdv({ restartLevel: () => again++ }));
  const { pressed } = show(m);
  pressed.add('secondary');
  m.update(1);
  assert.equal(again, 0);
  pressed.clear();
  pressed.add('action');
  m.update(0.1);
  assert.equal(again, 1);
});

test('Quête réussie : la récompense est donnée tout de suite et ses mots vont sur l’écran ; sans écran, petits messages', () => {
  const defs = [{ id: 'q', title: 'Le pont', steps: [{ goal: 'x', done: 'ok' }], rewards: [{ give: 'coin', count: 5 }, { toast: 'Le pont est réparé !' }] }];
  for (const big of [true, false]) {
    const state = new GameState({ maxHp: 6 });
    const toasts = [];
    const got = [];
    const ctx = { state, toast: (t) => toasts.push(t), collect: (i, n) => state.give(i, n), questDone: (q) => (got.push(q), big) };
    const qs = new QuestSystem(ctx, defs);
    qs.start('q');
    toasts.length = 0;
    state.setFlag('ok');
    assert.equal(state.count('coin'), 5);
    assert.equal(got.length, 1);
    assert.equal(got[0].reward, 'Le pont est réparé !');
    assert.deepEqual(toasts, big ? [] : ['Quête terminée : Le pont', 'Le pont est réparé !']);
  }
});

test('Sons : chaque moment a sa mélodie à plusieurs voix, et la musique se tait pendant ce temps', () => {
  for (const s of ['moment_treasure', 'moment_stone', 'moment_boss', 'moment_quest', 'moment_end']) assert.ok(SFX[s].solo > 0 && SFX[s].voices.length > 1, s);
  const a = new AudioEngine();
  const tones = [];
  a.ctx = fakeAudioCtx({ note: (f, when) => tones.push([f, when]) });
  a.ctx.currentTime = 10;
  a.play({ solo: 2, voices: [{ notes: [[400, 0.5], [500, 0.5]] }, { notes: [[0, 0.5], [200, 0.5]] }] });
  assert.equal(a.solo, 12);
  assert.deepEqual(tones, [[400, 10], [500, 10.5], [200, 10.5]]);
});

test('Pierre dans un coffre : le geste, puis son écran, puis l’histoire ; la quête ne se répète pas', () => {
  const src = readFileSync(new URL('../gameplay/AdventureScene.js', import.meta.url), 'utf8');
  const collect = src.slice(src.indexOf('  collect(item, n = 1'));
  assert.ok(collect.indexOf('this.pendingStory =') < collect.indexOf('this.state.give('), 'l’histoire est prête avant que la quête se termine');
  assert.match(src, /!this\.hero\?\.show && \(this\._playMoment\(dt\) \|\| this\._playStory\(\)\)/);
});

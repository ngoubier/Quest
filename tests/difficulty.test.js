import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameState, Enemy, Boss, Hero, AdventureScene, buildDifficulty, rememberDifficulty, latestSlot, autoSlot } from '../gameplay/index.js';
import { SaveStore } from '../engine/index.js';

/** Monde minimal : tout est visible, rien ne bloque. */
function fakeWorld(state, over = {}) {
  const adv = { state, power: () => false, toast() {}, spawnPickup() {}, gameOver: () => (adv.over = true), hero: null, ...over };
  const world = {
    adv,
    time: 0,
    game: { audio: { play() {} }, events: { emit() {} }, input: {} },
    camera: { view: { x: 0, y: 0, w: 256, h: 176 }, shake() {} },
    entities: [],
    add(e) {
      e.world = world;
      e.dead = false;
      world.entities.push(e);
      e.added?.(world);
      return e;
    },
    moveEntity: () => ({}),
  };
  return world;
}
const monster = (world, o = {}) => world.add(new Enemy({ x: 50, y: 50, hp: 4, speed: 20, behavior: () => {}, drops: [], ...o }));

test('Combats : le niveau monte avec les victoires, baisse avec les coups et la défaite', () => {
  const s = new GameState();
  const w = fakeWorld(s);
  for (let i = 0; i < 7; i++) monster(w).die();
  assert.equal(s.difficulty.combat, 0);
  monster(w).die();
  assert.equal(s.difficulty.combat, 1, '8 monstres sans être touché');
  const hero = w.add(new Hero(100, 100));
  const foe = monster(w);
  hero.hurt(1, null); // une chute ne compte pas
  assert.equal(s.difficulty.gauge, 0);
  s.hp = 6;
  for (let i = 0; i < 6; i++) (hero.invuln = 0), hero.hurt(1, foe);
  assert.ok(w.adv.over);
  assert.equal(s.difficulty.combat, 0, 'à terre : un seul niveau de moins');
  for (let i = 0; i < 9; i++) s.recordDefeat();
  assert.equal(s.difficulty.combat, -2, 'jamais en dessous');
  for (let i = 0; i < 99; i++) s.recordCombat(8);
  assert.equal(s.difficulty.combat, 2, 'jamais au-dessus');
});

test('Combats : un monstre prend le niveau du moment quand il apparaît, puis n’en change plus', () => {
  const s = new GameState();
  const w = fakeWorld(s);
  const at = (level) => {
    s.difficulty.combat = level;
    const e = monster(w);
    e.update(0.01);
    return [e.hp, e.speed, e.damage];
  };
  assert.deepEqual(at(0), [4, 20, 1]);
  assert.deepEqual(at(-2), [2, 15, 1]);
  assert.deepEqual(at(2), [6, 25, 2]);
  const e = monster(w);
  e.update(0.01);
  s.difficulty.combat = -2;
  e.update(0.01);
  assert.equal(e.hp, 6);
  const hidden = monster(w, { x: 900 });
  hidden.update(0.01);
  assert.equal(hidden.tuned, false, 'hors de l’écran : pas encore');
  // Boss : ses points de vie (et donc ses phases) restent les mêmes, son bouclier tombe plus longtemps.
  const boss = w.add(new Boss({ x: 50, y: 50, hp: 6 }));
  boss.update(0.01);
  assert.equal(boss.hp, 6);
  assert.ok(boss.openMax > 6 && boss.dashSpeed < 95);
});

test('Difficulté mémorisée : sauvegarde, ancienne partie, défaite puis rechargement', () => {
  const s = new GameState();
  s.profile = { age: 8 };
  const saves = new SaveStore('t', memory());
  const manual = s.toJSON();
  saves.save('p-a', { state: manual }, 1, '2026-01-02');
  saves.save(autoSlot('p-a'), { state: manual }, 1, '2026-01-01');
  s.recordDefeat();
  s.quiz.level = { maths: 1 };
  rememberDifficulty(saves, 'p-a', s);
  assert.equal(latestSlot(saves, 'p-a'), 'p-a', 'la sauvegarde la plus récente reste la même');
  const back = new GameState();
  back.load(saves.load('p-a').data.state);
  assert.equal(back.difficulty.combat, -1);
  assert.equal(back.effectiveAge('maths'), 9);
  // Partie d'avant cette version : niveau normal.
  const { difficulty, ...old } = manual;
  back.load(old);
  assert.deepEqual(back.difficulty, { combat: 0, gauge: 0 });
});

test('Recommencer le niveau garde la difficulté atteinte', () => {
  const state = new GameState();
  const levelSnapshot = state.toJSON();
  state.recordDefeat();
  const fake = { state, levelSnapshot, levelEntry: { mapId: 'm' }, loadMap() {}, game: { scenes: { fade: (f) => f() } } };
  AdventureScene.prototype.restartLevel.call(fake);
  assert.equal(state.difficulty.combat, -1);
});

test('Espace parents : niveau des combats et de chaque matière', () => {
  const s = new GameState();
  s.profile = { age: 8 };
  s.recordCombat(8);
  s.recordQuiz([1, 2, 3].map((i) => ({ id: `m${i}`, subject: 'maths', ok: true, prompt: 'p', answer: 'a' })));
  const d = buildDifficulty(s);
  assert.deepEqual(d.combat, { level: 1, label: 'Difficile' });
  assert.deepEqual(d.subjects.find((x) => x.id === 'maths'), { id: 'maths', name: 'Mathématiques', age: 9, asked: true });
  assert.equal(d.subjects.find((x) => x.id === 'histoire').asked, false);
});

function memory() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}

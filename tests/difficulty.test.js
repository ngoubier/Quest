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

test('Combats faciles : l’épée touche un monstre un peu à côté, mais pas les leviers', () => {
  const hits = (level, dy, enemy = true) => {
    const s = new GameState();
    s.difficulty.combat = level;
    const w = fakeWorld(s);
    w.query = (r, f) => w.entities.filter((e) => r.x < e.x + e.w && e.x < r.x + r.w && r.y < e.y + e.h && e.y < r.y + r.h && f(e));
    w.tilemap = { tileSize: 16, propAt: () => null };
    const hero = w.add(new Hero(100, 100, 'right'));
    let n = 0;
    const sword = hero.swordRect();
    // juste au-dessus de l'épée, à dy pixels
    w.add({ x: sword.x, y: sword.y - 10 - dy, w: 10, h: 10, has: (t) => enemy && t === 'enemy', onSwordHit: () => n++ });
    hero.startAttack();
    hero._swordHits();
    hero._swordHits();
    return n;
  };
  assert.deepEqual([hits(0, -2), hits(0, 2)], [1, 0], 'normal : la zone exacte, une fois par coup');
  assert.deepEqual([hits(-1, 5), hits(-1, 7)], [1, 0], 'facile');
  assert.deepEqual([hits(-2, 8), hits(-2, 10)], [1, 0], 'très facile');
  assert.deepEqual([hits(1, 2), hits(2, 2)], [0, 0], 'difficile');
  assert.equal(hits(-2, 2, false), 0, 'levier : zone exacte');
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

test('Défaite : on repart de l’entrée avec tous ses gains, et les monstres du niveau reviennent', () => {
  const state = new GameState();
  const levelEntry = { mapId: 'm', x: 10, y: 20 };
  state.setFlag('killed:m:1,1'); // vaincu avant d'entrer : reste vaincu
  const levelKills = new Set();
  const w = fakeWorld(state, { levelKills });
  monster(w, { uid: 'm:2,2' }).die();
  assert.equal(state.flag('killed:m:2,2'), true);
  state.give('coin', 12);
  for (const f of ['opened:m:4,4', 'killed:m:boss', 'relique']) state.setFlag(f);
  state.hp = 0;
  state.recordDefeat();
  const loaded = [];
  const fake = { state, levelKills, levelEntry, air: 0, loadMap: (...a) => loaded.push(a), game: { scenes: { fade: (f) => f() } } };
  AdventureScene.prototype.restartLevel.call(fake);
  assert.equal(state.count('coin'), 12);
  for (const f of ['opened:m:4,4', 'killed:m:boss', 'relique', 'killed:m:1,1']) assert.equal(state.flag(f), true, f);
  assert.equal(state.flag('killed:m:2,2'), false, 'le monstre est revenu');
  assert.equal(state.hp, state.maxHp);
  assert.equal(fake.air, null, 'bouteille d’oxygène remplie');
  assert.equal(state.difficulty.combat, -1, 'difficulté atteinte gardée');
  assert.deepEqual(loaded, [['m', levelEntry]]);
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

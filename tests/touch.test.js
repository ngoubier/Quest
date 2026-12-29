import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MenuScene, DialogScene, Input, createRng } from '../engine/index.js';
import { AdventureScene, GameState } from '../gameplay/index.js';
import { QuizScene } from '../gameplay/quiz/QuizScene.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { EXPLICATIONS } from '../content/quiz/explications.js';

// Écran de téléphone simulé : on dessine (pour connaître les zones), puis on touche.
function phone(scene) {
  const ctx = new Proxy({}, { get: () => () => ({}), set: () => true });
  const r = {
    width: 192, height: 300, ctx,
    measure: (t, size) => String(t).length * size * 0.5,
    withAlpha: (a, f) => f(), rect() {}, strokeRect() {}, text() {}, fitText() {}, textBlock: () => 10,
  };
  const input = new Input({ target: { addEventListener() {} } });
  const canvas = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 192, height: 300 }) };
  const stack = [scene];
  const game = {
    input, renderer: r, canvas, time: 0, width: 192, height: 300,
    style: { fontSize: 8, font: 'x', text: '#fff', dim: '#888', accent: '#fd0', box: '#000', border: '#555' },
    audio: { play() {} },
  };
  scene.game = game;
  scene.manager = { get top() { return stack.at(-1); }, pop: () => stack.pop() };
  scene.enter?.();
  const step = (dt = 0.5) => (input.update(), scene.update(dt), stack.includes(scene) && scene.draw(r));
  scene.draw(r);
  const tap = (b) => (input.addTap(b.x + b.w / 2, b.y + b.h / 2), step());
  return { tap, step, stack };
}

test('Menu : toucher une ligne la choisit ; toucher à côté ne fait rien', () => {
  const done = [];
  const menu = new MenuScene({ title: 'PAUSE', items: ['a', 'b', 'c'].map((label) => ({ label, onSelect: () => done.push(label), enabled: () => label !== 'c' })) });
  const { tap } = phone(menu);
  tap(menu.hits.find((h) => h.index === 1));
  tap({ x: 0, y: 0, w: 2, h: 2 });
  tap(menu.hits.find((h) => h.index === 2)); // ligne grisée
  assert.deepEqual(done, ['b']);
});

test('Menu trop long : ▼ fait défiler, sans valider', () => {
  const done = [];
  const menu = new MenuScene({ items: Array.from({ length: 40 }, (_, i) => ({ label: `${i}`, onSelect: () => done.push(i) })) });
  const { tap } = phone(menu);
  for (let k = 0; k < 9; k++) {
    const down = menu.hits.filter((h) => h.move && h.index > menu.index).at(-1);
    if (down) tap(down);
  }
  assert.deepEqual(done, []);
  tap(menu.hits.find((h) => !h.move && h.index === 39));
  assert.deepEqual(done, [39]);
});

test('Dialogue : toucher l’écran fait avancer, toucher un choix le valide', () => {
  const done = [];
  const d = new DialogScene(['Bonjour !', 'M’aideras-tu ?'], { choices: ['Oui', 'Non'].map((label) => ({ label, onSelect: () => done.push(label) })) });
  const { tap, step, stack } = phone(d);
  const anywhere = { x: 90, y: 20, w: 2, h: 2 };
  step();
  tap(anywhere);
  assert.equal(d.index, 1);
  tap(anywhere); // affiche tout le texte
  step();
  tap({ x: 2, y: 290, w: 2, h: 2 }); // à côté des choix : rien
  assert.deepEqual(done, []);
  tap(d.hits[1]);
  assert.deepEqual(done, ['Non']);
  assert.equal(stack.length, 0);
});

test('Questions : toucher une réponse la valide, toucher l’écran passe à la suite', () => {
  let end = null;
  const q = (id) => ({ id, subject: 'francais', type: 'choice', prompt: 'Il … un chien.', choices: ['a', 'à', 'as'], answer: 'a' });
  const quiz = new QuizScene({ questions: [q('1'), q('2')], onDone: (r) => (end = r) });
  const { tap, step } = phone(quiz);
  const anywhere = { x: 90, y: 100, w: 2, h: 2 };
  step();
  tap(quiz.optionHits[quiz.options.indexOf('a')]);
  assert.equal(quiz.phase, 'feedback');
  tap(anywhere);
  assert.equal(quiz.i, 1);
  step();
  tap(quiz.optionHits[quiz.options.indexOf('à')]);
  tap(anywhere);
  assert.equal(quiz.phase, 'summary');
  tap(anywhere);
  assert.deepEqual([end.correct, end.total], [1, 2]);
});

test('Menu pause de l’enfant : ni débogage, ni changement de classe', () => {
  let menu;
  const adv = {
    __proto__: AdventureScene.prototype, state: new GameState(), cfg: { questionBank: {} },
    bagItems: () => [], bagCapacity: () => 10,
    game: { audio: { muted: false }, scenes: { push: (m) => (menu = m) } },
  };
  adv.openMenu();
  const labels = menu.items.map((i) => menu._label(i));
  assert.ok(labels.includes('Reprendre') && labels.includes('Espace parents'));
  assert.equal(labels.some((l) => /Débogage|Classe/.test(l)), false);
});

test('Explications : chaque calcul a la sienne, et chaque texte correspond à une question', () => {
  const bank = frenchSchoolBank();
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  for (const [id, text] of Object.entries(EXPLICATIONS)) {
    assert.equal(byId.get(id)?.explain, text, id);
    assert.ok(text.length <= 110, `${id} : trop long`);
  }
  // Toutes les égalités écrites dans les explications des maths sont justes.
  const num = (t) => Number(t.replace(',', '.'));
  const calc = (e) => {
    const [first, ...rest] = e.split(/ ([+−×÷]) /);
    let v = num(first);
    for (let i = 0; i < rest.length; i += 2) {
      const n = num(rest[i + 1]);
      v = { '+': v + n, '−': v - n, '×': v * n, '÷': v / n }[rest[i]];
    }
    return v;
  };
  const rng = createRng(12);
  let checked = 0;
  for (let age = 6; age <= 10; age++) {
    for (const g of bank.generators) for (let k = 0; k < 400; k++) {
      const q = g.make(rng, age);
      assert.ok(q.explain, q.prompt);
      assert.ok(q.explain.length <= 110, q.explain);
      for (const [, left, right] of q.explain.replace(/(\d)\u00a0(?=\d)/g, '$1').matchAll(/(\d[\d,]*(?: [+−×÷] \d[\d,]*)+) = (\d+(?:,\d+)?)/g)) {
        assert.ok(Math.abs(calc(left) - num(right)) < 1e-9, q.explain);
        checked++;
      }
    }
  }
  assert.ok(checked > 1000);
});

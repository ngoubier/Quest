import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MenuScene, DialogScene, Input, createRng, keyboardShift } from '../engine/index.js';
import { AdventureScene, GameState } from '../gameplay/index.js';
import { QuizScene } from '../gameplay/quiz/QuizScene.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { toChoice } from '../content/quiz/qcm.js';
import { setButtons } from '../gameplay/script/buttons.js';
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

test('Mode Quiz : on feuillette en boucle, une réponse reste affichée, le bilan vient à la fin', () => {
  let end = null;
  const q = (id) => ({ id, subject: 'francais', type: 'choice', prompt: 'Il … un chien.', choices: ['a', 'à', 'as'], answer: 'a' });
  const quiz = new QuizScene({ questions: [q('1'), q('2'), q('3')], quittable: true, onDone: (r) => (end = r) });
  const { tap, step } = phone(quiz);
  const settle = () => { for (let k = 0; k < 4; k++) step(); };
  const swipe = (dx, ms = 300) => (quiz.onDrag(dx / 2), step(), quiz.onDrag(dx, { ms }), settle());
  settle();
  const order = [...quiz.options];
  swipe(-10, 900); // trop court : on reste
  assert.equal(quiz.i, 0);
  swipe(80); // avant la première : la dernière
  assert.equal(quiz.i, 2);
  swipe(-80); // après la dernière : la première
  assert.equal(quiz.i, 0);
  assert.deepEqual(quiz.options, order);
  tap(quiz.optionHits[quiz.options.indexOf('à')]);
  assert.equal(quiz.phase, 'feedback');
  swipe(-80);
  assert.deepEqual([quiz.i, quiz.phase], [1, 'ask']);
  swipe(80);
  assert.deepEqual([quiz.i, quiz.phase, quiz.res.given], [0, 'feedback', 'à']); // toujours répondue
  tap({ x: 90, y: 100, w: 2, h: 2 }); // toucher au milieu ne passe pas à la suite
  assert.equal(quiz.i, 0);
  swipe(80); // troisième, sans répondre à la deuxième
  tap(quiz.optionHits[quiz.options.indexOf('a')]);
  tap(quiz._foot('mid')); // Continuer : la question sans réponse
  assert.deepEqual([quiz.i, quiz.phase], [1, 'ask']);
  settle();
  tap(quiz.optionHits[quiz.options.indexOf('a')]);
  assert.ok(quiz.finished);
  tap(quiz._foot('mid'));
  assert.equal(quiz.phase, 'summary');
  tap(quiz._foot('left')); // Revoir
  assert.deepEqual([quiz.i, quiz.phase], [0, 'feedback']);
  settle();
  tap(quiz._foot('mid'));
  step();
  tap(quiz._foot('right')); // Terminer
  assert.deepEqual([end.correct, end.total, end.results.length], [2, 3, 3]);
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

test('Aventure au doigt : les questions à écrire deviennent des QCM, l’originale est gardée pour les révisions', () => {
  const bank = frenchSchoolBank();
  const ask = (questions) => {
    let quiz = null;
    const adv = { __proto__: AdventureScene.prototype, state: new GameState(), cfg: { toChoice: (q) => toChoice(q, { rng: createRng(3), questions: bank.questions }) }, game: { scenes: { push: (s) => (quiz = s) } } };
    adv._askQuestions(questions, null, () => {});
    return { quiz };
  };
  const written = bank.questions.find((q) => q.id === 'fr-contr-grand');
  const dictation = bank.questions.find((q) => q.type === 'dictation');
  const parent = { id: 'c1', subject: 'francais', type: 'text', prompt: 'Le nom du chat ?', answer: 'Filou', custom: true };
  try {
    setButtons('touch');
    const { quiz } = ask([written, dictation, parent]);
    assert.deepEqual(quiz.questions.map((q) => q.type), ['choice', 'choice', 'text']); // un parent ne donne que la bonne réponse
    const one = new QuizScene({ questions: quiz.questions.slice(0, 1) });
    phone(one);
    one._answer('gros');
    assert.deepEqual([one.res.ok, one.res.question.type, one.res.question.source], [false, 'text', undefined]);
    setButtons('keys');
    assert.deepEqual(ask([written, dictation]).quiz.questions.map((q) => q.type), ['text', 'dictation']); // clavier : on écrit
  } finally {
    setButtons('keys');
  }
});

test('Clavier du téléphone : l’écran remonte juste assez pour garder le champ et son bouton visibles', () => {
  const view = (height, offsetTop = 0, scale = 1) => ({ height, offsetTop, scale });
  assert.equal(keyboardShift(view(800), 500), 0); // pas de clavier
  assert.equal(keyboardShift(view(450), 400), 0); // clavier, mais le champ est au-dessus
  assert.equal(keyboardShift(view(450), 500), -50); // caché : on remonte
  assert.equal(keyboardShift(view(450, 200), 500), 150); // le navigateur a trop fait défiler : la question revient
  assert.equal(keyboardShift(view(450, 0, 2), 500), 0); // page agrandie
  assert.equal(keyboardShift(undefined, 500), 0);
});

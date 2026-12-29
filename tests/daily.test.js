import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdventureScene, GameState, dayKey, pickDaily } from '../gameplay/index.js';
import { QuizScene } from '../gameplay/quiz/QuizScene.js';
import { frenchSchoolBank, QUESTIONS_LIEUX } from '../content/quiz/index.js';
import { MAPS } from '../game/data/index.js';

const bank = frenchSchoolBank();
const wrong = (id, subject = 'maths') => ({ id, subject, ok: false, prompt: id, answer: 'x', question: { id, subject, type: 'text', prompt: id, answer: 'x', ages: [6, 10] } });

/** Scène d'aventure sans écran : on garde les dialogues et les écrans ouverts. */
function scene(state = new GameState()) {
  const log = { ask: [], say: [], toasts: [], scenes: [], saves: 0 };
  const adv = {
    __proto__: AdventureScene.prototype, state, _dailyCheck: true,
    cfg: { questionBank: bank, daily: { count: 3, perCorrect: 2, hints: 1 }, items: { coin: { bag: false }, hint: { bag: false } } },
    customQuestions: () => [], autosave: () => log.saves++,
    ask: (q, o) => log.ask.push({ q, ...o }), say: (t) => log.say.push(t), toast: (t) => log.toasts.push(t),
    game: { audio: { play() {} }, scenes: { push: (s) => log.scenes.push(s) } },
  };
  return { adv, log, state };
}

test('Défi du jour : les erreurs à revoir d’abord, puis les matières les moins travaillées', () => {
  const now = new Date(2026, 11, 29, 9).getTime();
  const s = new GameState();
  for (const id of ['maths', 'francais', 'histoire', 'geographie', 'anglais', 'dictee']) s.quiz.stats[id] = { ok: 5, total: 9 };
  s.recordQuiz([wrong('q1')], { now: new Date(2026, 11, 28, 18).getTime() });
  const { questions, reviews } = pickDaily({ state: s, bank, now });
  assert.equal(reviews, 1, 'ratée hier à 18 h : à revoir dès ce matin');
  assert.equal(questions[0].id, 'q1');
  assert.deepEqual(questions.slice(1).map((q) => q.subject).sort(), ['quotidien', 'sciences']);
  // Une question des parents, jamais plus, tant qu'elle n'a pas été vue.
  const custom = ['c1', 'c2'].map((id) => ({ id, subject: 'francais', type: 'text', prompt: id, answer: 'x', custom: true }));
  assert.deepEqual(pickDaily({ state: s, bank, custom, now }).questions.slice(0, 2).map((q) => q.id), ['q1', 'c1']);
  // Beaucoup d'erreurs : trois questions seulement, toutes à revoir.
  s.recordQuiz(['q2', 'q3', 'q4', 'q5'].map((id) => wrong(id)), { now: new Date(2026, 11, 28, 19).getTime() });
  assert.deepEqual([pickDaily({ state: s, bank, now }).questions.length, pickDaily({ state: s, bank, now }).reviews], [3, 3]);
  // Trois questions différentes à chaque âge.
  for (let age = 6; age <= 10; age++) for (let k = 0; k < 20; k++) {
    const t = new GameState();
    t.profile = { age };
    const qs = pickDaily({ state: t, bank, now }).questions;
    assert.equal(new Set(qs.map((q) => q.subject)).size, 3);
  }
});

test('Défi du jour : proposé une fois par jour, récompensé une fois, gardé dans la partie', () => {
  const { adv, log, state } = scene();
  assert.equal(adv._offerDaily(), true);
  assert.match(log.ask[0].q, /3 questions/);
  log.ask[0].choices[1].onSelect(); // plus tard
  adv._dailyCheck = true; // on change de carte
  assert.equal(adv._offerDaily(), false, 'pas redemandé le même jour');
  // Le menu pause le garde à disposition.
  adv.openDaily();
  log.ask[1].choices[0].onSelect();
  const quiz = log.scenes[0];
  assert.ok(quiz instanceof QuizScene);
  assert.equal(quiz.questions.length, 3);
  quiz.onDone({ correct: 2, total: 3, results: quiz.questions.map((q, i) => ({ id: q.id, subject: q.subject, ok: i > 0, prompt: q.prompt, answer: q.answer, question: q })) });
  assert.deepEqual([state.count('coin'), state.count('hint'), state.daily.count, log.saves], [4, 1, 1, 1]);
  assert.equal(Object.keys(state.quiz.review).length, 1, 'l’erreur reviendra');
  adv.openDaily();
  assert.equal(log.ask.length, 2, 'déjà fait');
  assert.match(log.say.at(-1), /demain/);
  const copy = new GameState();
  copy.load(JSON.parse(JSON.stringify(state.toJSON())));
  assert.equal(copy.daily.done, dayKey());
  // Le lendemain, il est de nouveau proposé. Une ancienne partie, sans suivi, l'accepte aussi.
  copy.daily.done = copy.daily.offered = '2000-01-01';
  assert.equal(scene(copy).adv._offerDaily(), true);
  const old = state.toJSON();
  delete old.daily;
  copy.load(old);
  assert.equal(scene(copy).adv._offerDaily(), true);
});

test('Questions des lieux : assez à chaque âge, expliquées, posées par un habitant du monde', () => {
  for (const q of QUESTIONS_LIEUX) {
    assert.ok(q.explain && q.explain.length <= 110, q.id);
    assert.ok(q.prompt.length <= 100 && q.choices.length === 3, q.id);
  }
  for (const [map, theme, subject] of [['temps', 'antiquite', 'histoire'], ['soleil', 'deserts', 'geographie'], ['marees', 'mer', 'sciences']]) {
    for (let age = 6; age <= 10; age++) {
      const n = QUESTIONS_LIEUX.filter((q) => q.theme === theme && age >= q.ages[0] && age <= q.ages[1]).length;
      assert.ok(n >= 6, `${theme} à ${age} ans : ${n}`);
    }
    const quizOf = (o) => JSON.stringify(o.dialogue ?? []).includes(`"theme":"${theme}"`);
    const npc = Object.values(MAPS[map].objects).find(quizOf);
    assert.equal(npc?.role, 'quiz', map);
    // Trois questions du lieu ; quand toutes ont été vues, le reste de la matière.
    const { adv, log, state } = scene();
    adv.quiz({ subject, theme, count: 3 }, () => {});
    assert.deepEqual(log.scenes[0].questions.map((q) => q.theme), [theme, theme, theme]);
    state.quiz.seen = QUESTIONS_LIEUX.map((q) => q.id);
    adv.quiz({ subject, theme, count: 3 }, () => {});
    assert.ok(log.scenes[1].questions.every((q) => q.subject === subject && !q.theme));
  }
});

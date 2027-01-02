import { QUESTIONS_PROGRAMMES } from '../content/quiz/programmes.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, Input } from '../engine/index.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { MATHS_KINDS } from '../content/quiz/maths.js';
import * as QCM from '../content/quiz/qcm.js';
import { Practice, QuizModeScene, QuizProgressScene, quizAnswers, checkAnswer } from '../gameplay/index.js';

const bank = frenchSchoolBank();
const AGES = [6, 7, 8, 9, 10];
function store() {
  const m = new Map();
  return { load: (k) => (m.has(k) ? { data: m.get(k) } : null), save: (k, d) => m.set(k, structuredClone(d)) };
}
const practice = (saves = store()) => new Practice({ bank, content: { ...QCM, topics: QCM.TOPICS }, saves, profile: { id: 'x' }, rng: createRng(4) });

test('Mode Quiz : chaque question de la banque devient un QCM, avec une seule bonne réponse', () => {
  const rng = createRng(1);
  for (const q of bank.questions) {
    const c = QCM.toChoice(q, { rng, questions: bank.questions });
    assert.ok(c, `${q.id} : il manque des mauvaises réponses dans qcm.js`);
    assert.ok(c.choices.includes(q.answer) && c.choices.length >= 2 && new Set(c.choices).size === c.choices.length, q.id);
    if (q.type !== 'choice') for (const w of c.choices.filter((x) => x !== q.answer)) assert.ok(!checkAnswer(q, w), `${q.id} : « ${w} » est aussi juste`);
  }
});

test('Mode Quiz : toutes les questions sont dans une classe et un thème', () => {
  const p = practice();
  const seen = new Set(AGES.flatMap((a) => p.pool(a)).map((q) => q.id));
  assert.equal(seen.size, bank.questions.length);
  for (const q of bank.questions) assert.ok(QCM.topicOf(q), q.id);
  const known = new Set(QCM.TOPICS.maths.flatMap((t) => t.kinds ?? []));
  for (const k of Object.values(MATHS_KINDS).flat()) assert.ok(known.has(k), `calcul sans thème : ${k}`);
});

test('Mode Quiz : une série respecte la classe et le thème, en QCM, sans doublon', () => {
  const p = practice();
  for (const age of AGES) for (const s of p.subjects) for (const t of [{ id: null }, ...p.topics(age, s)]) {
    const list = p.series({ age, subject: s, topic: t.id });
    assert.ok(list.length, `${age} ${s} ${t.id}`);
    assert.equal(new Set(list.map((q) => q.id)).size, list.length);
    for (const q of list) {
      assert.equal(q.type, 'choice');
      assert.equal(q.subject, s);
      assert.ok(q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length, `${q.prompt} ${q.choices}`);
      if (q.ages) assert.ok(age >= q.ages[0] && age <= q.ages[1]);
    }
  }
});

test('Mode Quiz : les progrès sont gardés ; une erreur se revoit jusqu’à être réussie', () => {
  const saves = store();
  const p = practice(saves);
  const [a, b] = p.series({ age: 8, subject: 'histoire' });
  p.record([{ id: a.id, ok: true, question: a }, { id: b.id, ok: false, question: b }]);
  const again = practice(saves);
  assert.equal(again.progress(8, 'histoire').done, 1);
  assert.deepEqual(again.review().map((q) => q.id), [b.id]);
  again.record([{ id: b.id, ok: true, question: b }]);
  assert.equal(practice(saves).review().length, 0);
});

test('Mode Quiz : classe, matière, thème, série, puis retour ; tout tient à l’écran', () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  for (const [width, height] of [[192, 416], [192, 300], [256, 180], [320, 192]]) {
    const r = { width, height, ctx, measure: (t, k) => String(t).length * k * 0.5, withAlpha: (x, f) => f(), rect() {}, strokeRect() {}, text() {}, fitText() {}, textBlock: () => 10 };
    const input = new Input({ target: { addEventListener() {} } });
    const pushed = [];
    const p = practice();
    const scene = new QuizModeScene({ practice: p, profile: { age: 8 } });
    scene.game = { input, width, height, time: 0, style: { font: 'x' }, audio: { play() {} }, scenes: { push: (s) => pushed.push(s) } };
    const step = () => (input.update(), scene.update(1 / 60), scene.draw(r));
    const tap = (b) => (input.addTap(b.x + b.w / 2, b.y + b.h / 2), step());
    const fits = () => scene.hits.forEach((b) => assert.ok(b.x >= 0 && b.y >= 0 && b.h >= 14 && b.x + b.w <= width && b.y + b.h <= height, `${width}x${height} ${JSON.stringify(b)}`));
    p.record([{ id: 'x', ok: false, question: { id: 'x' } }]); // le bouton « Revoir mes erreurs » prend sa place
    scene._refresh();
    step();
    fits();
    tap(scene.hits.find((b) => b.age === 10));
    assert.equal(scene.age, 10);
    for (const s of [...p.subjects, 'images']) {
      scene._open(s);
      step();
      fits();
      scene._open(null);
    }
    step();
    tap(scene.hits.find((b) => scene.items[b.index]?.id === 'maths'));
    assert.equal(scene.subject, 'maths');
    tap(scene.hits.find((b) => scene.items[b.index]?.id === 'tables'));
    assert.equal(pushed.length, 1);
    assert.equal(pushed[0].questions.length, 10);
    assert.equal(pushed[0].closable, 'screen');
  }
});

test('Mode Quiz : les questions des parents passent en premier, et s’oublient si elles sont supprimées', () => {
  const saves = store();
  const mine = [
    { id: 'c-1', subject: 'maths', type: 'text', ages: [6, 10], custom: true, prompt: '7 × 8 ?', answer: '56' },
    { id: 'c-2', subject: 'histoire', type: 'text', ages: [6, 10], custom: true, prompt: 'Notre rue ?', answer: 'Hugo' },
  ];
  saves.save('custom-x', mine);
  const p = practice(saves);
  const [m] = p.series({ age: 8, subject: 'maths' });
  assert.equal(m.id, 'c-1');
  assert.equal(m.type, 'choice');
  const list = p.series({ age: 8, subject: 'histoire' });
  assert.equal(list.length, 10);
  assert.equal(list[0].type, 'text');
  assert.ok(!p.pool(8, 'histoire', 'republique').some((q) => q.custom));
  p.record([{ id: 'c-2', ok: false, question: list[0] }]);
  assert.equal(practice(saves).review().length, 1);
  saves.save('custom-x', []);
  assert.equal(practice(saves).review().length, 0);
});

test('Mode Quiz : chaque thème est adapté à la classe, avec au moins trois nouveautés par an', () => {
  const p = practice();
  for (const s of [...p.subjects, 'images', 'ecoute']) for (const t of p._topics(s)) for (const age of [7, 8, 9, 10]) {
    const list = p.pool(age, s, t.id);
    const kinds = (a) => MATHS_KINDS[a].filter((k) => t.kinds?.includes(k));
    const newKinds = kinds(age).filter((k) => !kinds(age - 1).includes(k));
    if (!list.length && !kinds(age).length) continue; // thème absent de cette classe
    const fresh = list.filter((q) => q.ages[0] === age);
    assert.ok(t.images || newKinds.length || fresh.length >= 3, `${s} ${t.id}, ${age} ans : ${fresh.length} question(s) nouvelle(s)`);
    // Une série commence par les nouveautés de la classe.
    if (!t.kinds && !t.images && fresh.length) assert.equal(p.series({ age, subject: s, topic: t.id })[0].ages[0], age);
  }
  for (const s of p.subjects) for (const q of p.series({ age: 6, subject: s })) assert.ok(q.choices.length <= 3, q.id);
});

test('Mode Quiz : on revoit les erreurs de sa classe', () => {
  const p = practice();
  const [a] = p.series({ age: 6, subject: 'images' });
  const [b] = p.series({ age: 10, subject: 'images' });
  p.record([a, b].map((q) => ({ id: q.id, ok: false, question: q })));
  assert.deepEqual(p.review(10, 10).map((q) => q.id), [b.id]);
  assert.equal(p.review().length, 2);
});

test('Mode Quiz : dans « En images », tout est en image', () => {
  const p = practice();
  for (const age of AGES) for (const t of p.topics(age, 'images')) for (const q of p.series({ age, subject: 'images', topic: t.id })) {
    assert.equal(typeof q.image, 'object', `${t.id} ${q.id}`);
    assert.equal(q.type, 'choice');
  }
  const all = p.modes.images;
  for (const q of all.questions) assert.equal(all.topics.filter((t) => t.test(q)).length, 1, q.id);
});

test('Mode Quiz : « Écoute l’anglais » ne montre pas le mot avant la réponse', () => {
  const p = practice();
  for (const age of AGES) assert.ok(p.pool(age, 'ecoute').length >= 10, `${age}`);
  for (const q of p.modes.ecoute.questions) {
    assert.ok(q.listen && !/[…«»]/.test(q.listen), q.id);
    assert.ok(!q.prompt.includes(`« ${q.listen}`) && !new RegExp(`\\b${q.listen.replace('?', '')}\\b`).test(q.prompt), q.id);
    assert.equal(q.image, undefined);
    assert.ok(q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length, `${q.id} ${q.choices}`);
  }
});

test('Programmes récents : réponses lisibles sur un petit écran, « Vivre ensemble » dans chaque classe', () => {
  for (const q of QUESTIONS_PROGRAMMES) {
    for (const c of q.choices) assert.ok(c.length <= 34, `${q.id} : ${c}`);
    assert.ok(q.explain.length <= 110, q.id);
  }
  for (const age of AGES) assert.ok(QUESTIONS_PROGRAMMES.filter((q) => q.topic === 'citoyen' && q.ages[0] === age).length >= 5, `${age} ans`);
});

test('Calculs et images fabriqués : tous deviennent un QCM (téléphone sans clavier)', () => {
  const rng = createRng(7);
  for (const g of bank.generators) for (let age = g.ages[0]; age <= g.ages[1]; age++) for (let k = 0; k < 400; k++) {
    const q = { type: 'text', ...g.make(rng, age) };
    const c = QCM.toChoice(q, { rng, questions: bank.questions });
    assert.ok(c?.choices.includes(q.answer) && new Set(c.choices).size >= 2, `${q.prompt} → ${q.answer}`);
    if (q.type !== 'choice') for (const w of c.choices.filter((x) => x !== q.answer)) assert.ok(!checkAnswer(q, w), `${q.prompt} : « ${w} » est aussi juste`);
  }
});

const DAY = 864e5;
const NOW = new Date(2027, 0, 6, 15).getTime(); // un mercredi
const answer = (part, ok, age = 8) => ({ id: `t-${Math.random()}`, ok, question: { id: 't', subject: part, part, age } });

test('Progrès du Quiz : jours, semaines et évolution, gardés après chaque réponse', () => {
  const saves = store();
  const p = practice(saves);
  const give = (daysAgo, n, ok, part = 'maths', age = 8) => p.record(Array.from({ length: n }, (_, k) => answer(part, k < ok, age)), NOW - daysAgo * DAY);
  give(0, 4, 3);
  give(1, 2, 2, 'images');
  give(3, 10, 5); // dimanche : la semaine d'avant
  give(36, 20, 8);
  const again = practice(saves);
  assert.deepEqual(again.lastDays(7, NOW).map((d) => d.n), [0, 0, 0, 10, 0, 2, 4]);
  assert.deepEqual(again.lastWeeks(6, NOW).map((w) => [w.n, w.ok]), [[20, 8], [0, 0], [0, 0], [0, 0], [10, 5], [6, 5]]);
  assert.equal(again.lastWeeks(6, NOW).at(-1).date.getDay(), 1);
  const t = again.trend(8, 'maths', NOW);
  assert.deepEqual([t.n, t.ok, t.before], [34, 16, 0.4]);
  assert.ok(Math.abs(t.rate - 8 / 14) < 1e-9);
  assert.equal(again.trend(8, 'images', NOW).rate, null, 'trop peu de réponses');
  assert.equal(again.trend(9, 'maths', NOW).n, 0, 'une autre classe');
  assert.equal(quizAnswers(saves.load('quiz-x').data), 36);
});

test('Progrès du Quiz : après un an, les réponses s’ajoutent en un seul total', () => {
  const saves = store();
  const p = practice(saves);
  p.record([answer('maths', true)], NOW - 500 * DAY);
  p.record([answer('maths', false)], NOW - 400 * DAY);
  p.record([answer('maths', true)], NOW);
  assert.equal(Object.keys(saves.load('quiz-x').data.days).length, 2);
  assert.deepEqual([p.answers().n, p.answers().ok], [3, 2]);
});

test('Progrès du Quiz : une ancienne sauvegarde (sans jours) garde ses réussites', () => {
  const saves = store();
  saves.save('quiz-x', { ok: [bank.questions[0].id], missed: {} });
  const p = practice(saves);
  assert.equal(p.ok.size, 1);
  assert.equal(p.answers().n, 0);
});

test('Progrès du Quiz : l’enfant et le parent ; tous les onglets tiennent à l’écran', () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  const saves = store();
  const p = practice(saves);
  for (const age of AGES) for (const q of p.series({ age, count: 12 })) p.record([{ id: q.id, ok: q.id.length % 2 === 0, question: q }], NOW - age * DAY);
  for (const [width, height] of [[192, 416], [192, 300], [256, 180], [320, 192]]) for (const parent of [false, true]) {
    const low = (y, size = 8) => assert.ok(y >= 0 && y + size <= height, `${width}x${height} : ${y}`);
    const r = { width, height, ctx, measure: (t, k) => String(t).length * k * 0.5, withAlpha: (x, f) => f(), rect() {}, strokeRect() {}, text: (t, x, y, o) => low(y, o.size), fitText: (t, x, y, w, o) => low(y, o.size), textBlock: (t, x, y) => (low(y), 10) };
    const input = new Input({ target: { addEventListener() {} } });
    const scene = new QuizProgressScene({ practice: p, profile: { name: 'Lou', age: 8 }, parent, now: NOW });
    scene.game = { input, width, height, time: 0, style: { font: 'x' }, audio: { play() {} } };
    const tap = (b) => (input.addTap(b.x + b.w / 2, b.y + b.h / 2), input.update(), scene.update(1 / 60), scene.draw(r));
    scene.draw(r);
    assert.equal(scene.tabs.length, parent ? 4 : 2);
    for (let t = 0; t < scene.tabs.length; t++) {
      tap(scene.hits[t]);
      assert.equal(scene.tab, t);
      scene.hits.forEach((b) => assert.ok(b.x >= 0 && b.h >= 11 && b.x + b.w <= width && b.y + b.h <= height));
      if (scene.kind === 'subjects') (tap(scene.hits.find((b) => b.go.age === 10)), assert.equal(scene.age, 10));
      if (scene.kind === 'missed' && scene.pages > 1) (tap(scene.hits.at(-1)), assert.equal(scene.page, 1));
    }
  }
});

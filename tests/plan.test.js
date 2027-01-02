import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../engine/index.js';
import { Practice } from '../gameplay/index.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { MATHS_KINDS } from '../content/quiz/maths.js';
import * as QCM from '../content/quiz/qcm.js';
import { PLAN, matiereDe, nivDe } from '../content/apprendre/plan.js';
import { MATIERES } from '../game/apprendre/progres.js';
import { idsQuiz, melangeDe, serieDe } from '../game/apprendre/series.js';

const bank = frenchSchoolBank();
const practice = (custom = []) => new Practice({ bank, content: { ...QCM, topics: QCM.TOPICS }, saves: { load: (k) => (k === 'custom-x' ? { data: custom } : null), save() {} }, profile: { id: 'x', age: 8 }, rng: createRng(4) });
const THEMES = PLAN.flatMap((m) => m.themes);

test('Plan commun : chaque question de la banque est dans un thème, et un seul', () => {
  const P = practice();
  const vues = THEMES.flatMap((t) => idsQuiz(P, t)).filter((i) => !/^(ecoute:|pays-)/.test(i));
  assert.equal(new Set(vues).size, vues.length, 'une question dans deux thèmes');
  assert.equal(vues.length, bank.questions.length);
  assert.equal(new Set(THEMES.flatMap((t) => idsQuiz(P, t)).filter((i) => i.startsWith('ecoute:'))).size, P.modes.ecoute.questions.length);
});

test('Plan commun : chaque calcul fabriqué est dans un thème', () => {
  const kinds = new Set(THEMES.flatMap((t) => t.questions.flatMap((z) => z.kinds ?? QCM.TOPICS[z[0]]?.find((x) => x.id === z[1])?.kinds ?? [])));
  for (const k of Object.values(MATHS_KINDS).flat()) assert.ok(kinds.has(k), k);
});

test('Plan commun : un niveau caché, une couleur et un dessin pour chaque thème', () => {
  for (const t of THEMES) {
    assert.ok(MATIERES[t.niv], t.nom);
    assert.ok(t.activites.length || t.art, t.nom);
  }
  assert.equal(new Set(PLAN.map((m) => m.c)).size, PLAN.length);
});

test('Séries : dix questions à chaque niveau dans chaque thème, sans doublon, du niveau d’abord', () => {
  for (const t of THEMES) for (let age = 6; age <= 10; age++) {
    const P = practice(), l = serieDe(P, [t], () => age);
    assert.equal(l.length, 10, `${t.nom} ${age}`);
    assert.equal(new Set(l.map((q) => q.id)).size, 10);
    for (const q of l) assert.ok(q.choices.includes(q.answer) && q.part && nivDe(q) === t.niv, q.id);
    const loin = l.map((q) => Math.abs(q.age - age)); // « Fractions » au CP : rien avant le CE1
    assert.deepEqual(loin, [...loin].sort(), `${t.nom} ${age} : le niveau de l’enfant d’abord`);
  }
});

test('Séries : tout mélanger touche à toutes les matières, et les questions des parents passent devant', () => {
  const seule = { id: 'c-1', subject: 'histoire', type: 'text', ages: [6, 10], custom: true, prompt: 'Notre rue ?', answer: 'Hugo' };
  const P = practice([seule]), l = melangeDe(P, PLAN, () => 8);
  assert.equal(l.length, 10);
  assert.equal(l[0].id, 'c-1');
  assert.equal(new Set(l.slice(1).map((q) => q.niv)).size, 7);
  const h = melangeDe(P, [PLAN.find((m) => m.id === 'histoire')], () => 8);
  assert.equal(h[0].id, 'c-1');
  assert.ok(h.every((q) => matiereDe(q).id === 'histoire'));
  assert.ok(melangeDe(P, [PLAN.find((m) => m.id === 'maths')], () => 8).every((q) => !q.custom));
  P.record([{ id: 'c-1', ok: true, question: seule }]);
  assert.ok(melangeDe(P, PLAN, () => 8).every((q) => !q.custom));
});

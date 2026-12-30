import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, normalize, parseNumber, QuestionBank, GameState, runActions, createRngForTests } from './helpers.js';
import { frenchSchoolBank, QUESTIONS_FR, QUESTIONS_FRANCAIS_PROGRAMME, QUESTIONS_HISTOIRE_PROGRAMME, QUESTIONS_MONDE_PROGRAMME, MATHS_GENERATOR } from '../content/quiz/index.js';

test('Réponses : tolérance sur la forme, pas sur le fond', () => {
  const img = { type: 'text', answer: 'éléphant', image: '🐘' };
  assert.ok(checkAnswer(img, 'Éléphant'));
  assert.ok(checkAnswer(img, '  un elephant '), 'article + accent oublié');
  assert.ok(checkAnswer(img, "l'éléphant"));
  assert.ok(!checkAnswer(img, 'elefant'));
  const conj = { type: 'text', answer: 'avons mangé', strictAccents: true };
  assert.ok(checkAnswer(conj, 'Avons mangé'));
  assert.ok(!checkAnswer(conj, 'avons mange'), 'en conjugaison, l’accent compte');
  assert.ok(checkAnswer({ type: 'text', answer: '3,8' }, '3.8'));
  assert.ok(checkAnswer({ type: 'text', answer: '1000' }, '1 000'));
  assert.ok(checkAnswer({ type: 'choice', answer: 'a', choices: ['a', 'à'] }, 'a'));
  assert.ok(!checkAnswer({ type: 'choice', answer: 'a', choices: ['a', 'à'] }, 'à'));
  assert.ok(!checkAnswer({ type: 'text', answer: 'chat' }, null));
  assert.equal(normalize('  Le  Mont Blanc ! ', { articles: true }), 'mont blanc');
  // Réponses numériques : par valeur, unité tolérée.
  assert.ok(checkAnswer({ type: 'text', answer: '3,70' }, '3,7 €'));
  assert.ok(checkAnswer({ type: 'text', answer: '3,70' }, '3.70 euros'));
  assert.ok(checkAnswer({ type: 'text', answer: '16' }, '16 cm'));
  assert.ok(!checkAnswer({ type: 'text', answer: '16' }, '61'));
});

test('Banque : toutes les questions sont valides et chaque âge a de quoi jouer', () => {
  const bank = frenchSchoolBank(); // lève une erreur si une question est mal formée
  assert.ok(QUESTIONS_FR.length >= 100);
  const all = bank.questions;
  assert.ok(all.length >= 700, 'une grande banque, pour éviter les répétitions');
  const ids = new Set(all.map((q) => q.id));
  assert.equal(ids.size, all.length, 'identifiants uniques');
  for (const q of all) if (q.type === 'choice') assert.equal(new Set(q.choices).size, q.choices.length, `choix en double : ${q.id}`);
  // Chaque matière a assez de questions à chaque âge.
  for (let age = 6; age <= 10; age++) {
    for (const [subject, min] of Object.entries({ francais: 60, histoire: 10, geographie: 10, sciences: 15, anglais: 15, quotidien: 20, dictee: 20 })) {
      const n = all.filter((q) => q.subject === subject && age >= q.ages[0] && age <= q.ages[1]).length;
      assert.ok(n >= min, `${subject} à ${age} ans : ${n} questions`);
    }
  }
  // Le temps qui passe (jours, mois, saisons) est en Vie quotidienne, pas en Histoire.
  for (const q of all) if (q.subject === 'histoire') assert.ok(!/\b(jours?|mois|saisons?|semaine)\b/i.test(q.prompt) || /fête|célèbre/i.test(q.prompt), `mal rangée en histoire : ${q.prompt}`);
  for (let age = 6; age <= 10; age++) {
    for (const subject of ['maths', 'francais', 'histoire', 'geographie', 'sciences']) {
      const qs = bank.pick({ age, subject, count: 3 });
      assert.ok(qs.length >= 1, `${age} ans / ${subject}`);
      for (const q of qs) assert.equal(q.subject, subject);
    }
  }
});

test('Banque : évite les questions déjà vues', () => {
  const bank = new QuestionBank({
    questions: [1, 2, 3, 4].map((i) => ({ id: `q${i}`, subject: 'x', ages: [8, 8], prompt: `Q${i}`, answer: 'a' })),
  });
  const qs = bank.pick({ age: 8, count: 2, seen: ['q1', 'q2'], rng: createRngForTests(3) });
  assert.deepEqual(qs.map((q) => q.id).sort(), ['q3', 'q4']);
});

test('Maths générées : la réponse attendue est juste (vérifiée par calcul)', () => {
  const rng = createRngForTests(42);
  for (let age = 6; age <= 10; age++) {
    for (let i = 0; i < 300; i++) {
      const q = MATHS_GENERATOR.make(rng, age);
      if (q.type === 'choice') assert.ok(q.choices.includes(q.answer), q.prompt);
      const flat = (t) => t.replace(/\u00a0/g, ''); // « 45 312 » -> « 45312 »
      const m = flat(q.prompt).match(/^([\d,]+) ([+−×÷]) ([\d,]+) = \?$/);
      if (m) {
        const n = (s) => Number(s.replace(',', '.'));
        const [a, b] = [n(m[1]), n(m[3])];
        const r = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]];
        assert.ok(Math.abs(r - n(flat(q.answer))) < 1e-9, `${q.prompt} → ${q.answer}`);
        assert.ok(r >= 0 && Number.isFinite(r));
      }
      const half = q.prompt.match(/moitié de (\d+)/);
      if (half) assert.equal(parseNumber(q.answer), Number(half[1]) / 2);
      if (typeof q.image === 'string') assert.equal([...q.image].length, Number(q.answer));
      if (q.image?.money && q.prompt.startsWith('Combien d’euros')) {
        const cents = q.image.money.reduce((t, v) => t + Math.round(v * 100), 0);
        const goal = q.prompt.match(/pour faire (\d+) €/); // combien manque-t-il ?
        assert.equal(Math.round(parseNumber(q.answer) * 100), goal ? goal[1] * 100 - cents : cents, q.answer);
      }
      if (q.image?.clock) {
        const later = Number(q.prompt.match(/dans (\d+) minutes/)?.[1] ?? 0);
        const total = q.image.clock[0] * 60 + q.image.clock[1] + later;
        const [h, m] = [((Math.floor(total / 60) - 1) % 12) + 1, total % 60];
        assert.equal(q.answer, m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`);
        assert.equal(new Set(q.choices).size, q.choices.length, 'choix distincts');
      }
      const pct = q.prompt.match(/(\d+) % de (\d+)/);
      if (pct) assert.equal(Number(q.answer), (Number(pct[1]) * Number(pct[2])) / 100);
      const per = q.prompt.match(/rectangle de (\d+) cm sur (\d+) cm \(en cm\)/);
      if (per) assert.equal(Number(q.answer), 2 * (Number(per[1]) + Number(per[2])));
      if (q.type === 'choice') assert.equal(new Set(q.choices).size, q.choices.length, `choix distincts : ${q.prompt}`);
    }
  }
});

test('Maths : chaque classe suit son programme', () => {
  const rng = createRngForTests(5);
  const num = (s) => Number(s.replace(/\u00a0/g, '').replace(',', '.'));
  const frac = (s) => s.split('/').map(Number).reduce((a, b) => a / b);
  const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, why);
  const all = {};
  for (let age = 6; age <= 10; age++) {
    all[age] = Array.from({ length: 1500 }, () => MATHS_GENERATOR.make(rng, age));
    for (const q of all[age]) {
      const p = q.prompt;
      const why = `${p} → ${q.answer} (${q.choices})`;
      let m;
      if (p.startsWith('Quel nombre est le plus grand')) assert.equal(num(q.answer), Math.max(...q.choices.map(num)), why);
      if (p.startsWith('Quelle fraction est la plus grande')) assert.equal(frac(q.answer), Math.max(...q.choices.map(frac)), why);
      if ((m = p.match(/^(\d+) ([+×]) \? = (\d+)$/))) assert.equal(m[2] === '+' ? +m[1] + num(q.answer) : m[1] * num(q.answer), +m[3], why);
      if ((m = p.match(/^(\d+\/\d+) ([+−]) (\d+\/\d+) = \?$/))) near(frac(m[1]) + (m[2] === '+' ? 1 : -1) * frac(m[3]), frac(q.answer), why);
      // une seule bonne réponse, même quand deux fractions s'écrivent autrement
      if (/\/\d/.test(q.answer)) assert.equal(q.choices.filter((c) => Math.abs(frac(c) - frac(q.answer)) < 1e-9).length, 1, why);
      if ((m = p.match(/égale à (\d+\/\d+)/))) near(frac(m[1]), frac(q.answer), why);
      if ((m = p.match(/écrit-on (\d+\/\d+)/))) (near(frac(m[1]), num(q.answer), why), assert.equal(q.choices.filter((c) => num(c) === num(q.answer)).length, 1, why));
      if ((m = p.match(/les (\d+\/\d+) de (\d+)/))) near(frac(m[1]) * m[2], num(q.answer), why);
      if ((m = p.match(/^On range (\d+) œufs dans des boîtes de (\d+)/))) assert.equal(num(q.answer), m[1] % m[2], why);
      if ((m = p.match(/^(\d+) min (\d+) s =/))) assert.equal(num(q.answer), m[1] * 60 + +m[2], why);
      if ((m = p.match(/^(\d+) pains coûtent (\d+) €. Combien coûtent (\d+)/))) near((m[2] / m[1]) * m[3], num(q.answer), why);
      if ((m = p.match(/^Dans (.+), quel est le chiffre des (.+) \?$/))) {
        const r = ['unités', 'dizaines', 'centaines', 'unités de mille', 'dizaines de mille', 'centaines de mille'].indexOf(m[2]);
        assert.equal(num(q.answer), Math.floor(num(m[1]) / 10 ** r) % 10, why);
      }
    }
  }
  const some = (age, re) => all[age].some((q) => re.test(q.prompt));
  assert.ok(some(6, /^([6-9]|10) \+ ([6-9]|10) = /), 'CP : sommes au-delà de 10');
  assert.ok(some(7, /^[6-9] × [6-9] = /), 'CE1 : toutes les tables');
  assert.ok(some(7, /\d\/\d/) && some(8, /fraction est égale/), 'fractions dès le CE1');
  assert.ok(some(8, /^\d{4} \+/) && some(8, /÷/), 'CE2 : milliers et division');
  assert.ok(some(9, /^\d+,\d\d? [+−]/) && some(9, /\d{3}\u00a0\d{3}/), 'CM1 : décimaux et grands nombres');
  assert.ok(some(10, /^\d+ ÷ [245] = /) && some(10, /secondes/), 'CM2 : division décimale, secondes');
  for (let age = 6; age <= 9; age++) assert.ok(!some(age, /min \d+ s/));
  for (let age = 6; age <= 10; age++) assert.ok(!some(age, /%/), 'pourcentages : en 6e');
  for (const age of [6, 7, 8]) assert.ok(!all[age].some((q) => /\d,\d/.test(q.prompt)), 'pas de décimaux avant le CM1');
});

test('Français : chaque temps commence dans la bonne classe', () => {
  const qs = frenchSchoolBank().questions.filter((q) => q.subject === 'francais');
  const from = (re) => qs.filter((q) => re.test(q.prompt)).map((q) => q.ages[0]);
  for (const re of [/au futur\)/, /à l’imparfait\)/, /au passé composé\)/]) assert.equal(Math.min(...from(re)), 7, `CE1 : ${re}`);
  for (const re of [/au passé simple\)/, /plus-que-parfait\)/]) assert.deepEqual([...new Set(from(re))], [10], `CM2 : ${re}`);
  // Verbes du 2e groupe à partir du CM1, verbes irréguliers à partir du CE2.
  for (const q of qs) {
    if (/\((finir|choisir|grandir)\)/.test(q.prompt)) assert.ok(q.ages[0] >= 9, q.prompt);
    if (/\((faire|aller|dire|venir|pouvoir|voir|vouloir|prendre)\)/.test(q.prompt)) assert.ok(q.ages[0] >= 8, q.prompt);
  }
  for (const q of QUESTIONS_FRANCAIS_PROGRAMME) assert.ok(q.explain.length <= 110, `${q.id} : ${q.explain.length}`);
});

test('Histoire : chaque période est posée dans la classe qui l’étudie', () => {
  const byId = new Map(frenchSchoolBank().questions.map((q) => [q.id, q]));
  const starts = { 'hist-siecle': 7, 'img-frise-l-antiquite': 7, 'hist-alesia': 8, 'hist-jeanne': 8, 'hist-prog-hugues-capet': 8, 'hist-paysans': 9, 'hist-ddhc': 9, 'hist-prog-edit-nantes': 9, 'hist-napoleon': 10, 'hist-prog-18-juin': 10 };
  for (const [id, age] of Object.entries(starts)) assert.equal(byId.get(id)?.ages[0], age, id);
  for (const q of QUESTIONS_HISTOIRE_PROGRAMME) assert.ok(q.explain.length <= 110, `${q.id} : ${q.explain.length}`);
});

test('Géographie, sciences, anglais : chaque sujet commence dans la classe qui l’étudie', () => {
  const byId = new Map(frenchSchoolBank().questions.map((q) => [q.id, q]));
  const starts = { 'img-continent-asie': 6, 'img-ocean-l-ocean-indien': 6, 'img-boussole-est': 6, 'geo-nil': 7, 'lieu-deserts-sahara': 7, 'geo-loire': 8, 'geo-prog-rhin': 8, 'geo-prog-maroni': 8, 'geo-prog-cables': 9, 'geo-regions': 10, 'geo-prog-ue-27': 10, 'sci-thermometre': 6, 'sci-etats': 7, 'sci-pile': 7, 'sci-prog-mue': 8, 'sci-prog-pleine-lune': 9, 'sci-prog-filtration': 9, 'sci-terre-soleil': 10, 'sci-prog-meteo-climat': 10, 'en-prog-my-name': 6, 'en-prog-like-cats': 7 };
  for (const [id, age] of Object.entries(starts)) assert.equal(byId.get(id)?.ages[0], age, id);
  assert.equal(byId.get('geo-regions').answer, '18');
  for (const q of QUESTIONS_MONDE_PROGRAMME) assert.ok(q.explain.length <= 110, `${q.id} : ${q.explain.length}`);
});

test('Action quiz : récompense par bonne réponse puis succès / échec', () => {
  const s = new GameState();
  const log = [];
  const ctx = {
    state: s,
    say: (t, { onClose }) => (log.push(t), onClose()),
    collect: (item, n) => s.give(item, n),
    announce: (item, n, next) => (log.push(`+${n} ${item}`), next()),
    quiz: (spec, done) => done({ correct: 2, total: 3, results: [] }),
  };
  runActions([{ quiz: { count: 3, pass: 2 }, perCorrect: { give: 'coin', count: 2 }, success: [{ setFlag: 'ok' }], failure: [{ setFlag: 'ko' }] }], ctx);
  assert.equal(s.count('coin'), 4);
  assert.ok(s.flag('ok') && !s.flag('ko'));
  runActions([{ quiz: { count: 3 }, success: [{ setFlag: 'parfait' }], failure: [{ setFlag: 'rate' }] }], ctx);
  assert.ok(s.flag('rate'), 'pass vaut count par défaut : 2/3 ne suffit pas');
});

test('Statistiques de questions sauvegardées', () => {
  const s = new GameState();
  s.recordQuiz([
    { id: 'a', subject: 'maths', ok: true },
    { id: 'gen:maths:1+1', subject: 'maths', ok: false },
  ]);
  assert.deepEqual(s.quiz.stats.maths, { ok: 1, total: 2 });
  assert.deepEqual(s.quiz.seen, ['a'], 'les questions générées ne sont pas mémorisées');
  const copy = new GameState();
  copy.load(JSON.parse(JSON.stringify(s.toJSON())));
  assert.deepEqual(JSON.parse(JSON.stringify(copy.quiz)), JSON.parse(JSON.stringify(s.quiz)));
});

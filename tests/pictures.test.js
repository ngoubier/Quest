// Questions en images : chaque image se dessine, tient dans sa place, et la question est juste.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS_IMAGES, IMAGES_GENERATOR, frenchSchoolBank } from '../content/quiz/index.js';
import { drawPicture, describePicture, isBig, CITIES } from '../gameplay/quiz/pictures.js';
import { checkAnswer } from '../gameplay/quiz/answers.js';
import { createRng, wrapText } from '../engine/index.js';

/** Faux dessin : retient les textes et vérifie qu'aucune coordonnée n'est cassée. */
function fake() {
  const texts = [];
  const ok = (...a) => a.forEach((v) => typeof v === 'number' && assert.ok(Number.isFinite(v), 'coordonnée cassée'));
  const c = new Proxy({ measureText: (s) => ({ width: s.length * 3 }), fillText: (s, x, y) => (texts.push(s), ok(x, y)) }, { get: (o, k) => o[k] ?? ((...a) => ok(...a)), set: (o, k, v) => ((o[k] = v), true) });
  return { r: { ctx: c }, texts };
}

test('Images : toutes se dessinent, sans dépasser la hauteur donnée ni écrire la réponse', () => {
  for (const q of QUESTIONS_IMAGES) {
    for (const [w, h] of [[150, 118], [130, 100], [300, 58]]) {
      const { r, texts } = fake();
      const used = drawPicture(r, q.image, 100, 10, { w, h });
      assert.ok(used > 10 && used <= h + 0.01, `${q.id} : ${used} / ${h}`);
      assert.ok(!texts.includes(q.answer) && !texts.some((t) => t.length > 2 && q.answer.endsWith(t)), `${q.id} montre sa réponse : ${texts}`);
    }
    assert.ok(isBig(q.image) && describePicture(q.image) !== 'image', q.id);
    assert.ok(q.explain.length <= 110, q.id);
    assert.equal(new Set(q.choices).size, q.choices.length, q.id);
  }
});

test('Images : de quoi varier à chaque âge', () => {
  for (const age of [6, 7, 8, 9, 10]) {
    const n = QUESTIONS_IMAGES.filter((q) => age >= q.ages[0] && age <= q.ages[1]).length;
    assert.ok(n >= 6, `${age} ans : ${n}`);
  }
  assert.ok(Object.values(CITIES).every(([x, y]) => x > -5 && x < 10 && y > 42 && y < 51.2));
});

test('Images fabriquées : la réponse se lit bien sur l’image', () => {
  const rng = createRng(5);
  for (let i = 0; i < 600; i++) {
    const age = 6 + (i % 5);
    const q = IMAGES_GENERATOR.make(rng, age);
    assert.ok(checkAnswer(q, q.answer), q.prompt);
    if (q.type === 'choice') assert.ok(q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length && q.choices.length > 1, JSON.stringify(q.choices));
    const { line, ask, bars, fraction } = q.image;
    if (line) assert.equal(Number(q.answer.replace(/\u00a0/g, '')), ask), assert.equal((ask - line[0]) % line[2], 0);
    if (fraction) {
      const val = (s) => s.split('/').reduce((a, b) => a / b);
      assert.equal(q.choices.filter((c) => Math.abs(val(c) - fraction[0] / fraction[1]) < 1e-9).length, 1, 'une seule fraction juste');
    }
    if (bars) {
      const v = Object.fromEntries(bars);
      const names = bars.map((b) => b[0]).filter((n) => q.prompt.includes(n));
      const max = Math.max(...bars.map((b) => b[1]));
      const want = q.id.endsWith('max') ? null : q.id.endsWith('tous') ? bars.reduce((t, b) => t + b[1], 0) : names.length === 1 ? v[names[0]] : q.id.endsWith('total') ? v[names[0]] + v[names[1]] : Math.abs(v[names[0]] - v[names[1]]);
      if (want === null) assert.equal(v[q.answer], max);
      else assert.equal(Number(q.answer), want, q.prompt);
      assert.equal(new Set(bars.map((b) => b[1])).size, bars.length, 'pas d’égalité');
    }
  }
  assert.ok(frenchSchoolBank().questions.some((q) => q.image?.map));
});

test('Texte : un « ? » ne se retrouve jamais seul à la ligne', () => {
  for (let w = 5; w < 40; w++) for (const l of wrapText('La flèche veut dire « est mangé par ». Qui manque ?', w, (s) => s.length)) assert.ok(!/^[?!:;»]/.test(l) && !/«$/.test(l), l);
});

test('Images : à la réponse, elles se complètent sans changer de taille', () => {
  for (const q of QUESTIONS_IMAGES) {
    const [ask, done] = [false, true].map((solved) => {
      const { r, texts } = fake();
      return { used: drawPicture(r, q.image, 100, 10, { w: 170, h: 118, solved }), texts };
    });
    assert.equal(done.used, ask.used, q.id);
    assert.ok(!done.texts.includes('?'), `${q.id} garde son « ? »`);
    const { city, river, mountain, sea } = q.image;
    const name = city ?? river ?? mountain ?? sea;
    if (name) assert.ok(done.texts.includes(name), `${q.id} n’écrit pas ${name}`);
  }
});

test('Images : les questions ne parlent jamais de repère rouge ou vert', () => {
  for (const q of QUESTIONS_IMAGES) if (!q.image.flag) assert.ok(!/rouge|vert(e|s)?\b/.test(q.prompt), q.prompt);
});

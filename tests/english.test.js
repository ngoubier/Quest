// Anglais à écouter : chaque question de la banque a son mot, et il ne donne jamais la réponse avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { englishOf } from '../gameplay/index.js';
import { pickVoice } from '../engine/index.js';
import { QUESTIONS_EN, QUESTIONS_PLUS, QUESTIONS_MONDE_PROGRAMME } from '../content/quiz/index.js';

const ALL = [...QUESTIONS_EN, ...QUESTIONS_PLUS, ...QUESTIONS_MONDE_PROGRAMME].filter((q) => q.subject === 'anglais');

test('Toutes les questions d’anglais ont un mot à écouter, sans donner la réponse', () => {
  assert.ok(ALL.length > 100);
  for (const q of ALL) {
    const e = englishOf(q);
    assert.ok(e?.text && !/[…«»]/.test(e.text), q.id);
    if (e.now) assert.ok(q.prompt.includes(e.text), q.id);
    else assert.ok(e.text.includes(q.answer), q.id);
  }
});

test('Mot dit : avant, après, phrase complétée, ou rien', () => {
  const by = (id) => englishOf(ALL.find((q) => q.id === id));
  assert.deepEqual(by('en-cat'), { text: 'cat', now: true });
  assert.deepEqual(by('en-img-dog'), { text: 'dog', now: false });
  assert.deepEqual(by('en-iam'), { text: 'I am ten years old.', now: false });
  assert.equal(englishOf({ subject: 'francais', prompt: 'Que veut dire « ouïe » ?', answer: 'x' }), null);
  assert.equal(englishOf({ subject: 'anglais', custom: true, prompt: 'Que veut dire « dog » ?', answer: 'chien' }), null);
});

test('Voix : britannique d’abord, sinon américaine, jamais française', () => {
  const v = (...l) => l.map((lang) => ({ lang }));
  assert.equal(pickVoice(v('fr-FR', 'en_US', 'en_GB'), 'en-GB').lang, 'en_GB');
  assert.equal(pickVoice(v('fr-FR', 'en-US'), 'en-GB').lang, 'en-US');
  assert.equal(pickVoice(v('fr-FR', 'de-DE'), 'en-GB'), undefined);
});

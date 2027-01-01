import test from 'node:test';
import assert from 'node:assert/strict';
import { formatText } from '../gameplay/script/text.js';

const say = (text, sex) => formatText(text, { state: { profile: { name: 'Zoé', sex } }, word: (k, many) => (k === 'cave' ? 'la grotte' : many ? 'euros' : 'euro') });

test('Textes : un mot du thème prend une majuscule en début de phrase, pas ailleurs', () => {
  assert.equal(say('Merci ! {w:cave} est loin.'), 'Merci ! La grotte est loin.');
  assert.equal(say('{w:cave} est loin.'), 'La grotte est loin.');
  assert.equal(say('Voici 5 {ws:coin}, près de {w:cave}.'), 'Voici 5 euros, près de la grotte.');
});

test('Textes : on parle à une fille au féminin', () => {
  assert.equal(say('Sois {g:prudent|prudente}.', 'f'), 'Sois prudente.');
  assert.equal(say('Sois {g:prudent|prudente}.', 'm'), 'Sois prudent.');
});

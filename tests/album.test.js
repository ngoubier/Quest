// Album « Le savais-tu ? » : une bonne réponse expliquée donne une fiche, une seule fois, gardée dans la partie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState, earnCards, fillAlbum, albumPages, allCards } from '../gameplay/index.js';
import { frenchSchoolBank } from '../content/quiz/index.js';

const bank = frenchSchoolBank();
const cards = allCards(bank);
const res = (q, ok = true) => ({ id: q.id, subject: q.subject, ok, hints: 0, prompt: q.prompt, answer: q.answer });

test('Album : bonne réponse → fiche ; erreur, calcul ou fiche déjà gagnée → rien', () => {
  const s = new GameState();
  const [a, b] = cards;
  assert.deepEqual(earnCards(s, bank, [res(a), res(b, false), { id: 'gen:x', subject: 'maths', ok: true }]).map((q) => q.id), [a.id]);
  assert.equal(earnCards(s, bank, [res(a)]).length, 0);
  assert.deepEqual(s.album, [a.id]);
  const s2 = new GameState();
  s2.load(s.toJSON());
  assert.deepEqual(s2.album, [a.id], 'sauvegardé');
});

test('Album : une ancienne partie retrouve les fiches des questions déjà réussies', () => {
  const s = new GameState();
  const [a, b, c] = cards;
  s.recordQuiz([res(a), res(b, false), res(c, false)]);
  s.recordQuiz([res(c)]);
  const old = s.toJSON();
  delete old.album;
  const s2 = new GameState();
  s2.load(old);
  fillAlbum(s2, bank);
  assert.deepEqual([...s2.album].sort(), [a.id, c.id].sort());
  s2.load(s2.toJSON());
  fillAlbum(s2, bank);
  assert.equal(s2.album.length, 2, 'une seule fois');
});

test('Album : quatre matières, de quoi collectionner à chaque âge, la dernière fiche en premier', () => {
  for (const age of [6, 7, 8, 9, 10]) {
    const s = new GameState();
    s.profile = { age };
    const pages = albumPages(s, bank);
    assert.equal(pages.length, 4);
    for (const p of pages) assert.ok(p.total >= 12 && p.won.length === 0, `${age} ans, ${p.id} : ${p.total}`);
  }
  const s = new GameState();
  const sc = cards.filter((q) => q.subject === 'sciences').slice(0, 2);
  earnCards(s, bank, sc.map((q) => res(q)));
  assert.equal(albumPages(s, bank)[0].won[0], sc[1]);
});

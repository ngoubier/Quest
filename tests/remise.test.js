import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../engine/index.js';
import { Practice } from '../gameplay/index.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import * as QCM from '../content/quiz/qcm.js';
import { PLAN } from '../content/apprendre/plan.js';
import { lireProgres, juger } from '../game/apprendre/progres.js';
import { idsQuiz, serieDe } from '../game/apprendre/series.js';
import { effacer } from '../game/apprendre/remise.js';

const bank = frenchSchoolBank();
function enfant() {
  const store = {}, saves = { load: (k) => (store[k] ? { data: store[k] } : null), save: (k, v) => { store[k] = structuredClone(v); } }, profile = { id: 'x', age: 8 };
  const ouvre = () => new Practice({ bank, content: { ...QCM, topics: QCM.TOPICS }, saves, profile, rng: createRng(4) });
  const P = ouvre(), etat = lireProgres(saves, profile);
  for (const t of PLAN.flatMap((m) => m.themes)) serieDe(P, [t], () => 8).forEach((q, k) => { P.record([{ id: q.id, ok: k > 0, question: q }]); juger(etat, t.niv, true); });
  etat.vu['f:x'] = 1;
  return { P, etat, ouvre };
}
const reussies = (P, m) => m.themes.flatMap((t) => idsQuiz(P, t)).filter((i) => P.ok.has(i)).length;
const aRevoir = (P, m) => [...P.missed.values()].filter((q) => q.rubrique === m.nom).length;

test('Remise à zéro : une seule matière, sans toucher aux autres ni au niveau', () => {
  for (const m of PLAN) {
    const { P, etat, ouvre } = enfant(), avant = PLAN.map((x) => [reussies(P, x), aRevoir(P, x)]), niv = { ...etat.niv }, n = P.answers().n;
    assert.ok(avant.every(([a, b]) => a && b));
    const remettre = effacer(P, etat, [m]);
    for (const Q of [P, ouvre()]) PLAN.forEach((x, i) => assert.deepEqual([reussies(Q, x), aRevoir(Q, x)], x === m ? [0, 0] : avant[i], `${m.nom} > ${x.nom}`));
    assert.equal(P.answers().n, n - m.themes.length * 10, m.nom);
    assert.deepEqual(etat.niv, niv);
    remettre();
    PLAN.forEach((x, i) => assert.deepEqual([reussies(P, x), aRevoir(ouvre(), x)], avant[i]));
    assert.equal(ouvre().answers().n, n);
  }
});

test('Remise à zéro : tout, et le niveau de départ si on le veut', () => {
  const { P, etat, ouvre } = enfant(), haut = { ...etat.niv };
  const remettre = effacer(P, etat, null, true);
  assert.deepEqual([ouvre().ok.size, ouvre().missed.size, ouvre().answers().n], [0, 0, 0]);
  assert.ok(Object.values(etat.niv).every((n) => n === 2));
  assert.ok(etat.vu['f:x']);
  remettre();
  assert.deepEqual(etat.niv, haut);
  assert.ok(ouvre().ok.size);
});

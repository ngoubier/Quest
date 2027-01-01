import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nice } from '../game/typo.js';

const seen = (t) => nice(t).replace(/\u00a0/g, '_').replace(/\u2060/g, '');

test('les niveaux à part ne coupent jamais un compte, un calcul, un guillemet ni un trait d’union', () => {
  assert.equal(seen('Une clé ! 1 sur 3'), 'Une clé_! 1_sur_3');
  assert.equal(seen('48 + 28 = ?'), '48_+_28_=_?');
  assert.equal(seen('appuie sur « Sauter »'), 'appuie sur «_Sauter_»');
  assert.match(nice('aide-le'), /-\u2060l/);
  assert.equal(seen('5 mots écrits'), '5 mots écrits');
});

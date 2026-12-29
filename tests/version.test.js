import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { currentVersion, parisDate } from '../tools/build-version.mjs';
import { versionText } from '../game/version.js';

test('Version : date à l’heure de Paris, été comme hiver', () => {
  assert.equal(parisDate('2026-12-29T23:30:00Z'), '30/12/2026 00:30');
  assert.equal(parisDate('2026-07-01T12:05:00Z'), '01/07/2026 14:05');
});

test('Version : texte affiché', () => {
  assert.equal(versionText({ number: '1.2.3', date: '29/12/2026 14:18' }), 'v1.2.3 · 29/12/2026 14:18');
  assert.equal(versionText({ number: 'essai', date: '' }), 'Version d’essai');
});

test('Version : une PR fusionnée ajoute 1, changer package.json repart de ce numéro', () => {
  const dir = mkdtempSync(join(tmpdir(), 'quest-version-'));
  try {
    const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, stdio: 'pipe' });
    const commit = (m) => (git('add', '-A'), git('commit', '--allow-empty', '-m', m));
    const setVersion = (version) => writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'x', version }, null, 2));
    const merge = (work) => (git('checkout', '-qb', 'pr'), work(), git('checkout', '-q', 'main'), git('merge', '--no-ff', '-m', 'PR', 'pr'), git('branch', '-D', 'pr'));
    git('init', '-q', '-b', 'main');
    setVersion('0.1.0');
    commit('début');
    merge(() => (setVersion('1.0.0'), commit('a'), commit('b')));
    assert.equal(currentVersion(dir).number, '1.0.0');
    merge(() => (commit('c'), commit('d')));
    assert.equal(currentVersion(dir).number, '1.0.1');
    merge(() => (setVersion('1.1.0'), commit('e')));
    assert.equal(currentVersion(dir).number, '1.1.0');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

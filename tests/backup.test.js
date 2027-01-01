// Copie de sécurité : tout y est, elle se remet sur un appareil vide, sans double, et le rappel vient au bon moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveStore } from '../engine/index.js';
import { ProfileStore, GameState, backupData, markBackup, needsBackup, restore, keepData, encodeTransfer, decodeTransfer } from '../gameplay/index.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
};
function device() {
  const saves = new SaveStore('t', memory());
  return { saves, profiles: new ProfileStore(saves) };
}
function play(d, p, minutes, coins = 0) {
  const s = new GameState();
  s.profile = { id: p.id, name: p.name, age: p.age };
  s.playTime = minutes * 60;
  s.give('coin', coins, 999);
  d.saves.save(`p-${p.id}:auto`, { state: s.toJSON(), mapId: 'overworld', x: 0, y: 0 });
}

test('Copie : deux enfants, remise sur un appareil vide', async () => {
  const a = device();
  const lou = a.profiles.add({ name: 'Lou', age: 7 });
  const sam = a.profiles.add({ name: 'Sam', age: 9 });
  a.profiles.add({ name: 'Vide', age: 8 }); // jamais joué : rien à copier
  play(a, lou, 10, 5);
  play(a, sam, 90, 42);
  a.saves.save(`custom-${sam.id}`, [{ id: 'c-1', prompt: 'x', answer: 'y' }]);
  a.saves.save(`quiz-${sam.id}`, { ok: ['geo-seine'], missed: {} });
  const obj = await decodeTransfer(await encodeTransfer(backupData(a.saves, a.profiles)));
  const b = device();
  assert.deepEqual(restore(obj, b.saves, b.profiles), { added: ['Lou', 'Sam'], skipped: 0 });
  assert.equal(needsBackup(b.saves, b.profiles), false, 'elle vient d’une copie');
  const s = b.profiles.list()[1];
  const st = b.saves.load(b.profiles.latest(s.id)).data.state;
  assert.equal(st.items.coin, 42);
  assert.equal(st.profile.id, s.id, 'le profil suit la partie');
  assert.equal(b.saves.load(`custom-${s.id}`).data.length, 1);
  assert.deepEqual(b.saves.load(`quiz-${s.id}`).data.ok, ['geo-seine'], 'les progrès du Quiz suivent');
});

test('Copie : pas de double d’une partie déjà là, pas de moitié si la place manque', () => {
  const a = device();
  const lou = a.profiles.add({ name: 'Lou', age: 7 });
  play(a, lou, 10);
  const copy = backupData(a.saves, a.profiles);
  assert.deepEqual(restore(copy, a.saves, a.profiles), { added: [], skipped: 1 });
  const b = device();
  for (let i = 0; i < 8; i++) b.profiles.add({ name: `N${i}`, age: 8 });
  assert.match(restore(copy, b.saves, b.profiles).error, /supprimez/);
  assert.equal(b.profiles.list().length, 8);
});

test('Copie : les donjons construits suivent, sans double et sans dépasser la place', async () => {
  const a = device();
  const lou = a.profiles.add({ name: 'Lou', age: 7 });
  play(a, lou, 10);
  const d = (k) => ({ id: `d${k}`, name: `Donjon ${k}`, rooms: {}, doors: {}, plays: [] });
  a.saves.save('donjons', { v: 1, list: [d(1), d(2)] });
  const copy = await decodeTransfer(await encodeTransfer(backupData(a.saves, a.profiles)));
  const ids = (x) => x.saves.load('donjons').data.list.map((y) => y.id);
  const b = device();
  b.saves.save('donjons', { v: 1, list: [d(2)] });
  assert.deepEqual(restore(copy, b.saves, b.profiles), { added: ['Lou'], skipped: 0, dungeons: 1 });
  assert.deepEqual(ids(b), ['d2', 'd1']);
  assert.equal(restore(copy, a.saves, a.profiles).dungeons, 0, 'déjà là');
  const full = device();
  full.saves.save('donjons', { v: 1, list: Array.from({ length: 11 }, (_, k) => d(k + 10)) });
  assert.equal(restore(copy, full.saves, full.profiles).dungeons, 1);
  assert.equal(ids(full).length, 12);
  // des donjons, mais aucune partie jouée
  const only = device();
  only.saves.save('donjons', { v: 1, list: [d(1)] });
  const c = device();
  assert.deepEqual(restore(await decodeTransfer(await encodeTransfer(backupData(only.saves, only.profiles))), c.saves, c.profiles), { added: [], skipped: 0, dungeons: 1 });
});

test('Rappel : après 45 min de jeu, ou 14 jours si on a rejoué', () => {
  const d = device();
  const p = d.profiles.add({ name: 'Lou', age: 7 });
  const now = Date.now();
  const due = (days = 0) => needsBackup(d.saves, d.profiles, now + days * 864e5);
  assert.equal(due(), false, 'jamais joué');
  play(d, p, 40);
  assert.equal(due(), false);
  play(d, p, 50);
  assert.equal(due(), true);
  markBackup(d.saves, backupData(d.saves, d.profiles), now);
  assert.equal(due(), false);
  assert.equal(due(30), false, 'pas rejoué');
  play(d, p, 60);
  assert.equal(due(), false);
  assert.equal(due(15), true);
  play(d, p, 46); // aventure recommencée
  assert.equal(due(), true);
});

test('Copie : un enfant qui n’a joué qu’au Quiz est copié aussi, et le rappel vient après 150 réponses', async () => {
  const a = device();
  const lou = a.profiles.add({ name: 'Lou', age: 7 });
  const quiz = (n) => a.saves.save(`quiz-${lou.id}`, { ok: ['geo-seine'], missed: {}, days: { '2027-01-01': { '7:maths': [n, 20] } } });
  quiz(40);
  assert.equal(needsBackup(a.saves, a.profiles), false);
  quiz(160);
  assert.equal(needsBackup(a.saves, a.profiles), true);
  const copy = await decodeTransfer(await encodeTransfer(backupData(a.saves, a.profiles)));
  markBackup(a.saves, copy);
  assert.equal(needsBackup(a.saves, a.profiles), false);
  assert.deepEqual(restore(copy, a.saves, a.profiles), { added: [], skipped: 1 });
  const b = device();
  assert.deepEqual(restore(copy, b.saves, b.profiles).added, ['Lou']);
  const p = b.profiles.list()[0];
  assert.equal(b.profiles.hasGame(p.id), false);
  assert.equal(b.saves.load(`quiz-${p.id}`).data.days['2027-01-01']['7:maths'][0], 160);
  assert.equal(needsBackup(b.saves, b.profiles), false);
});

test('Garder les données : accordé, refusé, ou appareil sans cette fonction', async () => {
  assert.equal(await keepData({ persisted: async () => true }), true);
  assert.equal(await keepData({ persisted: async () => false, persist: async () => false }), false);
  assert.equal(await keepData(undefined), null);
  assert.equal(await keepData({ persisted: async () => { throw new Error('non'); } }), null);
});

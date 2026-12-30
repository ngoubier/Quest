// Tous les mondes : chaque lieu des cartes s'ouvre, équipé, et reste à faire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS, KINGDOM, SYLVELUNE, equip, startsAt, stepsBefore } from '../game/data/libre.js';
import { SYLVE_NODES, WORLD_NODES } from '../game/data/worldmap.js';
import { ITEMS, MAPS, QUESTS } from '../game/data/index.js';
import { GameState, check } from '../gameplay/index.js';
import { FreeScene, POWERS_ON, freeConfig } from '../game/libre.js';

const nodes = [...WORLD_NODES, ...SYLVE_NODES];
const arrive = (id) => { const st = new GameState({ maxHp: 6 }); equip(st, id); return st; };

test('Tous les mondes : chaque lieu des deux cartes a son équipement', () => {
  for (const n of nodes) assert.ok(stepsBefore(n.id), n.id);
  assert.throws(() => arrive('nulle_part'));
});

test('Tous les mondes : avec cet équipement, le lieu serait ouvert dans l’aventure', () => {
  for (const n of nodes) if (n.id !== 'sy_iles') assert.ok(check(n.open, arrive(n.id)), n.id); // les îles : « déjà vues », et Zéphyrin reste à rencontrer
});

test('Tous les mondes : on arrive avant le boss et la fin du lieu', () => {
  for (const n of nodes) {
    const st = arrive(n.id);
    if (n.boss) assert.ok(!st.flag(n.boss), `${n.id} : boss déjà vaincu`);
    if (n.done) assert.ok(!check(n.done, st), `${n.id} : déjà fini`);
    for (const q of n.quests ?? []) if (QUESTS.find((d) => d.id === q).kind === 'main') assert.equal(st.questStatus(q), 'none', `${n.id} ${q}`);
  }
});

test('Tous les mondes : objets, quêtes et drapeaux existent', () => {
  for (const i of ALL_ITEMS) assert.ok(ITEMS[i], i);
  const source = JSON.stringify([MAPS, QUESTS]);
  for (const s of [...KINGDOM, ...SYLVELUNE]) {
    for (const i of s.items ?? []) assert.ok(ITEMS[i], i);
    for (const q of s.quests ?? []) assert.ok(QUESTS.some((d) => d.id === q), q);
    for (const f of s.flags ?? []) if (!f.startsWith('fill:')) assert.ok(source.includes(`"${f}"`), f);
  }
});

/** L'aventure du mode, sans écran : ce qu'il faut pour les objets prêtés et les questions. */
const free = (id, god = {}) => Object.assign(Object.create(FreeScene.prototype), { place: id, god: { ...POWERS_ON, ...god }, cfg: { items: ITEMS }, state: arrive(id) });

test('Tous les mondes : aucune quête du lieu n’est entamée, et celles reçues ailleurs sont à commencer', () => {
  const past = (id) => new Set(stepsBefore(id).flatMap((s) => s.quests));
  for (const n of nodes) {
    const st = arrive(n.id);
    for (const q of QUESTS.filter((d) => !past(n.id).has(d.id))) {
      assert.equal(st.questStatus(q.id), 'none', `${n.id} ${q.id}`);
      q.steps.forEach((step, k) => {
        if (q.id === 'tour' && k === 0) return; // « rejoindre la tour » : on y est
        assert.ok(!check(step.done, st), `${n.id} : ${q.id}, étape ${k} déjà faite`);
      });
    }
  }
  assert.deepEqual(['sy_lac', 'sy_marais', 'sy_iles', 'sy_tour'].flatMap(startsAt), ['licornes', 'marais', 'iles', 'tour']);
});

test('Tous les mondes : les objets prêtés servent, sans que les quêtes ni le sac les voient', () => {
  const adv = free('seve');
  assert.ok(adv.has('trident') && adv.has('bow'));
  assert.ok(adv.tools().includes('spell_echo'));
  assert.equal(adv.state.count('bow'), 0);
  assert.ok(!check({ item: 'bow' }, adv.state), 'l’arc reste à trouver');
  assert.ok(check({ item: 'diving_suit' }, adv.means) && check('bridge_built', adv.means));
  assert.ok(!adv.has('stone_seve'), 'la pierre d’ici reste à trouver');
  adv.state.equipped = 'trident';
  assert.equal(adv.equipped, 'trident');
  adv.god.items = false;
  adv._checkTool();
  assert.equal(adv.state.equipped, 'fire_staff', 'retour à un objet à soi');
});

test('Tous les mondes : une bombe prêtée ne termine pas « trouver le sac de bombes »', () => {
  const adv = free('temps');
  const seen = [];
  adv.state.events.on('change', () => seen.push(adv.state.count('bomb')));
  const { tool } = freeConfig({ items: ITEMS }).items.bomb;
  assert.ok(tool(adv, { placeBomb: () => adv.state.take('bomb', 1) }));
  tool(adv, { placeBomb: () => false });
  assert.deepEqual([adv.state.count('bomb'), ...seen], [0, 0]);
  adv.state.give('bomb', 10);
  tool(adv, { placeBomb: () => adv.state.take('bomb', 1) });
  assert.equal(adv.state.count('bomb'), 10, 'rien de dépensé');
});

test('Tous les mondes : les questions passées comptent pour les diplômes', () => {
  const adv = free('prebois');
  let res;
  for (let i = 0; i < 2; i++) adv.quiz({ count: 3 }, (r) => (res = r));
  assert.equal(res.correct, 3);
  assert.ok(check({ quizOk: '*', gte: 5 }, adv.state));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERBES, GROUPES_V, PRONOMS, TEMPS, forme, sujet, astuce, ROLES, PHRASES, FOLLE, PIECES, PREPS, CACHETTES } from '../content/apprendre/langues.js';
import { DESSINS, dessine, tableau } from '../content/apprendre/dessins-langues.js';
import { idsMaison, idsTrain, idsVerbes } from '../game/apprendre/langues.js';

const verbe = (id) => VERBES.find((v) => v.id === id);
const tout = (id, t) => ['je', 'tu', 'il', 'nous', 'vous', 'ils'].map((p) => forme(verbe(id), t, p)).join(' ');

test('Conjugaison : le présent des seize verbes', () => {
  const attendu = {
    etre: 'suis es est sommes êtes sont', avoir: 'ai as a avons avez ont', aller: 'vais vas va allons allez vont', faire: 'fais fais fait faisons faites font',
    chanter: 'chante chantes chante chantons chantez chantent', jouer: 'joue joues joue jouons jouez jouent', manger: 'mange manges mange mangeons mangez mangent', lancer: 'lance lances lance lançons lancez lancent',
    finir: 'finis finis finit finissons finissez finissent', choisir: 'choisis choisis choisit choisissons choisissez choisissent', dire: 'dis dis dit disons dites disent', venir: 'viens viens vient venons venez viennent',
    voir: 'vois vois voit voyons voyez voient', prendre: 'prends prends prend prenons prenez prennent', pouvoir: 'peux peux peut pouvons pouvez peuvent', vouloir: 'veux veux veut voulons voulez veulent',
  };
  assert.deepEqual(VERBES.map((v) => v.id), Object.keys(attendu));
  for (const [id, l] of Object.entries(attendu)) assert.equal(tout(id, 'pr'), l);
});

test('Conjugaison : les pièges des autres temps', () => {
  assert.equal(tout('manger', 'imp'), 'mangeais mangeais mangeait mangions mangiez mangeaient');
  assert.equal(tout('lancer', 'imp'), 'lançais lançais lançait lancions lanciez lançaient');
  assert.equal(tout('voir', 'imp'), 'voyais voyais voyait voyions voyiez voyaient');
  assert.equal(tout('etre', 'imp'), 'étais étais était étions étiez étaient');
  const futur = { etre: 'serai', avoir: 'aurai', aller: 'irai', faire: 'ferai', jouer: 'jouerai', dire: 'dirai', venir: 'viendrai', voir: 'verrai', prendre: 'prendrai', pouvoir: 'pourrai', vouloir: 'voudrai' };
  for (const [id, f] of Object.entries(futur)) assert.equal(forme(verbe(id), 'fut', 'je'), f);
  // dans les dessins, « tu » est une fille ; « nous », « vous » et « ils » sont un garçon et une fille
  assert.deepEqual(PRONOMS.map((p) => forme(verbe('aller'), 'pc', p)), ['suis allé', 'es allée', 'est allé', 'est allée', 'est allés', 'sommes allés', 'êtes allés', 'sont allés', 'sont allées']);
  assert.equal(tout('prendre', 'pc'), 'ai pris as pris a pris avons pris avez pris ont pris');
  assert.equal(sujet('je', 'étais') + sujet('je', 'irai') + sujet('je', 'joue') + sujet('elles', 'ont'), 'j’j’je elles ');
});

test('Conjugaison : chaque case de la machine a sa phrase, son astuce et son dessin', () => {
  assert.equal(GROUPES_V.at(-1)[2], VERBES.length);
  for (const v of VERBES) for (const t of Object.keys(TEMPS)) for (const p of PRONOMS) {
    assert.ok(!/undefined|\|/.test(forme(v, t, p)), `${v.id} ${t} ${p}`);
    assert.ok(astuce(v, t, p).length < 90, astuce(v, t, p));
    assert.ok(!/undefined|NaN/.test(tableau(v, t, p)));
  }
});

test('Train : chaque phrase a un sujet, un verbe et un mauvais accord à éviter', () => {
  for (const { w, piege, cl } of PHRASES) {
    const roles = w.map((x) => x.r);
    assert.equal(new Set(roles).size, roles.length, 'un seul wagon par rôle');
    assert.ok(roles.includes('s') && roles.includes('v') && cl >= 0 && cl <= 3);
    assert.ok(w.every((x) => ROLES[x.r] && x.t && x.im));
    assert.ok(piege && !w.some((x) => x.t === piege), piege);
  }
  for (const c of [0, 1, 2, 3]) assert.ok(PHRASES.filter((x) => x.cl === c).length >= 5, 'assez de phrases pour une partie');
  for (const [v] of FOLLE.v) assert.match(v, /^[^aeiouéèêh].*e$/, 'ne … pas, et -nt au pluriel');
  for (const [, non] of FOLLE.o) assert.match(non, /^(de |d’)/);
});

test('Maison : chaque objet a son dessin, sa phrase et sa traduction ; chaque cachette existe', () => {
  for (const [id, { o }] of Object.entries(PIECES)) {
    assert.deepEqual(Object.keys(DESSINS[id]).filter((k) => k !== 'fond').sort(), Object.keys(o).sort(), id);
    for (const [en, fr, phrase, trad] of Object.values(o)) assert.ok(en && /^(le|la|les|l’)/.test(fr) && phrase.split('{}').length === 2 && trad.endsWith('.'), en);
    assert.ok(CACHETTES[id].length >= 5);
    for (const c of CACHETTES[id]) assert.ok(o[c[0]] && PREPS[c[1]] && dessine(id, c).includes('class="chat"'), c.join(' '));
  }
  for (const l of [idsVerbes(), idsTrain(), idsMaison()]) assert.equal(new Set(l).size, l.length);
});

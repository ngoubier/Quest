import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SaveStore } from '../engine/index.js';
import { ProfileStore, backupData, restore, encodeTransfer, decodeTransfer, Practice } from '../gameplay/index.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import * as QCM from '../content/quiz/qcm.js';
import * as D from '../content/apprendre/donnees.js';
import { DETAILS, PAYS } from '../content/apprendre/details.js';
import { CAPITALE_DISCUTEE, REGIONS, TOUS, largeur } from '../content/apprendre/pays.js';
import { CARTES } from '../content/apprendre/continents-pays.js';
import { QUESTIONS_PAYS } from '../content/quiz/pays.js';
import { PHOTOS } from '../content/apprendre/photos.js';
import { EUROPE, EUROPE_NOMS } from '../content/apprendre/europe.js';
import { DEPTS, DEPTS_NOMS, DEPTS_FORMES, DEPTS_LOUPE, DEPTS_CADRES } from '../content/apprendre/departements.js';
import { SCENES } from '../content/apprendre/scenes.js';
import * as M from '../content/apprendre/decouvrir.js';
import { RUE } from '../content/apprendre/rue.js';
import { TAMPONS, passeport } from '../game/apprendre/passeport.js';
import { lessonOf } from '../content/apprendre/liens.js';
import { MATIERES, juger, lireProgres, slotOf } from '../game/apprendre/progres.js';
import { lire12, maths, mots } from '../game/apprendre/maths.js';
import { BILLETS, PIECES, argent, ciel, droite, horloge, pizza, tablette } from '../game/apprendre/maths-dessins.js';

const store = () => {
  const m = new Map();
  return new SaveStore('t', { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) });
};
const img = (f) => existsSync(new URL(`../game/img/apprendre/${f}.webp`, import.meta.url));

test('Apprendre : chaque carte de la frise dit qui c’est, ce que marque la date, et a sa fiche', () => {
  for (const x of D.FRISE) {
    for (const k of ['nom', 'im', 'role', 'fait', 'txt']) assert.ok(x[k], `${x.nom} : ${k}`);
    const d = DETAILS[x.nom];
    assert.ok(d, x.nom);
    const f = d.de ? DETAILS[d.de] : d;
    assert.ok(f.t.length >= 3 && f.w && f.h && f.s, x.nom);
  }
  for (const m of [...D.MONDE.monuments, ...D.VISITES]) assert.ok(DETAILS[m[4]]?.role && PHOTOS[DETAILS[m[4]].p], m[4]);
});

test('Apprendre : chaque photo existe, avec une licence libre, son auteur et sa page', () => {
  for (const [k, list] of Object.entries(PHOTOS)) for (const [f, leg, qui, lic, licu, page, w, h] of list) {
    assert.ok(img(`photos/${f}`), `${k} ${f}`);
    assert.ok(leg && qui && w > 0 && h > 0, f);
    assert.match(lic, /^(CC BY(-SA)? \d\.\d|CC0|Domaine public)/, f);
    for (const u of [licu, page]) assert.match(u, /^https:\/\//, f);
  }
});

test('Apprendre : 42 pays d’Europe, avec leur forme, leur capitale et leur drapeau', () => {
  assert.equal(Object.keys(PAYS).length, 42);
  for (const [id, p] of Object.entries(PAYS)) assert.ok(EUROPE[id] && EUROPE_NOMS[id]?.length === 9 && p[3] && img(`drapeaux/${p[2]}`), id);
});

test('Apprendre : 196 pays sur six cartes, chacun avec sa forme, sa capitale et son drapeau', () => {
  assert.equal(Object.keys(TOUS).length, 196);
  assert.equal(new Set(Object.values(TOUS).map((p) => p[2])).size, 196);
  assert.deepEqual(Object.values(REGIONS).map((r) => Object.keys(r.pays).length), [42, 54, 48, 23, 12, 14]);
  for (const [id, p] of Object.entries(TOUS)) assert.ok(p[0] >= 0 && p[0] <= 5 && p.slice(1, 4).every(Boolean) && p.slice(5, 9).every(Boolean) && img(`drapeaux/${p[2]}`) && largeur(p[2]) > 0.8, id);
  for (const [r, c] of Object.entries(CARTES)) for (const [id] of Object.entries(REGIONS[r].pays)) {
    const n = c.noms[id], b = REGIONS[r].boite;
    assert.ok(c.formes[id].length && n.length === 9 && n.every(Number.isFinite), id);
    if (id !== 'RUS') assert.ok(n[4] > b[0] && n[4] < b[1] && n[5] > b[2] && n[5] < b[3], `${id} : capitale hors de la carte`);
  }
});

test('Quiz : un thème ne montre que les pays de son continent, réponses comprises', () => {
  const P = new Practice({ bank: frenchSchoolBank(), content: { ...QCM, topics: QCM.TOPICS }, saves: store(), profile: { id: 'x', age: 8 } });
  const noms = Object.values(TOUS).map((p) => p[1]);
  for (const [r, x] of Object.entries(REGIONS)) {
    const ici = Object.values({ ...x.pays, ...x.petits }).map((p) => p[1]), l = r === 'europe' ? [...P.pool(6, 'geographie', r), ...P.pool(8, 'geographie', r), ...P.pool(10, 'geographie', r)] : [];
    for (const q of [...l, ...QUESTIONS_PAYS.filter((y) => y.region === r)]) for (const c of [q.answer, ...(q.choices ?? [])]) if (noms.includes(c)) assert.ok(ici.includes(c), `${r} : ${q.id} montre ${c}`);
  }
  for (const q of QUESTIONS_PAYS) assert.ok(new Set(q.choices).size === 4 && q.choices.every((c) => c.length <= 34) && !(q.prompt.startsWith('Quelle') && CAPITALE_DISCUTEE.some((i) => q.id.endsWith(i))), q.id);
});

test('Apprendre : les animaux ont chacun leur nom, leur texte et une pastille à part sur la carte', () => {
  const A = D.MONDE.animaux;
  assert.ok(A.length >= 34);
  assert.equal(new Set(A.map((a) => a[4])).size, A.length);
  for (const [i, a] of A.entries()) {
    assert.ok(a[3] && a[5].length <= 125, a[4]);
    for (const b of A.slice(0, i)) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) >= 11, `${a[4]} et ${b[4]} se touchent`);
  }
});

test('Apprendre : 101 départements, avec leur forme, leur chef-lieu et leur texte ; l’ancienne Aquitaine en premier', () => {
  const ids = Object.keys(DEPTS);
  assert.equal(ids.length, 101);
  assert.equal(new Set(ids.map((i) => DEPTS[i][1])).size, 101);
  for (const i of ids) {
    const [p, nom, chef, region, txt, c] = DEPTS[i];
    assert.ok(p >= 0 && p <= 4 && nom && chef && region && txt.length <= 110 && c >= 0 && c < 4, i);
    assert.ok(DEPTS_FORMES[i].length && DEPTS_NOMS[i].length === 6, i);
  }
  for (const i of ['24', '33', '40', '47', '64', '75']) assert.equal(DEPTS[i][0], 0, i);
  for (const i of ids) if (DEPTS[i][3] === 'Nouvelle-Aquitaine') assert.ok(DEPTS[i][0] <= 1, i);
  assert.deepEqual(Object.keys(DEPTS_LOUPE).sort(), ['75', '92', '93', '94']);
  assert.deepEqual(DEPTS_CADRES.map((c) => c[4]).filter((i) => DEPTS[i]), ['971', '972', '973', '974', '976']);
});

/** Une cible de « Revoir la fiche » existe-t-elle ? */
const PLACES = { continents: Object.keys(D.TERRES), villes: Object.keys(D.VILLES), ...Object.fromEntries(Object.entries(REGIONS).map(([r, x]) => [r, Object.keys(x.pays)])), relief: [...Object.keys(D.FLEUVES), ...Object.keys(D.MONTS)], visites: D.VISITES.map((m) => m[4]), ...Object.fromEntries(Object.entries(D.MONDE).map(([k, l]) => [k, l.map((m) => m[4])])) };
const nu = (s) => s.replace(/^(la |le |les |l’)/, '');
function exists(c) {
  if (c.page === 'frise') return c.nom ? D.FRISE.some((x) => x.nom === c.nom) : !!D.PERIODES[c.ere];
  if (c.page === 'cartes') return !!PLACES[c.couche] && (!c.id || PLACES[c.couche].includes(c.id));
  if (c.page === 'fiche') return D.FICHES.some((f) => f.id === c.id) && !!SCENES[c.id];
  if (c.page === 'tables') return '+×'.includes(c.op) && [c.a, c.b].every((n) => n >= 1 && n <= 10);
  return c.jeu === 'familles' ? D.FAMILLES[c.langue].some((f) => f.m === c.mot) : D.CONTRAIRES[c.langue].some((x) => [x[2], x[4]].some((m) => m === c.mot || nu(m) === c.mot));
}

test('Apprendre : « Revoir la fiche » mène toujours quelque part, et le calcul montré est le bon', () => {
  const bank = frenchSchoolBank();
  const found = bank.questions.map((q) => [q, lessonOf(q)]).filter(([, c]) => c);
  for (const [q, c] of found) assert.ok(exists(c), `${q.id} ${JSON.stringify(c)}`);
  assert.ok(found.length > 150, String(found.length));
  assert.deepEqual(lessonOf(bank.questions.find((q) => q.id === 'geo-capitale-it')), { page: 'cartes', couche: 'europe', id: 'ITA', vue: 'capitales' });
  assert.deepEqual(lessonOf({ id: 'gen:1', subject: 'maths', prompt: '56 ÷ 8 = ?', answer: '7' }), { page: 'tables', op: '×', a: 8, b: 7 });
  assert.deepEqual(lessonOf({ id: 'gen:2', subject: 'maths', prompt: '8 × ? = 56', answer: '7' }), { page: 'tables', op: '×', a: 8, b: 7 });
  assert.equal(lessonOf({ id: 'gen:3', subject: 'maths', prompt: '12 × 3 = ?', answer: '36' }), null);
  assert.equal(lessonOf({ id: 'c-1', custom: true, subject: 'maths', prompt: '2 + 2 = ?', answer: '4' }), null);
});

test('Apprendre : une fiche propose trois questions sur son sujet, à chaque âge', () => {
  const bank = frenchSchoolBank();
  for (let age = 6; age <= 10; age++) for (const f of D.FICHES) {
    const p = new Practice({ bank, content: { ...QCM, topics: QCM.TOPICS }, saves: store(), profile: { id: 'x', age } });
    const qs = p.about(f.quiz);
    assert.equal(qs.length, 3, `${f.id} ${age}`);
    assert.equal(new Set(qs.map((q) => q.id)).size, 3);
    for (const q of qs) assert.ok(q.choices.includes(q.answer) && q.age === age && q.part, q.id);
  }
});

test('Apprendre : le niveau part de l’âge, monte après trois bonnes réponses, baisse après trois mauvaises', () => {
  const saves = store();
  const e = lireProgres(saves, { id: 'a', age: 8 });
  assert.ok(Object.keys(MATIERES).every((m) => e.niv[m] === 2));
  const suite = (...l) => l.forEach((b) => juger(e, 'Calcul', b));
  suite(true, true);
  assert.equal(e.niv.Calcul, 2);
  suite(true);
  assert.equal(e.niv.Calcul, 3);
  suite(false, false, true, false, false);
  assert.equal(e.niv.Calcul, 3, 'une bonne réponse coupe la série');
  suite(false);
  assert.equal(e.niv.Calcul, 2);
  assert.equal(e.niv.Histoire, 2, 'les autres matières ne bougent pas');
  for (let i = 0; i < 30; i++) suite(true);
  assert.equal(e.niv.Calcul, 4);
  saves.save(slotOf('a'), e);
  assert.equal(lireProgres(saves, { id: 'a', age: 8 }).niv.Calcul, 4);
  assert.equal(lireProgres(saves, { id: 'a', age: 7 }).niv.Calcul, 3, 'un parent a changé l’âge');
});

test('Apprendre : les progrès suivent la copie de sécurité et le transfert, et partent avec le profil', async () => {
  const saves = store();
  const profiles = new ProfileStore(saves);
  const p = profiles.add({ name: 'Zoé', age: 6, sex: 'f' });
  saves.save(slotOf(p.id), { ...lireProgres(saves, p), vu: { 'f:Clovis': 1 } });
  const copy = await decodeTransfer(await encodeTransfer(backupData(saves, profiles)));
  const other = store();
  const there = new ProfileStore(other);
  assert.deepEqual(restore(copy, other, there).added, ['Zoé']);
  assert.deepEqual(other.load(slotOf(there.list()[0].id)).data.vu, { 'f:Clovis': 1 });
  assert.equal(restore(copy, saves, profiles).skipped, 1, 'déjà là');
  profiles.remove(p.id);
  assert.equal(saves.load(slotOf(p.id)), null);
});

test('Apprendre : les photos ne sont pas dans la première installation', () => {
  assert.match(readFileSync(new URL('../tools/build-sw.mjs', import.meta.url), 'utf8'), /img\/apprendre\/photos\//);
});

test('Apprendre : fractions, heure et marché ont chacun quatre activités, toutes dessinées', () => {
  const T = maths({ vue: null, juge() {}, niveau: () => 2, dire() {}, vu() {} });
  assert.deepEqual(Object.keys(T), ['fractions', 'heure', 'marche']);
  for (const [titre, fond, dessin, l] of Object.values(T)) {
    assert.ok(titre && fond);
    assert.equal(l.length, 4);
    for (const d of [dessin, ...l.map((x) => x[2])]) assert.doesNotMatch(d(), /NaN|undefined/);
    for (const [cle, nom, , ouvrir] of l) assert.ok(cle && nom && typeof ouvrir === 'function');
  }
});

test('Apprendre : les pièces ont leurs vraies tailles et couleurs (1 € : centre argenté ; 2 € : centre doré)', () => {
  assert.deepEqual(Object.values(PIECES).map((p) => p[0]), [16.25, 18.75, 21.25, 19.75, 22.25, 24.25, 23.25, 25.75]);
  const teintes = (v) => [...argent(v).matchAll(/fill="(#\w+)"/g)].slice(0, 2).map((m) => m[1]);
  const [OR, ARGENT] = ['#e6bb4b', '#d3d8dd'];
  assert.deepEqual(teintes(100), [OR, ARGENT]);
  assert.deepEqual(teintes(200), [ARGENT, OR]);
  for (const v of [...Object.keys(PIECES), ...Object.keys(BILLETS)]) assert.doesNotMatch(argent(+v), /NaN|undefined/);
});

test('Apprendre : les dessins de maths tiennent à toutes les valeurs, et la petite aiguille avance avec la grande', () => {
  for (const n of [2, 3, 4, 5, 6, 8, 12]) assert.equal(pizza(n, [0]).match(/class="part"/g).length, n);
  for (const d of [2, 3, 8]) assert.doesNotMatch(tablette(1, d) + droite(2, d, 1, { n: 1, pas: 1 }), /NaN|undefined/);
  for (let t = 0; t < 1440; t += 5) assert.doesNotMatch(ciel(t), /NaN|undefined/, String(t));
  assert.match(horloge(8 * 60 + 30), /class="ph" transform="rotate\(255\)"/);
  assert.match(horloge(8 * 60 + 30), /class="gm" transform="rotate\(180\)"/);
});

test('Apprendre : une partie d’avant les maths reçoit leurs niveaux, d’après l’âge', () => {
  const saves = store();
  saves.save(slotOf('v'), { age: 9, vu: {}, niv: { Calcul: 1 }, serie: {}, suite: {} });
  const { niv } = lireProgres(saves, { id: 'v', age: 9 });
  assert.deepEqual([niv.Calcul, niv.Fractions, niv.Heure, niv.Monnaie], [1, 3, 3, 3]);
});

const grande = (f) => existsSync(new URL(`../game/img/apprendre/decouvrir/${f}`, import.meta.url));

test('Le voyage de l’oxygène : un texte court et un dessin pour chaque étape', async () => {
  const { tableau } = await import('../game/apprendre/sang.js');
  assert.equal(M.OXYGENE.length, 8);
  M.OXYGENE.forEach(([titre, texte], i) => { assert.ok(titre && texte.length < 135, titre); assert.equal(tableau(i).boite.length, 4, titre); });
  assert.equal(tableau(8).boite, undefined, 'pas de dessin sans texte');
});
test('Découvrir : chaque partie du corps a son nom, son rôle, son texte, et chaque image existe', () => {
  for (const c of [M.PEAU, M.MUSCLES, M.SQUELETTE, Object.fromEntries(Object.entries(M.ORGANES).map(([k, o]) => [k, o.t]))]) for (const [k, t] of Object.entries(c)) assert.ok(t[0] && t[1] && t[2].length <= 135 && t[3] >= 0 && t[3] <= 4, k);
  for (const k of Object.keys(M.ORGANES)) assert.ok(grande(`corps/o_${k}.webp`), k);
  for (const c of ['peau', 'mus', 'os']) for (const d of [0, 1]) assert.ok(grande(`corps/${c}${d}.webp`) && grande(`corps/${c}${d}_id.png`), c + d);
  for (const [nom, txt, org] of M.TARTINE) assert.ok(nom && txt && (!org || M.ORGANES[org]), nom);
});

test('Découvrir : huit planètes dans l’ordre du Soleil, avec leurs images', () => {
  assert.equal(M.PLANETES.length, 8);
  for (const [i, p] of M.PLANETES.entries()) assert.ok(!i || p.an > M.PLANETES[i - 1].an, p.nom);
  for (const a of M.ASTRES) assert.ok(grande(`espace/${a.im}.webp`) && grande(`espace/s_${a.id}.webp`) && (M.TAILLE[a.id] || a.id === 'lune'), a.id);
});

test('Découvrir : chaque animal a son groupe, sa photo et son auteur', () => {
  assert.equal(M.ANIMAUX.length, 28);
  for (const a of M.ANIMAUX) {
    const p = M.PHOTOS_ANIMAUX[a.id];
    assert.ok(M.GROUPES[a.g] && a.t && grande(`animaux/${a.id}.webp`), a.id);
    assert.match(p[1], /^(CC BY(-SA)? \d\.\d|CC0|domaine public|Art libre)$/, a.id);
    assert.ok(p[0] && /^https:/.test(p[2]) && (p[1] === 'domaine public' || /^https:/.test(p[3])), a.id);
    for (const c of a.c) assert.ok(c === '2' || M.QUESTIONS.some(([k]) => k === c), `${a.id} ${c}`);
  }
  for (const g of Object.keys(M.GROUPES)) assert.ok(M.ANIMAUX.some((a) => a.g === g), g);
});

test('Découvrir : la rue a tous ses objets à chaque époque, et chaque intrus est expliqué', () => {
  for (let e = 0; e < 5; e++) for (const [k, l] of Object.entries(M.CHOSES)) {
    assert.equal(l.length, 5, k);
    assert.ok(RUE.dessine(e).includes(`data-k="${k}"`), `${k} ${M.EPOQUES[e][1]}`);
  }
  assert.deepEqual(Object.keys(RUE.I).sort(), Object.keys(M.INTRUS).sort());
});

test('Passeport : chaque tampon se gagne une fois, quand il y a assez de découvertes, et reste dans la sauvegarde', () => {
  const possible = { f: D.FRISE.length, fiche: D.FICHES.length, m: D.FAMILLES.fr.length + D.FAMILLES.en.length, corps: 7 + 13 + 13 + 11, espace: M.ASTRES.length, animaux: M.ANIMAUX.length, rue: 35 };
  for (const [t, n] of Object.entries(possible)) assert.ok(TAMPONS[t][1] <= n, t);
  const saves = store(), etat = lireProgres(saves, { id: 'a', age: 8 });
  const p = passeport({ etat, garde() {}, existe: () => true });
  for (const a of M.ASTRES) {
    assert.equal(etat.tampon.espace, undefined);
    etat.vu['espace:' + a.id] = 1;
    p.verifie('espace:' + a.id);
  }
  p.quitte();
  assert.ok(etat.tampon.espace);
  saves.save(slotOf('a'), etat);
  assert.deepEqual(lireProgres(saves, { id: 'a', age: 8 }).tampon, etat.tampon);
  for (const s of M.SURPRISES) assert.match(s[2], /^(corps|espace|animaux|rue):[a-z]+$/);
});

test('Apprendre : tous les jeux fêtent une victoire de la même façon (bravo.js)', () => {
  const lis = (f) => readFileSync(new URL(`../game/apprendre/${f}.js`, import.meta.url), 'utf8');
  for (const f of ['vue', 'maths', 'langues', 'decouvrir']) {
    assert.match(lis(f), /\bgagne\(/, f);
    assert.match(lis(f), /\b(perdu|encore)\(/, `${f} : une réponse fausse a le même panneau, en orange`);
    assert.doesNotMatch(lis(f), /Bravo/, `${f} : « Bravo ! » s'écrit dans bravo.js`);
  }
});

test('Apprendre : le bouton dit l’heure comme on la dit vraiment, toutes les cinq minutes de la journée', () => {
  const h = (a, b = 0) => a * 60 + b;
  for (const [t, dit] of [[h(3), 'trois heures du matin'], [h(3, 15), 'trois heures et quart du matin'], [h(3, 30), 'trois heures et demie du matin'], [h(3, 40), 'quatre heures moins vingt du matin'], [h(3, 45), 'quatre heures moins le quart du matin'],
    [h(1), 'une heure du matin'], [h(13, 5), 'une heure cinq de l’après-midi'], [h(21, 30), 'neuf heures et demie du soir'], [h(17, 45), 'six heures moins le quart du soir'],
    [h(12), 'midi'], [h(12, 30), 'midi et demi'], [h(11, 40), 'midi moins vingt'], [h(0), 'minuit'], [h(0, 30), 'minuit et demi'], [h(23, 45), 'minuit moins le quart'], [h(0, 40), 'une heure moins vingt du matin']]) assert.equal(mots(t, true), dit);
  for (let t = 0; t < 1440; t += 5) assert.match(mots(t, true), /^(midi|minuit|(une heure|(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze) heures))( (cinq|dix|vingt|vingt-cinq|et quart|et demie?|moins (cinq|dix|vingt|vingt-cinq|le quart)))?( (du matin|de l’après-midi|du soir))?$/, String(t));
  assert.equal(new Set(Array.from({ length: 288 }, (_, i) => mots(i * 5, true))).size, 288);
  assert.deepEqual([lire12(0), lire12(h(0, 30)), lire12(h(11, 45)), lire12(h(1, 15))], ['midi', 'midi et demi', 'midi moins le quart', 'une heure et quart']);
});

test('Rue : l’intrus n’est jamais caché sous le titre, en haut à gauche', () => {
  for (const [k, [, des, places, , parEpoque]] of Object.entries(RUE.I)) for (let e = 0; e < des; e++) for (const [x, y] of parEpoque?.[e] ?? places) assert.ok(x > 240 || y > 95, `${k}, époque ${e}`);
});

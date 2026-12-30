// Décor réaliste (Prébois, Mont Givré, Forêt des Murmures, Bourg-Lanterne, Labyrinthe et Désert, à l'essai) : réglage, coupure automatique, matières. Sans carte graphique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { Realism, PLACES, OUTSIDE } from '../game/vue3d/realiste/choix.js';
import { ViewSwitch } from '../game/vue3d/switch.js';
import { VILLAGES, View3D } from '../game/vue3d/view.js';
import { REAL } from '../game/vue3d/light.js';
import { MAPS } from '../game/data/index.js';
import { thin, mow } from '../game/vue3d/realiste/sobre.js';

const memory = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v), o });
/** Joue `s` secondes à `ms` par image ; renvoie ce que la surveillance a décidé, avec l'heure. */
const play = (r, clock, ms, s) => { const out = []; for (let t = 0; t < s * 1000; t += ms) { clock.t += ms; const v = r.watch(); if (v) out.push([v, t]); if (v === 'off') break; } return out; };
const make = (storage = memory(), search = '') => { const clock = { t: 1 }; return [new Realism({ storage, search, now: () => clock.t }), clock, storage]; };

test('Décor réaliste : allumé au départ, dans tous les lieux ; le choix est gardé', () => {
  const [r, , storage] = make();
  for (const id of Object.keys(MAPS)) assert.ok(r.wants(id), id); // tous les lieux de l'aventure
  assert.ok(!r.wants('arene'));
  for (const id of PLACES) assert.ok(MAPS[id] && VILLAGES[id] && REAL[id], id);
  assert.equal(r.on, true);
  r.toggle();
  assert.equal(r.on, false);
  assert.equal(make(storage)[0].on, false);
  assert.equal(make(storage, '?realiste')[0].on, true);
  assert.equal(make(memory(), '?simple')[0].on, false);
});

test('Décor réaliste : reste allumé si le jeu est fluide, malgré quelques à-coups', () => {
  const [r, clock] = make();
  assert.deepEqual(play(r, clock, 17, 30), []);
  clock.t += 400; r.watch();
  clock.t += 90000; r.watch(); // téléphone rangé
  assert.deepEqual(play(r, clock, 17, 30), []);
  assert.equal(r.on, true);
});

test('Décor réaliste : allégé, puis coupé si ça rame, et cela reste noté dans les réglages', () => {
  const [r, clock, storage] = make();
  const seen = play(r, clock, 45, 60);
  assert.deepEqual(seen.map((s) => s[0]), ['lighten', 'off']);
  assert.ok(r.spent < 15000);
  assert.equal(r.on, false);
  assert.equal(make(storage)[0].on, false);
  // rallumé à la main sur le même appareil : il est surveillé, et coupé à nouveau
  r.toggle();
  assert.equal(r.on, true);
  assert.equal(play(r, clock, 45, 60).at(-1)[0], 'off');
});

test('Décor réaliste : allégé et redevenu fluide, il reste ; très lent, il est coupé tout de suite', () => {
  const [r, clock] = make();
  assert.deepEqual(play(r, clock, 32, 6).map((s) => s[0]), ['lighten']);
  assert.deepEqual(play(r, clock, 20, 30), []);
  assert.equal(r.on, true);
  const [s, c2] = make();
  const [[v, t]] = play(s, c2, 200, 60);
  assert.equal(v, 'off');
  assert.ok(t < 7000, `${t} ms`);
});

test('Décor réaliste lent : la 3D n’est pas coupée à sa place', async () => {
  let t = 0;
  const view = { real: true, show() {}, draw() {} };
  const s = new ViewSwitch({ storage: memory(), load: async () => view, now: () => (t += 90) });
  const adv = { mapId: 'overworld', toast() {} };
  s.draw({}, adv);
  await new Promise((r) => setTimeout(r));
  for (let i = 0; i < 900; i++) s.draw({}, adv);
  assert.equal(s.on, true);
});

test('Décor réaliste : chaque lieu a son décor', async () => {
  for (const id of PLACES) assert.equal(typeof (await VILLAGES[id]()).buildVillage, 'function', id);
});

test('Décor réaliste : une maison se fabrique en plusieurs fois, un petit objet d’un coup, sans perdre un morceau', async () => {
  const { OWN, craft, shop } = await import('../game/vue3d/realiste/atelier.js');
  const steps = (work) => { let n = 0; for (;;) { const { done, value } = work.next(); if (done) return [n, value]; n++; } };
  for (const [kind, least] of [['house_elder', 15], ['well', 6], ['fence', 0]]) {
    const p = shop();
    const [n] = steps(craft(OWN[kind], p));
    assert.ok(n >= least, `${kind} : ${n} pauses`);
    const [, { solid }] = steps(p.weave());
    const whole = p.geos().solid;
    assert.deepEqual(solid.index.array.length, whole.index.array.length, kind);
    assert.deepEqual(solid.attributes.position.array, whole.attributes.position.array, kind);
  }
});

test('Décor réaliste : matières présentes et légères (jeu hors ligne)', () => {
  let total = 0;
  for (const f of ['couleur', 'relief']) {
    const p = new URL(`../game/img/matieres/${f}.webp`, import.meta.url);
    assert.equal(readFileSync(p).subarray(8, 12).toString(), 'WEBP');
    total += statSync(p).size;
  }
  assert.ok(total < 1_000_000, `${total} octets`);
});

test('Décor réaliste : le monde du dehors attend pendant la visite de son intérieur', () => {
  for (const [inside, world] of Object.entries(OUTSIDE)) assert.ok(PLACES.has(inside) && PLACES.has(world), inside);
  const gone = [];
  const found = (mapId) => ({ mapId, ready: true, seen: 99, made: { root: {}, sync: () => true, dispose: () => gone.push(mapId) } });
  const tilemap = { layers: [{ data: [] }] };
  const view = Object.assign(Object.create(View3D.prototype), {
    realism: { on: true, wants: (id) => PLACES.has(id), start() {}, watch() {} }, village: null, outside: null, next: null, kept: [], scene: { remove() {} },
    _swap(on) { this.real = on; }, _advance() {}, _found: ({ mapId }) => found(mapId),
  });
  const go = (mapId) => { const left = view.progress({ mapId }); view._realist({ mapId, world: { tilemap } }); return left; };
  assert.equal(go('overworld'), 0);
  assert.equal(go('cave'), 0);
  assert.deepEqual([view.village.mapId, view.outside.mapId, gone], ['cave', 'overworld', []]);
  assert.equal(go('overworld'), null, 'on ressort sans attendre');
  assert.deepEqual([view.village.mapId, view.outside, gone], ['overworld', null, []]);
  assert.equal(go('cave'), null, 'on y retourne sans attendre');
  go('volcan');
  assert.deepEqual([view.village.mapId, view.outside, view.kept, gone.sort()], ['volcan', null, [], ['cave', 'overworld']]);
  // d'une salle à l'autre, le dehors attend toujours ; seules les dernières salles sont gardées
  gone.length = 0;
  for (const id of ['seve', 'seve_bois1', 'seve_bois2', 'seve_bois3']) go(id);
  assert.equal(go('seve_bois1'), null);
  assert.deepEqual([view.village.mapId, view.outside.mapId, gone], ['seve_bois1', 'seve', ['volcan']]);
  for (const id of ['seve_clairiere', 'seve_chene']) go(id);
  assert.deepEqual(gone, ['volcan', 'seve_bois2']);
  assert.equal(go('seve'), null);
  go('overworld');
  assert.deepEqual([view.kept, gone.length], [[], 7]);
});

test('Décor réaliste : peu de petits détails, mais rien de solide ne disparaît ni ne bouge', () => {
  const all = ['flowers', 'fern', 'pebbles', 'house_red', 'moss_rock'].flatMap((kind, i) => Array.from({ length: 900 }, (_, n) => ({ kind, x: n % 30, y: Math.floor(n / 30), solid: i > 2 })));
  const left = thin(all), n = (list, kind) => list.filter((o) => o.kind === kind).length;
  for (const kind of ['house_red', 'moss_rock']) assert.equal(n(left, kind), 900, kind);
  for (const kind of ['flowers', 'fern', 'pebbles']) assert.ok(n(left, kind) > 45 && n(left, kind) < 270, `${kind} : ${n(left, kind)}`);
  assert.ok(left.every((o) => all.includes(o))); // les mêmes objets, à la même place
  assert.deepEqual(thin(undefined), []);
  assert.equal(mow(Array(100).fill(0)).length, 75);
  for (const file of ['prebois', 'givre', 'seve', 'aurore', 'temps', 'soleil', 'marees', 'volcan', 'sylve', 'grotte', 'abysses']) assert.match(readFileSync(new URL(`../game/vue3d/realiste/${file}.js`, import.meta.url), 'utf8'), /thin\(world\.decor\)/, file);
});

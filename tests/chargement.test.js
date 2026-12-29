// Écran de chargement des niveaux réalistes : barre, attente de l'aventure, délai de secours. Sans carte graphique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoadingScreen, TIPS } from '../game/chargement.js';
import { ViewSwitch } from '../game/vue3d/switch.js';
import { Realism, PLACES, STEPS } from '../game/vue3d/realiste/choix.js';
import { AdventureScene } from '../gameplay/index.js';

const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
const renderer = () => { const said = []; return { said, width: 192, height: 400, ctx, rect() {}, withAlpha(a, f) { said.push(a); f(); }, text(t) { said.push(t); }, fitText(t) { said.push(t); }, textBlock(t) { said.push(t); } }; };
const adv = () => ({ mapDef: { name: 'Prébois' }, mapId: 'overworld', world: {}, state: { profile: { sex: 'f' } }, game: { pictures: null } });

test('Chargement : la barre avance sans reculer, finit pleine, puis laisse la place une seule fois', () => {
  let p = 0; let t = 0; const seen = [];
  const s = new LoadingScreen({ progress: () => p, onChange: (on) => seen.push(on), now: () => t });
  const a = adv(); const r = renderer();
  assert.ok(s.busy(a), 'l’aventure attend avant même la première image');
  let last = 0;
  for (const v of [0, 0.3, 0.6, 0.4, 0.9, 1]) { p = v; t += 100; s.draw(r, a); assert.ok(s.shown >= last); last = s.shown; }
  assert.ok(r.said.includes('Prébois') && r.said.some((x) => TIPS.includes(x)));
  p = null;
  t += 16; s.draw(r, a);
  assert.ok(r.said.includes('100 %') && s.busy(a), 'l’aventure attend la fin du fondu');
  for (let i = 0; i < 30; i++) { t += 16; s.draw(r, a); }
  assert.ok(!s.busy(a));
  assert.deepEqual(seen, [true, false]);
});

test('Chargement : trop long, on joue quand même ; un onglet caché ne compte pas', () => {
  let t = 0; let gave = 0;
  const s = new LoadingScreen({ progress: () => 0.2, giveUp: () => gave++, now: () => t });
  s.draw(renderer(), adv());
  t += 600_000; s.draw(renderer(), adv());
  assert.equal(gave, 0);
  for (let i = 0; i < 210; i++) { t += 100; s.draw(renderer(), adv()); }
  assert.ok(gave > 0);
});

test('Chargement : seulement là où un décor réaliste se prépare', async () => {
  const mem = { getItem: () => null, setItem() {} };
  const realism = new Realism({ storage: mem });
  let left = 0.5;
  const view = { show() {}, draw() {}, progress: () => left };
  const v = new ViewSwitch({ storage: mem, load: async () => view });
  const a = adv();
  assert.equal(v.progress(a, realism), 0, 'la 3D elle-même se charge');
  v.prepare(); await new Promise((r) => setTimeout(r));
  assert.equal(v.progress(a, realism), 0.5);
  assert.equal(v.progress({ ...a, mapId: 'arene' }, realism), null);
  v.giveUp(a);
  assert.equal(v.progress(a, realism), null);
  assert.equal(v.progress({ ...a, world: {} }, realism), 0.5, 'le prochain niveau a de nouveau sa barre');
  left = null;
  assert.equal(v.progress({ ...a, world: {} }, realism), null, 'retour d’une maison : décor gardé');
  left = 0.5; realism.toggle();
  assert.equal(v.progress({ ...a, world: {} }, realism), null, 'décor réaliste coupé');
  realism.toggle(); v.toggle();
  assert.equal(v.progress({ ...a, world: {} }, realism), null, 'vue 2D');
  for (const id of PLACES) assert.ok(STEPS[id] > 0, id);
});

test('Chargement : l’aventure est arrêtée, menus compris', () => {
  let busy = true; let moved = 0; let taps = 0;
  const s = Object.assign(new AdventureScene({ loading: { busy: () => busy } }), { game: { input: { consumeTaps: () => taps++, pressed: () => { throw new Error('jeu en marche'); } } }, world: { update: () => moved++ } });
  s.update(0.016);
  assert.deepEqual([moved, taps], [0, 1]);
  busy = false;
  assert.throws(() => s.update(0.016), /jeu en marche/);
});

test('Décor allégé : retenu sur l’appareil, oublié si on rallume le réglage', () => {
  const o = {}; const storage = { getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v) };
  let t = 1; const r = new Realism({ storage, now: () => t });
  assert.equal(r.lean, false);
  let v = null; for (let i = 0; i < 400 && !v; i++) { t += 32; v = r.watch(); }
  assert.equal(v, 'lighten');
  assert.equal(new Realism({ storage }).lean, true);
  r.toggle(); r.toggle();
  assert.equal(new Realism({ storage }).lean, false);
});

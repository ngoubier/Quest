// SONS : de vrais enregistrements partout, une ambiance par lieu, un pas par sol, et plus aucun bip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { AudioEngine } from '../engine/audio/Audio.js';
import { INSTRUMENTS } from '../engine/audio/instruments.js';
import { buildTileset } from '../engine/index.js';
import { MAPS, LEGEND } from '../game/data/index.js';
import { THEME, ROLES } from '../game/themes.js';
import { SFX, SCAPES, cryOf, scapeFor, stepOf, usedFiles } from '../game/sounds.js';
import { fakeAudioCtx } from './fake-audio.js';

const js = (dir) => readdirSync(new URL(dir, import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js') && !f.includes('three')).map((f) => readFileSync(new URL(`${dir}/${f}`, import.meta.url), 'utf8')).join('\n');
const code = [js('../game'), js('../gameplay'), js('../engine')].join('\n').replace(/^\s*\/\/.*$/gm, ''); // sans les lignes de commentaire

test('Sons : chaque bruitage demandé existe, chaque fichier existe et sert', () => {
  const asked = new Set([...code.matchAll(/(?:audio\??\.play\(|sound: |sound = )'(\w+)'/g)].map((m) => m[1]));
  for (const m of code.matchAll(/audio\.play\([^)]*\? '(\w+)' : '(\w+)'\)/g)) asked.add(m[1]).add(m[2]);
  assert.ok(asked.size > 40, `${asked.size} bruitages trouvés`);
  for (const n of asked) assert.ok(SFX[n], `bruitage inconnu : ${n}`);
  for (let i = 0; i < 4; i++) assert.ok(SFX[`shell_${i}`]);
  const files = readdirSync(new URL('../game/sons', import.meta.url)).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort();
  assert.deepEqual([...usedFiles()].sort(), files);
});

test('Sons : plus aucun bip, seulement des enregistrements et des instruments', () => {
  const see = (s, n) => (s.voices ? s.voices.forEach((v) => see(v, n)) : assert.ok(s.files?.length || INSTRUMENTS[s.type], n));
  for (const [n, s] of Object.entries(SFX)) see(s, n);
  assert.doesNotMatch(code, /type\s*[:=]\s*'(square|triangle|sawtooth|noise)'/);
});

test('Sons : chaque carte a son ambiance, chaque sol où l’on marche a son bruit de pas', () => {
  const tileset = buildTileset(THEME, ROLES);
  const solid = new Map(tileset.defs?.map((d) => [d.name, d.solid]) ?? []);
  const seen = new Set();
  for (const [id, def] of Object.entries(MAPS)) {
    assert.ok(scapeFor(id, def), `pas d’ambiance : ${id}`);
    if (def.underwater) continue;
    for (const ch of new Set(def.rows.join(''))) {
      const l = { ...LEGEND, ...def.legend }[ch];
      const tile = l?.tile ?? l;
      if (typeof tile !== 'string' || solid.get(tile) || tile === 'ice') continue;
      seen.add(stepOf(tile, def));
      assert.ok(SFX[stepOf(tile, def)], `${id} : ${tile}`);
    }
  }
  assert.equal(seen.size, 5, 'herbe, neige, bois, pierre et sable');
  assert.equal(stepOf('ice', {}), null);
  assert.equal(new Set(Object.values(MAPS).map((d) => d.level)).size, Object.keys(SCAPES).length);
});

test('Sons : chaque monstre et chaque boss a sa voix', () => {
  const sprites = new Set([...js('../gameplay').matchAll(/sprite: '(\w+)'[^\n]*hp:/g)].map((m) => m[1]));
  for (const s of sprites) assert.ok(SFX[cryOf[s]], `sans voix : ${s}`);
  for (const c of Object.values(cryOf)) assert.ok(SFX[c], c);
});

test('Sons : les coquillages restent quatre notes fixes, jouées sans hasard', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => SFX[`shell_${i}`].notes[0][0]), [523, 659, 784, 392]);
});

test('Moteur audio : enregistrement au hasard mais jamais deux fois de suite ; la vibration marche même son coupé', () => {
  const played = [];
  const a = new AudioEngine();
  a.ctx = fakeAudioCtx({ sample: (b) => played.push(b) });
  for (const f of ['a', 'b', 'c']) a.samples.ready.set(f, f);
  a.define('pas', { files: ['a', 'b', 'c'], buzz: 12 });
  const buzz = [];
  a.onBuzz = (p) => buzz.push(p);
  for (let i = 0; i < 60; i++) a.play('pas');
  assert.equal(played.length, 60);
  assert.ok(played.every((f, i) => f !== played[i - 1]));
  a.setMuted(true);
  a.play('pas');
  assert.equal(played.length, 60);
  assert.equal(buzz.length, 61);
});

test('Volume des bruits : séparé de la musique, gardé si choisi avant le premier son', () => {
  const played = [];
  const a = new AudioEngine();
  a.setEffects(0);
  globalThis.AudioContext = function () { return fakeAudioCtx({ note: (f) => played.push(f) }); };
  try { a.unlock(); } finally { delete globalThis.AudioContext; }
  assert.equal(a.effectsBus.gain.value, 0);
  a.play({ notes: [[440, 0.1]], solo: 5 });
  a.update(1);
  assert.equal(played.length, 0);
  assert.equal(a.music.duck, 1, 'bruits coupés : la musique continue');
  a.setEffects(0.4);
  assert.equal(a.effectsBus.gain.value, 0.4);
  a.play({ notes: [[440, 0.1]] });
  assert.ok(played.length > 0);
});

test('Ambiance : la boucle s’enchaîne sans trou, et change avec le lieu', () => {
  const played = [];
  const a = new AudioEngine();
  const ctx = (a.ctx = fakeAudioCtx({ sample: (b, t) => played.push([b.n, t]) }));
  for (const n of ['x', 'y']) a.samples.ready.set(n, { n, duration: 10 });
  a.scape.connect(ctx, {});
  a.scape.play({ loops: [['x', 0.3]] });
  for (; ctx.currentTime < 25; ctx.currentTime += 0.1) a.scape.update();
  assert.equal(played.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(played[i][1] < played[i - 1][1] + 10, 'se recouvre avec la précédente');
  a.scape.play({ loops: [['y', 0.3]] });
  a.scape.update();
  assert.equal(played.at(-1)[0], 'y');
});

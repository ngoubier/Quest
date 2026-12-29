// Musique : chaque monde a la sienne, bien écrite (mesures complètes, notes justes), et le lecteur la joue en boucle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MusicPlayer, compile, midi, chordNotes, freqOf } from '../engine/audio/Music.js';
import { AudioEngine } from '../engine/index.js';
import { SONGS, musicFor } from '../game/music.js';
import { MAPS } from '../game/data/index.js';

test('Notes : numéros, fréquences, accords', () => {
  assert.deepEqual([midi('c4'), midi('a4'), midi('f#5'), midi('eb3')], [60, 69, 78, 51]);
  assert.equal(freqOf(69), 440);
  assert.deepEqual(chordNotes('Am'), [57, 60, 64]);
  assert.throws(() => midi('h4'));
});

test('Musiques : une par monde, plus les boss, Morgor et le titre ; chaque carte a la sienne', () => {
  const regions = new Set(Object.values(MAPS).map((m) => m.region));
  for (const r of [...regions, 'boss', 'morgor', 'titre']) assert.ok(SONGS[r], r);
  for (const [id, m] of Object.entries(MAPS)) assert.ok(SONGS[musicFor(m, null)[0]], id);
  assert.deepEqual(musicFor(MAPS.overworld, null), ['prebois']);
  assert.ok(musicFor(MAPS.cave, null)[1].transpose < 0, 'donjon : plus grave');
  assert.deepEqual(musicFor(MAPS.cave, { sprite: 'boss' }), ['boss']);
  assert.deepEqual(musicFor(MAPS.volcan_chateau, { sprite: 'morgor' }), ['morgor']);
});

test('Musiques : mesures complètes, durée correcte, mélodie posée sur ses accords', () => {
  for (const [id, song] of Object.entries(SONGS)) {
    const { steps, beat } = compile(song);
    const seconds = steps.length * beat;
    assert.ok(seconds > 20 && seconds < 70, `${id} : ${seconds} s`);
    const n = song.steps ?? 8;
    let strong = 0;
    let good = 0;
    for (const p of Object.values(song.parts)) {
      const chords = p.chords.split(' ').map((c) => chordNotes(c).map((x) => x % 12));
      p.melody.split('|').forEach((bar, k) => {
        const first = bar.trim().split(/\s+/)[0];
        if (first === '.' || first === '-') return;
        strong++;
        if (chords[k].includes(midi(first) % 12)) good++;
      });
    }
    assert.ok(good / strong >= 0.8, `${id} : ${good}/${strong} premiers temps justes (${n} croches)`);
  }
});

/** Faux Web Audio : compte les notes lancées. */
function fakeAudio() {
  const log = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, ...extra });
  const source = () => node({ frequency: param(), start: (t) => log.push(t), stop() {} });
  return {
    log, currentTime: 0, state: 'running', sampleRate: 8000, destination: {},
    createGain: () => node({ gain: param() }), createOscillator: source, createBufferSource: source,
    createBiquadFilter: () => node({ frequency: param() }), createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  };
}

test('Lecteur : joue en boucle, ne recommence pas le même morceau, se tait à volume zéro', () => {
  const ctx = fakeAudio();
  const m = new MusicPlayer();
  for (const [k, s] of Object.entries(SONGS)) m.define(k, s);
  m.connect(ctx, {});
  const run = (sec) => {
    const n = ctx.log.length;
    for (let i = 0; i < sec * 30; i++) (ctx.currentTime += 1 / 30), m.update();
    return ctx.log.length - n;
  };
  assert.equal(run(1), 0, 'rien de demandé');
  m.play('prebois');
  assert.ok(run(80) > 300, 'deux tours complets');
  const { step } = m;
  m.play('prebois');
  m.update();
  assert.ok(m.now.name === 'prebois' && m.step >= step);
  m.play('boss');
  run(1);
  assert.equal(m.now.name, 'boss');
  m.volume = 0;
  run(1);
  assert.equal(run(2), 0, 'coupée');
  assert.equal(m.gain.gain.value, 0);
  m.volume = 1;
  assert.ok(run(2) > 0);
  // onglet resté longtemps en veille : pas de rattrapage
  ctx.currentTime += 500;
  assert.ok(run(0.1) < 40);
});

test('Sons à écouter (coquillages) : la musique se tait un moment', () => {
  const a = new AudioEngine();
  a.ctx = fakeAudio();
  a.master = a.ctx.createGain();
  a.music.connect(a.ctx, a.master);
  a.play({ notes: [[440, 0.1]], solo: 2 });
  a.update(1);
  assert.equal(a.music.duck, 0);
  a.ctx.currentTime = 3;
  a.update(0.35);
  assert.equal(a.music.duck, 0.35);
});

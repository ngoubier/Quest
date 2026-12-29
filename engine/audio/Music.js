// MUSIQUE synthétisée (Web Audio) : des morceaux écrits en notes, sans aucun fichier.
//
// Un morceau :
//   { bpm, form: 'A B A C',                  // ordre des parties, puis on recommence
//     lead: 'flute', leadVol, octave,        // instrument de la mélodie (instruments.js) : flute, horn, harp
//     style: 'arpege' | 'valse' | 'marche' | 'nappe' | 'galop' | 'vague',   // accompagnement
//     drums: 'k.h.s.h.',                     // k grosse caisse, s caisse claire, h charleston (une croche par signe)
//     parts: { A: { chords: 'C Am F G', melody: 'e5 - g5 . | ...' } } }
//   Une mesure = un accord = le même nombre de croches partout : 8 (4/4) ou 6 (3/4 ou 6/8).
//   Mélodie : une croche par signe ; « - » tient la note, « . » silence, « | » sépare les mesures.

import { waveOf } from './instruments.js';

const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** Numéro d'une note : 'c4' = 60, 'f#5', 'eb3'. */
export function midi(name) {
  const m = /^([a-g])(#|b)?(\d)$/.exec(name);
  if (!m) throw new Error(`Note "${name}" inconnue`);
  return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export const freqOf = (n) => 440 * 2 ** ((n - 69) / 12);

/** Notes d'un accord, à partir de la basse (octave 3) : 'C', 'Am', 'G7', 'Dsus'. */
export function chordNotes(name) {
  const m = /^([A-G])(#|b)?(m|7|m7|sus|dim)?$/.exec(name);
  if (!m) throw new Error(`Accord "${name}" inconnu`);
  const root = midi(`${m[1].toLowerCase()}${m[2] ?? ''}3`);
  const shape = { m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus: [0, 5, 7], dim: [0, 3, 6] }[m[3]] ?? [0, 4, 7];
  return shape.map((s) => root + s);
}

/** Accompagnements : pour une mesure de `n` croches, [croche, note, durée en croches, voix]. */
const STYLES = {
  arpege: (c, n) => [[0, c[0] - 12, n * 0.9, 'bass'], ...Array.from({ length: n }, (_, i) => [i, [c[0], c[1], c[2], c[1] + 12, c[2], c[1]][i % 6], 1.6, 'pluck'])],
  valse: (c, n) => [[0, c[0] - 12, 1.8, 'bass'], ...[2, 4].slice(0, n / 2 - 1).flatMap((i) => c.slice(0, 3).map((x) => [i, x + 12, 1.2, 'pluck']))],
  marche: (c, n) => [...Array.from({ length: n / 2 }, (_, i) => [i * 2, (i % 2 ? c[2] - 12 : c[0]) - 12, 1.5, 'bass']), ...Array.from({ length: n / 2 }, (_, i) => c.slice(0, 3).map((x) => [i * 2 + 1, x, 0.7, 'pluck'])).flat()],
  nappe: (c, n) => [[0, c[0] - 12, n * 0.95, 'bass'], ...c.slice(0, 3).map((x) => [0, x, n, 'pad'])],
  galop: (c, n) => Array.from({ length: n }, (_, i) => [i, c[0] - 12 + (i % 4 === 3 ? 7 : 0), 0.8, 'bass']).concat([0, 3, 6].filter((i) => i < n).flatMap((i) => c.slice(0, 3).map((x) => [i, x, 0.8, 'pluck']))),
  vague: (c, n) => [[0, c[0] - 12, n * 0.95, 'bass'], ...c.slice(0, 3).map((x) => [0, x, n, 'pad']), ...Array.from({ length: n }, (_, i) => [i, c[Math.abs(((i + 3) % 6) - 3) % 3] + 12, 1.8, 'pluck'])],
};

const cache = new WeakMap();

/** Déplie un morceau : { steps: [[{ note, len, voice }...] par croche], beat: secondes par croche }. */
export function compile(song) {
  let out = cache.get(song);
  if (out) return out;
  const n = song.steps ?? 8;
  const steps = [];
  for (const id of song.form.split(' ')) {
    const part = song.parts[id];
    if (!part) throw new Error(`Partie "${id}" absente`);
    const chords = part.chords.split(/\s+/);
    const bars = part.melody.split('|').map((b) => b.trim().split(/\s+/));
    if (bars.length !== chords.length) throw new Error(`Partie "${id}" : ${bars.length} mesures pour ${chords.length} accords`);
    bars.forEach((bar, k) => {
      if (bar.length !== n) throw new Error(`Partie "${id}", mesure ${k + 1} : ${bar.length} croches au lieu de ${n}`);
      const base = steps.length;
      for (let i = 0; i < n; i++) steps.push([]);
      for (const [i, note, len, voice] of STYLES[song.style](chordNotes(chords[k]), n)) steps[base + i].push({ note, len, voice });
      const drums = song.drums ?? '';
      for (let i = 0; i < n && drums; i++) {
        const d = drums[i % drums.length];
        if (d !== '.') steps[base + i].push({ voice: d, len: 1 });
      }
      bar.forEach((t, i) => {
        if (t === '.' || t === '-') return;
        steps[base + i].push({ note: midi(t) + 12 * (song.octave ?? 0), len: 1, voice: 'lead', tied: true });
      });
    });
    // notes tenues : on compte les « - » qui suivent, même dans la mesure d'après
    const flat = bars.flat();
    const start = steps.length - flat.length;
    flat.forEach((t, i) => {
      if (t === '.' || t === '-') return;
      let len = 1;
      while (flat[i + len] === '-') len++;
      steps[start + i].find((s) => s.voice === 'lead').len = len;
    });
  }
  out = { steps, beat: 30 / song.bpm };
  cache.set(song, out);
  return out;
}

const VOICES = {
  bass: { wave: 'triangle', vol: 0.2, attack: 0.01 },
  pluck: { wave: 'harp', vol: 0.055, attack: 0.005 },
  pad: { wave: 'sine', vol: 0.06, attack: 0.25 },
};

/** Joue un morceau en boucle. `update()` est appelé à chaque image : il programme les notes un peu en avance. */
export class MusicPlayer {
  constructor() {
    this.ctx = null;
    this.songs = new Map();
    this.volume = 1; // choix du joueur : 0 = pas de musique
    this.duck = 1; // baisse passagère (question, voix)
    this.want = null; // { name, song, transpose, tempo }
    this.now = null;
  }

  define(name, song) {
    this.songs.set(name, song);
  }

  connect(ctx, out) {
    this.ctx = ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(out);
  }

  /** Demande un morceau (le même : rien ne change). null = silence. */
  play(name, { transpose = 0, tempo = 1 } = {}) {
    const key = name ? `${name}:${transpose}:${tempo}` : null;
    if (key === (this.want?.key ?? null)) return;
    this.want = name && this.songs.has(name) ? { key, name, song: this.songs.get(name), transpose, tempo } : null;
  }

  update() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const changing = (this.now?.key ?? null) !== (this.want?.key ?? null);
    const level = changing ? 0 : this.volume * this.duck;
    if (level !== this.level) {
      this.level = level;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setTargetAtTime(level, t, changing ? 0.12 : 0.25);
      if (changing) this.changeAt = t + (this.now ? 0.5 : 0);
    }
    if (changing) {
      if (t < (this.changeAt ?? 0)) return;
      this._cut();
      this.now = this.want;
      this.step = 0;
      this.next = t + 0.08;
      this.level = null;
      return;
    }
    if (!this.now || !this.volume) return void (this.next = t + 0.08);
    const { steps, beat } = compile(this.now.song);
    const b = beat / this.now.tempo;
    // retour d'un onglet en veille : on reprend à partir de maintenant, sans rattraper
    if (this.next < t - 0.2) this.next = t + 0.05;
    while (this.next < t + 0.3) {
      for (const s of steps[this.step]) this._note(s, this.next, b);
      this.next += b;
      this.step = (this.step + 1) % steps.length;
    }
  }

  /** Coupe les notes déjà programmées (elles sont branchées sur l'ancien « bus »). */
  _cut() {
    this.bus?.disconnect();
    this.bus = this.ctx.createGain();
    this.bus.connect(this.gain);
  }

  _note({ note, len, voice }, when, beat) {
    if (voice === 'k' || voice === 's' || voice === 'h') return this._drum(voice, when);
    const song = this.now.song;
    const v = voice === 'lead' ? { wave: song.lead ?? 'flute', vol: song.leadVol ?? 0.13, attack: 0.015 } : VOICES[voice];
    const ctx = this.ctx;
    const f = freqOf(note + this.now.transpose);
    const dur = Math.max(0.08, len * beat * (voice === 'lead' ? 0.95 : 1));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(v.vol, when + Math.min(v.attack, dur / 3));
    if (voice === 'pluck') g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    else {
      g.gain.setTargetAtTime(v.vol * 0.65, when + v.attack, 0.15);
      g.gain.setTargetAtTime(0.0001, when + dur * 0.85, 0.05);
    }
    g.connect(this.bus);
    const osc = ctx.createOscillator();
    const wave = v.wave === 'sine' || v.wave === 'triangle' ? null : waveOf(ctx, v.wave);
    if (wave) osc.setPeriodicWave(wave);
    else osc.type = v.wave === 'sine' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f, when);
    osc.connect(g);
    osc.start(when);
    osc.stop(when + dur + 0.25);
  }

  _drum(kind, when) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.connect(this.bus);
    if (kind === 'k') {
      g.gain.setValueAtTime(0.22, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.14);
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(120, when);
      osc.frequency.exponentialRampToValueAtTime(45, when + 0.12);
      osc.connect(g);
      osc.start(when);
      osc.stop(when + 0.16);
      return;
    }
    const dur = kind === 's' ? 0.1 : 0.035;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    g.gain.setValueAtTime(kind === 's' ? 0.07 : 0.025, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kind === 's' ? 1500 : 6000;
    hp.connect(g);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.connect(hp);
    src.start(when);
    src.stop(when + dur);
  }
}

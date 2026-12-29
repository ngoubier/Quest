// Audio (Web Audio). Un bruitage, au choix :
//   { files: ['pas_0', 'pas_1'], vol, rate: [0.95, 1.05] }   — un enregistrement au hasard, jamais deux fois le même de suite ;
//   { type: 'harp', notes: [[freq, durée], ...], vol }       — des notes d'instrument (instruments.js) ;
//   { voices: [bruitage, ...] }                              — plusieurs ensemble (`at` : départ en secondes).
// `solo: secondes` — la musique se tait pendant ce temps (sons à écouter : coquillages, tambours).
// `buzz: durée ou [vibre, pause, ...]` en ms — légère vibration du téléphone, même son coupé (audio.onBuzz).
// Deux volumes au choix du joueur : audio.music.volume (musique), audio.setEffects (bruitages et ambiance).
// Les musiques en boucle : audio.music (Music.js). L'ambiance d'un lieu : audio.scape (Soundscape.js).

import { INSTRUMENTS, playNote } from './instruments.js';
import { Samples } from './Samples.js';
import { Soundscape } from './Soundscape.js';
import { MusicPlayer } from './Music.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sounds = new Map();
    this.volume = 0.35;
    this.muted = false;
    this.effects = 1; // volume des bruitages et de l'ambiance : 0 = aucun
    this.effectsBus = null;
    this.music = new MusicPlayer();
    this.solo = 0;
    this.samples = new Samples();
    this.scape = new Soundscape(this.samples);
    this.last = new Map(); // dernier enregistrement joué de chaque série
    this.onBuzz = null; // (motif) => vibration
  }

  /** Appelé à chaque image. level : volume de la musique voulu par la scène affichée (1 = normal, 0 = silence). */
  update(level = 1) {
    if (!this.ctx) return;
    this.music.duck = this.muted || this.ctx.currentTime < this.solo ? 0 : level;
    this.music.update();
    this.scape.duck = this.muted || this.ctx.currentTime < this.solo ? 0 : 0.35 + 0.65 * Math.min(1, level);
    this.scape.update();
  }

  /** Les navigateurs exigent une interaction utilisateur avant de jouer du son. */
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.effectsBus = this.ctx.createGain();
      this.effectsBus.gain.value = this.effects;
      this.effectsBus.connect(this.master);
      this.music.connect(this.ctx, this.master);
      this.samples.connect(this.ctx);
      this.scape.connect(this.ctx, this.effectsBus);
      for (const spec of this.sounds.values()) this._preload(spec);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  pause() {
    this.ctx?.suspend();
  }

  resume() {
    this.ctx?.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : this.volume;
  }

  /** Volume des bruitages et de l'ambiance, sans toucher à la musique (1 = normal, 0 = aucun). */
  setEffects(volume) {
    this.effects = volume;
    if (this.effectsBus) this.effectsBus.gain.value = volume;
  }

  /** Déclare un bruitage réutilisable : audio.define('door', {...}) puis audio.play('door'). */
  define(name, spec) {
    this.sounds.set(name, spec);
  }

  _preload(spec) {
    for (const f of spec.files ?? []) this.samples.load(f);
    for (const v of spec.voices ?? []) this._preload(v);
  }

  has(name) {
    return this.sounds.has(name);
  }

  play(nameOrSpec) {
    const spec = typeof nameOrSpec === 'string' ? this.sounds.get(nameOrSpec) : nameOrSpec;
    if (spec?.buzz) this.onBuzz?.(spec.buzz);
    if (!spec || !this.ctx || this.muted || !this.effects) return;
    if (spec.solo) this.solo = this.ctx.currentTime + spec.solo;
    this._play(spec, this.ctx.currentTime);
  }

  _play(spec, when) {
    let t = when + (spec.at ?? 0);
    if (spec.voices) return void spec.voices.forEach((v) => this._play(v, t));
    if (spec.files) return this._sample(spec, t);
    const { type = 'harp', notes = [[440, 0.1]], vol = 0.3 } = spec;
    for (const [freq, dur] of notes) {
      if (freq > 0) playNote(this.ctx, this.effectsBus, INSTRUMENTS[type] ? type : 'harp', freq, t, dur, vol);
      t += dur;
    }
  }

  _sample({ files, vol = 0.5, rate = null }, when) {
    const key = files[0];
    let i = Math.floor(Math.random() * files.length);
    if (files.length > 1 && i === this.last.get(key)) i = (i + 1) % files.length;
    this.last.set(key, i);
    const buf = this.samples.get(files[i]);
    if (!buf) return; // pas encore chargé
    const g = this.ctx.createGain();
    g.gain.value = vol;
    g.connect(this.effectsBus);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (rate) src.playbackRate.value = rate[0] + Math.random() * (rate[1] - rate[0]);
    src.connect(g);
    src.start(when);
  }
}

// AMBIANCE SONORE d'un lieu : un fond en boucle (vent, mer, forêt) et des sons de temps en temps (oiseau, goutte).
//
//   { loops: [['fond_foret', 0.3]],                       // [enregistrement, volume]
//     spots: [{ files: ['oiseau_0', 'oiseau_1'], every: [6, 14], vol: 0.2, rate: [0.95, 1.05] }] }   // secondes entre deux
//
// La fin d'une boucle se fond dans son début : on n'entend pas de raccord.

const FADE = 1.2;

export class Soundscape {
  constructor(samples) {
    this.samples = samples; // audio.samples
    this.duck = 1;
    this.want = null;
    this.now = null;
  }

  connect(ctx, out) {
    this.ctx = ctx;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(out);
  }

  /** Demande l'ambiance d'un lieu (la même : rien ne change). null = silence. */
  play(spec) {
    this.want = spec ?? null;
    for (const [f] of spec?.loops ?? []) this.samples.load(f);
  }

  update() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (this.want !== this.now) {
      // l'ancien lieu s'éteint, le nouveau s'installe
      const old = this.bus;
      if (old) {
        old.gain.setTargetAtTime(0, t, 0.3);
        for (const s of this.sources ?? []) s.stop(t + 1.5);
      }
      this.now = this.want;
      this.bus = ctx.createGain();
      this.bus.connect(this.gain);
      this.sources = new Set();
      this.next = (this.now?.loops ?? []).map(() => 0);
      this.spotAt = (this.now?.spots ?? []).map((s) => t + s.every[0] * (0.3 + Math.random() * 0.7));
    }
    if (this.level !== this.duck) {
      this.level = this.duck;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setTargetAtTime(this.duck, t, 0.3);
    }
    if (!this.now) return;
    (this.now.loops ?? []).forEach(([file, vol], i) => {
      const buf = this.samples.get(file);
      if (!buf || t < this.next[i] - 0.3) return;
      const at = Math.max(t, this.next[i]);
      const fade = Math.min(FADE, buf.duration / 4);
      this._start(buf, at, (g) => {
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(vol, at + fade);
        g.gain.setValueAtTime(vol, at + buf.duration - fade);
        g.gain.linearRampToValueAtTime(0.0001, at + buf.duration);
      });
      this.next[i] = at + buf.duration - fade;
    });
    (this.now.spots ?? []).forEach((s, i) => {
      if (t < this.spotAt[i]) return;
      this.spotAt[i] = t + s.every[0] + Math.random() * (s.every[1] - s.every[0]);
      const buf = this.samples.get(s.files[Math.floor(Math.random() * s.files.length)]);
      if (buf) this._start(buf, t, (g) => (g.gain.value = s.vol * (0.7 + Math.random() * 0.3)), s.rate);
    });
  }

  _start(buf, at, shape, rate = null) {
    const g = this.ctx.createGain();
    shape(g);
    g.connect(this.bus);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (rate) src.playbackRate.value = rate[0] + Math.random() * (rate[1] - rate[0]);
    src.connect(g);
    src.start(at);
    const set = this.sources;
    set.add(src);
    src.onended = () => set.delete(src);
  }
}

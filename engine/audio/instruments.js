// Instruments : des timbres doux (harpe, cloche, flûte, cor), à la place des ondes brutes qui sonnent comme des bips.
// h : force de chaque harmonique ; attack, decay (s) ; hold : le son tient tant que dure la note (flûte, cor).
// far : partiels qui ne tombent pas juste, propres aux cloches : [rapport, force, durée relative].
export const INSTRUMENTS = {
  harp: { h: [1, 0.42, 0.24, 0.13, 0.07, 0.04, 0.02], attack: 0.004, decay: 1.1 },
  bell: { h: [1, 0.08], attack: 0.002, decay: 1.5, far: [[2.76, 0.32, 0.55], [5.4, 0.14, 0.3]] },
  flute: { h: [1, 0.22, 0.09, 0.02], attack: 0.045, hold: true },
  horn: { h: [1, 0.62, 0.4, 0.22, 0.12, 0.06, 0.03], attack: 0.04, hold: true },
};

const waves = new WeakMap(); // un jeu d'ondes par AudioContext
/** Onde d'un instrument, ou null si l'appareil ne sait pas en fabriquer. */
export function waveOf(ctx, name) {
  if (!ctx.createPeriodicWave) return null;
  if (!waves.has(ctx)) waves.set(ctx, {});
  const all = waves.get(ctx);
  const { h } = INSTRUMENTS[name];
  return (all[name] ??= ctx.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])));
}

/** Joue une note d'instrument dans `out`. */
export function playNote(ctx, out, name, freq, when, dur, vol) {
  const { attack, decay, hold, far = [] } = INSTRUMENTS[name];
  const end = hold ? dur + 0.12 : Math.max(dur, Math.min(decay, dur * 2 + 0.35));
  for (const [ratio, force, last] of [[1, 1, 1], ...far]) {
    const g = ctx.createGain();
    const stop = when + Math.max(0.06, end * last);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol * force, when + attack);
    if (hold) {
      g.gain.setValueAtTime(vol * force, Math.max(when + attack, when + dur * 0.8));
      g.gain.linearRampToValueAtTime(0.0001, stop);
    } else g.gain.exponentialRampToValueAtTime(0.0005, stop);
    g.connect(out);
    const osc = ctx.createOscillator();
    const wave = waveOf(ctx, name);
    if (wave) osc.setPeriodicWave(wave);
    else osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * ratio, when);
    osc.connect(g);
    osc.start(when);
    osc.stop(stop + 0.02);
  }
}

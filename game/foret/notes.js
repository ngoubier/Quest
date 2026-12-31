// LES NOTES ET LES CHANSONS. Cinq notes seulement (do ré mi fa sol) : une couleur, une forme et un nom chacune, pour jouer aussi sans le son.
// Les airs sont tous anciens et libres : Frère Jacques, Au clair de la lune, Vive le vent (Jingle Bells, 1857), l'Hymne à la joie (Beethoven).
export const NOTES = [
  { name: 'Do', color: '#ff5b4d', freq: 523.25, shape: 'rond' },
  { name: 'Ré', color: '#ff9c2a', freq: 587.33, shape: 'carre' },
  { name: 'Mi', color: '#ffdf45', freq: 659.26, shape: 'triangle' },
  { name: 'Fa', color: '#54d66a', freq: 698.46, shape: 'losange' },
  { name: 'Sol', color: '#4db4ff', freq: 783.99, shape: 'etoile' },
];
/** Contour de chaque forme, dans un carré de côté 2 centré sur 0 (y vers le bas, comme à l'écran). */
export const SHAPES = {
  rond: Array.from({ length: 28 }, (_, i) => [Math.sin((i / 28) * 6.2832) * 0.92, -Math.cos((i / 28) * 6.2832) * 0.92]),
  carre: [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]],
  triangle: [[0, -0.98], [1, 0.8], [-1, 0.8]],
  losange: [[0, -1.05], [0.82, 0], [0, 1.05], [-0.82, 0]],
  etoile: Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.46 : 1.06, a = (i / 10) * 6.2832; return [Math.sin(a) * r, -Math.cos(a) * r + 0.06]; }),
};
export const trace = (x, shape, cx, cy, r) => { x.beginPath(); SHAPES[shape].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * r, cy + b * r)); x.closePath(); };

const FJ1 = [0, 1, 2, 0], FJ2 = [2, 3, 4], LUNE1 = [0, 0, 0, 1, 2, 1], LUNE2 = [0, 2, 1, 1, 0];
/** Les fleurs de la clairière : deux morceaux de Frère Jacques. */
export const flowers = () => [FJ1, FJ2];
/** Les trois Grognons : de plus en plus long. */
export const lullabies = (age) => (age < 8 ? [[0, 0, 0, 1], LUNE1, LUNE2] : age < 9 ? [LUNE1, LUNE2, [...FJ2, ...FJ2]] : [LUNE1, LUNE2, [...LUNE1, ...LUNE2]]);
/** Comment les notes sont écrites : formes colorées, portée colorée avec les noms, portée en noir. */
export const writing = (age, n = 0) => (age < 8 ? 'formes' : age < 9 || n < 1 ? 'couleurs' : 'noires');

/** La danse : l'Hymne à la joie, [note, temps]. `wait` : la chanson attend l'enfant. */
const A = [[2, 0], [2, 1], [3, 2], [4, 3], [4, 4], [3, 5], [2, 6], [1, 7]], B = [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4], [1, 5.5], [1, 6]], C = [[0, 0], [0, 1], [1, 2], [2, 3], [1, 4], [0, 5.5], [0, 6]];
export const DANCE = [A, B, [...A, ...C.map(([k, b]) => [k, b + 8])]];
export const RHYTHM = { 6: { bpm: 60, win: 0.5, wait: true }, 7: { bpm: 68, win: 0.42, wait: true }, 8: { bpm: 74, win: 0.3 }, 9: { bpm: 86, win: 0.25 }, 10: { bpm: 96, win: 0.22 } };
/** Les accords de la danse, un par demi-mesure (fréquence de la basse). */
export const BASS = [130.81, 130.81, 98, 98, 130.81, 130.81, 98, 98];

export const SONGBOOK = [
  { title: 'Au clair de la lune', notes: [...LUNE1, ...LUNE2] }, { title: 'Vive le vent', notes: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2] },
  { title: 'Frère Jacques', notes: [...FJ1, ...FJ1, ...FJ2, ...FJ2] }, { title: 'L’Hymne à la joie', notes: [...A, ...C].map(([k]) => k) },
];
/** Les notes dorées du chemin rejouent Frère Jacques, une note à la fois. */
export const TRAIL = [...FJ1, ...FJ1, ...FJ2, ...FJ2];

/** La musique de la forêt : elle revient un peu plus à chaque lieu réveillé. Toujours en do. */
const parts = { A: { chords: 'C Am F G', melody: 'e5 - g5 - e5 - c5 - | c5 - e5 - a5 - - - | a5 - f5 - c5 - f5 - | g5 - - - d5 - - -' }, B: { chords: 'C Em F G', melody: 'g5 - e5 - c5 - e5 - | g5 - - - b4 - - - | a4 - c5 - f5 - e5 - | d5 - - - - - . .' } }, bare = Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, { ...p, melody: Array(4).fill('. . . . . . . .').join(' | ') }]));
export const FOREST_SONGS = {
  foret1: { bpm: 72, form: 'A B', style: 'nappe', lead: 'harp', leadVol: 0.1, parts: bare }, foret2: { bpm: 80, form: 'A B', style: 'arpege', lead: 'harp', leadVol: 0.1, parts: bare },
  foret3: { bpm: 84, form: 'A B', style: 'vague', lead: 'flute', leadVol: 0.1, parts }, foret4: { bpm: 100, form: 'A B', style: 'marche', drums: 'k.h.s.h.', lead: 'flute', leadVol: 0.13, parts },
};

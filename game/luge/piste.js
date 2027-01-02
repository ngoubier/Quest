// LA PISTE de la grande descente : sa forme, et où sont les choses.
// s : distance parcourue ; u : à droite (+) ou à gauche (−) du milieu de la piste.
import { fbm } from '../vue3d/realiste/atelier.js';

const { sin, max, min, abs, PI } = Math;
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const range = (n) => Array.from({ length: n }, (_, i) => i);

export const END = 1480; // la ligne d'arrivée
export const REACH = 7.2; // jusqu'où l'on peut s'écarter du milieu
export const TUNNEL = [520, 655];
export const BALLS = [905, 1290]; // le Yéti lance ses boules de neige

/** Milieu de la piste : de grands virages, plus calmes au départ et à l'arrivée. */
export const midX = (s) => { const k = smooth(0, 120, s) * (1 - smooth(END - 140, END, s)); return k * (34 * sin(s / 74) + 13 * sin(s / 37 + 1)); };
export const yawAt = (s) => -Math.atan2(midX(s + 2) - midX(s - 2), 4);

// la pente : un peu raide, puis douce, puis raide… (pente à partir de la distance)
const SLOPES = [[-80, 0.02], [-10, 0.05], [30, 0.3], [200, 0.2], [300, 0.34], [480, 0.16], [650, 0.22], [760, 0.38], [900, 0.2], [1100, 0.3], [1300, 0.24], [END - 60, 0.1], [END + 30, 0.0], [END + 400, 0]];
const slopeAt = (s) => { for (let i = 1; i < SLOPES.length; i++) if (s <= SLOPES[i][0]) return mix(SLOPES[i - 1][1], SLOPES[i][1], smooth(SLOPES[i - 1][0], SLOPES[i][0], s)); return 0; };
const H0 = -80, HEIGHT = [0];
for (let s = H0; s < END + 400; s++) HEIGHT.push(HEIGHT.at(-1) - slopeAt(s + 0.5));
const LOW = HEIGHT.at(-1);
/** Hauteur du milieu de la piste. */
export const midY = (s) => { const q = max(0, min(HEIGHT.length - 2, s - H0)), i = Math.floor(q); return mix(HEIGHT[i], HEIGHT[i + 1], q - i) - LOW; };

/** Les tremplins : [fin, décalage u, demi-largeur, hauteur, longueur]. */
export const RAMPS = [[178, 0, 3.4, 1.7, 11], [352, -2, 3.2, 2.1, 12], [452, 2.5, 3, 1.9, 11], [742, 0, 4, 2.8, 15], [862, -2.5, 3.2, 2.2, 12], [1052, 2.5, 3.2, 2.2, 12], [1210, -1.5, 3.2, 2.2, 12], [1352, 0, 4.4, 3, 16]];
const ramp = (x, s) => { const u = x - midX(s); for (const [e, c, w, h, l] of RAMPS) if (s > e - l && s <= e && abs(u - c) < w) { const t = (s - e + l) / l; return h * t * t; } return 0; };

/** Le terrain : une gouttière damée, des bords relevés, puis la montagne. */
export const ground = (x, s) => {
  const u = x - midX(s), d = abs(u), bend = (midX(s + 9) - 2 * midX(s) + midX(s - 9)) * 0.16;
  const inside = 0.02 * min(d, 9) ** 2 + u * -bend * smooth(9, 2, d) * 0.35;
  const rough = smooth(8, 16, d);
  return midY(s) + inside + smooth(6.5, 10.5, d) * 1.7 + rough * (fbm(x / 15, s / 15, 5) * 3.4 + 0.6) + smooth(20, 105, d) * (8 + 15 * (fbm(x / 46, s / 60, 6) + 0.3)) * (1 - smooth(END - 130, END, s) * 0.75);
};
/** Là où la luge roule : le terrain, et les tremplins. */
export const surface = (u, s) => { const x = midX(s) + u; return ground(x, s) + ramp(x, s); };

// ------------------------------------------------------------------ ce qu'on ramasse, ce qu'on évite
export const FLAKES = [], BOOSTS = [], BUMPS = [];
const trail = (a, b, f, up = 0) => { for (let s = a; s < b; s += 6) FLAKES.push({ s, u: f(s), up: typeof up === 'function' ? up(s) : up }); };
const wave = (a, p, o = 0) => (s) => a * sin(s / p + o);
trail(40, 150, wave(3.5, 17));
trail(225, 318, wave(4.6, 15, 1));
trail(382, 432, wave(4, 14, 2));
trail(492, 660, wave(4.4, 20, 0.5));
trail(688, 724, () => 0);
trail(790, 842, wave(4.8, 13));
trail(916, 1030, wave(5, 18, 2));
trail(1092, 1188, wave(5, 16, 1));
trail(1246, 1330, wave(4.6, 17));
trail(1396, END - 14, wave(3, 15));
/** Au-dessus des sauts : un arc de flocons. */
for (const [e, c, , h, l] of RAMPS) for (const i of range(5)) { const t = (i + 1) / 6; FLAKES.push({ s: e + 2 + t * (l * 1.55), u: c, up: 0.9 + h * (0.75 + 1.5 * sin(t * PI) * 0.55), air: true }); }
FLAKES.sort((a, b) => a.s - b.s);
for (const [s, u] of [[120, 3], [262, -4], [405, 4], [560, 0], [620, -4], [700, 0], [820, 4.5], [960, -4.5], [1120, 4.5], [1262, 0], [1420, 0]]) BOOSTS.push({ s, u });
// bonshommes de neige, rochers, sapins tombés sur la piste
for (const [s, u, kind] of [[92, 1.5, 'snowman'], [150, -4, 'snowman'], [240, 1, 'rock'], [292, 0.5, 'snowman'], [310, -4.5, 'rock'], [398, 1.5, 'snowman'], [424, -1, 'rock'], [500, 5, 'rock'], [583, 3.6, 'ice'], [604, -1, 'ice'], [640, -2.5, 'ice'], [690, 5, 'snowman'], [694, -5, 'snowman'], [806, 1, 'rock'], [836, 1, 'snowman'], [1006, 0, 'rock'], [1150, 4, 'snowman'], [1174, 1, 'rock'], [1300, -1, 'rock'], [1322, -5, 'snowman'], [1408, -4.6, 'snowman'], [1436, -3, 'snowman']]) BUMPS.push({ s, u, kind });
/** Les boules de neige géantes : elles roulent devant, d'un bord à l'autre. */
export const SNOWBALLS = range(11).map((i) => ({ at: BALLS[0] + 30 + i * 33, o: i * 1.9, r: 1.25 + (i % 3) * 0.22, k: 1 + (i % 2) * 0.35 }));

export const NOTES = [
  [6, 'pingo', 'Le dernier arrivé au village mange ses tartines sans confiture !'],
  [140, 'inuit', 'Un tremplin ! Prends de la vitesse, et vole !'],
  [500, 'inuit', 'Le tunnel de glace : suis les flocons, ça glisse !'],
  [890, 'yeti', 'GROUAH ! On me réveille ? Goûtez mes boules de neige !'],
  [1300, 'inuit', 'Tu l’as semé ! Encore un grand saut, et c’est le village.'],
];
export const GAIN = { flake: 1, bump: -3, rank: [15, 8, 3, 0] };
export const starsFor = (n) => (n >= FLAKES.length * 0.72 ? 3 : n >= FLAKES.length * 0.38 ? 2 : 1);

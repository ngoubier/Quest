// LE PARCOURS du grand vol : où sont les anneaux, les étoiles, les nuages d'orage, les calculs et les bulles d'Azurine.
// s : distance parcourue ; u : à droite (+) ou à gauche (−) du chemin ; v : plus haut (+) ou plus bas (−).
const { sin } = Math, range = (n) => Array.from({ length: n }, (_, i) => i);
/** Jusqu'où Azurine peut s'écarter du chemin. */
export const REACH = { u: 9.5, low: -5, high: 6.5 };
export const STORM = [912, 1290], RACE = [1440, 1935];
/** Le chemin de chacun des trois petits pendant la course. */
export const racePath = (i) => (s) => [7 * sin(s / 26 + i * 2.1), 0.5 + 3.2 * sin(s / 19 + i * 1.4)];

export const RINGS = [], LIGHTS = [], CLOUDS = [];
const ring = (s, u, v, kind = 'or') => RINGS.push({ s, u, v, kind });
const trail = (s0, s1, f, step = 5.5) => { for (let s = s0; s < s1; s += step) { const [u, v] = f(s); LIGHTS.push({ s, u, v }); } };
/** Une guirlande : des anneaux que relient de petites étoiles. */
const garland = (s0, n, gap, f) => { for (const i of range(n)) ring(s0 + i * gap, ...f(s0 + i * gap)); for (const i of range(n - 1)) trail(s0 + i * gap + 7, s0 + (i + 1) * gap - 5, f); };
const wave = (a, p, b, q, o = 0) => (s) => [a * sin(s / p + o), b * sin(s / q + o * 1.7)];
garland(80, 4, 30, wave(4.5, 34, 2, 40));
garland(238, 4, 32, wave(6.5, 30, 3, 34, 1));
garland(430, 4, 28, wave(7, 32, 3.4, 27, 2));
garland(610, 6, 30, (s) => [7 * sin(s / 32), -2.4 + 1.6 * sin(s / 21)]); // au ras du lac
garland(1312, 3, 32, wave(6, 30, 3, 30, 3));
garland(1755, 4, 34, wave(7, 30, 4, 32, 1));
garland(1930, 4, 30, (s) => [4 * sin(s / 30), 1 + 2 * sin(s / 26)]);
export const GATES = [205, 895, 1690]; // les portes de pierre
for (const s of GATES) ring(s, 0, 1, 'ciel');
[[0, 0], [-5, 2], [5, -2], [-2, 3], [7, 1], [-7, -1], [2, -3], [-4, 1], [5, 3], [0, -1], [-7, 0], [6, 0], [-1, 2], [4, -3], [-6, 3], [1, 0], [-3, -2]].forEach(([u, v], i) => { const s = 958 + i * 19.5; CLOUDS.push({ s, u, v, r: 2.5 }); if (i % 2) trail(s + 5, s + 13, () => [-u * 0.7, -v * 0.6], 4); });
for (const i of range(3)) for (const [a, b] of [[1478, 1520], [1542, 1590], [1612, 1668]]) trail(a + i * 4, b, racePath(i), 13);
LIGHTS.sort((a, b) => a.s - b.s);
RINGS.sort((a, b) => a.s - b.s);
export const SUMS = [378, 552, 825, 1420]; // les calculs
export const NOTES = [
  [8, 'dragonne', 'Accroche-toi, on s’envole ! Suis les anneaux de lumière.'],
  [180, 'dragonne', 'Une porte de pierre ! Passe bien au milieu.'],
  [300, 'dragonne', 'Regarde en bas : c’est le village de Sylvelune !'],
  [585, 'dragonne', 'On descend au ras du lac !'],
  [915, 'dragonne', 'Un orage ! Évite les nuages noirs, ou souffle dessus.'],
  [1290, 'dragonne', 'Bravo ! Le ciel se dégage.'],
  [1465, 'braisille', 'Coucou ! On fait la course ? Attrape nos lumières !'],
  [1900, 'dragonne', 'La Grande Lanterne ! Nous y sommes presque.'],
];
/** Ce que rapporte chaque chose. */
export const GAIN = { light: 1, ring: 3, gate: 10, sum: 10, puff: 3, bump: -3 };
export const TOTAL = LIGHTS.length + (RINGS.length - GATES.length) * GAIN.ring + GATES.length * GAIN.gate + SUMS.length * GAIN.sum + 7 * GAIN.puff;
export const starsFor = (lights) => (lights >= TOTAL * 0.6 ? 3 : lights >= TOTAL * 0.3 ? 2 : 1);

// LES CINQ PIÈCES. Une chose posée : [dessin, sens, x, y, z, tour, taille]. Le sens dit quel côté lui sert de sol (F sol, R mur droit, C plafond, L mur gauche, B mur du fond) ;
// x, y, z se lisent alors comme si ce côté était en bas : x de gauche à droite, y la hauteur, z vers nous.
import { M, PI, tint } from './meubles.js';

const D = -PI / 2, G = PI / 2; // contre le mur de droite, contre le mur de gauche
const paint = {
  chat: M.tableau('#7ec8c0', (p) => p.ball('#ee9632', 0, 0.75, 0.2, 0.36, 0.3, 0.06).ball('#ee9632', 0, 1.15, 0.2, 0.24, 0.22, 0.06).ball('#2a1a18', -0.09, 1.18, 0.26, 0.035).ball('#2a1a18', 0.09, 1.18, 0.26, 0.035)),
  mer: M.tableau('#8fd0ea', (p) => p.box('#2f7fb0', 0, 0.5, 0.18, 1.7, 0.5, 0.06, undefined, 0).box('#fff', 0.1, 1.05, 0.22, 0.5, 0.6, 0.03, [0, 0, 0.1]).box('#c4472f', 0.1, 0.68, 0.23, 0.8, 0.14, 0.05)),
  lune: M.tableau('#3a3f86', (p) => p.ball('#fff0b0', 0.2, 1.05, 0.2, 0.32, 0.32, 0.05).ball('#ffd24a', -0.5, 1.2, 0.2, 0.07).ball('#ffd24a', -0.3, 0.5, 0.2, 0.06)),
  pomme: M.tableau('#f6e2a8', (p) => p.ball('#d8443c', 0, 0.8, 0.2, 0.38, 0.34, 0.07).box('#5a3a26', 0, 1.2, 0.22, 0.06, 0.2, 0.04)),
};
export const SOCKS = [['#e8483c', '#fff0d2'], ['#2f7fc0', '#ffd24a'], ['#4d9a50', '#fff0d2'], ['#8a4ac8', '#ffb0c8'], ['#f08a2a', '#33305a'], ['#2b9a96', '#ffe08a'], ['#e0508a', '#fff'], ['#33408a', '#e8483c'], ['#ffc83a', '#2f7f8f'], ['#c4472f', '#8fd4f0'], ['#6a8fd0', '#fff0d2'], ['#5a3a7a', '#9ad87a']];
// la bille de la troisième pièce (vérifiée par laby.mjs : cinq leviers au plus court, jamais d'impasse)
export const LABY = { murs: [5, 12, 29, 17, 15, 36, 11, 35, 2, 46, 26, 25, 31, 19, 20, 40], but: [3, 1], depart: [1, 3] };
const CUBES = ['#e8604c', '#ffc23a', '#4a9ad8', '#5cb070', '#a06ac8', '#f08a3a'];

export const ROOMS = [
  { name: 'L’entrée', half: [7, 7, 5], look: { paper: '#2f8a86', motif: 'feuilles', ink: 'rgba(214,244,220,.4)', wood: '#f2e2c4', roof: '#fbeed8', floor: ['parquet', '#c98a50'], frame: '#5c2f3a' },
    start: [-5.4, 1.6], door: ['F', 4, 0, -5], lamp: [0, 0], sky: '#3a1f4a',
    levers: [['C', -3, 1.6, 1], ['R', -3.6, 1.6, 1], ['L', -4.6, 1.6, 1]],
    socks: [['C', 5.4, 0, -3.2], ['R', 1.6, 0, -3.8], ['F', 6.2, 0, 3.4]],
    items: [[M.console, 'F', -0.4, 0, -5], [M.miroir, 'F', -0.4, 2.7, -5], [M.horloge, 'F', -3, 0, -5], [M.manteaux, 'F', -6.2, 0, -3.8], [M.fauteuil('#c4473c'), 'F', -6.95, 0, -0.8, G], [M.plante, 'F', 6.2, 0, -4.2], [M.tapisrond('#c4473c', '#f0b93a'), 'F', 0.6, 0, 1.4],
      [paint.chat, 'F', 3.9, 6.2, -5], [paint.mer, 'F', -3.4, 6.6, -5], [paint.lune, 'F', 0.4, 8.6, -5], [M.fenetre(), 'F', 7, 5.2, 0.4, D], [M.fenetre(), 'F', -7, 5.2, 0, G], [M.applique, 'F', 7, 4.2, -3.4, D], [M.applique, 'F', 1.7, 3.8, -5], [M.applique, 'F', 6.2, 3.8, -5], [paint.pomme, 'F', 7, 10.2, 1.5, D]],
    loose: [['chapeau', -5, 1, -2], ['livre', 1, 1.6, -4.4], ['coussin', 2, 0.5, 2.5], ['ballon', 5, 1, 1], ['pomme', -1.2, 1.6, -4.4], ['livre2', -4, 0.5, 3]] },
  { name: 'La cuisine', half: [7, 7, 5], look: { paper: '#f6cf6a', motif: 'citrons', ink: 'rgba(240,150,40,.55)', wood: '#3f8f96', roof: '#fff6e2', floor: ['carreaux', '#fff3e0', '#e8785c'], frame: '#24505a' },
    start: [-5.2, 1.5], door: ['C', 4.6, 0, -5], lamp: [-1.5, 3], sky: '#173a4c', gear: ['R', 2.3, 2.62, -3.5],
    carpet: { faces: ['F', 'R', 'C'], lane: [1.8, 4.4], span: [[-2, 7], [-7, 7], [-7, -2.6]] },
    socks: [['F', -5.6, 0, -3.4], ['R', 5.2, 0, -4], ['C', 1.6, 0, 3.4]],
    items: [[M.plan(3.4), 'F', -2.6, 0, -5], [M.cuisiniere, 'F', 0.2, 0, -5], [M.plan(2.2), 'F', 2.4, 0, -5], [M.frigo, 'F', 5.6, 0, -5], [M.casseroles, 'F', 0, 4.4, -5], [M.placard(3.2, 1.9, 1.1), 'F', -4.6, 4.2, -5], [M.table('#d29a5c'), 'F', -2.6, 0, -0.9], [M.the, 'F', -2.6, 0, -0.9], [M.chaise(), 'F', -4.6, 0, -0.9, G], [M.chaise(), 'F', -0.6, 0, -0.9, D],
      [M.placard(6.4, 1.9, 1.28), 'F', 7, 5.05, -1.8, D], [M.placard(3, 2.3, 2.55, '#e0785c'), 'F', 7, 8.1, -3.5, D], [paint.pomme, 'F', 7, 2.3, -2.2, D], [M.fenetre(), 'F', -7, 4.6, -0.5, G], [paint.lune, 'F', 3.6, 5.4, -5],
      [M.table('#8a5434'), 'C', 0.4, 0, -2.7], [M.the, 'C', 0.4, 0, -2.7], [M.tapisrond('#2f7f8f', '#fff0d2'), 'C', 4.4, 0, -2.6]],
    loose: [['pomme', -2, 1.5, -1.2], ['pomme', -3.3, 1.5, -0.6], ['citron', -2.6, 1.5, -1.5], ['tasse', 2.2, 1.8, -4.3], ['casserole', 3, 1.8, -4.2], ['citron', -4, 0.5, 3], ['tasse', -1.8, 1.8, -4.2]] },
  { name: 'La chambre des jouets', half: [7, 7, 5], look: { paper: '#7db4e8', motif: 'nuages', ink: 'rgba(255,255,255,.6)', wood: '#fff4e2', roof: '#fdf0f4', floor: ['moquette', '#e88a94'], frame: '#40408a' },
    start: [-2.4, 2.4], door: ['F', 4, 0, -3.1], lamp: [0, 2.2, 'mobile'], sky: '#26305e', bille: true,
    levers: [['F', -3.6, 0.6, 1], ['F', 2.2, 0.6, -1], ['R', -3.6, 0.6, 1], ['R', 2.6, 0.6, -1], ['C', -3.2, 0.6, 1], ['C', 3.2, 0.6, -1], ['L', -2.8, 0.6, 1], ['L', 3.2, 0.6, -1]],
    socks: [['R', 0, 0, 3.6], ['C', 0, 0, 3.8], ['L', 0.4, 0, 3.8]],
    items: [...LABY.murs.filter((i) => i !== 5 && i !== 12).map((i, n) => [M.cube(CUBES[(n * 5) % 6], n % 4), 'F', -6 + (i % 7) * 2, 0.01 + ((i / 7) | 0) * 2, -4.05]), [M.armoire, 'F', 4, 0, -4.05], [M.lit, 'F', -5.75, 0, 1.45, 0, 0.98], [M.coffre, 'F', 6.95, 0, 3.4, D], [M.ourson, 'F', 5.9, 0, 0.2, -0.7], [M.fenetre(true), 'F', -7, 5.2, 1.4, G], [M.fenetre(true), 'F', 7, 5.2, 2.6, D], [M.tapisrond('#ffc83a', '#e8604c'), 'F', 0.4, 0, 2.6]],
    loose: [['canard', 4.6, 0.5, 2], ['ballon', 3.4, 0.6, 3.2], ['canard', -3.6, 1.5, 3], ['coussin', -5.6, 1.5, 3], ['livre', 1.6, 0.4, 3.6]] },
  { name: 'La bibliothèque', half: [7, 7, 5], look: { paper: '#8c3450', motif: 'losanges', ink: 'rgba(255,170,150,.28)', wood: '#6a3a2c', roof: '#f0dcc4', floor: ['parquet', '#a8643e'], frame: '#2f1a30' },
    start: [-5.4, 2.6], door: ['C', -4.4, 0, -5], lamp: null, sky: '#24142e', gear: ['F', 0, 6.6, 0.4],
    carpet: { faces: ['F', 'R'], lane: [1, 4], span: [[-1.5, 7], [-7, -3.4]] },
    levers: [['R', 5, 0, 1]],
    socks: [['F', -5.8, 0, -2.2], ['R', 2.6, 0, -3.9], ['C', 5.6, 0, 3]],
    items: [[M.biblio(3.2, 4.2), 'F', -3.6, 0, -5], [M.biblio(3.2, 5.5), 'F', 0, 0, -5], [M.biblio(3, 4.2), 'F', 3.4, 0, -5], [M.mappemonde, 'F', 6, 0, -3.4], [M.fauteuil('#2f7f6f'), 'F', -6.95, 0, 0.2, G], [M.tapisrond('#2f4f8f', '#f0b93a'), 'F', -2.6, 0, 1.4], [M.livre('#c8423c', 1.2, 0.34, 1.6), 'F', -2.6, 0, -1.6, 0.4], [M.livre('#2f6fb5', 1.1, 0.3, 1.5), 'F', -2.6, 0.34, -1.6, -0.3],
      [M.ile, 'F', 0, 6.6, 0], [M.barriere(10, 1.3, 2.5), 'F', 7, 6.1, 0, D], [M.livre('#e8ae3a', 1.7, 1.05, 3), 'R', -2.25, 0, 2.5, PI], [M.livre('#3c8f60', 1.7, 1.05, 3), 'R', 1.6, 0, 1.6, PI], [M.fenetre(true), 'F', -7, 5.6, -0.6, G], [paint.lune, 'F', -4.4, 8.4, -5], [paint.mer, 'F', 4.2, 8.2, -5], [M.applique, 'F', 5.8, 5.2, -5], [M.applique, 'F', -5.9, 5.2, -5]],
    loose: [['livre', -1, 0.5, 3.4], ['livre2', 1.4, 0.5, 2.6], ['livre', -4.4, 0.5, 3.4], ['chapeau', 1.6, 7, 1.4], ['coussin', -5.8, 1.6, 0.4], ['livre2', 4, 0.5, 0]] },
  { name: 'Le grenier de l’horloge', half: [7, 7, 6], look: { boards: '#a06a4a', floor: ['parquet', '#8a5a3c'], frame: '#3a2030' },
    start: [-4.6, 3.4], lamp: [4.8, 2.5], sky: '#1c1838', horloge: true,
    carpet: { faces: ['F', 'B'], lane: [-1.7, 1.7], span: [[4.6, -6], [7, 4.4]] }, socks: [],
    items: [[M.malle, 'F', -5, 0, -6], [M.malle, 'F', 6.9, 0, 0.4, D, 0.8], [M.mappemonde, 'F', 5.4, 0, -4.4], [M.ourson, 'F', -3.2, 0, -5.2, 0.4], [M.fenetre(true), 'F', -7, 5.4, 0, G], [M.fenetre(true), 'F', 7, 5.4, 0, D], ...[-3, 0.6, 4.2].map((z) => [M.poutre(14), 'F', 0, 14, z]), [M.roue(1.5, '#c98a2e'), 'F', -5.7, 12.3, -5.8], [M.roue(1.2, tint('#c98a2e', 0.2)), 'F', 5.8, 12.4, -5.8], [M.roue(1.1, '#a8703a'), 'F', 5.9, 1.4, -5.8]],
    loose: [['chapeau', 3, 0.5, 2], ['ballon', 4, 0.6, -2], ['livre', -5.4, 0.5, -1.6]] },
];

// ------------------------------------------------------------------ les heures à mettre, selon l'âge : [heure, minutes, texte]
export const HEURES = {
  6: [[[3, 0, '3 heures'], [8, 0, '8 heures'], [5, 0, '5 heures'], [10, 0, '10 heures']], [[1, 0, '1 heure'], [6, 0, '6 heures'], [11, 0, '11 heures'], [9, 0, '9 heures']]],
  7: [[[4, 0, '4 heures'], [7, 0, '7 heures'], [11, 0, '11 heures']], [[2, 30, '2 heures et demie'], [9, 30, '9 heures et demie'], [5, 30, '5 heures et demie']]],
  8: [[[7, 30, '7 heures et demie'], [3, 30, '3 heures et demie'], [10, 30, '10 heures et demie']], [[2, 15, '2 heures et quart'], [8, 15, '8 heures et quart'], [5, 15, '5 heures et quart']]],
  9: [[[4, 45, '5 heures moins le quart'], [8, 45, '9 heures moins le quart'], [1, 45, '2 heures moins le quart']], [[10, 20, '10 h 20'], [3, 40, '3 h 40'], [7, 10, '7 h 10']]],
  10: [[[4, 35, '16 h 35'], [8, 25, '20 h 25'], [2, 50, '14 h 50']], [[2, 55, 'Il est 14 h 10. Mets l’heure qu’il sera dans 45 min.'], [6, 5, 'Il est 17 h 45. Mets l’heure qu’il sera dans 20 min.'], [10, 15, 'Il est 9 h 40. Mets l’heure qu’il sera dans 35 min.']]],
};
export const hoursFor = (age, n = Math.random) => HEURES[clampAge(age)].map((l) => { const [h, m, text] = l[Math.floor(n() * l.length)]; return { h, m, text }; });
const clampAge = (a) => Math.max(6, Math.min(10, +a));

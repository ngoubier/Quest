// LA CARTE DE SYLVELUNE — le royaume des elfes a la sienne : une terre de lune, posée sur une mer d'étoiles.
// Même façon de dessiner que la carte du royaume d'Iris (royaume.js) ; les lieux viennent de data/worldmap.js.
import { paintMap, poly, ell, box, stroke } from './royaume.js';

const SKY = {
  land: { sylve: [226, 158, 206], sy_lac: [128, 196, 220], sy_ecole: [158, 140, 226], sy_marais: [112, 150, 112], sy_iles: [190, 212, 250], sy_tour: [92, 72, 124], sy_jardin: [150, 206, 128], sy_arbres: [108, 178, 156], sy_plage: [250, 222, 176], sy_vol: [140, 170, 238], sy_maison: [214, 168, 226], sy_foret: [178, 128, 206], sy_geant: [136, 178, 128], sy_ombres: [122, 100, 176], sy_livre: [244, 214, 160] },
  sand: () => [222, 212, 250],
  near: () => 0,
  sea: [[38, 30, 88], [58, 48, 122], [104, 92, 184], [206, 198, 255]],
  stars: [255, 244, 196],
};

// ---------------------------------------------------------------- outils
const star = (c, x, y, s, col = '#fff0a0') => poly(c, col, [[x, y - s], [x + s * 0.3, y - s * 0.3], [x + s, y], [x + s * 0.3, y + s * 0.3], [x, y + s], [x - s * 0.3, y + s * 0.3], [x - s, y], [x - s * 0.3, y - s * 0.3]]);
/** Arbre elfe : tronc à racines et boules de feuilles. */
const old = (c, x, y, s, a, b, hi) => {
  poly(c, '#6a4a34', [[x - s * 0.13, y - s * 0.6], [x + s * 0.13, y - s * 0.6], [x + s * 0.15, y - s * 0.14], [x + s * 0.3, y + 0.5], [x - s * 0.3, y + 0.5], [x - s * 0.15, y - s * 0.14]]);
  for (const [i, j, r] of [[-0.26, -0.72, 0.24], [0.26, -0.72, 0.24], [0, -0.92, 0.3], [0, -0.66, 0.24]]) ell(c, x + i * s, y + j * s + 0.7, r * s, r * s * 0.9, b);
  for (const [i, j, r] of [[-0.28, -0.76, 0.2], [0.24, -0.76, 0.2], [-0.02, -0.96, 0.26]]) ell(c, x + i * s, y + j * s, r * s, r * s * 0.86, a);
  for (const [i, j, r] of [[-0.34, -0.84, 0.08], [-0.1, -1.08, 0.1], [0.18, -0.84, 0.07]]) ell(c, x + i * s, y + j * s, r * s, r * s * 0.7, hi);
};
const TEAL = ['#5cab9c', '#2f6f6c', '#96dccb'], BLUE = ['#7f9ad8', '#475c9c', '#b8cbf6'], PINK = ['#e79ac4', '#a85a8c', '#ffd0e6'];
const glow = (c, x, y, w = 0.95, h = 1.1, col = '#ffe69a') => (ell(c, x, y, w * 1.6, h * 1.5, 'rgba(255,220,120,.45)'), ell(c, x, y, w, h, col));
const cloud = (c, x, y, s, col = '#ffffff', low = '#c3cdf0') => {
  for (const [i, j, r] of [[-0.9, 0, 0.5], [0, 0.05, 0.62], [0.9, 0, 0.48]]) ell(c, x + i * s, y + j * s + s * 0.16, r * s, r * s * 0.72, low);
  for (const [i, j, r] of [[-0.9, 0, 0.46], [-0.3, -0.24, 0.52], [0.4, -0.2, 0.5], [0.95, 0, 0.42]]) ell(c, x + i * s, y + j * s, r * s, r * s * 0.7, col);
};
function unicorn(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  stroke(c, '#cfc6e2', 0.95, (k) => { for (const q of [-2.6, -1.4, 1.4, 2.5]) { k.moveTo(q, -3.4); k.lineTo(q + 0.1, 0); } });
  stroke(c, '#c08af0', 1.4, (k) => { k.moveTo(-3.6, -4.8); k.quadraticCurveTo(-6, -4, -5.2, -1.2); });
  ell(c, 0, -4.4, 3.9, 1.9, '#ffffff');
  stroke(c, '#ffffff', 2, (k) => { k.moveTo(2.6, -5); k.lineTo(4.2, -8); });
  ell(c, 5, -8.4, 1.9, 1.15, '#ffffff');
  stroke(c, '#ff9ac8', 1.1, (k) => { k.moveTo(3.4, -9.3); k.quadraticCurveTo(1.6, -7.6, 1.7, -5.4); });
  poly(c, '#ffcf4a', [[4.6, -9.2], [6.6, -13], [5.8, -9]]);
  ell(c, 5.3, -8.6, 0.3, 0.35, '#2a2040');
  c.restore();
}

// ---------------------------------------------------------------- un monument par lieu (sol en 0,0 ; ~40 de large)
const ART = {
  // l'arbre-maison de la reine, tout rose, et les maisons-champignons des elfes
  sylve(c) {
    ell(c, 0, 0, 20, 2.8, 'rgba(40,20,80,.28)');
    old(c, -14, -6, 17, ...TEAL);
    old(c, 15, -6, 16, ...BLUE);
    old(c, 0, 0, 29, ...PINK);
    ell(c, 0, -3.2, 2.1, 3.2, '#4a2c1c');
    ell(c, 0, -3, 1.5, 2.6, '#c07a3e');
    for (const [x, y] of [[-1.6, -9.4], [1.7, -11.4], [-1.2, -14]]) glow(c, x, y);
    for (const [x, s, col, low] of [[-12, 1, '#e8586e', '#a83450'], [12.4, 0.9, '#5a8fe0', '#355fa8']]) {
      box(c, x - 2.6 * s, 0.6 - 5 * s, 5.2 * s, 5 * s, '#fbeed6');
      box(c, x + 0.8 * s, 0.6 - 5 * s, 1.8 * s, 5 * s, 'rgba(90,50,60,.16)');
      c.fillStyle = low; c.beginPath(); c.ellipse(x, 0.6 - 4.6 * s, 5.4 * s, 5.2 * s, 0, Math.PI, 0); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(x - 0.3 * s, 0.6 - 4.9 * s, 4.7 * s, 4.6 * s, 0, Math.PI, 0); c.fill();
      for (const [i, j] of [[-2.4, -6.6], [0.4, -8], [2.3, -6.4]]) ell(c, x + i * s, 0.6 + j * s, 0.75 * s, 0.6 * s, '#fff6e6');
      box(c, x - 1 * s, 0.6 - 2.9 * s, 1.9 * s, 2.9 * s, '#7a4a30');
    }
    for (const [x, y, s] of [[-8, -25, 1.6], [9.5, -23, 1.3]]) star(c, x, y, s);
  },
  // le lac de lune et les licornes
  sy_lac(c) {
    old(c, -15, -8, 15, ...BLUE);
    old(c, 16, -8, 14, ...PINK);
    ell(c, 0, -3.6, 21, 8, '#5b6fb8');
    ell(c, 0, -4.2, 19.6, 7.1, '#7fb6ee');
    ell(c, 0, -4.6, 15, 5, '#5f97e0');
    ell(c, -7.5, -6, 4, 1.7, '#fff6c8');
    ell(c, -6, -6.4, 3.3, 1.4, '#5f97e0'); // le croissant de lune, dans l'eau
    for (const [x, y] of [[-13, -2.4], [6, -7.6], [12, -4]]) stroke(c, 'rgba(255,255,255,.75)', 0.5, (k) => { k.moveTo(x - 2, y); k.lineTo(x + 2, y); });
    unicorn(c, 2, 1.4, 1.75);
    unicorn(c, 14.4, 1.8, 0.85);
    star(c, 13, -21, 1.6);
    star(c, -4, -18, 1.2);
  },
  // la tour d'Ondin, son chapeau pointu et son chaudron
  sy_ecole(c) {
    ell(c, 0, 0, 17, 2.6, 'rgba(30,16,70,.3)');
    old(c, 14, -4, 14, ...TEAL);
    poly(c, '#d9d2f0', [[-6.4, 0], [-5, -17], [5, -17], [6.4, 0]]);
    poly(c, '#aea2d8', [[1.6, 0], [1.4, -17], [5, -17], [6.4, 0]]);
    for (const [x, y] of [[-4, -4], [-2.6, -9.6], [2.6, -7], [-3.6, -14]]) box(c, x, y, 2.3, 0.9, 'rgba(90,76,150,.28)');
    ell(c, 0, -16.6, 8.6, 2.2, '#3f2f86');
    poly(c, '#5a45b4', [[-7.2, -17], [-3, -27], [3.6, -35], [2.6, -27], [7.2, -17]]);
    poly(c, '#46359a', [[1.4, -17], [1.4, -27], [3.6, -35], [2.6, -27], [7.2, -17]]);
    box(c, -7, -18.6, 14, 1.7, '#ffcf4a');
    star(c, -1.6, -22.6, 1.7, '#ffe27a');
    star(c, 2.8, -21, 1.1, '#ffe27a');
    star(c, 3.8, -35.4, 2.4);
    ell(c, 0, -3.4, 2.6, 3.9, '#4a2c4c');
    ell(c, 0, -3, 1.9, 3.2, '#b8743c');
    glow(c, -2, -12.4, 1.3, 1.6);
    glow(c, 2.4, -10.6, 1.2, 1.5);
    // le chaudron
    ell(c, -12.4, -2.4, 4.2, 3.4, '#2f2a44');
    ell(c, -12.4, -4.8, 4.2, 1.3, '#4a4468');
    ell(c, -12.4, -4.9, 3.3, 0.9, '#7ff0a0');
    for (const [x, y, s] of [[-13.6, -8, 1.1], [-11, -10.6, 1.4], [-13, -14, 0.9]]) ell(c, x, y, s, s, 'rgba(150,255,180,.8)');
  },
  // le marais aux chaudrons et la cabane de Mère Roselle
  sy_marais(c) {
    ell(c, 0, -3, 21, 7.6, '#3c5a4c');
    ell(c, 0, -3.4, 18.6, 6.2, '#4d7f68');
    ell(c, 3, -3, 11, 3.4, '#5f9a78');
    // saule tordu
    stroke(c, '#4a3a3e', 2.4, (k) => { k.moveTo(-13, -4); k.quadraticCurveTo(-16.6, -10, -12, -15); });
    for (const [x, y, r] of [[-15.6, -16, 4.4], [-10, -17.4, 4.8], [-12.6, -20, 4]]) ell(c, x, y, r, r * 0.76, '#6f8f58');
    for (const x of [-19, -16.4, -13.6, -8.4, -6]) stroke(c, '#87a868', 0.9, (k) => { k.moveTo(x, -15.4); k.quadraticCurveTo(x - 0.8, -11, x, -7.6); });
    // cabane sur pilotis
    for (const x of [1, 5.4, 10]) box(c, x, -6, 1.2, 6, '#4a3226');
    poly(c, '#8a5f42', [[-0.6, -5], [0.4, -13], [11, -13], [12, -5]]);
    poly(c, '#6f4a34', [[7.6, -5], [7.4, -13], [11, -13], [12, -5]]);
    poly(c, '#6a4a8c', [[-3, -12], [1.4, -18], [8.4, -26], [9, -19.4], [14.4, -12]]);
    poly(c, '#533872', [[7.6, -12], [8, -19], [8.4, -26], [9, -19.4], [14.4, -12]]);
    box(c, 4.4, -10, 2.8, 5, '#3a241c');
    glow(c, 2.4, -9.4, 1.1, 1.2);
    glow(c, 9.6, -9.4, 1.1, 1.2);
    // champignons, nénuphars, bulles
    for (const [x, y, s, col] of [[16, -2, 1.3, '#c77bea'], [18.6, -0.6, 0.9, '#ff8fc0'], [-18, -0.4, 1.1, '#c77bea']]) {
      box(c, x - 0.6 * s, y - 3 * s, 1.2 * s, 3 * s, '#f3e4d4');
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y - 2.8 * s, 2.6 * s, 2.3 * s, 0, Math.PI, 0); c.fill();
    }
    for (const [x, y] of [[-6, -1.4], [-1.4, 0.6], [4, 1.4]]) { ell(c, x, y, 2.3, 0.9, '#8fcf6a'); ell(c, x + 0.4, y - 0.7, 0.7, 0.6, '#ffe0f0'); }
    for (const [x, y, s] of [[-7, -6.4, 0.9], [-4.4, -8.6, 0.7], [15, -7, 0.8]]) ell(c, x, y, s, s, 'rgba(190,255,190,.75)');
  },
  // le jardin de Luciole : des herbes géantes, un champignon et une coccinelle
  sy_jardin(c) {
    ell(c, 0, 0, 18, 2.8, 'rgba(20,50,30,.3)');
    const blade = (x, h, bend, col) => poly(c, col, [[x - 1.5, 0.4], [x + bend * 0.45 - 0.9, -h * 0.6], [x + bend, -h], [x + bend * 0.5 + 1, -h * 0.55], [x + 1.5, 0.4]]);
    for (const [x, h, b] of [[-15, 17, -4], [-9, 25, -5], [-3, 29, 3], [4, 27, 6], [15, 18, 5]]) blade(x, h, b, '#3f8a4c');
    for (const [x, h, b] of [[-12, 20, 4], [-6, 23, -2], [1, 21, -3], [8, 22, 2], [12, 14, -2]]) blade(x, h, b, '#62b25a');
    // le champignon
    box(c, -9.6, -9, 4.2, 9.4, '#f6e8d2');
    box(c, -6.8, -9, 1.4, 9.4, '#dcc6a8');
    c.fillStyle = '#a83450'; c.beginPath(); c.ellipse(-7.5, -8, 8, 7.4, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#e8586e'; c.beginPath(); c.ellipse(-7.9, -8.5, 7.1, 6.6, 0, Math.PI, 0); c.fill();
    for (const [x, y, r] of [[-11.4, -10.4, 1], [-7.6, -12.6, 1.4], [-3.8, -10.2, 1]]) ell(c, x, y, r, r * 0.8, '#fff6e6');
    // la coccinelle
    for (const x of [3.4, 7, 10.6]) stroke(c, '#2a2030', 0.9, (k) => { k.moveTo(x, -2.4); k.lineTo(x - 0.8, 0.3); });
    ell(c, 12.6, -4, 2.9, 2.7, '#2a2030');
    ell(c, 7, -4.6, 6.4, 4.7, '#a82418');
    ell(c, 6.7, -5.1, 5.8, 4.1, '#e23a28');
    for (const [x, y] of [[3.4, -5], [6.6, -7.2], [7, -3.4], [10, -5.6]]) ell(c, x, y, 1.05, 1, '#2a2030');
    ell(c, 13.7, -4.7, 0.9, 1, '#ffffff');
    ell(c, 14, -4.6, 0.42, 0.55, '#1a1420');
    stroke(c, '#2a2030', 0.6, (k) => { k.moveTo(13, -6.4); k.quadraticCurveTo(13.6, -9, 15.6, -9.4); });
    star(c, -14, -26, 1.4);
  },
  // la plage de Perline : la mer, un palmier, et le dauphin rose qui saute
  sy_plage(c) {
    ell(c, 0, -1, 21, 5, '#f8e2b0');
    ell(c, 3, -8, 20, 7.4, '#ffffff');
    ell(c, 3.6, -8.6, 19.4, 7, '#4f9fe0');
    ell(c, 4.4, -9.6, 16, 5, '#3f7fd0');
    for (const [x, y] of [[-6, -6], [12, -5.4], [15, -11], [-2, -12.6]]) stroke(c, 'rgba(255,255,255,.8)', 0.6, (k) => { k.moveTo(x - 2.4, y); k.quadraticCurveTo(x, y - 1.2, x + 2.4, y); });
    // le palmier
    stroke(c, '#7a5030', 2.6, (k) => { k.moveTo(-15, 0); k.quadraticCurveTo(-16.4, -11, -11.6, -20); });
    stroke(c, '#a87444', 1.4, (k) => { k.moveTo(-15.3, 0); k.quadraticCurveTo(-16.7, -11, -11.9, -20); });
    for (const [x, y] of [[-21, -17], [-19.4, -24], [-12, -28], [-4.6, -24.6], [-2.8, -17.6]]) { stroke(c, '#2f6f5c', 3, (k) => { k.moveTo(-11.8, -20.4); k.quadraticCurveTo((x - 11.8) / 2, y - 3, x, y); }); stroke(c, '#5cb88c', 1.5, (k) => { k.moveTo(-11.8, -20.8); k.quadraticCurveTo((x - 11.8) / 2, y - 3.6, x, y - 0.4); }); }
    // Perline
    c.save();
    c.translate(6, -15);
    c.scale(1.25, 1.25);
    poly(c, '#d86aa0', [[-1.6, -5], [-0.4, -9.4], [2.6, -5]]);
    stroke(c, '#d86aa0', 4.6, (k) => { k.moveTo(-6, 3); k.quadraticCurveTo(-1, -6.6, 6, -1); });
    poly(c, '#d86aa0', [[-5, 2], [-10.4, 1.6], [-7.4, 4.4], [-7.8, 8], [-4.4, 4.4]]);
    stroke(c, '#ffe4ee', 1.8, (k) => { k.moveTo(-3.6, 1.8); k.quadraticCurveTo(0.6, -2.8, 5.4, 0.6); });
    stroke(c, '#e888b4', 1.7, (k) => { k.moveTo(6, -0.4); k.lineTo(10, 1.8); });
    ell(c, 6.2, -1.4, 0.55, 0.65, '#2a2040');
    c.restore();
    for (const [x, y, s] of [[-5, -8, 1.3], [-7.4, -11, 0.9], [17.4, -8, 1]]) ell(c, x, y, s, s, 'rgba(230,250,255,.9)');
    star(c, 17, -25, 1.6);
  },
  // les arbres géants : deux troncs, un pont de singe, une liane et le nid de la chouette
  sy_arbres(c) {
    ell(c, 0, 0, 19, 3, 'rgba(20,40,50,.32)');
    const trunk = (x, h, w) => {
      poly(c, '#8a6250', [[x - w * 1.9, 0.6], [x - w * 0.9, -5], [x - w * 0.7, -h], [x + w * 0.7, -h], [x + w * 0.9, -5], [x + w * 1.9, 0.6]]);
      poly(c, '#6a4844', [[x + w * 0.2, 0.6], [x + w * 0.25, -h], [x + w * 0.7, -h], [x + w * 0.9, -5], [x + w * 1.9, 0.6]]);
    };
    const crown = (x, y, s, dark, lit) => {
      for (const [dx, dy, q] of [[-5, 1.4, 5], [5, 1.6, 5], [0, -1.6, 6.4]]) ell(c, x + dx * s, y + dy * s, q * s, q * 0.72 * s, dark);
      for (const [dx, dy, q] of [[-5.4, 0.4, 4], [4.4, 0.6, 4], [-0.6, -2.8, 5.2]]) ell(c, x + dx * s, y + dy * s, q * s, q * 0.62 * s, lit);
    };
    trunk(-10, 21, 3);
    trunk(9, 27, 3.6);
    crown(-10, -23, 1, '#a8508c', '#e088b8');
    crown(9, -29, 1.15, '#237a74', '#3fae96');
    // le pont de singe
    for (const [y, col, w] of [[-13, '#f2dcae', 0.7], [-10, '#c8965a', 1.5]]) stroke(c, col, w, (k) => { k.moveTo(-7.6, y); k.quadraticCurveTo(-0.6, y + 5, 6.4, y - 1); });
    for (const [x, y] of [[-4.6, -11.2], [-0.8, -10.4], [3, -11.4]]) stroke(c, '#f2dcae', 0.6, (k) => { k.moveTo(x, y); k.lineTo(x, y + 2.8); });
    // branche et liane
    stroke(c, '#6a4844', 1.6, (k) => { k.moveTo(11, -17); k.lineTo(18, -19); });
    stroke(c, '#5fbf5a', 1.1, (k) => { k.moveTo(17, -18.6); k.quadraticCurveTo(19, -11, 16, -5); });
    ell(c, 15.9, -5, 1.3, 1, '#8fe07a');
    // le nid et la petite chouette
    ell(c, 9, -35, 5, 1.9, '#6a4844');
    ell(c, 9, -35.8, 4.4, 1.2, '#c89a62');
    ell(c, 9, -38.4, 2.7, 3, '#b8a0dc');
    for (const s of [-1, 1]) { ell(c, 9 + s * 1.05, -39, 1.05, 1.15, '#fff4e4'); ell(c, 9 + s * 1.05, -38.9, 0.5, 0.6, '#3a2a4a'); poly(c, '#b8a0dc', [[9 + s * 0.8, -40.8], [9 + s * 2.3, -42.6], [9 + s * 2.4, -39.6]]); }
    poly(c, '#f0a030', [[8.5, -38], [9.5, -38], [9, -36.9]]);
    // la porte et les lucioles
    ell(c, -10.2, -2.6, 1.5, 2.4, '#ffd98a');
    for (const [x, y] of [[-1, -19], [-16, -13], [2, -4.6], [17.4, -26]]) glow(c, x, y, 0.8, 0.8);
  },
  // le livre magique : ouvert dans l'herbe, un pont et un arbre de papier en sortent, des lettres s'envolent
  sy_livre(c) {
    ell(c, 0, 0, 20, 3, 'rgba(50,20,50,.32)');
    poly(c, '#8c1f28', [[-20, -1.4], [-17, -11], [17, -11], [20, -1.4], [19.4, 0.8], [-19.4, 0.8]]);
    for (const s of [-1, 1]) {
      poly(c, '#d9c08c', [[0, 0], [s * 18, -1.8], [s * 18, -3.4], [0, -1.6]]);
      poly(c, s < 0 ? '#fff6dc' : '#fbe9c0', [[0, -1.6], [s * 9, -4.2], [s * 18, -3.4], [s * 15.4, -12], [s * 7.6, -13], [0, -10.6]]);
      for (const [y, l] of [[-4.6, 12], [-6.4, 11]]) stroke(c, '#c8a878', 0.6, (k) => { k.moveTo(s * 3.4, y); k.lineTo(s * (3.4 + l * 0.8), y - 0.7); });
    }
    stroke(c, '#c8a878', 0.8, (k) => { k.moveTo(0, -0.6); k.lineTo(0, -10.6); });
    // ce qui sort des pages : un arbre plié et un château de papier
    poly(c, '#2f8f5a', [[-14, -10], [-9, -24], [-9, -10]]);
    poly(c, '#5cc47c', [[-9, -10], [-9, -24], [-4, -10]]);
    for (const [x, w, h] of [[2, 4, 11], [11, 4, 11], [5.4, 6.2, 8]]) { box(c, x, -10.6 - h, w, h, '#7ab8e8'); box(c, x + w * 0.62, -10.6 - h, w * 0.38, h, '#5a90cc'); }
    for (const x of [4, 13]) poly(c, '#e2442f', [[x - 3, -21.4], [x, -28], [x + 3, -21.4]]);
    ell(c, 8.4, -12.4, 1.5, 2.4, '#3a2652');
    // les lettres
    c.textAlign = 'center';
    for (const [l, x, y, s, a, col] of [['A', -15, -28, 9, -0.25, '#e2442f'], ['M', -2, -33, 9, 0.12, '#e0912a'], ['O', 18, -31, 8, 0.2, '#8a4fd0']]) { c.save(); c.translate(x, y); c.rotate(a); c.font = `600 ${s}px "Iris Fredoka", sans-serif`; c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = '#fffaf0'; c.strokeText(l, 0, s * 0.36); c.fillStyle = col; c.fillText(l, 0, s * 0.36); c.restore(); }
    star(c, 7, -34, 1.5);
  },
  // la maison à l'envers : posée sur son toit, la porte en l'air, la fumée qui descend
  sy_maison(c) {
    ell(c, 0, 0, 17, 2.8, 'rgba(50,20,60,.32)');
    c.save();
    c.translate(0, -15);
    c.rotate(0.09);
    // le toit, la pointe dans l'herbe
    poly(c, '#c4372f', [[-15, -1], [0, 15], [1.5, 15], [3, -1]]);
    poly(c, '#8e2430', [[3, -1], [1.5, 15], [15, -1]]);
    box(c, -10.4, 3, 3.6, 7.4, '#8a5a50');
    box(c, -11.2, 9, 5.2, 1.8, '#6a4244');
    for (const [y, a, b] of [[3, -11, 2.8], [7, -7.4, 2.4], [11, -3.8, 1.9]]) stroke(c, 'rgba(255,220,190,.5)', 0.6, (k) => { k.moveTo(a, y); k.lineTo(b, y); });
    // les murs, le plancher tout en haut
    box(c, -12, -17, 15, 16, '#ffe7b0');
    box(c, 3, -17, 9.4, 16, '#dcb680');
    box(c, -13.4, -19, 27, 2.6, '#7a4a3a');
    poly(c, '#5cb070', [[-13.4, -19], [-10, -21], [-6, -19.4], [-2, -21.4], [3, -19.4], [8, -21], [13.6, -19]]);
    // la porte, en haut ; les fenêtres
    box(c, -3.4, -16.6, 5, 8.6, '#c4372f');
    ell(c, 0.4, -12.6, 0.6, 0.6, '#ffc83a');
    for (const [x, y] of [[-10, -14], [-10, -7], [5.6, -14], [5.6, -7]]) { box(c, x, y, 4.4, 4.4, '#7a4a3a'); box(c, x + 0.7, y + 0.7, 3, 3, '#ffd86a'); }
    c.restore();
    // la fumée descend, une chaussette s'échappe
    for (const [x, y, r] of [[-13.6, -2.2, 2], [-16.6, -1.2, 1.5], [-19, -0.6, 1]]) ell(c, x, y, r, r * 0.8, 'rgba(255,250,255,.85)');
    poly(c, '#2f7fc0', [[14, -26], [17.4, -26.6], [18, -21.4], [21, -19.6], [19.8, -17.2], [15, -19.4]]);
    poly(c, '#ffd24a', [[14, -26], [17.4, -26.6], [17.6, -24.8], [14.2, -24.2]]);
    glow(c, -4, -36, 0.8, 0.8);
  },
  // la forêt musicale : une fougère en crosse de violon, trois fleurs-cloches, des champignons en escalier, des notes qui s'envolent
  sy_foret(c) {
    ell(c, 0, 0, 19, 3, 'rgba(50,20,50,.32)');
    ell(c, 0, -0.6, 18, 2.6, '#7a5aa8');
    for (const [w, col] of [[4.6, '#4a2f6a'], [2.8, '#8a62c0']]) stroke(c, col, w, (k) => { k.moveTo(-11, 0); k.bezierCurveTo(-15, -12, -13, -30, -4, -30); k.bezierCurveTo(4, -30, 3, -20, -3, -20.6); k.bezierCurveTo(-7, -21, -6, -26, -2.6, -25.4); });
    for (const [x, h, r, col, dark] of [[-6, 11, 3.4, '#ff5b4d', '#c23a30'], [0.4, 14.6, 3.7, '#ffdf45', '#d0a020'], [7, 10, 3.2, '#4db4ff', '#2a80c8']]) {
      stroke(c, '#3f9a62', 1.5, (k) => { k.moveTo(x, -0.4); k.lineTo(x, -h); });
      poly(c, col, [[x - r * 0.5, -h - r * 1.5], [x + r * 0.5, -h - r * 1.5], [x + r * 0.8, -h], [x + r * 1.25, -h + r * 0.7], [x - r * 1.25, -h + r * 0.7], [x - r * 0.8, -h]]);
      ell(c, x, -h + r * 0.7, r * 1.25, r * 0.36, dark);
      ell(c, x, -h + r * 0.95, 0.9, 0.9, '#fff2c0');
    }
    for (const [x, h, r] of [[11, 2.4, 2.4], [15, 5.4, 2.8]]) { box(c, x - 0.9, -h, 1.8, h, '#f4e6d0'); ell(c, x, -h, r, r * 0.62, '#54d66a'); ell(c, x - r * 0.3, -h - r * 0.2, r * 0.26, r * 0.18, '#e6ffe0'); }
    for (const [x, y, s] of [[9, -25, 1], [15.6, -17, 0.8], [-17.4, -20, 0.85]]) {
      stroke(c, '#5a3a86', 2.6 * s, (k) => { k.moveTo(x + 1.6 * s, y); k.lineTo(x + 1.6 * s, y - 6 * s); k.lineTo(x + 4.4 * s, y - 4.6 * s); });
      ell(c, x, y, 2.6 * s, 2.1 * s, '#5a3a86');
      stroke(c, '#ffe27a', 1.1 * s, (k) => { k.moveTo(x + 1.6 * s, y); k.lineTo(x + 1.6 * s, y - 6 * s); k.lineTo(x + 4.4 * s, y - 4.6 * s); });
      ell(c, x, y, 1.9 * s, 1.4 * s, '#ffe27a');
    }
  },
  // le géant endormi : sa tête posée dans les sapins, sa barbe de colline, son bonnet, et ses ronflements
  sy_geant(c) {
    ell(c, 0, 0, 20, 3, 'rgba(24,30,60,.34)');
    poly(c, '#7d8aa8', [[-20, 0], [-14, -15], [-9, -11], [-3, -22], [6, -13], [11, -17], [20, 0]]);
    poly(c, '#9aa8c4', [[-14, -15], [-9, -11], [-3, -22], [-4, -10], [-12, -4]]);
    // le bonnet, qui retombe sur le côté
    poly(c, '#33549c', [[-9, -22], [-5, -33], [4, -36], [14, -30], [17, -21], [13.4, -22.6], [9.4, -27], [9, -21]]);
    poly(c, '#4a74c8', [[-9, -22], [-5, -33], [4, -36], [8, -33.6], [1, -30], [2, -22]]);
    ell(c, 16.6, -19.6, 2.7, 2.7, '#fff4dc');
    // le visage
    ell(c, 9.6, -15.4, 2, 3, '#c98a6c');
    ell(c, -9.6, -15.4, 2, 3, '#e2ac8c');
    ell(c, 0, -16, 9.6, 8.4, '#e2ac8c');
    ell(c, -1.4, -17.4, 7.4, 6, '#f0c0a0');
    ell(c, 0, -22.2, 10, 2.2, '#d9d0bc');
    ell(c, 0, -22.8, 9.6, 1.8, '#fff8e8');
    for (const s of [-1, 1]) { stroke(c, '#5a3a3a', 0.9, (k) => { k.moveTo(s * 2.4, -17); k.quadraticCurveTo(s * 4.4, -15.2, s * 6.4, -17); }); stroke(c, '#ece4d2', 1.7, (k) => { k.moveTo(s * 2, -19.4); k.lineTo(s * 6.6, -19.8); }); ell(c, s * 6.2, -13.4, 1.7, 1.1, 'rgba(230,90,90,.4)'); }
    // la barbe, une colline de laine
    poly(c, '#cfc4ac', [[-9, -13], [-13, -5], [-15, 0.6], [15, 0.6], [13, -5], [9, -13]]);
    for (const [x, y, r] of [[-9, -3, 5], [-3, -1.6, 5], [4, -1.6, 5], [10, -3, 4.6], [-6, -8, 4.6], [1, -7, 5], [7, -8, 4.4]]) ell(c, x, y, r, r * 0.8, '#f1ead8');
    for (const [x, y] of [[-8, -4], [-1, -3], [6, -3.4], [-4, -8.4], [4, -8]]) stroke(c, '#cbbfa6', 0.8, (k) => { k.moveTo(x - 2, y); k.quadraticCurveTo(x, y + 2.4, x + 2, y); });
    ell(c, 0, -13.2, 2.9, 2.4, '#d98a72');
    ell(c, -0.7, -13.9, 1.2, 0.9, '#f0b09a');
    for (const s of [-1, 1]) ell(c, s * 3.6, -10.8, 3.8, 1.7, '#fffaf0');
    // des sapins, tout petits à côté de lui
    for (const [x, s] of [[-17, 1], [-13.6, 0.7], [16.6, 0.9], [19.4, 0.65]]) for (const i of [0, 1]) poly(c, i ? '#4f9a78' : '#2f6f5c', [[x - 2.6 * s, 0.8 - i * 3 * s], [x, 0.8 - (6 + i * 2.6) * s], [x + 2.6 * s, 0.8 - i * 3 * s]]);
    // Z z z
    c.textAlign = 'center';
    for (const [x, y, s] of [[-13, -24, 5.4], [-16.4, -30, 7], [-12, -36, 9]]) { c.font = `600 ${s}px "Iris Fredoka", sans-serif`; c.lineJoin = 'round'; c.lineWidth = 1.8; c.strokeStyle = '#34246e'; c.strokeText('Z', x, y); c.fillStyle = '#ffffff'; c.fillText('Z', x, y); }
  },
  // le théâtre des ombres : le rideau rouge s'ouvre sur une lanterne et l'ombre d'un loup
  sy_ombres(c) {
    ell(c, 0, 0, 19, 3, 'rgba(30,16,60,.34)');
    box(c, -17, -3.4, 34, 3.6, '#8a5638');
    box(c, -17, -3.4, 34, 1, '#e8b878');
    box(c, -14.6, -23, 29.2, 19.6, '#ffd88a');
    ell(c, 0, -10, 10, 9, '#fff0b8');
    // l'ombre du loup sur la toile
    poly(c, '#1d1240', [[-4, -3.4], [-4, -9], [-7, -13], [-5.8, -13.8], [-3, -11.6], [3.4, -12], [4.4, -16], [5.2, -19.4], [6.8, -16.4], [10.6, -14.4], [10, -12.8], [7.2, -12.4], [6, -9], [6, -3.4], [4, -3.4], [3.6, -7], [-1.6, -7], [-2, -3.4]]);
    ell(c, 7, -15, 0.6, 0.6, '#ffe07a');
    // les rideaux, le fronton et son étoile
    poly(c, '#c02a3c', [[-15, -23], [-7, -23], [-10.6, -12], [-10, -3.4], [-15, -3.4]]);
    poly(c, '#8e1a30', [[15, -23], [8.6, -23], [11.6, -12], [11, -3.4], [15, -3.4]]);
    box(c, -17, -25.4, 34, 3.4, '#6a3a78');
    poly(c, '#7f4a92', [[-17, -25.4], [0, -35], [17, -25.4]]);
    ell(c, 0, -28.8, 2.6, 2.6, '#ffd24a');
    box(c, -17, -22.4, 2.6, 19, '#8a5aa0');
    box(c, 14.4, -22.4, 2.6, 19, '#6a3a78');
    // la lanterne, devant la scène
    box(c, -1.4, -4, 2.8, 4, '#c8882a');
    glow(c, 0, -2, 1, 1);
  },
  // les îles volantes, le pont de nuage et un petit dragon
  sy_iles(c) {
    ell(c, 0, 0, 18, 2.4, 'rgba(60,70,130,.28)');
    const isle = (x, y, w, h) => {
      poly(c, '#8c6f94', [[x - w, y], [x - w * 0.62, y + h * 0.5], [x - w * 0.14, y + h], [x + w * 0.22, y + h * 0.66], [x + w * 0.7, y + h * 0.42], [x + w, y]]);
      poly(c, '#6d5478', [[x + w * 0.1, y], [x - w * 0.14, y + h], [x + w * 0.22, y + h * 0.66], [x + w * 0.7, y + h * 0.42], [x + w, y]]);
      ell(c, x, y, w, w * 0.24, '#4fa07c');
      ell(c, x, y - 0.7, w * 0.96, w * 0.21, '#7fd08a');
    };
    cloud(c, -13, -3, 4.6);
    isle(-9.6, -15, 10, 10);
    old(c, -12.6, -15, 11, ...PINK);
    box(c, -7, -19.6, 4.4, 4.6, '#fbeed6');
    poly(c, '#4f7fd6', [[-8.4, -19.2], [-4.8, -23.6], [-1.2, -19.2]]);
    glow(c, -5.8, -17.4, 0.7, 0.8);
    isle(11.4, -21, 8, 8);
    old(c, 14, -21, 8.6, ...TEAL);
    stroke(c, '#ffffff', 1.8, (k) => { k.moveTo(0, -15.6); k.quadraticCurveTo(2.4, -16, 4.4, -20.4); });
    cloud(c, 10.6, -7.6, 4.2);
    // le dragon
    c.save();
    c.translate(-1, -30);
    poly(c, '#3f78c8', [[-1, 0], [-7.4, -6], [-6, -0.6], [-3.4, 1]]);
    poly(c, '#76b0f2', [[0.4, 0], [3, -7.6], [6.4, -3], [3.4, 0.8]]);
    stroke(c, '#4f94e4', 2.4, (k) => { k.moveTo(-5.6, 3.4); k.quadraticCurveTo(-1, -1.4, 2.4, 1.4); k.quadraticCurveTo(5, 3, 6.4, -0.4); });
    ell(c, 7.2, -1, 1.9, 1.4, '#4f94e4');
    ell(c, 7.4, -1.4, 0.4, 0.45, '#1c2448');
    stroke(c, '#f2e2b8', 0.6, (k) => { k.moveTo(6.4, -2); k.lineTo(5.6, -3.8); k.moveTo(7, -2.2); k.lineTo(6.8, -4); });
    c.restore();
  },
  // le grand vol : Azurine passe un anneau d'or, le héros sur son dos
  sy_vol(c) {
    ell(c, 0, 0, 17, 2.2, 'rgba(40,50,120,.26)');
    cloud(c, -11, -4, 5);
    cloud(c, 11, -2.6, 4.2);
    const ring = (a, b) => { for (const [col, w] of [['#c07a18', 2.6], ['#ffd35a', 1.5]]) stroke(c, col, w, (k) => k.ellipse(9.4, -19, 5.2, 11, 0.1, a, b)); };
    ring(-Math.PI / 2, Math.PI / 2);
    // l'aile du fond, la queue, le corps, le cou et la tête
    poly(c, '#5a9ae0', [[1, -18], [5, -31], [-2, -27.6], [-5, -29], [-5, -19]]);
    stroke(c, '#2f68b8', 2, (k) => { k.moveTo(-7, -15.6); k.quadraticCurveTo(-14, -11.6, -18.6, -17); });
    poly(c, '#ffc04a', [[-17.6, -16.2], [-21.6, -17.4], [-19.4, -20.6]]);
    ell(c, -1, -16.4, 8.4, 3.9, '#3f7fd0');
    ell(c, 0, -14.8, 6.4, 2.2, '#dfe6d2');
    stroke(c, '#3f7fd0', 4.4, (k) => { k.moveTo(5, -17); k.quadraticCurveTo(10, -17.6, 11.6, -22); });
    ell(c, 13.6, -23, 4, 2.7, '#4f94e4');
    ell(c, 16.4, -22.2, 2, 1.5, '#76b0f2');
    stroke(c, '#f2e2b8', 1, (k) => { k.moveTo(11.6, -24.8); k.quadraticCurveTo(10, -27, 10.8, -29); k.moveTo(13.4, -25.2); k.quadraticCurveTo(12.6, -27.4, 13.6, -29.2); });
    ell(c, 13.9, -23.6, 1.05, 1.2, '#ffffff');
    ell(c, 14.2, -23.5, 0.55, 0.75, '#1c2448');
    // le héros : capuche verte
    poly(c, '#2f8f4a', [[-2.6, -18.6], [-1.8, -24], [2, -24], [3, -18.6]]);
    ell(c, 0.4, -25.8, 3, 3.1, '#3aa858');
    poly(c, '#3aa858', [[-2.4, -26.4], [-6.4, -27.6], [-1.4, -23.8]]);
    ell(c, 1.5, -25.4, 1.7, 1.9, '#ffd9b4');
    ell(c, 2, -25.4, 0.4, 0.6, '#3a2418');
    // l'aile de devant, tendue
    poly(c, '#a8d2fb', [[0, -16.4], [-10, -32], [-12.6, -26], [-17, -24.4], [-15, -20], [-16, -15.6], [-8, -13.8]]);
    for (const [x, y] of [[-10, -32], [-17, -24.4], [-16, -15.6]]) stroke(c, '#3f7fd0', 1.1, (k) => { k.moveTo(-0.6, -16); k.lineTo(x, y); });
    ring(Math.PI / 2, Math.PI * 1.5);
    for (const [x, y, s] of [[18.6, -30, 1.7], [-17, -31, 1.4], [19, -12, 1.2]]) star(c, x, y, s);
  },
  // la tour de Malombre
  sy_tour(c, { tower, lantern }) {
    ell(c, 0, 0, 20, 3, 'rgba(16,8,36,.42)');
    poly(c, '#4a3c66', [[-19, 0], [-13, -7], [-7, -5], [-2, -9], [6, -6], [12, -9], [19, 0]]);
    poly(c, '#362a50', [[2, 0], [6, -6], [12, -9], [19, 0]]);
    poly(c, '#2c2146', [[-6, -3], [-4, -26], [4, -26], [6, -3]]);
    poly(c, '#1e1634', [[1.4, -3], [1.2, -26], [4, -26], [6, -3]]);
    for (const [s, y] of [[-1, -14], [1, -18]]) { poly(c, '#2c2146', [[s * 4, y + 4], [s * 9, y], [s * 9, y - 5], [s * 6, y - 3], [s * 4, y - 3]]); poly(c, '#7a3fc0', [[s * 5.4, y - 4.4], [s * 7.6, y - 10], [s * 9.8, y - 4.4]]); }
    poly(c, '#3c2c60', [[-6, -25], [-7.4, -30], [-3, -27.6], [0, -32], [3, -27.6], [7.4, -30], [6, -25]]);
    // l'orbe, entre les pointes
    if (lantern) for (const [q, o] of [[13, 0.16], [8.6, 0.26], [5.4, 0.5]]) ell(c, 0, -34.6, q, q, `rgba(255,226,140,${o})`);
    else ell(c, 0, -34.6, 4.4, 4.4, 'rgba(190,90,255,.35)');
    ell(c, 0, -34.6, lantern ? 3.6 : 2.7, lantern ? 3.6 : 2.7, lantern ? '#ffe9a0' : '#c46cff');
    ell(c, -0.8, -35.4, 0.9, 0.9, lantern ? '#ffffff' : '#f4dcff');
    for (const [x, y] of [[-1.6, -21], [1.4, -15.6], [-2.4, -11]]) { ell(c, x, y, 1.8, 2.2, 'rgba(200,110,255,.4)'); ell(c, x, y, 0.9, 1.4, '#e8a8ff'); }
    ell(c, 0, -3.6, 2.7, 3.8, '#0e081c');
    if (tower) ell(c, 0, -3.2, 1.9, 3, '#c46cff');
    // ronces
    for (const s of [-1, 1]) stroke(c, '#5e3f7c', 1.2, (k) => { k.moveTo(s * 17, 0.6); k.quadraticCurveTo(s * 13, -8, s * 9, -1.4); k.quadraticCurveTo(s * 7, 2, s * 5, -2); });
    cloud(c, -13, -28, 4.4, '#5b4a86', '#3d3062');
    poly(c, '#ffe27a', [[-13, -25], [-15.4, -20.6], [-13.4, -20.8], [-14.6, -16.6], [-10.6, -21.8], [-12.6, -21.8], [-11, -25]]);
  },
};

/** @param {object} view voir paintMap ; `open` : lieux ouverts (les autres sont endormis, dans la brume) */
export function paintSylvelune(r, zone, { open, lantern, ...view }) {
  return paintMap(r, zone, view, {
    id: 'sylvelune',
    pal: SKY,
    arts: ART,
    awake: open,
    opts: { tower: open.has('sy_tour'), lantern },
    roads: ({ c, pos, road, W, size }) => {
      // la rivière : elle sort du lac de lune, passe entre le village et la tour d'Ondin, et se perd dans le marais
      const a = pos.sy_lac, b = pos.sy_marais;
      const my = (pos.sylve.y - 30 * size + pos.sy_ecole.y + 13) / 2;
      for (const [col, w] of [['#d9d0ff', 8], ['#5a78cc', 6.4], ['#86b4f0', 4.2]]) {
        stroke(c, col, w * size, (q) => {
          q.moveTo(a.x + 12 * size, a.y - 2);
          q.bezierCurveTo(a.x + 26 * size, a.y + 14 * size, W * 0.3, my, (pos.sylve.x + pos.sy_ecole.x) / 2, my);
          q.bezierCurveTo(W * 0.68, my, b.x - 34 * size, b.y + 4 * size, b.x - 10 * size, b.y - 2);
        });
      }
      const lit = (id, col = '#fff2d0') => (open.has(id) ? col : '#a79fc0');
      road('sylve', 'sy_ecole', 0, lit('sy_ecole', '#a8e08a')); // le pont de liane
      road('sylve', 'sy_jardin', 0, lit('sy_jardin'));
      road('sylve', 'sy_livre', 0, lit('sy_livre'));
      road('sylve', 'sy_arbres', 0, lit('sy_arbres'));
      road('sy_ecole', 'sy_lac', 0.06, lit('sy_lac'));
      road('sy_lac', 'sy_geant', 0.06, lit('sy_geant'));
      road('sy_lac', 'sy_maison', 0.05, lit('sy_maison'));
      road('sy_ecole', 'sy_plage', 0.06, lit('sy_plage'));
      road('sy_ecole', 'sy_marais', 0.06, lit('sy_marais'));
      road('sy_marais', 'sy_foret', 0.05, lit('sy_foret'));
      road('sy_ecole', 'sy_tour', 0, open.has('sy_tour') ? '#e0a8ff' : '#7a5a9c');
      for (let i = 1; i < 5; i++) star(c, pos.sy_iles.x + (pos.sy_ombres.x - pos.sy_iles.x) * (i / 5), pos.sy_iles.y + (pos.sy_ombres.y - pos.sy_iles.y) * (i / 5) - 8 * size, 2.3 * size, lit('sy_ombres', '#ffe27a'));
      // on vole jusqu'aux îles, et de la tour au grand vol : des étoiles à la place d'une route
      for (let i = 1; i < 4; i++) star(c, pos.sy_tour.x + (pos.sy_vol.x - pos.sy_tour.x) * (0.3 + i * 0.1), pos.sy_tour.y + (pos.sy_vol.y - pos.sy_tour.y) * (0.3 + i * 0.1) - 3 * size, 2.3 * size, lit('sy_vol', '#ffe27a'));
      for (let i = 1; i < 6; i++) {
        const t = i / 6, a = pos.sy_lac, b = pos.sy_iles;
        star(c, a.x + (b.x - a.x) * t + Math.sin(t * Math.PI) * 9 * size, a.y - 10 * size + (b.y - a.y + 10 * size) * t, 2.5 * size, lit('sy_iles', '#ffe27a'));
      }
    },
  });
}

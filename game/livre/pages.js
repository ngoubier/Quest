// LES DOUBLES PAGES DU LIVRE. x de -30 à 30 (la reliure est en x = 0), z de 26 (bas de la page) à -26 (haut).
import * as THREE from '../vue3d/three.js';
import { BRIGHT, Fold, GOLD, PAPER, block, cut, dice, inkOf, letter, oval, paperMat, piece as P, range, rect, slabs, smooth, soft, star } from './papier.js';
import { DRAWINGS, arch, cloud, ladder } from './objets.js';

const { sin, cos, PI, max, min, abs, hypot } = Math;
export const W = 30, D = 26;
/** Les mots secrets, écrits avec les lettres dorées. */
export const SECRETS = ['LION', 'CHAT', 'LOUP', 'POULE', 'ORAGE'];

// ------------------------------------------------------------------ ce qui est imprimé sur la page
const TEXTS = [
  ['Il était une fois une rivière si large que personne ne savait la traverser.', 'Alors quelqu’un ramassa les lettres et écrivit un mot…'],
  ['Puis vint une falaise si haute que les nuages s’y cognaient la tête.', 'Mais avec le bon mot, on grimpe partout.'],
  ['La nuit tomba sur le village. Le ciel avait perdu sa lampe.', 'Sans elle, impossible de voir les étoiles.'],
  ['Soudain, une grosse Tache d’encre tomba sur le dessin…', 'et plus personne n’osa le finir.'],
  ['Ici, il n’y a encore rien.', 'C’est toi qui écris la suite.'],
];
const PAINT = [
  (x) => { area(x, '#cfe8a4', [[-30, 13], [-12, 11], [0, 12.5], [14, 11], [30, 13], [30, -26], [-30, -26]]); area(x, '#b9dc8c', [[-30, -9], [-10, -10], [12, -8.6], [30, -10], [30, -26], [-30, -26]]); area(x, '#6cc0ee', [[-30, -0.6], [-16, -1.4], [0, -0.7], [16, -1.3], [30, -0.8], [30, -9.2], [14, -8.8], [0, -9.4], [-14, -8.7], [-30, -9.3]]); path(x, [[0, 16], [1, 9], [0, 2], [0, -11], [6, -16], [20, -19]]); dots(x, 5, '#ff8fb4', 46, [-29, 29, 1, 12]); dots(x, 9, '#fffdf4', 60, [-29, 29, -25, -11]); },
  (x) => { area(x, '#f6d9a0', [[-30, 12], [-12, 13], [0, 11.5], [14, 13], [30, 12], [30, -26], [-30, -26]]); area(x, '#eec684', [[-30, 3], [-10, 1], [10, 2], [30, 0], [30, -26], [-30, -26]]); path(x, [[0, 16], [-1, 8], [0, 0]]); dots(x, 5, '#e0a860', 90, [-29, 29, -3, 11]); },
  (x) => { area(x, '#353f86', [[-30, 27], [30, 27], [30, -27], [-30, -27]]); area(x, '#414c9a', [[-30, 13], [-12, 11], [0, 13], [14, 11], [30, 13], [30, -1], [-30, -1]]); area(x, '#0c1030', [[-30, -1.6], [-20, -0.9], [-9, -1.9], [0, -1.2], [10, -2], [21, -1], [30, -1.7], [30, -14.6], [18, -15.4], [6, -14.4], [-8, -15.4], [-20, -14.5], [-30, -15.2]]); dots(x, 3, '#dfe6ff', 150, [-29, 29, -14, -2], 0.09); path(x, [[0, 16], [0, 8], [0, 0]], '#7f90d8'); },
  (x) => { area(x, '#d6ecb8', [[-30, 13], [-12, 11], [0, 12.5], [14, 11], [30, 13], [30, -26], [-30, -26]]); area(x, '#ffe3a0', soft([[-8, -4], [0, -8], [9, -5], [10, 3], [0, 7], [-9, 4]])); path(x, [[0, 16], [0, 8]]); dots(x, 5, '#ff8fb4', 70, [-29, 29, -25, 12]); dots(x, 8, '#ffb03a', 50, [-29, 29, -25, 12]); },
  () => {},
];
const area = (x, c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
const path = (x, pts, c = '#c9964e') => { x.strokeStyle = c; x.lineWidth = 0.42; x.setLineDash([1.1, 0.9]); x.lineCap = 'round'; x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); x.lineTo(...pts.at(-1)); x.stroke(); x.setLineDash([]); };
const dots = (x, seed, c, n, [a, b, d, e], r = 0.2) => { const q = dice(seed * 77); x.fillStyle = c; for (const _ of range(n)) { x.beginPath(); x.arc(a + q() * (b - a), d + q() * (e - d), r * (0.6 + q() * 0.8), 0, 7); x.fill(); } };
const lines = (x, text, w) => { const out = ['']; for (const m of text.split(' ')) { const t = `${out.at(-1)} ${m}`.trim(); if (x.measureText(t).width > w && out.at(-1)) out.push(m); else out[out.length - 1] = t; } return out; };
/** La double page imprimée, en une image. */
export function print(n, small, tall) {
  const c = document.createElement('canvas'), K = small ? 28 : 36; c.width = W * 2 * K; c.height = D * 2 * K; const x = c.getContext('2d'); x.setTransform(K, 0, 0, K, W * K, D * K); const night = n === 2;
  x.fillStyle = '#fbf0d6'; x.fillRect(-W, -D, W * 2, D * 2); PAINT[n](x);
  const r = dice(n + 11); x.lineWidth = 0.05; for (const _ of range(900)) { x.strokeStyle = `rgba(120,90,50,${0.03 + r() * 0.07})`; const a = -W + r() * W * 2, b = -D + r() * D * 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r() * 1.4 - 0.7, b + r() * 1.4 - 0.7); x.stroke(); }
  const ink = night ? '#dfe6ff' : '#43305c'; x.strokeStyle = ink; x.globalAlpha = 0.55; x.lineWidth = 0.1; for (const s of [-1, 1]) { const a = s < 0 ? -W + 1.1 : 1.6, w = W - 2.7; x.strokeRect(a, -D + 1.1, w, D * 2 - 2.2); x.lineWidth = 0.05; x.strokeRect(a + 0.35, -D + 1.45, w - 0.7, D * 2 - 2.9); x.lineWidth = 0.1; } x.globalAlpha = 1;
  x.fillStyle = ink; x.textBaseline = 'alphabetic'; if (tall) { // téléphone debout : le texte tient au milieu, sur une étiquette collée
    x.font = '600 1.08px "Iris Fredoka", sans-serif'; const L = lines(x, TEXTS[n].join(' '), 13.4), top = 14.6 - L.length * 1.42; x.save(); x.fillStyle = '#fff9e8'; x.shadowColor = 'rgba(60,35,20,.35)'; x.shadowBlur = 14; x.fillRect(-7.6, top - 1.5, 15.2, L.length * 1.42 + 1.3); x.restore(); x.fillStyle = '#43305c'; x.textAlign = 'center'; L.forEach((t, i) => x.fillText(t, 0, top + i * 1.42)); x.fillStyle = ink; }
  for (const s of [0, 1]) { x.font = '600 1.2px "Iris Fredoka", sans-serif'; if (!tall) { x.textAlign = s ? 'left' : 'right'; const L = lines(x, TEXTS[n][s], 13.5), left = s ? 4 : -4; L.forEach((t, i) => x.fillText(t, left, 18.4 + i * 1.6)); } x.font = '600 0.95px "Iris Fredoka", sans-serif'; x.textAlign = 'center'; x.fillText(String(n * 2 + 1 + s), s ? 15 : -15, -23.2 + (n === 1 ? 0 : 0)); }
  const g = x.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(0.42, 'rgba(90,60,30,.16)'); g.addColorStop(0.5, 'rgba(60,35,20,.5)'); g.addColorStop(0.58, 'rgba(90,60,30,.16)'); g.addColorStop(1, 'rgba(90,60,30,0)'); x.fillStyle = g; x.fillRect(-5, -D, 10, D * 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ------------------------------------------------------------------ les mots de chaque page
export const WORDS = [
  { mot: 'PONT', aide: 'On marche dessus pour passer au-dessus de l’eau.', but: 'Trouve les lettres pour traverser', secrets: [['LION', 'un animal qui rugit']] },
  { mot: 'ÉCHELLE', aide: 'Elle a des barreaux et elle aide à monter.', but: 'Trouve les lettres pour grimper', secrets: [['CHAT', 'un animal qui ronronne']] },
  { mot: 'LUNE', aide: 'Elle brille dans le ciel la nuit.', but: 'Trouve les lettres pour éclairer la nuit', secrets: [['LOUP', 'un animal qui hurle la nuit'], ['POULE', 'un oiseau qui vit à la ferme']] },
  { mot: 'GOMME', aide: 'Elle efface les traits de crayon.', but: 'Trouve les lettres pour effacer l’encre', secrets: [['ORAGE', 'des éclairs et du tonnerre']] },
];
export const LAST = { mot: 'AMI', aide: 'Quelqu’un qu’on aime et avec qui on joue.', but: 'Ramasse les trois dernières lettres', secrets: [] };

const SKY = [
  { bg: '#ffd9a8', sky: '#fff4e0', soil: '#d8b890', hemi: 1.75, sun: '#fff0d0', power: 2.5 },
  { bg: '#f6b98a', sky: '#ffeeda', soil: '#d8a070', hemi: 1.65, sun: '#ffe4b8', power: 2.7 },
  { bg: '#1a2050', sky: '#a8b0f0', soil: '#4a4a80', hemi: 1.45, sun: '#a8b8ff', power: 0.8 },
  { bg: '#cfc8dc', sky: '#ffffff', soil: '#c8c0d0', hemi: 1.9, sun: '#ffffff', power: 2.1 },
  { bg: '#ffe0c0', sky: '#ffffff', soil: '#e0c8a8', hemi: 1.9, sun: '#fff4e0', power: 2.4 },
];
const once = new Map(), geo = (k, f) => { if (!once.has(k)) once.set(k, f()); return once.get(k); };
export const drawn = (name) => geo(name, () => cut(DRAWINGS[name]()));

export class Page {
  constructor(n) { Object.assign(this, { n, root: new THREE.Group(), folds: [], solids: [], letters: [], bag: [], open: 0, flat: 1, words: WORDS[n], spot: { x: 0, z: 2 }, start: { x: 0, z: 17.5 }, exit: { x: 22.5, y: 0, z: -19.5 }, mat: PAPER, ink: { value: 1 }, light: { ...SKY[n] }, tick: [], time: 0, done: false }); this.root.visible = false; BUILD[n](this); if (n < 4) this.furnish(); }
  pit() { return false; }
  add(what, o = {}) { const f = new Fold(what, { mat: this.mat, delay: 0.1 + ((D - (o.z ?? 0)) / (2 * D)) * 0.85, ...o }); this.folds.push(f); this.root.add(f.o); return f; }
  card(name, x, z, s = 1, o = {}) { return this.add(drawn(name), { x, z, s, sway: 0.018, ...o }); }
  /** Carton empilé sur lequel on monte. */
  pile(x, z, w, d, h, colors, o = {}) { const { y = 0 } = o, f = this.add(slabs(block(x, z, w, d, 0.7), h, colors, { seed: 3 + abs(Math.round(x * 7 + z)) }), { rise: true, delay: 0.1 + ((D - z) / (2 * D)) * 0.85, y }); const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h }; this.solids.push(b); f.box = b; return f; }
  wall(x0, x1, z0, z1, y1, y0 = 0, more = {}) { const b = { x0, x1, z0, z1, y0, y1, ...more }; this.solids.push(b); return b; }
  put(ch, x, y, z, gold = false, on = null) { const m = new THREE.Mesh(letter(ch, gold ? GOLD : inkOf(ch)), BRIGHT); m.castShadow = true; m.scale.setScalar(0); this.root.add(m); this.letters.push({ ch, x, y, z, gold, m, on, got: false }); }
  furnish() { // le cadre où écrire, le crayon qui flotte, le coin de page doré
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#d8321f'; x.lineWidth = 11; x.setLineDash([30, 20]); x.lineCap = 'round'; x.strokeRect(20, 20, 216, 216); x.fillStyle = 'rgba(255,253,244,.88)'; x.fillRect(28, 28, 200, 200); x.setLineDash([]); x.strokeStyle = '#9a8aa8'; x.lineWidth = 6; for (const y of [150, 196]) { x.beginPath(); x.moveTo(52, y); x.lineTo(204, y); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.frame = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.frame.receiveShadow = true;
    this.pen = new THREE.Group(); const tube = (c, r0, r1, h, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 6), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 })); m.position.y = y; m.castShadow = true; this.pen.add(m); }; tube('#2b2350', 0.02, 0.1, 0.3, 0.15); tube('#ffe2b8', 0.1, 0.27, 0.5, 0.55); tube('#e8412f', 0.27, 0.27, 2.1, 1.85); tube('#ffc21a', 0.28, 0.28, 0.22, 3); tube('#ff9ab0', 0.26, 0.24, 0.35, 3.28); this.root.add(this.frame, this.pen);
    const s = 7, g = new THREE.PlaneGeometry(s, s, 22, 22), q = g.attributes.position, R = 1.35; for (let i = 0; i < q.count; i++) { let u = q.getX(i), v = q.getY(i); const a = (u + v) / Math.SQRT2, b = (u - v) / Math.SQRT2, e = a - 0.4; let k = a, h = 0.05; if (e > 0) { const w = min(e / R, 4); k = 0.4 + R * sin(w); h = 0.05 + R * (1 - cos(w)); } q.setXYZ(i, (k + b) / Math.SQRT2, h, -(k - b) / Math.SQRT2); } g.computeVertexNormals();
    this.curl = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#ffc83a', emissive: '#c07a00', emissiveIntensity: 0.45, side: THREE.DoubleSide })); this.curl.castShadow = true; this.curl.position.set(this.exit.x + 3.6, this.exit.y, this.exit.z - 3); this.root.add(this.curl); this.arrow = this.add(cut([P('#e8412f', [[-1.3, 1], [0.2, 1], [0.2, 0.2], [1.8, 1.7], [0.2, 3.2], [0.2, 2.4], [-1.3, 2.4]], 0, { d: 0.25 })]), { x: this.exit.x, y: this.exit.y + 0.6, z: this.exit.z, mat: BRIGHT, delay: 0 }); }
  update(dt, time, S) {
    this.time += dt; for (const f of this.folds) f.pose(this.time, this.flat, time); const here = smooth(0.7, 1.5, this.time) * this.flat;
    for (const [i, l] of this.letters.entries()) { if (l.got) { l.m.visible = false; continue; } const p = l.on; l.m.visible = here > 0.02; l.m.scale.setScalar((l.gold ? 1.35 : 1.7) * here); l.m.position.set((p ? p.x : 0) + l.x, (p ? p.y : 0) + l.y + 0.35 + sin(time * 2 + i) * 0.13, (p ? p.z : 0) + l.z); l.m.rotation.y = sin(time * 1.4 + i * 2) * 0.55; }
    if (this.frame) { const k = (this.done && this.n !== 3) || S.ride || S.mode === 'ami' || S.mode === 'fin' || (this.tache?.mood === 'petite' && this.words.mot !== 'AMI') ? 0 : here; this.frame.visible = this.pen.visible = k > 0.02; this.frame.position.set(this.spot.x, 0.05, this.spot.z); this.frame.scale.setScalar(max(0.01, k)); this.pen.scale.setScalar(max(0.01, k)); this.pen.position.set(this.spot.x + sin(time * 1.6) * 0.6, 1.1 + sin(time * 3.2) * 0.16, this.spot.z - 0.6); this.pen.rotation.z = -0.5; const c = this.done && this.n !== 3 ? here : 0; this.curl.visible = c > 0.02; this.curl.scale.setScalar(max(0.01, c)); this.arrow.o.visible = c > 0.02; this.arrow.o.position.y = this.exit.y + 0.6 + abs(sin(time * 3)) * 0.5; this.arrow.o.scale.setScalar(max(0.01, c)); }
    for (const f of this.tick) f(dt, time, S);
  }
  /** Le mot juste : l'objet surgit de la page. */
  raise(word) { this.done = true; RAISE[word]?.(this); }
}

// ------------------------------------------------------------------ décors
const hills = (p, cols, y = 5, z = -25.4) => cols.forEach((c, i) => { const r = dice(17 + i * 5 + p.n), top = range(9).map((k) => [-29.5 + (59 * k) / 8, y - i * 1.7 + (r() - 0.5) * 3.4]); p.add(cut([P(c, [[-29.5, 0], ...soft([[-29.5, 0], ...top, [29.5, 0]], 5).filter((q) => q[1] > 0 && abs(q[0]) < 29.6), [29.5, 0]], 0, { d: 0.2 })]), { z: z + i * 1.5, delay: 0.75 - i * 0.12 }); });
const clouds = (p, list, c = '#fffdf4') => list.forEach(([x, y, z, s], i) => { const g = new THREE.Group(), m = new THREE.Mesh(geo(`nuage${c}`, () => cut([cloud(0, 0, 1, c)])), p.mat), l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1), new THREE.MeshLambertMaterial({ color: '#c8b89a' })); m.scale.setScalar(s); m.castShadow = true; l.scale.y = y; l.position.y = y / 2; g.add(m, l); m.position.y = y; const f = p.add(g, { x, z, delay: 0.7 + i * 0.1 }); p.tick.push((dt, t) => (f.o.position.x = x + sin(t * 0.25 + i * 2) * 1.6)); });

const BUILD = [
  // 1. La rivière
  (p) => {
    hills(p, ['#8fb8d8', '#8ec87a', '#6cb25e'], 7.5); clouds(p, [[-19, 10, -23, 1.3], [4, 12, -24.5, 1.6], [20, 9.5, -23, 1.1]]); p.card('SOLEIL', -9, -24.6, 1.15, { y: 7.4, mat: BRIGHT });
    p.card('CHÂTEAU', -15, -18.5, 1.35); p.card('MAISON', 10, -20.5, 1.1); for (const [x, z, s] of [[-26, -14, 1.2], [-6, -20.5, 1], [27.4, -12.5, 1.1], [16, -21.5, 0.9], [-27, 6, 1.15], [27.3, 6, 1.2], [-26.6, 14, 0.9], [27, 15, 1]]) p.card('ARBRE', x, z, s); for (const [x, z] of [[-9, 6], [6, 3.6], [-22, 11], [11, 9], [23.8, 2], [5, -13], [-9, -13.5], [-20, 1.6]]) p.card('FLEUR', x, z, 0.42); p.card('CHAMPIGNON', -13, 9.8, 0.42); p.card('CHAMPIGNON', 18.5, 8, 0.36);
    const wave = (c, k) => cut([P(c, [[-31, 0], ...range(125).map((i) => [-31 + i * 0.5, 0.62 + sin(i * 0.5 * 2.1 + k) * 0.22 + max(0, sin(i * 1.05 + k)) * 0.2]), [31, 0]], 0, { d: 0.08 })]); for (const [i, c] of ['#3a98d8', '#54b0e6', '#7cc8f0', '#54b0e6', '#3a98d8'].entries()) { const f = p.add(wave(c, i * 1.3), { z: -8.6 + i * 1.8, delay: 0.35 }); p.tick.push((dt, t) => { f.o.position.x = sin(t * 0.7 + i * 1.9) * 0.9; f.o.position.y = sin(t * 1.3 + i) * 0.07; }); }
    p.pit = (x, z) => z < -1 && z > -9; p.wet = '#7cc8f0';
    const C = ['#a8d468', '#c89a5a', '#b88848']; p.pile(10, 12.4, 4, 3.6, 1.5, C); p.pile(14, 11.4, 4, 3.6, 3, C); p.pile(18.6, 11, 4, 3.4, 4.5, C); p.pile(-17, 3, 3.6, 2.6, 1.4, ['#b8b4c4', '#9a96a8', '#aaa6b8']);
    // la barque qui va et vient
    const boat = p.add(slabs(soft([[-2.6, 0], [-1.4, -1.35], [1.4, -1.35], [2.6, 0], [1.4, 1.35], [-1.4, 1.35]]), 0.85, ['#ffd98a', '#c05a2a', '#d87038'], { y0: 0.1, step: 0.3 }), { x: -14, z: -2.9, rise: true }), b = p.wall(0, 0, -4.3, -1.5, 0.85, 0, { ride: true }); boat.at = { x: -14, y: 0.85, z: -2.9 }; p.tick.push((dt, t) => { const x = -13 + sin(t * 0.55) * 7; b.dx = x - boat.at.x; boat.at.x = boat.o.position.x = x; b.x0 = x - 2.3; b.x1 = x + 2.3; });
    p.put('P', -8, 0.2, 13); p.put('O', 14, 3.2, 11.4); p.put('N', -17, 1.6, 3); p.put('T', 8, 0.2, 5.5); p.put('L', 18.6, 4.7, 11, true); p.put('I', 0, 0.2, 0, true, boat.at); },
  // 2. La falaise
  (p) => {
    const C = ['#a8cc6a', '#e89a58', '#d6824a', '#f0b478', '#c8703c'], H = 8; p.top = H; const edge = range(21).map((i) => { const x = 30 - i * 3; return [x, abs(x) < 4 ? -4 : -4 + sin(x * 1.9) * 0.45]; }); p.add(slabs([[-30, -26], [30, -26], ...edge], H, C, { step: 0.72, wob: 0.35, seed: 21 }), { rise: true, z: 0, delay: 0.45 }); p.wall(-30, 30, -26, -4, H);
    hills({ ...p, n: 1, add: (g, o) => p.add(g, { ...o, y: H, delay: 1 }) }, ['#e8b0a0', '#d89078'], 4.6); clouds(p, [[-12, 14.5, -24, 1.4], [8, 16.5, -24.6, 1.7]]);
    const on = { y: H, delay: 1.05 }; p.card('CHÂTEAU', -17, -19, 1.2, on); p.card('SAPIN', 6, -19.5, 1.1, on); p.card('SAPIN', 11, -17.5, 0.9, on); p.card('SAPIN', -6, -18, 1.2, on); p.card('MAISON', -26, -13, 0.9, on); p.card('FLEUR', 9, -9, 0.45, on); p.card('FLEUR', -9, -8, 0.45, on);
    const cactus = cut([P('#3a9a68', soft([[-0.5, 0], [-0.5, 2], [-1.5, 2], [-1.6, 3.4], [-1, 3.4], [-0.9, 2.7], [-0.5, 2.7], [-0.4, 4.6], [0.4, 4.6], [0.5, 2.2], [1, 2.2], [1.1, 3], [1.7, 3], [1.6, 1.5], [0.5, 1.5], [0.5, 0]], 3)), P('#ff6a9a', star(0, 4.7, 0.5, 0.25), 0.18, { e: 0.03 })]); for (const [x, z, s] of [[-27, 11, 1.1], [27, 9, 1.2], [-9, 1.5, 0.7], [24.5, 15.5, 0.8], [-26.6, 2.5, 0.9]]) p.add(cactus, { x, z, s, sway: 0.015 });
    const E = ['#f2cf92', '#e89a58', '#d6824a']; p.pile(-13, 7, 4.2, 4, 1.6, E); p.pile(-17.4, 4, 4.2, 4, 3.2, E); p.pile(-21.8, 0.6, 4.2, 4.2, 4.8, E); p.pile(22, -1.9, 4, 3.6, 4.6, E);
    // le nuage-ascenseur, suspendu à ses fils
    const g = new THREE.Group(), m = new THREE.Mesh(slabs(soft([[-2.4, 0], [-1.6, -1.6], [0.2, -1.3], [1.7, -1.6], [2.5, 0], [1.5, 1.6], [0, 1.3], [-1.6, 1.6]]), 0.9, ['#ffffff', '#e4eaf6'], { step: 0.3 }), PAPER); m.castShadow = true; g.add(m); for (const x of [-1.7, 1.7]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 26).translate(0, 13, 0), new THREE.MeshLambertMaterial({ color: '#fffdf4' })); l.position.x = x; g.add(l); } const f = p.add(g, { x: 15, z: 1, delay: 0.9 }), b = p.wall(12.7, 17.3, -0.5, 2.5, 1, 0, { ride: true }), at = { x: 15, y: 1, z: 1 }; p.tick.push((dt, t) => { const y = 0.9 + 4.2 * (0.5 - 0.5 * cos(t * 0.8)); b.dy = y - b.y1; b.y1 = at.y = y; b.y0 = y - 0.9; f.o.position.y = y - 0.9; });
    p.put('É', -7, 0.2, 12.5); p.put('C', 7, 0.2, 13); p.put('H', -17.4, 3.4, 4); p.put('E', -24, 0.2, 9); p.put('L', 15, 6.8, 1); p.put('L', 20.5, 0.2, 9.5); p.put('E', 8, 0.2, -1); p.put('A', -21.8, 5, 0.6, true); p.put('T', 22, 4.8, -1.9, true); p.exit = { x: 22.5, y: H, z: -18 }; p.spot = { x: 0, z: 1.6 }; },
  // 3. La nuit
  (p) => {
    p.night = 1; hills(p, ['#28346e', '#1f2858'], 6); const shine = paperMat({ glow: 0.75 }), win = (x, z, s, c) => { const f = p.add(cut([P(c, rect(-1.9, 0, 3.8, 2.7)), P('#4a3a8a', [[-2.4, 2.6], [2.4, 2.6], [0, 4.8]], 0.15), P('#2a2050', soft([[-0.45, 0], [-0.45, 1.2], [0, 1.5], [0.45, 1.2], [0.45, 0]], 3), 0.18)]), { x, z, s, sway: 0.01 }); const w = new THREE.Mesh(geo('vitres', () => cut([P('#ffd84a', rect(-1.6, 1, 0.75, 0.85), 0.2), P('#ffd84a', rect(0.85, 1, 0.75, 0.85), 0.2)])), shine); f.hinge.add(w); }; win(-13, 5.5, 1.15, '#5a6ab8'); win(-26, 9, 1, '#6a5ab0'); win(25.8, 7.6, 1.1, '#5a6ab8'); win(-14, -19.5, 1.2, '#5a6ab8'); win(8, -21, 1, '#6a5ab0');
    for (const [x, z, s] of [[-20, 3, 1.1], [27.6, 15, 0.9], [-27.5, 15.5, 1], [-22, -18.5, 1.2], [-4, -21, 1], [14, -21.5, 1.1]]) p.add(geo('sapinnuit', () => cut([P('#3a3060', rect(-0.3, 0, 0.6, 1)), P('#1d4a6a', [[-1.9, 0.8], [1.9, 0.8], [0, 3]], 0.05), P('#23587a', [[-1.5, 2.1], [1.5, 2.1], [0, 4]], 0.2), P('#2c6a8a', [[-1.05, 3.3], [1.05, 3.3], [0, 5]], 0.35)])), { x, z, s, sway: 0.015 });
    p.pit = (x, z) => z < -1.5 && z > -14.6; p.wet = '#8a9cf0'; const torn = (z, k, s) => { const pts = [], n = 60; for (let i = 0; i <= n; i++) pts.push([-30 + i, sin(i * 2.4 + k) * 0.35 + sin(i * 5.1) * 0.2]); p.add(cut([P('#f4ecd8', [...pts, [30, s * 1.1], [-30, s * 1.1]], 0, { d: 0.05, e: 0 })]).rotateX(-PI / 2), { z, rise: true, delay: 0 }); }; torn(-1.3, 1, 1); torn(-14.8, 4, -1); torn(-1.3, 1, -0.6);
    const C = ['#5a68b8', '#3a468c', '#46539c']; p.pile(12, 8, 4, 3.6, 1.6, C); p.pile(16.4, 6.6, 4, 3.6, 3.2, C); p.pile(20.8, 5, 4, 3.6, 4.8, C); p.pile(-7.5, 3.4, 3.4, 3, 1.5, C);
    p.put('L', -6, 0.2, 13); p.put('U', 16.4, 3.4, 6.6); p.put('N', -23, 0.2, 5.2); p.put('E', 9, 0.2, 13); p.put('O', 20.8, 5, 5, true); p.put('P', -7.5, 1.7, 3.4, true);
    // les étoiles qui portent, invisibles tant que la lune dort
    const gs = slabs(star(0, 0, 2.5, 1.5, 5, -PI / 2), 0.45, ['#ffe27a', '#f0b02a'], { step: 0.25 }); p.stars = [[0, -4], [-4.4, -6.4], [0, -8.8], [4.4, -11], [0.4, -13]].map(([x, z], i) => { const m = new THREE.Mesh(gs, shine); m.visible = false; m.castShadow = true; p.root.add(m); return { x, z, m, b: p.wall(x - 1.75, x + 1.75, z - 1.6, z + 1.6, 0.5, 0, { off: true }), i }; }); p.lit = -1; p.moon = new THREE.Mesh(drawn('LUNE'), paperMat({ glow: 0.95 })); p.moon.visible = false; p.moon.scale.setScalar(2.1); p.root.add(p.moon);
    p.tick.push((dt, t) => { if (p.lit < 0) return; p.lit += dt; const k = smooth(0, 1.8, p.lit); p.moon.visible = p.flat > 0.1; p.moon.position.set(4, -9 + 17.5 * k - 12 * (1 - p.flat), -25.2); p.moon.rotation.z = sin(t * 0.6) * 0.05; const l = p.light; l.hemi = 1.45 + 0.7 * k; l.power = 0.8 + 1.6 * k; for (const s of p.stars) { const q = smooth(1.2 + s.i * 0.22, 1.7 + s.i * 0.22, p.lit) * p.flat; s.b.off = q < 0.5; s.m.visible = q > 0.02; s.m.scale.setScalar(max(0.01, q)); s.m.position.set(s.x, 0.05 + sin(t * 1.7 + s.i) * 0.06, s.z); s.m.rotation.y = sin(t * 0.8 + s.i) * 0.12; } }); },
  // 4. La Tache
  (p) => {
    p.mat = paperMat({ ink: 0 }); p.ink.value = 0; hills(p, ['#a8c8e8', '#9ad08a', '#7cc06a'], 7); clouds(p, [[-18, 10.5, -23.5, 1.4], [16, 11.5, -24, 1.5]]); p.card('SOLEIL', 6, -24.6, 1.2, { y: 6.8 }); p.card('CHÂTEAU', -20, -19, 1.3); p.card('MAISON', 21, -18, 1.25); for (const [x, z, s] of [[-27.4, -9, 1.1], [27.4, -6, 1.2], [-27.2, 8, 1], [27.3, 10, 1.1], [12, -21.5, 1], [-9, -21.5, 1.1]]) p.card('ARBRE', x, z, s); for (const [x, z] of [[-10, 9], [11, 7.4], [-20, 13], [20, 14], [-15, -6], [17, -8]]) p.card('FLEUR', x, z, 0.45);
    const G = ['#e4f0c8', '#c8b0e8', '#b89ad8']; p.pile(13, 11.6, 4, 3.6, 1.6, G).body.material = p.mat; p.pile(17.4, 10.4, 4, 3.6, 3.2, G).body.material = p.mat; p.pile(-14, 11.4, 3.8, 3.4, 1.5, G).body.material = p.mat;
    p.put('G', -7, 0.2, 13.4); p.put('O', 7, 0.2, 13); p.put('M', -14, 1.7, 11.4); p.put('M', 23.5, 0.2, 4); p.put('E', -22.5, 0.2, 3); p.put('R', 17.4, 3.4, 10.4, true); p.put('A', -24, 0.2, -13.5, true); p.spot = { x: 0, z: 5 };
    const inkMat = (p.inkMat = new THREE.MeshPhongMaterial({ color: '#241648', specular: '#a894ff', shininess: 70 })); const blot = (r, seed) => { const q = dice(seed); return cut([P('#ffffff', soft(range(11).map((i) => { const a = (i / 11) * PI * 2, l = r * (0.72 + q() * 0.5); return [cos(a) * l, sin(a) * l]; })), 0, { d: 0.05, e: 0 })]).rotateX(-PI / 2); };
    p.puddles = []; p.spill = (x, z, r = 2.1) => { const m = new THREE.Mesh(blot(r, 40 + p.puddles.length * 7), inkMat); m.position.set(x, 0.03 + p.puddles.length * 0.004, z); m.receiveShadow = true; p.root.add(m); const o = { x, z, r, m, k: 0, gone: false }; p.puddles.push(o); return o; }; for (const [x, z, r] of [[-9, 1, 2.3], [8.5, -1, 2.4], [17, -1.5, 2], [-18, -2.5, 2.2], [0, -2.5, 2.1], [-11, -11, 2.2], [11.5, -12, 2.3]]) p.spill(x, z, r);
    const t = (p.tache = { x: 0, z: -15, y: 0, r: 4.4, size: 4.4, hits: 0, cool: 0, mood: 'assise', g: new THREE.Group(), tx: 0, tz: -15 }), ball = new THREE.SphereGeometry(1, 40, 28), q = ball.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = y < -0.55 ? 1.16 : 1, a = 1 + 0.05 * sin(x * 5 + z * 3) + 0.05 * sin(z * 6 - y * 4); q.setXYZ(i, x * a * k, max(-0.62, y * a * 0.95) + 0.62, z * a * k); } ball.computeVertexNormals(); t.body = new THREE.Mesh(ball, inkMat); t.body.castShadow = true; t.g.add(t.body); const white = new THREE.MeshPhongMaterial({ color: '#ffffff', shininess: 60 }), dark = new THREE.MeshBasicMaterial({ color: '#0c0620' }), e = new THREE.SphereGeometry(1, 18, 14); t.eyes = [-1, 1].map((s) => { const g = new THREE.Group(), a = new THREE.Mesh(e, white), b = new THREE.Mesh(e, dark), c = new THREE.Mesh(e, white); a.scale.set(0.26, 0.31, 0.12); b.scale.set(0.12, 0.15, 0.06); b.position.set(0, 0, 0.1); c.scale.setScalar(0.035); c.position.set(0.05, 0.07, 0.16); g.add(a, b, c); g.position.set(s * 0.34, 1.02, 0.86); t.body.add(g); return { g, b }; }); t.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 18, PI), new THREE.MeshBasicMaterial({ color: '#ff8fb4' })); t.mouth.position.set(0, 0.55, 1.0); t.body.add(t.mouth); p.root.add(t.g);
    p.minis = [[-15, 4], [15, 3], [3, -9]].map(([x, z], i) => { const g = new THREE.Mesh(ball, inkMat); g.castShadow = true; for (const s of [-1, 1]) { const a = new THREE.Mesh(e, white), b = new THREE.Mesh(e, dark); a.scale.set(0.24, 0.3, 0.1); b.scale.set(0.11, 0.15, 0.05); a.position.set(s * 0.32, 1.02, 0.86); b.position.set(s * 0.32, 1, 0.96); g.add(a, b); } p.root.add(g); return { x, z, cx: x, cz: z, g, i, r: 0.95, k: 1, gone: false }; }); },
  // 5. La page blanche
  (p) => { p.free = true; p.start = { x: 0, z: 14 }; },
];

const RAISE = {
  PONT: (p) => { const y = 1.5, side = (z) => [P('#d8412f', arch(20, 5.2, y, 0.34).map(([a, b]) => [a, b + 1.05]), z, { d: 0.14 }), ...range(9).map((i) => P('#e8604a', rect(-4.7 + i * 1.12, sin(((i + 0.5) / 9.3) * PI) * y + 0.2, 0.22, 1.1), z + 0.01, { d: 0.12, e: 0.04 }))], g = cut([...range(15).map((i) => { const a = -5.2 + (10.4 * i) / 15, b = a + 10.4 / 15 - 0.05, h = (v) => sin(((v + 5.2) / 10.4) * PI) * y; return P(i % 2 ? '#f6b765' : '#ffd08c', [[a, h(a)], [b, h(b)], [b, h(b) + 0.34], [a, h(a) + 0.34]], -1.7, { d: 3.4, e: 0 }); }), ...side(-1.95), ...side(1.8)]).rotateY(PI / 2); p.bridge = p.add(g, { z: -5, rise: true, delay: p.time }); const top = (x, z) => sin(min(1, max(0, (z + 10.2) / 10.4)) * PI) * y + 0.34; p.wall(-1.75, 1.75, -10.2, 0.2, 2, 0, { top }); for (const s of [-1, 1]) p.wall(s * 1.95 - 0.12, s * 1.95 + 0.12, -9.6, -0.4, 3, 0, { rail: true }); },
  'ÉCHELLE': (p) => { p.ladder = p.add(cut(ladder(9)), { z: -3.25, delay: p.time }); p.ladder.o.rotation.x = -0.05; },
  LUNE: (p) => { p.lit = 0; },
};

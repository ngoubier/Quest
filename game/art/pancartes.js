// Les pancartes en 2D : posées sur les toits, et les étiquettes qui apparaissent quand on s'approche (en 2D comme en 3D).
import { NEAR_SIGNS, ROOF_SIGNS } from '../data/pancartes.js';

const WOOD = '#4f3420';
const DARK = '#2f1c10';
const EDGE = '#7a5432';
const PAINT = '#f7e6b8';

/** Les dessins, dans un carré de 100, avec les outils du canvas. La 3D les découpe dans le bois (vue3d/pancartes.js) : une forme à la fois, puis `fill`. */
export const ICONS = {
  sac(c) { c.fillStyle = '#b5762c'; c.beginPath(); c.moveTo(36, 34); c.bezierCurveTo(2, 58, 6, 96, 50, 96); c.bezierCurveTo(94, 96, 98, 58, 64, 34); c.fill(); c.beginPath(); c.moveTo(38, 28); c.lineTo(26, 6); c.lineTo(42, 13); c.lineTo(50, 5); c.lineTo(58, 13); c.lineTo(74, 6); c.lineTo(62, 28); c.fill(); c.fillStyle = '#7c4a18'; c.fillRect(32, 26, 36, 9); disc(c, 50, 66, 19, '#ffd35a'); disc(c, 50, 66, 11, '#d99a1e'); },
  livre(c) { c.fillStyle = '#2f6b3f'; c.fillRect(4, 22, 92, 66); c.fillStyle = '#fffdf2'; for (const s of [0, 1]) { c.beginPath(); const X = (x) => (s ? 100 - x : x); c.moveTo(X(50), 28); c.quadraticCurveTo(X(30), 12, X(10), 20); c.lineTo(X(10), 78); c.quadraticCurveTo(X(30), 70, X(50), 84); c.fill(); } c.strokeStyle = '#8a7a5a'; c.lineWidth = 5; for (const y of [36, 50, 64]) for (const x of [19, 59]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22, y); c.stroke(); } c.beginPath(); c.moveTo(50, 28); c.lineTo(50, 84); c.stroke(); },
  mairie(c) { c.fillStyle = '#c3a6f2'; c.beginPath(); c.moveTo(50, 4); c.lineTo(98, 38); c.lineTo(2, 38); c.fill(); c.fillRect(4, 84, 92, 12); for (const x of [12, 32, 54, 74]) c.fillRect(x, 43, 14, 37); disc(c, 50, 26, 7, '#ffd35a'); },
  cloche(c) { c.fillStyle = '#d99a1e'; c.beginPath(); c.moveTo(8, 78); c.quadraticCurveTo(20, 70, 20, 42); c.bezierCurveTo(20, 2, 80, 2, 80, 42); c.quadraticCurveTo(80, 70, 92, 78); c.fill(); c.fillStyle = '#9c6a10'; c.fillRect(8, 74, 84, 9); disc(c, 50, 90, 9, '#9c6a10'); disc(c, 50, 11, 7, '#9c6a10'); },
  lit(c) { c.fillStyle = '#dfae6c'; c.fillRect(4, 18, 11, 74); c.fillRect(86, 46, 10, 46); c.fillRect(4, 72, 92, 11); c.fillStyle = '#fffdf2'; c.beginPath(); c.roundRect(18, 38, 27, 20, 8); c.fill(); c.fillStyle = '#d9574a'; c.beginPath(); c.roundRect(18, 54, 70, 20, 6); c.fill(); },
  pain(c) { c.fillStyle = '#c97f2c'; c.beginPath(); c.ellipse(50, 56, 47, 31, 0, 0, 7); c.fill(); c.strokeStyle = '#ffe2a6'; c.lineWidth = 9; c.lineCap = 'round'; for (const x of [26, 47, 68]) { c.beginPath(); c.moveTo(x, 68); c.lineTo(x + 10, 40); c.stroke(); } },
  enclume(c) { c.fillStyle = '#bdb8ca'; c.beginPath(); c.moveTo(2, 34); c.lineTo(28, 30); c.lineTo(96, 30); c.lineTo(96, 48); c.quadraticCurveTo(68, 50, 66, 66); c.lineTo(80, 82); c.lineTo(80, 92); c.lineTo(24, 92); c.lineTo(24, 82); c.lineTo(40, 66); c.quadraticCurveTo(34, 50, 2, 34); c.fill(); c.fillStyle = '#e8641e'; c.fillRect(44, 17, 40, 12); },
  chapeau(c) { c.fillStyle = '#a583ec'; c.beginPath(); c.moveTo(20, 78); c.quadraticCurveTo(40, 40, 62, 4); c.quadraticCurveTo(64, 45, 82, 78); c.fill(); c.beginPath(); c.ellipse(50, 80, 48, 13, 0, 0, 7); c.fill(); c.fillStyle = '#ffd35a'; c.fillRect(24, 64, 53, 9); star(c, 56, 42, 11); },
  chaudron(c) { c.fillStyle = '#5aa83a'; for (const [x, y, r] of [[34, 26, 9], [56, 14, 7], [66, 30, 8]]) disc(c, x, y, r, '#5aa83a'); c.fillStyle = '#a09ab0'; c.beginPath(); c.moveTo(12, 46); c.bezierCurveTo(-4, 100, 104, 100, 88, 46); c.fill(); c.beginPath(); c.roundRect(6, 38, 88, 12, 6); c.fill(); c.fillRect(22, 82, 10, 14); c.fillRect(68, 82, 10, 14); },
};
function disc(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); }

const picture = (r, icon, x, y, size) => {
  const c = r.ctx;
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  ICONS[icon](c);
  c.restore();
};

const pill = (r, x, y, w, h, round, color) => {
  const c = r.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, round);
  c.fill();
};

/** Une pancarte de toit : trois planches, le dessin, le nom. `cx`, `cy` : son milieu, en pixels de jeu. */
function board(r, s, cx, cy, ts, font) {
  const size = s.w > 2.6 ? 9 : 7.5;
  const pic = size + 1;
  const h = size + 5;
  const room = s.w * ts - pic - 8;
  const text = Math.min(room, r.measure(s.name, size, font, true));
  const w = text + pic + 8;
  const x = cx - w / 2;
  const y = cy - h / 2;
  if (s.on === 'chaume') for (const v of [x + 5, x + w - 6]) r.rect(v, y - 5, 1, 6, '#e0c484');
  else if (s.on !== 'igloo') for (const v of [x + 5, x + w - 6]) r.rect(v, y - 3, 1, 4, '#26232a');
  r.rect(x - 0.7, y - 0.7, w + 1.4, h + 1.4, DARK);
  for (let k = 0; k < 3; k++) r.rect(x + (k === 1 ? 0 : 0.4), y + (k * h) / 3, w - (k === 1 ? 0 : 0.8), h / 3 - 0.4, k === 1 ? '#5a3c26' : WOOD);
  if (s.on === 'igloo') { r.rect(x - 1.5, y - 2, w + 3, 2, '#f4f8ff'); r.rect(x - 2, y + h, w + 4, 2, '#dfe9f8'); }
  picture(r, s.icon, x + 3, y + (h - pic) / 2, pic);
  r.fitText(s.name, x + pic + 5, y + (h - size) / 2 - 0.3, room + 0.5, { color: PAINT, size, font, bold: true });
}

/** Hauteur du milieu de la pancarte au-dessus du bas de la façade (cases) : sur les deux rangs de toit. */
const RISE = { igloo: 1.9, beffroi: 3.45 };

/** Le mobilier 2D des pancartes d'un lieu (world.scenery). */
export function signSprites(mapId, style, ts) {
  return (ROOF_SIGNS[mapId] ?? []).map((s) => {
    const cx = s.x * ts;
    const cy = (s.z - (RISE[s.on] ?? 2)) * ts;
    return { box: { x: cx - (s.w * ts) / 2, y: cy - ts, w: s.w * ts, h: 2 * ts }, sortY: cy - ts, draw: (r) => board(r, s, cx, cy, ts, style.titleFont ?? style.font) };
  });
}

const FADE = 4; // par seconde
/**
 * Les étiquettes du lieu : visibles seulement de près. À côté du bâtiment ; s'il n'y a pas la place à l'écran, au-dessus.
 * `at(x, y)` : où est ce point du monde à l'écran ({ x, y, k = agrandissement }).
 */
export class NearSigns {
  constructor() { this.shown = new Map(); this.time = 0; }

  /** Avance l'apparition ; renvoie les étiquettes à dessiner : [étiquette, opacité]. */
  step(mapId, hero, ts, time) {
    const dt = Math.min(0.1, Math.max(0, time - this.time));
    this.time = time;
    const list = NEAR_SIGNS[mapId] ?? [];
    for (const s of this.shown.keys()) if (!list.includes(s)) this.shown.delete(s);
    return list.flatMap((s) => {
      const was = this.shown.get(s) ?? 0;
      const [x, z, far] = s.near;
      const close = Math.hypot(hero.cx / ts - x, (hero.y + hero.h) / ts - z) < far + (was ? 0.4 : 0); // un peu de marge : elle ne clignote pas au bord
      const a = Math.max(0, Math.min(1, was + (close ? dt : -dt) * FADE));
      this.shown.set(s, a);
      return a ? [[s, a]] : [];
    });
  }

  draw(r, adv, at) {
    const ts = adv.cfg.tileSize;
    const { style, time } = adv.game;
    const font = style.titleFont ?? style.font;
    const vp = adv.viewport;
    for (const [s, a] of this.step(adv.mapId, adv.hero, ts, time)) {
      const w = r.measure(s.name, 9, font, true) + 24;
      const h = 17;
      const p = at(s.at[0] * ts, s.at[1] * ts);
      let x = s.side > 0 ? p.x : p.x - w;
      let y = p.y - h / 2 - 4 * p.k;
      if (x < 3 || x + w > vp.w - 3) {
        const q = at(s.near[0] * ts, s.near[1] * ts);
        x = Math.max(3, Math.min(vp.w - w - 3, q.x - w / 2));
        y = q.y - 42 * q.k - h; // au-dessus du prénom et du repère
      }
      x = Math.round(vp.x + x);
      y = Math.round(vp.y + Math.max(adv.insets.top + 3, y));
      r.withAlpha(a, () => {
        pill(r, x, y, w, h, 4, DARK);
        pill(r, x + 1, y + 1, w - 2, h - 2, 3, EDGE);
        pill(r, x + 2, y + 2, w - 4, h - 4, 2.5, WOOD);
        picture(r, s.icon, x + 5, y + 2.5, 12);
        r.text(s.name, x + 19, y + 3.5, { color: PAINT, size: 9, font, bold: true });
      });
    }
  }
}

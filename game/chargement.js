// ÉCRAN DE CHARGEMENT d'un niveau : le décor réaliste se prépare caché derrière, puis apparaît d'un coup, déjà prêt.
// Ciel étoilé, nom du lieu, barre où le personnage du joueur avance, un conseil. Pendant ce temps, l'aventure attend.
import { roundRect, drawPic } from '../engine/index.js';
import { FONT, TITLE_FONT } from './art/ui.js';

export const TIPS = [
  'Un « ! » au-dessus d’une tête ? Va parler à cette personne.',
  'Un coup d’épée coupe les buissons.',
  'Perdu ? Ouvre « Mes quêtes » pour savoir où aller.',
  'Parle aux habitants : ils ont souvent un conseil.',
];
const FADE = 0.35; // secondes pour laisser la place au niveau
const PATIENCE = 20; // secondes d'attente au plus : ensuite on joue, le décor détaillé arrivera quand il sera prêt
const STARS = [[0.18, 0.14, 1], [0.72, 0.09, 1], [0.86, 0.27, 1.4], [0.34, 0.38, 1], [0.09, 0.46, 1.4], [0.6, 0.44, 1], [0.93, 0.52, 1], [0.46, 0.05, 1.2]];

export class LoadingScreen {
  /**
   * @param {object} o
   * @param {(adv) => number|null} o.progress  avancement (0 à 1), ou null : rien à attendre
   * @param {(adv) => void} [o.giveUp]   trop long : on n'attend plus
   * @param {(on: boolean) => void} [o.onChange]  l'écran apparaît ou s'en va
   * @param {() => number} [o.now]  horloge (ms)
   */
  constructor({ progress, giveUp = () => {}, onChange = () => {}, now = () => performance.now() }) {
    Object.assign(this, { progress, giveUp, onChange, now });
    this.on = false;
    this.tip = -1;
  }

  /** L'aventure doit-elle attendre ? */
  busy(adv) {
    return this.on || this.progress(adv) !== null;
  }

  _set(on) {
    this.on = on;
    this.onChange(on);
  }

  /** À chaque image, par-dessus le jeu. */
  draw(r, adv) {
    const p = this.progress(adv);
    const t = this.now();
    if (!this.on) {
      if (p === null) return;
      Object.assign(this, { shown: 0, waited: 0, left: FADE, last: t, tip: (this.tip + 1) % TIPS.length });
      this._set(true);
    }
    const dt = Math.min(0.25, Math.max(0, (t - this.last) / 1000)); // onglet caché : ne compte pas
    this.last = t;
    if (p !== null) {
      this.left = FADE;
      this.shown = Math.max(this.shown, this.shown + (p - this.shown) * Math.min(1, dt * 8)); // jamais en arrière
      if ((this.waited += dt) > PATIENCE) this.giveUp(adv);
    } else {
      this.shown = 1;
      if ((this.left -= dt) <= 0) return this._set(false);
    }
    r.withAlpha(this.left / FADE, () => this._paint(r, adv));
  }

  _paint(r, adv) {
    const { width: w, height: h, ctx: c } = r;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#24104f');
    sky.addColorStop(1, '#5a35a6');
    r.rect(0, 0, w, h, sky);
    for (const [x, y, s] of STARS) roundRect(r, x * w, y * h, s, s, s / 2, s > 1.2 ? '#ffe9a8' : '#ffffff');

    const tall = h > w;
    const bw = Math.min(w * 0.86, 230);
    const x = (w - bw) / 2;
    const y = Math.round(h * (tall ? 0.76 : 0.64));
    r.fitText(adv.mapDef.name, w / 2, h * (tall ? 0.27 : 0.12), w - 24, { color: '#fff8e8', size: 21, font: TITLE_FONT, bold: true, align: 'center' });

    const k = this.shown;
    roundRect(r, x, y, bw, 11, 5.5, '#fff8e8');
    roundRect(r, x + 1.5, y + 1.5, bw - 3, 8, 4, '#120726');
    roundRect(r, x + 2.5, y + 2.5, Math.max(6, (bw - 5) * k), 6, 3, '#ffc94a');
    // l'image du personnage est carrée, avec un peu de vide sous ses pieds
    const size = 52;
    drawPic(r, adv.game.pictures?.get(`heros/${adv.state.profile?.sex === 'f' ? 'f' : 'g'}1`), x + 12 + (bw - 24) * k - size / 2, y + 4 - size, size);
    r.text(`${Math.round(k * 100)} %`, w / 2, y + 17, { color: '#fff8e8', size: 11, font: TITLE_FONT, bold: true, align: 'center' });
    r.textBlock(TIPS[this.tip], w / 2, y + 34, bw, { color: '#fff8e8', size: 9, lineHeight: 12, font: FONT, align: 'center', maxLines: 3 });
  }
}

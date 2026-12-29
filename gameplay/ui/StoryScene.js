import { Scene, wrapText, drawPanel, roundRect } from '../../engine/index.js';
import { btn, help } from '../script/buttons.js';

// HISTOIRE EN IMAGES — une suite de pages : une illustration (dessinée par le jeu) et un texte
// qui s'écrit lettre par lettre. Action : accélérer puis page suivante. Menu / Échap : passer l'histoire.
//
//   new StoryScene({ pages: [{ text: 'Il était une fois...', paint(r, box, t) {} }], onDone() {} })
//   paint reçoit la zone de l'image `box` ({x, y, w, h}) et le temps écoulé sur la page `t`.
//   Un texte trop long pour 4 lignes (petit écran) continue sur un second encadré, sur la même image.

export class StoryScene extends Scene {
  constructor({ pages, onDone, speed = 40 } = {}) {
    super();
    this.pages = pages;
    this.onDone = onDone;
    this.speed = speed;
    this.page = 0;
    this.t = 0;
    this.part = 0; // encadré de 4 lignes en cours (texte long)
    this.partStart = 0; // moment où cet encadré a commencé à s'écrire
    this.lines = null; // lignes du texte de la page (calculées au dessin, selon la largeur de l'écran)
    this.done = false;
  }

  get textH() {
    return 52;
  }

  /** « Passer », en haut à droite. */
  get skipButton() {
    return { x: this.game.width - 62, y: 0, w: 62, h: 24 };
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.onDone?.();
  }

  next() {
    if (this.page >= this.pages.length - 1) return this.finish();
    this.page++;
    this.t = 0;
    this.part = 0;
    this.partStart = 0;
    this.lines = null;
    this.game.audio.play('menu_move');
  }

  update(dt) {
    if (this.done) return;
    const i = this.input;
    this.t += dt;
    const len = this.partLength();
    const shown = (this.t - this.partStart) * this.speed;
    if (i.pressed('start') || (this.t > 0.3 && i.takeTap(this.skipButton))) return this.finish();
    const tap = i.tappedIn({ x: 0, y: 0, w: this.game.width, h: this.game.height });
    if (tap) i.consumeTaps();
    if (i.validated() || tap) {
      i.consume('action');
      if (shown < len) this.partStart = this.t - len / this.speed;
      else if (this.lines && (this.part + 1) * 4 < this.lines.length) (this.part++, (this.partStart = this.t), this.game.audio.play('menu_move'));
      else this.next();
    }
  }

  /** Lignes de l'encadré en cours. */
  partLines() {
    return this.lines ? this.lines.slice(this.part * 4, this.part * 4 + 4) : [this.pages[this.page].text];
  }

  partLength() {
    return this.partLines().reduce((n, l) => n + l.length + 1, 0) - 1;
  }

  draw(r) {
    const s = this.game.style;
    const p = this.pages[this.page];
    r.rect(0, 0, r.width, r.height, '#07060f');
    const box = { x: 0, y: 0, w: r.width, h: r.height - this.textH };
    const c = r.ctx;
    c.save();
    c.beginPath();
    c.rect(box.x, box.y, box.w, box.h);
    c.clip();
    p.paint?.(r, box, this.t);
    c.restore();
    // fondu d'entrée de page
    if (this.t < 0.4) r.withAlpha(1 - this.t / 0.4, () => r.rect(0, 0, r.width, box.h, '#07060f'));
    const ty = box.h;
    if (s.panel) drawPanel(r, -8, ty - 2, r.width + 16, this.textH + 10, s);
    else (r.rect(0, ty, r.width, this.textH, s.box), r.rect(0, ty, r.width, 1, s.border));
    this.lines = wrapText(p.text, r.width - 16, (str) => r.measure(str, 8, s.font));
    const shown = Math.floor((this.t - this.partStart) * this.speed);
    let left = shown;
    this.partLines().forEach((l, k) => {
      const part = l.slice(0, Math.max(0, left));
      left -= l.length + 1;
      r.text(part, 8, ty + 5 + k * 11, { color: s.text, size: 8, font: s.font });
    });
    if (shown >= this.partLength() && Math.floor(this.game.time * 2) % 2 === 0) r.text('▼', r.width - 12, r.height - 11, { color: s.accent, size: 7, font: s.font });
    const b = this.skipButton;
    const label = help('Passer ▸▸', `${btn('skip')} : passer`);
    roundRect(r, b.x + 4, 4, b.w - 8, 14, 7, 'rgba(43,23,87,.6)');
    r.fitText(label, b.x + b.w / 2, 11.5, b.w - 14, { color: '#ffffff', size: 7, font: s.font, bold: true, align: 'center', baseline: 'middle' });
    r.text(`${this.page + 1}/${this.pages.length}`, 6, 5, { color: 'rgba(255,255,255,.8)', size: 7, font: s.font, shadow: 'rgba(0,0,0,.4)' });
  }
}

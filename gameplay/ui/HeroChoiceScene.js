import { Scene, isTall, roundRect, roundStroke, drawButton, drawNight, drawPic } from '../../engine/index.js';
import { help, btn } from '../script/buttons.js';

const ANGLES = 8;
const CHOICES = [['f', 'une fille'], ['g', 'un garçon']];

// CHOIX DU PERSONNAGE : fille ou garçon. Images : heros/f0…f7 et heros/g0…g7 (un tour complet).
// Au doigt ou à la souris : toucher une case la choisit, glisser dessus fait tourner le personnage.
// Clavier, manette : Gauche/Droite pour choisir, Haut/Bas pour tourner, Action pour valider.
export class HeroChoiceScene extends Scene {
  /** @param {{ sex?: 'f'|'g'|null, onOk: (sex: 'f'|'g') => void, onCancel?: () => void }} o */
  constructor({ sex = null, onOk, onCancel = null }) {
    super();
    this.closable = 'screen';
    this.sex = sex;
    this.onOk = onOk;
    this.onCancel = onCancel;
    this.turn = { f: 0, g: 0 };
    this.cards = [];
    this.ok = null;
  }

  enter() {
    this.game.pictures?.preload('heros/');
    const c = this.game.canvas;
    if (!c?.addEventListener) return;
    const at = (e) => {
      const b = c.getBoundingClientRect();
      return { x: ((e.clientX - b.left) * this.game.width) / b.width, y: ((e.clientY - b.top) * this.game.height) / b.height };
    };
    const down = (e) => {
      const p = at(e);
      const card = this.cards.find((k) => inside(p, k));
      this.drag = card ? { sex: card.sex, x: p.x, from: this.turn[card.sex] } : null;
    };
    const move = (e) => this.drag && this.spin(this.drag.sex, this.drag.from + Math.round((at(e).x - this.drag.x) / 12));
    const up = () => (this.drag = null);
    this.listeners = [[c, 'pointerdown', down], [globalThis, 'pointermove', move], [globalThis, 'pointerup', up], [globalThis, 'pointercancel', up]];
    for (const [el, type, fn] of this.listeners) el.addEventListener(type, fn);
  }

  exit() {
    for (const [el, type, fn] of this.listeners ?? []) el.removeEventListener(type, fn);
    this.listeners = null;
  }

  spin(sex, angle) {
    this.turn[sex] = ((angle % ANGLES) + ANGLES) % ANGLES;
  }

  _pick(sex) {
    if (this.sex !== sex) this.game.audio.play('menu_move');
    this.sex = sex;
  }

  update() {
    const i = this.input;
    const card = this.cards.find((k) => i.tappedIn(k));
    if (card) return void (i.consumeTaps(), this._pick(card.sex));
    if (i.pressed('left')) this._pick('f');
    if (i.pressed('right')) this._pick('g');
    if (this.sex && i.pressed('up')) this.spin(this.sex, this.turn[this.sex] + 1);
    if (this.sex && i.pressed('down')) this.spin(this.sex, this.turn[this.sex] - 1);
    if (this.sex && ((this.ok && i.takeTap(this.ok)) || i.pressed('action'))) {
      i.consume('action');
      this.game.audio.play('menu_ok');
      this.close();
      return this.onOk(this.sex);
    }
    if (i.cancelled()) {
      i.consume('start');
      this.close();
      this.onCancel?.();
    }
  }

  draw(r) {
    const s = this.game.style;
    const title = s.titleFont ?? s.font;
    const tall = isTall(r);
    drawNight(r);
    const w = Math.min(r.width - 14, tall ? 184 : 250);
    const x = (r.width - w) / 2;
    const top = tall ? 46 : 24;
    const foot = tall ? 48 : 34;
    r.text('Tu es…', r.width / 2, tall ? 18 : 5, { color: '#ffffff', size: tall ? 17 : 13, font: title, bold: true, align: 'center' });
    const gap = 6;
    const cw = (w - gap) / 2;
    const ch = Math.min(r.height - top - foot, tall ? 215 : 150);
    const y = top + (r.height - top - foot - ch) / 2;
    this.cards = CHOICES.map(([sex, label], k) => ({ sex, label, x: x + k * (cw + gap), y, w: cw, h: ch }));
    for (const c of this.cards) {
      const on = c.sex === this.sex;
      if (on) roundRect(r, c.x - 2.5, c.y - 2.5, c.w + 5, c.h + 5, 12, '#ffc53a');
      roundRect(r, c.x, c.y, c.w, c.h, 10, '#d9b777');
      roundRect(r, c.x, c.y, c.w, c.h - 2.5, 10, on ? '#fff7e4' : '#efe4cc');
      const size = Math.min(c.w * 1.6, c.h - 22);
      const box = { x: c.x + (c.w - size) / 2, y: c.y + c.h - 22 - size * 0.96 };
      r.ctx.save();
      r.ctx.beginPath();
      r.ctx.rect(c.x, c.y, c.w, c.h);
      r.ctx.clip();
      drawPic(r, this.game.pictures?.get(`heros/${c.sex}${this.turn[c.sex]}`), box.x, box.y, size);
      r.ctx.restore();
      r.fitText(c.label, c.x + c.w / 2, c.y + c.h - 19, c.w - 8, { color: '#35206b', size: 11, font: title, bold: true, align: 'center' });
      if (!on) roundStroke(r, c.x, c.y, c.w, c.h - 2.5, 10, 'rgba(53,32,107,.12)', 1);
    }
    const hy = r.height - foot + (tall ? 5 : 3);
    r.fitText(help('Glisse le doigt pour faire tourner', `◀ ▶ : choisir · ▲ ▼ : tourner · ${btn('action')} : valider`), r.width / 2, hy, w, { color: '#e4daf9', size: 7, font: s.font, align: 'center' });
    this.ok = { x: r.width / 2 - 60, y: hy + 11, w: 120, h: tall ? 24 : 18 };
    drawButton(r, this.ok, this.sex ? 'C’est moi !' : 'Touche un personnage', { kind: this.sex ? 'go' : 'off', size: this.sex ? 12 : 8, font: title });
  }
}

const inside = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

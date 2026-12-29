import { Scene } from '../scene/Scene.js';
import { wrapText, isTall } from './text.js';
import { drawPanel } from './panel.js';
import { roundRect, drawButton } from './shapes.js';
import { drawPic } from './Pictures.js';

// Boîte de dialogue : texte qui s'affiche lettre par lettre, plusieurs pages,
// et éventuellement un choix à la fin (Oui / Non...).
// Action (ou toucher l'écran) : accélérer / page suivante. Un choix se valide avec Action ou en le touchant. Le style vient de game.style (donc du thème).
//
//   game.scenes.push(new DialogScene(['Bonjour !', 'Deuxième page.'], { speaker: 'Vieil homme' }))
//   { portrait: 'elder' } : le grand portrait de celui qui parle, à gauche au-dessus de la fenêtre
//   game.scenes.push(new DialogScene('M\'aideras-tu ?', { choices: [
//     { label: 'Oui', onSelect: () => ... }, { label: 'Non', onSelect: () => ... } ] }))

export class DialogScene extends Scene {
  constructor(pages, { speaker = null, portrait = null, speed = 45, lines = 3, onClose = null, sound = 'blip', choices = null } = {}) {
    super();
    this.transparent = true;
    this.pages = Array.isArray(pages) ? pages : [pages];
    this.speaker = speaker;
    this.portrait = portrait; // image de celui qui parle (game.pictures, 'portraits/...')
    this.speed = speed; // caractères par seconde
    this.maxLines = lines;
    this.onClose = onClose;
    this.sound = sound;
    this.choices = choices && choices.length ? choices : null;
    this.choice = 0;
    this.hits = []; // zones des choix, mises à jour par draw
  }

  enter() {
    const r = this.game.renderer;
    const s = this.game.style;
    const pad = 8;
    this.box = { x: 8, w: r.width - 16, h: this.maxLines * (s.fontSize + 4) + pad * 2 + (this.speaker ? 4 : 0) };
    this.box.y = r.height - this.box.h - (isTall(r) ? 14 : 6);
    const measure = (str) => r.measure(str, s.fontSize, s.font);
    // Chaque page est découpée en "écrans" de maxLines lignes.
    this.screens = [];
    for (const p of this.pages) {
      const lines = wrapText(p, this.box.w - pad * 2, measure);
      for (let i = 0; i < lines.length; i += this.maxLines) this.screens.push(lines.slice(i, i + this.maxLines));
    }
    this.index = 0;
    this._startScreen();
  }

  _startScreen() {
    this.shown = 0;
    this.total = this.screens[this.index].join('\n').length;
    this._lastBlip = 0;
  }

  get _isLast() {
    return this.index === this.screens.length - 1;
  }

  get _choosing() {
    return this.choices && this._isLast && this.shown >= this.total;
  }

  update(dt) {
    const input = this.input;
    const hit = this._choosing ? this.hits.findIndex((b) => input.tappedIn(b)) : -1;
    const tap = input.takeTap(); // n'importe où sur l'écran
    if (this.shown < this.total) {
      this.shown = Math.min(this.total, this.shown + this.speed * dt);
      const whole = Math.floor(this.shown);
      if (whole - this._lastBlip >= 3) {
        this._lastBlip = whole;
        this.game.audio.play(this.sound);
      }
      if (tap || input.validated()) this.shown = this.total;
    } else if (this._choosing) {
      const n = this.choices.length;
      if (input.pressed('up')) (this.choice = (this.choice - 1 + n) % n), this.game.audio.play('menu_move');
      if (input.pressed('down')) (this.choice = (this.choice + 1) % n), this.game.audio.play('menu_move');
      if (hit >= 0) this.choice = hit;
      if (hit >= 0 || input.validated()) {
        input.consume('action');
        this.game.audio.play('menu_ok');
        this.close();
        this.choices[this.choice].onSelect?.();
        return;
      }
    } else if (tap || input.validated() || input.pressed('secondary')) {
      if (!this._isLast) {
        this.index++;
        this._startScreen();
      } else {
        input.consume('action');
        this.close();
        this.onClose?.();
        return;
      }
    }
    input.consume('action');
  }

  draw(r) {
    const s = this.game.style;
    const { x, y, w, h } = this.box;
    const tall = isTall(r);
    const title = s.titleFont ?? s.font;
    const pic = this.portrait ? this.game.pictures?.get(`portraits/${this.portrait}`) : null;
    const ps = pic ? (tall ? 74 : 56) : 0;
    if (pic) drawPic(r, pic, x + 2, y - ps + 3, ps);
    drawPanel(r, x, y, w, h, s);
    let ty = y + 8;
    const tabX = x + 6 + (pic ? ps - 4 : 0);
    const tabH = this.speaker ? s.fontSize + 9 : 0;
    if (this.speaker) {
      // Étiquette avec le nom de celui qui parle, à cheval sur le bord de la fenêtre.
      const size = s.fontSize + 1;
      // trop long (« Mlle Plume, la bibliothécaire ») : le nom seul
      const room = x + w - 6 - tabX;
      const wide = (t) => Math.ceil(r.measure(t, size, title, true)) + 14;
      const name = wide(this.speaker) > room ? this.speaker.split(',')[0] : this.speaker;
      const nw = Math.min(room, wide(name));
      const top = y - tabH + 4;
      roundRect(r, tabX, top + 1.5, nw, tabH, 6, 'rgba(30,12,70,.4)');
      roundRect(r, tabX, top, nw, tabH, 6, s.tag ?? s.accent);
      r.fitText(name, tabX + 7, top + tabH / 2 + 0.5, nw - 12, { color: s.tagText ?? '#ffffff', size, font: title, bold: true, baseline: 'middle' });
      ty += 2;
    }
    let left = Math.floor(this.shown);
    for (const line of this.screens[this.index]) {
      if (left <= 0) break;
      r.text(line.slice(0, left), x + 8, ty, { color: s.text, size: s.fontSize, font: s.font });
      left -= line.length + 1;
      ty += s.fontSize + 4;
    }
    if (this._choosing) {
      const bh = tall ? 21 : 16;
      const gap = 3;
      const widest = Math.max(...this.choices.map((c) => r.measure(c.label, s.fontSize + 1, s.font, true))) + 26;
      const cw = Math.min(w - 4, Math.max(widest, 60));
      // À droite, au-dessus de l'étiquette du nom, sans sortir de l'écran.
      const cx = x + w - cw - 2;
      const free = y - 6 - tabH;
      const rows = this.choices.length;
      const step = Math.min(bh + gap, free / rows);
      const cy = Math.max(2, y - 4 - tabH - rows * step);
      this.hits = this.choices.map((c, i) => ({ x: cx, y: cy + i * step, w: cw, h: step }));
      this.choices.forEach((c, i) => {
        const b = { x: cx, y: cy + i * step, w: cw, h: step - gap };
        drawButton(r, b, c.label, { kind: i === this.choice ? 'main' : 'plain', focus: i === this.choice, size: s.fontSize + 1, font: s.font });
      });
    } else if (this.shown >= this.total && Math.floor(this.game.time * 3) % 2 === 0) {
      r.text(this._isLast ? '■' : '▼', x + w - 12, y + h - 13, { color: s.accent, size: s.fontSize, font: s.font });
    }
  }
}

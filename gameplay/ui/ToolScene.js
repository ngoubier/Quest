import { Scene, drawPanel } from '../../engine/index.js';
import { onTouch } from '../script/buttons.js';

// CHOISIR SON OUTIL — garder le bouton Objet appuyé (X, touche E) montre tous les outils ; le monde attend.
// Au doigt : glisser jusqu'à l'outil et relâcher, ou relâcher tout de suite puis toucher l'outil.
// Clavier, manette : Gauche/Droite puis relâcher, ou Action. B, ou toucher à côté : fermer sans changer.

export class ToolScene extends Scene {
  constructor(adv) {
    super();
    this.transparent = true;
    this.adv = adv;
    this.tools = adv.tools();
    this.sel = Math.max(0, this.tools.indexOf(adv.equipped));
    this.held = true; // le bouton Objet n'a pas encore été relâché
    this.moved = false; // un outil a été montré depuis l'ouverture
    this.start = null; // où était le doigt à l'ouverture
    this.cells = [];
  }

  enter() {
    const f = this.input.finger;
    this.start = f && { ...f };
  }

  /** Sous le doigt qui glisse depuis le bouton : numéro de l'outil, ou -1. */
  _under() {
    const f = this.input.finger;
    if (!f || !this.start || Math.hypot(f.x - this.start.x, f.y - this.start.y) < 12) return -1;
    const b = this.game.canvas.getBoundingClientRect();
    const x = ((f.x - b.left) * this.game.width) / b.width;
    const y = ((f.y - b.top) * this.game.height) / b.height;
    // Une marge au-dessus et en dessous : le doigt cache ce qu'il touche.
    return this.cells.findIndex((c) => x >= c.x && x < c.x + c.w && y >= c.y - 24 && y < c.y + c.h + 10);
  }

  _choose() {
    const id = this.tools[this.sel];
    this.close();
    if (id !== this.adv.equipped) this.adv.equip(id);
  }

  update() {
    const i = this.input;
    const n = this.tools.length;
    const d = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    if (d) {
      this.sel = (this.sel + d + n) % n;
      this.moved = true;
      this.game.audio.play('menu_move');
    }
    if (i.cancelled()) {
      i.consume('start');
      i.consume('secondary');
      return this.close();
    }
    const hit = this.cells.findIndex((c) => i.tappedIn(c));
    const outside = hit < 0 && i.taps.length > 0;
    i.consumeTaps();
    if (hit >= 0) return (this.sel = hit), this._choose();
    if (outside) return this.close();
    if (i.validated()) {
      i.consume('action');
      return this._choose();
    }
    if (this.held) {
      const k = this._under();
      if (k >= 0 && k !== this.sel) this.game.audio.play('menu_move');
      if (k >= 0) (this.sel = k), (this.finger = true);
      else if (this.finger) this.finger = false;
      if (i.down('item')) return;
      this.held = false;
      if (this.finger || this.moved) this._choose();
    } else if (i.pressed('item')) {
      i.consume('item');
      this._choose();
    }
  }

  draw(r) {
    const s = this.game.style;
    const adv = this.adv;
    const { objects } = this.game.themes.current.sprites;
    r.withAlpha(0.35, () => r.rect(0, 0, r.width, r.height, '#000'));
    const n = this.tools.length;
    const cw = Math.min(30, Math.floor((r.width - 12) / n));
    const w = Math.max(n * cw + 8, 116);
    const h = 53;
    const x = Math.round((r.width - w) / 2);
    const y = r.height - h - 3;
    drawPanel(r, x, y, w, h, s);
    const name = adv.itemName(this.tools[this.sel]);
    r.fitText(name.charAt(0).toUpperCase() + name.slice(1), r.width / 2, y + 6, w - 12, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });
    const x0 = Math.round((r.width - n * cw) / 2);
    this.cells = this.tools.map((_, k) => ({ x: x0 + k * cw, y: y + 17, w: cw, h: 22 }));
    this.tools.forEach((id, k) => {
      const c = this.cells[k];
      const on = k === this.sel;
      if (on) r.withAlpha(0.25, () => r.rect(c.x + 1, c.y, c.w - 2, c.h, s.accent));
      if (on) r.strokeRect(c.x + 1, c.y, c.w - 2, c.h, s.accent, 1.5);
      objects.draw(r, adv.itemIcon(id), c.x + Math.round((c.w - 16) / 2), c.y + 3);
      if (adv.itemDef(id).showCount) r.text(String(adv.state.count(id)), c.x + c.w - 3, c.y + c.h - 8, { color: s.text, size: 6, font: s.font, align: 'right', shadow: '#000' });
    });
    const help = this.held ? (onTouch() ? 'Glisse jusqu’à l’outil, puis lâche' : '◀ ▶ puis lâche la touche') : onTouch() ? 'Touche un outil' : '◀ ▶ puis Espace';
    r.fitText(help, r.width / 2, y + h - 12, w - 12, { color: s.dim, size: 6, font: s.font, align: 'center' });
  }
}

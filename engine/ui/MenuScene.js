import { Scene } from '../scene/Scene.js';
import { wrapText, isTall } from './text.js';
import { drawPanel } from './panel.js';
import { roundRect } from './shapes.js';

// Menu vertical générique (pause, choix, réglages...).
// items : [{ label: string | () => string, onSelect: (menu) => void, enabled?: () => boolean }]
// Haut/Bas pour naviguer, Action pour valider, Secondaire ou Start pour fermer.
// Au doigt ou à la souris : toucher une ligne la choisit, toucher ▲ ou ▼ fait défiler.

export class MenuScene extends Scene {
  constructor({ title = '', items = [], onCancel = null, width = 160, dimBackground = true } = {}) {
    super();
    this.transparent = true;
    this.title = title;
    this.items = items;
    this.onCancel = onCancel;
    this.width = width;
    this.dimBackground = dimBackground;
    this.index = 0;
    this.age = 0; // secondes depuis l'ouverture
    this.hits = []; // zones à toucher, mises à jour par draw : [{ index, move?, x, y, w, h }]
  }

  _label(it) {
    return typeof it.label === 'function' ? it.label() : it.label;
  }

  _enabled(it) {
    return it.enabled ? it.enabled() : true;
  }

  /** Ligne validée (`hit` : la zone touchée, null au clavier). */
  _activate(it) {
    if (!this._enabled(it)) return this.game.audio.play('menu_no');
    this.game.audio.play('menu_ok');
    it.onSelect?.(this);
  }

  /** Ligne ou flèche touchée pendant ce pas (null sinon). */
  _tapped() {
    const hit = this.hits.find((b) => this.input.tappedIn(b)) ?? null;
    if (hit) this.input.consumeTaps();
    return hit;
  }

  update(dt = 0) {
    const input = this.input;
    // Un menu qui vient de s'ouvrir ignore le doigt un court instant (double toucher involontaire).
    if ((this.age += dt) < 0.25) input.consumeTaps();
    const hit = this._tapped();
    if (hit) this.index = hit.index;
    if (hit?.move) return void this.game.audio.play('menu_move');
    const n = this.items.length;
    if (input.pressed('up')) {
      this.index = (this.index - 1 + n) % n;
      this.game.audio.play('menu_move');
    }
    if (input.pressed('down')) {
      this.index = (this.index + 1) % n;
      this.game.audio.play('menu_move');
    }
    if (hit || input.validated()) {
      const it = this.items[this.index];
      input.consume('action');
      this._activate(it, hit);
    } else if (input.cancelled()) {
      input.consume('start');
      this.close();
      this.onCancel?.();
    }
  }

  draw(r) {
    const s = this.game.style;
    if (this.dimBackground) r.withAlpha(0.45, () => r.rect(0, 0, r.width, r.height, '#000'));
    const lineH = s.fontSize + (isTall(r) ? 11 : 6); // lignes plus hautes au doigt
    const boxW = Math.min(this.width, r.width - 8);
    const titleLines = this.title ? wrapText(this.title, boxW - 16, (t) => r.measure(t, s.fontSize, s.font, true)) : [];
    const titleH = this.title ? titleLines.length * (s.fontSize + 3) + lineH - s.fontSize + 3 : 0;
    // Trop de lignes pour la hauteur de l'écran : la liste défile autour de la ligne choisie.
    const n = this.items.length;
    const rows = Math.max(1, Math.min(n, Math.floor((r.height - 4 - titleH - 14) / lineH)));
    const first = Math.max(0, Math.min(this.index - Math.floor(rows / 2), n - rows));
    const h = rows * lineH + titleH + 14;
    const width = Math.min(this.width, r.width - 8);
    const x = Math.round((r.width - width) / 2);
    const y = Math.round((r.height - h) / 2);
    drawPanel(r, x, y, width, h, s);
    let ty = y + 8;
    if (this.title) {
      titleLines.forEach((l, i) => r.fitText(l, x + width / 2, ty + i * (s.fontSize + 3), width - 16, { color: s.accent, size: s.fontSize + 1, font: s.titleFont ?? s.font, bold: true, align: 'center' }));
      ty += (titleLines.length - 1) * (s.fontSize + 3);
      ty += lineH + 6;
    }
    const arrow = { color: s.accent, size: Math.max(6, s.fontSize - 2), font: s.font, align: 'right' };
    // Les flèches passent avant les lignes : elles sont posées dessus, à droite.
    const zone = { x: x + width - 26, w: 26, h: lineH };
    const top = ty - Math.round((lineH - s.fontSize) / 2);
    this.hits = [];
    if (first > 0) {
      this.hits.push({ ...zone, y: top, index: Math.max(0, this.index - rows), move: true });
    }
    if (first + rows < n) {
      this.hits.push({ ...zone, y: top + (rows - 1) * lineH, index: Math.min(n - 1, this.index + rows), move: true });
    }
    for (let k = 0; k < rows; k++) this.hits.push({ index: first + k, x, y: top + k * lineH, w: width, h: lineH });
    this.items.slice(first, first + rows).forEach((it, k) => {
      const sel = first + k === this.index;
      // la ligne choisie est une barre pleine, les autres un filet
      const bar = { x: x + 7, y: ty - Math.round((lineH - s.fontSize) / 2) + 1, w: width - 14, h: lineH - 2 };
      if (sel) roundRect(r, bar.x, bar.y, bar.w, bar.h, 5, s.accent);
      else if (isTall(r)) roundRect(r, bar.x, bar.y, bar.w, bar.h, 5, s.row ?? 'rgba(128,128,128,.14)');
      const color = !this._enabled(it) ? s.dim : sel ? s.box : s.text;
      r.fitText(this._label(it), x + 15, ty, width - 36, { color, size: s.fontSize, font: s.font, bold: sel });
      ty += lineH;
    });
    const y0 = ty - rows * lineH;
    const on = (k) => (first + k === this.index ? s.box : arrow.color); // sur la barre pleine : en clair
    if (first > 0) r.text('▲', x + width - 12, y0, { ...arrow, color: on(0) });
    if (first + rows < n) r.text('▼', x + width - 12, y0 + (rows - 1) * lineH, { ...arrow, color: on(rows - 1) });
  }
}

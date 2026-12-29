import { Scene, drawPanel, isTall, roundRect, wrapText } from '../../engine/index.js';

// MES TRÉSORS — les trésors cachés de tout le royaume, un monde par ligne (deux colonnes sur un écran large).
// Un trésor pas encore trouvé montre un point d'interrogation ; le choisir donne un indice.
// Croix : choisir · Annuler : fermer. Au doigt : toucher une case, toucher à côté ferme.

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export class TreasureScene extends Scene {
  /** @param {string} [world] monde montré d'abord */
  constructor(adv, world = null) {
    super();
    this.closable = true;
    this.transparent = true;
    this.adv = adv;
    this.list = adv.cfg.hidden.list;
    this.worlds = [...new Set(this.list.map((t) => t.world))];
    this.sel = Math.max(0, this.list.findIndex((t) => t.world === world));
    this.hits = [];
  }

  found(t) {
    return this.adv.state.count(t.item) > 0;
  }

  /** Un monde pas encore ouvert garde ses indices. */
  open(world) {
    return this.adv.cfg.hidden.isOpen?.(world, this.adv.state) ?? true;
  }

  update() {
    const i = this.input;
    const k = this.hits.findIndex((b) => i.tappedIn(b));
    const out = i.taps.length > 0 && this.panel && !i.tappedIn(this.panel);
    i.consumeTaps();
    if (out || i.validated() || i.cancelled()) {
      for (const a of ['action', 'start', 'secondary']) i.consume(a);
      return this.close();
    }
    const step = this.cols === 2 ? [6, 1] : [3, 1]; // cases par rangée
    const dx = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    const dy = (i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0);
    const next = k >= 0 ? k : this.sel + dx + dy * step[0];
    if (next === this.sel || next < 0 || next >= this.list.length) return;
    this.sel = next;
    this.game.audio.play('menu_move');
  }

  draw(r) {
    const s = this.game.style;
    const { objects } = this.game.themes.current.sprites;
    const tall = isTall(r);
    this.cols = tall ? 1 : 2;
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#000'));
    const w = Math.min(r.width - 10, tall ? 230 : 330);
    const h = Math.min(r.height - 8, tall ? 372 : 226);
    const x = (r.width - w) / 2;
    const y = (r.height - h) / 2;
    this.panel = { x, y, w, h };
    drawPanel(r, x, y, w, h, s);
    const all = this.list.filter((t) => this.found(t)).length;
    const top = tall ? 26 : 18;
    r.fitText(`Mes trésors · ${all} sur ${this.list.length}`, r.width / 2, y + (tall ? 9 : 5), w - 40, { color: s.accent, size: tall ? 11 : 9, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    const foot = tall ? 42 : 28;
    const rows = Math.ceil(this.worlds.length / this.cols);
    const rh = (h - top - foot - 4) / rows;
    const cw = (w - 16 - (this.cols - 1) * 8) / this.cols;
    const cell = Math.min(rh - 3, tall ? 34 : 28);
    this.hits = [];
    this.worlds.forEach((world, k) => {
      const rx = x + 8 + (k % this.cols) * (cw + 8);
      const ry = y + top + Math.floor(k / this.cols) * rh;
      const mine = this.list.filter((t) => t.world === world);
      const done = mine.every((t) => this.found(t));
      roundRect(r, rx, ry, cw, rh - 2, 6, done ? '#ffe9a6' : 'rgba(100,50,196,.08)');
      const tw = cw - 3 * (cell + 3) - 8;
      const name = wrapText(this.adv.cfg.hidden.placeName(world), tw, (t) => r.measure(t, 8, s.font, true)).slice(0, 2);
      const n = mine.filter((t) => this.found(t)).length;
      const ty = ry + (rh - 2 - name.length * 9 - 8) / 2;
      name.forEach((l, i) => r.fitText(l, rx + 6, ty + i * 9, tw, { color: s.text, size: 8, font: s.font, bold: true }));
      r.fitText(done ? 'Complet ! +1 cœur' : `${n} sur 3`, rx + 6, ty + name.length * 9, tw, { color: done ? '#8a5200' : s.dim, size: 7, font: s.font, bold: done });
      mine.forEach((t, j) => {
        const b = { x: rx + cw - (3 - j) * (cell + 3), y: ry + (rh - 2 - cell) / 2, w: cell, h: cell };
        const at = this.list.indexOf(t);
        this.hits[at] = b;
        const got = this.found(t);
        if (at === this.sel) roundRect(r, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, 7, s.accent);
        roundRect(r, b.x, b.y, b.w, b.h, 6, got ? '#ffffff' : '#e6dcc6');
        const q = Math.floor((cell - 4) / 16) >= 1 ? cell - 6 : cell - 2;
        if (got) objects.draw(r, t.item, b.x + (cell - q) / 2, b.y + (cell - q) / 2, { scale: q / 16 });
        else r.text('?', b.x + b.w / 2, b.y + b.h / 2, { color: '#8d7c62', size: 13, font: s.font, bold: true, align: 'center', baseline: 'middle' });
      });
    });
    const t = this.list[this.sel];
    const got = this.found(t);
    const fy = y + h - foot;
    const clue = this.open(t.world) ? t.clue : 'Ouvre d’abord ce monde.';
    r.fitText(got ? cap(this.adv.itemName(t.item)) : 'Pas encore trouvé', x + 10, fy, w - 20, { color: s.accent, size: 9, font: s.font, bold: true });
    r.textBlock(got ? 'Tu l’as trouvé, bravo !' : clue, x + 10, fy + 11, w - 20, { color: s.text, size: 8, lineHeight: 9.5, maxLines: tall ? 3 : 2, font: s.font });
  }
}

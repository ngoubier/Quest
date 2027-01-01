import { Scene, drawPanel, wrapText, isTall } from '../../engine/index.js';
import { albumPages } from '../quiz/album.js';
import { drawPicture } from '../quiz/pictures.js';

// L'album « Le savais-tu ? » : une page par matière, une vignette par fiche. Une fiche s'ouvre en grand.
// Flèches : choisir (en haut : la matière) · A : ouvrir · B : fermer. Au doigt : tout se touche.

const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";
const PAPER = '#fbf3dc';
const INK = '#3a2614';

export class AlbumScene extends Scene {
  constructor(adv) {
    super();
    this.closable = true;
    this.transparent = true;
    this.adv = adv;
    this.pages = albumPages(adv.state, adv.cfg.questionBank);
    this.tab = Math.max(0, this.pages.findIndex((p) => p.won.length));
    this.sel = 0;
    this.onTabs = false;
    this.card = null; // fiche ouverte
    this.hits = { tabs: [], cards: [], prev: null, next: null };
    this.cols = 2;
    this.per = 6;
  }

  get page() {
    return this.pages[this.tab];
  }

  _setTab(i) {
    this.tab = (i + this.pages.length) % this.pages.length;
    this.sel = 0;
    this.game.audio.play('menu_move');
  }

  _move(d) {
    const n = this.page.total;
    const next = this.sel + d;
    if (next < 0) return d === -this.cols ? void (this.onTabs = true) : undefined;
    if (next >= n) return;
    this.sel = next;
    this.game.audio.play('menu_move');
  }

  _open(i) {
    this.sel = i;
    const q = this.page.won[i];
    this.game.audio.play(q ? 'chest' : 'menu_no');
    if (q) this.card = q;
  }

  update() {
    const i = this.input;
    if (this.card) {
      const tap = i.takeTap();
      if (tap || i.validated() || i.cancelled()) (i.consume('action'), i.consume('start'), (this.card = null));
      return;
    }
    const tapped = i.taps.length > 0;
    const h = this.hits;
    const t = h.tabs.findIndex((b) => i.tappedIn(b));
    const c = h.cards.find((b) => i.tappedIn(b));
    const p = h.prev && i.tappedIn(h.prev);
    const n = h.next && i.tappedIn(h.next);
    const out = tapped && this.panel && !i.tappedIn(this.panel);
    i.consumeTaps();
    if (t >= 0) return this._setTab(t);
    if (c) return this._open(c.index);
    if (p || n) return void (this.sel = Math.max(0, Math.min(this.page.total - 1, (Math.floor(this.sel / this.per) + (n ? 1 : -1)) * this.per)), this.game.audio.play('menu_move'));
    if (out) return this.close();
    if (this.onTabs) {
      if (i.pressed('left')) this._setTab(this.tab - 1);
      if (i.pressed('right')) this._setTab(this.tab + 1);
      if (i.pressed('down') || i.validated()) (this.onTabs = false), i.consume('action');
    } else {
      if (i.pressed('left')) this._move(-1);
      if (i.pressed('right')) this._move(1);
      if (i.pressed('up')) this._move(-this.cols);
      if (i.pressed('down')) this._move(this.cols);
      if (i.pressed('action')) (i.consume('action'), this._open(this.sel));
    }
    if (i.cancelled()) (i.consume('start'), this.close());
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#000'));
    const x = 6;
    const y = 6;
    const w = r.width - 12;
    const h = r.height - 12;
    this.panel = { x, y, w, h };
    drawPanel(r, x, y, w, h, s);
    if (this.card) return this._drawCard(r, s, { x, y, w, h, tall });
    const all = this.pages.reduce((n, p) => n + p.won.length, 0);
    r.fitText(`LE SAVAIS-TU ? · ${all} fiche${all > 1 ? 's' : ''}`, r.width / 2, y + 7, w - 16, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });

    // Matières
    const tw = (w - 16) / this.pages.length;
    const th = tall ? 30 : 17;
    this.hits.tabs = this.pages.map((p, k) => {
      const b = { x: x + 8 + k * tw, y: y + 20, w: tw - 2, h: th };
      const on = k === this.tab;
      r.rect(b.x, b.y, b.w, b.h, on ? p.color : s.border);
      if (!on) r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, s.box);
      if (on && this.onTabs) r.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, s.text, 1);
      const col = on ? INK : s.text;
      if (tall) (r.fitText(p.icon, b.x + b.w / 2, b.y + 4, b.w, { size: 11, font: EMOJI, align: 'center' }), r.fitText(p.label, b.x + b.w / 2, b.y + 20, b.w - 4, { color: col, size: 6, font: s.font, bold: on, align: 'center' }));
      else r.fitText(`${p.icon} ${p.label}`, b.x + b.w / 2, b.y + 5, b.w - 4, { color: col, size: 7, font: s.font, bold: on, align: 'center' });
      return b;
    });

    // Vignettes
    const page = this.page;
    const top = y + 20 + th + 5;
    const foot = 15;
    this.cols = tall ? 2 : 3;
    const ch = tall ? 46 : 33;
    const rows = Math.max(1, Math.floor((y + h - foot - top) / (ch + 3)));
    this.per = this.cols * rows;
    const cw = (w - 16 - (this.cols - 1) * 3) / this.cols;
    const first = Math.floor(this.sel / this.per) * this.per;
    this.hits.cards = [];
    for (let k = first; k < Math.min(page.total, first + this.per); k++) {
      const b = { index: k, x: x + 8 + ((k - first) % this.cols) * (cw + 3), y: top + Math.floor((k - first) / this.cols) * (ch + 3), w: cw, h: ch };
      this.hits.cards.push(b);
      const q = page.won[k];
      r.rect(b.x, b.y, b.w, b.h, q ? '#ffffff' : 'rgba(100,50,196,.09)');
      if (q) {
        r.rect(b.x, b.y, b.w, 2, page.color);
        this._lines(r, q.prompt, b.w - 8, 6, tall ? 3 : 2).forEach((l, i) => r.fitText(l, b.x + b.w / 2, b.y + 5 + i * 7.5, b.w - 6, { color: INK, size: 6, font: s.font, align: 'center' }));
        r.fitText(q.answer, b.x + b.w / 2, b.y + b.h - 11, b.w - 6, { color: '#9a3a1a', size: 8, font: s.font, bold: true, align: 'center' });
      } else r.text('?', b.x + b.w / 2, b.y + b.h / 2 - 6, { color: s.dim, size: 12, font: s.font, bold: true, align: 'center' });
      if (k === this.sel && !this.onTabs) r.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, s.accent, 2);
    }

    // Bas de page
    const by = y + h - 14;
    const pagesN = Math.max(1, Math.ceil(page.total / this.per));
    const cur = Math.floor(first / this.per) + 1;
    r.fitText(page.won.length ? `${page.won.length} sur ${page.total}` : 'Réponds juste pour gagner tes premières fiches !', r.width / 2, by + 1, w - 90, { color: s.text, size: 7, font: s.font, align: 'center' });
    this.hits.prev = cur > 1 ? { x: x + 4, y: by - 6, w: 40, h: 20 } : null;
    this.hits.next = cur < pagesN ? { x: x + w - 44, y: by - 6, w: 40, h: 20 } : null;
    if (this.hits.prev) r.text('◀', x + 12, by, { color: s.accent, size: 9, font: s.font });
    if (this.hits.next) r.text('▶', x + w - 12, by, { color: s.accent, size: 9, font: s.font, align: 'right' });
  }

  _lines(r, text, width, size, max = 99) {
    const s = this.game.style;
    const all = wrapText(text, width, (t) => r.measure(t, size, s.font));
    if (all.length <= max) return all;
    return [...all.slice(0, max - 1), `${all[max - 1].replace(/[\s,.]+$/, '')}…`];
  }

  /** Une fiche en grand. */
  _drawCard(r, s, { x, y, w, h, tall }) {
    const q = this.card;
    const page = this.page;
    const m = { x: x + 8, y: y + 8, w: w - 16, h: h - 24 };
    r.rect(m.x, m.y, m.w, m.h, PAPER);
    r.rect(m.x, m.y, m.w, 16, page.color);
    r.fitText(`${page.icon} ${page.label}`, m.x + 6, m.y + 4, m.w - 12, { color: INK, size: 8, font: s.font, bold: true });
    const big = q.image && typeof q.image === 'object';
    const side = big && !tall;
    const cx = side ? m.x + m.w * 0.745 : m.x + m.w / 2;
    const cw = side ? m.w * 0.46 : m.w - 16;
    let ty = m.y + 24;
    if (big) {
      // dessins faits pour un fond sombre (traits clairs) : un cadre sombre dessous
      const pw = side ? m.w * 0.44 : m.w - 16;
      const ph = side ? m.h - 28 : 124;
      r.rect(m.x + 6, ty - 2, pw + 4, ph + 4, '#2a1b12');
      const px = m.x + 8 + pw / 2;
      const img = q.image.ask != null && !q.image.line ? { ...q.image, ask: -1 } : q.image; // la case cachée est dévoilée
      const used = drawPicture(r, img, px, r.height + 999, { w: pw - 4, h: ph - 4, solved: true });
      drawPicture(r, img, px, ty + (ph - used) / 2, { w: pw - 4, h: ph - 4, solved: true });
      if (!side) ty += ph + 10;
    } else if (q.image) {
      r.fitText(q.image, cx, ty, cw, { size: 30, font: EMOJI, align: 'center' });
      ty += 40;
    } else if (tall) ty += 26;
    const put = (text, size, color, bold, gap) => {
      for (const l of wrapText(text, cw, (t) => r.measure(t, size, s.font, bold))) (r.fitText(l, cx, ty, cw, { color, size, font: s.font, bold, align: 'center' }), (ty += size + 3));
      ty += gap;
    };
    put(q.prompt, tall ? 10 : 8, INK, false, 6);
    put(q.answer, tall ? 15 : 13, '#9a3a1a', true, 8);
    put(q.explain, tall ? 10 : 8, INK, false, 0);
    r.fitText('Touche l’écran pour revenir', r.width / 2, y + h - 12, w - 16, { color: s.dim, size: 6, font: s.font, align: 'center' });
  }
}

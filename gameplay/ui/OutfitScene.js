import { Scene, drawPanel, isTall } from '../../engine/index.js';

// Les tenues : au magasin (shop: true) on les essaie et on les achète ; depuis le menu pause on change
// parmi celles qu'on a. Le héros est montré en grand, de face, de dos et de profil, dans la tenue choisie.
// Haut/Bas : choisir · A : acheter ou mettre · B : fermer. Au doigt : une ligne, puis le bouton.

const START = { id: null, name: 'Tenue de départ', price: 0 };
const NO = '#ff7466';

export class OutfitScene extends Scene {
  constructor(adv, { shop = false, onClose = null } = {}) {
    super();
    this.transparent = true;
    this.adv = adv;
    this.shop = shop;
    this.onClose = onClose;
    this.list = [START, ...adv.cfg.outfits].filter((o) => shop || adv.ownsOutfit(o.id));
    this.sel = Math.max(0, this.list.findIndex((o) => o.id === adv.state.outfit));
    this.scroll = 0;
    this.msg = null;
    this.hits = { rows: [], ok: null, leave: null };
  }

  get current() {
    return this.list[this.sel];
  }

  /** Ce que fait le bouton : 'worn' (déjà portée), 'wear', 'buy' ou 'poor' (pas assez de pièces). */
  get action() {
    const o = this.current;
    if (this.adv.ownsOutfit(o.id)) return this.adv.state.outfit === o.id ? 'worn' : 'wear';
    return this.adv.state.count('coin') >= o.price ? 'buy' : 'poor';
  }

  _select(k) {
    this.sel = (k + this.list.length) % this.list.length;
    this.msg = null;
    this.game.audio.play('menu_move');
  }

  _ok() {
    const st = this.adv.state;
    const o = this.current;
    const audio = this.game.audio;
    switch (this.action) {
      case 'worn':
        return this._leave();
      case 'wear':
        st.outfit = o.id;
        this.adv.autosave();
        return audio.play('menu_ok');
      case 'buy':
        this.adv.buyOutfit(o);
        this.msg = { text: 'Elle te va très bien !' };
        return audio.play('chest');
      default:
        this.msg = { text: `Il te manque ${o.price - st.count('coin')} €.`, bad: true };
        return audio.play('menu_no');
    }
  }

  _leave() {
    this.close();
    this.onClose?.();
  }

  update() {
    const i = this.input;
    const row = this.hits.rows.find((b) => i.tappedIn(b));
    const ok = this.hits.ok && i.tappedIn(this.hits.ok);
    const leave = this.hits.leave && i.tappedIn(this.hits.leave);
    i.consumeTaps();
    if (row) return this._select(row.index);
    if (ok) return this._ok();
    if (leave) return this._leave();
    if (i.pressed('up')) this._select(this.sel - 1);
    if (i.pressed('down')) this._select(this.sel + 1);
    if (i.validated()) (i.consume('action'), this._ok());
    else if (i.cancelled()) (i.consume('start'), this._leave());
  }

  draw(r) {
    const s = this.game.style;
    const adv = this.adv;
    const tall = isTall(r);
    const chars = this.game.themes.current.sprites.chars;
    const objects = this.game.themes.current.sprites.objects;
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#000'));
    const w = Math.min(r.width - 12, 300);
    const x = Math.round((r.width - w) / 2);
    const y = 6;
    const h = r.height - 12;
    drawPanel(r, x, y, w, h, s);
    r.fitText(this.shop ? 'LES TENUES' : 'TES TENUES', x + 10, y + 8, w - 80, { color: s.accent, size: 9, font: s.font, bold: true });
    const money = `${adv.state.count('coin')} €`;
    const mw = r.measure(money, 9, s.font, true);
    r.text(money, x + w - 10, y + 8, { color: s.accent, size: 9, font: s.font, bold: true, align: 'right' });
    objects.draw(r, adv.itemIcon('coin'), x + w - 28 - mw, y + 4);

    // Le héros en grand : de face ; à côté, de dos et de profil.
    const o = this.current;
    const box = tall ? { x: x + 8, y: y + 24, w: w - 16, h: 84 } : { x: x + 8, y: y + 24, w: Math.round(w * 0.42), h: h - 32 };
    r.rect(box.x, box.y, box.w, box.h, '#6fa85a');
    r.rect(box.x, box.y, box.w, Math.round(box.h * 0.62), '#a8d4e8');
    const hero = (dir, cx, foot, scale) => {
      const id = o.id && chars.has(`${o.id}_down_0`) ? o.id : 'player';
      chars.draw(r, `${id}_${dir}_0`, Math.round(cx - 8 * scale), Math.round(foot - 15 * scale), { scale });
    };
    const cy = box.y + box.h;
    if (tall) (hero('down', box.x + box.w * 0.3, cy - 8, 4), hero('up', box.x + box.w * 0.63, cy - 8, 2), hero('side', box.x + box.w * 0.85, cy - 8, 2));
    else (hero('down', box.x + box.w / 2, cy - 42, 4), hero('up', box.x + box.w * 0.3, cy - 6, 2), hero('side', box.x + box.w * 0.7, cy - 6, 2));

    // La liste
    const lx = tall ? x + 8 : box.x + box.w + 6;
    const lw = x + w - 8 - lx;
    const top = tall ? box.y + box.h + 6 : box.y;
    const rowH = tall ? 18 : 15;
    const foot = y + h - 40;
    const visible = Math.max(1, Math.min(this.list.length, Math.floor((foot - top) / rowH)));
    this.scroll = Math.max(0, Math.min(this.list.length - visible, Math.max(this.sel - visible + 1, Math.min(this.scroll, this.sel))));
    this.hits.rows = [];
    for (let k = this.scroll; k < this.scroll + visible; k++) {
      const it = this.list[k];
      const b = { index: k, x: lx, y: top + (k - this.scroll) * rowH, w: lw, h: rowH };
      this.hits.rows.push(b);
      const on = k === this.sel;
      if (on) (r.withAlpha(0.18, () => r.rect(b.x, b.y, b.w, b.h - 1, s.accent)), r.strokeRect(b.x, b.y, b.w, b.h - 1, s.accent));
      const ty = b.y + (rowH - 10) / 2;
      const own = adv.ownsOutfit(it.id);
      const tag = adv.state.outfit === it.id ? 'portée' : own ? 'à toi' : `${it.price} €`;
      r.text(tag, b.x + b.w - 5, ty, { color: own ? '#8fe08f' : s.accent, size: 7, font: s.font, bold: true, align: 'right' });
      r.fitText(it.name, b.x + 5, ty, b.w - 14 - r.measure(tag, 7, s.font, true), { color: on ? s.accent : s.text, size: 8, font: s.font, bold: on });
    }
    if (this.scroll > 0 || this.scroll + visible < this.list.length) r.text(this.scroll + visible < this.list.length ? '▼' : '▲', lx + lw / 2, top + visible * rowH - 1, { color: s.dim, size: 5, font: s.font, align: 'center' });

    // Message et boutons
    const act = this.action;
    const line = this.msg ?? (act === 'poor' ? { text: `Il te manque ${o.price - adv.state.count('coin')} €.`, bad: true } : null);
    if (line) r.fitText(line.text, lx + lw / 2, foot + 4, lw, { color: line.bad ? NO : '#8fe08f', size: 7, font: s.font, align: 'center' });
    const label = { worn: 'Portée ✓', wear: 'Mettre', buy: `Acheter ${o.price} €`, poor: `Acheter ${o.price} €` }[act];
    const bh = 18;
    const by = y + h - bh - 8;
    const lwLeave = Math.round(lw * 0.36);
    const btn = (b, text, main) => {
      if (main) r.rect(b.x, b.y, b.w, b.h, s.accent);
      else r.strokeRect(b.x, b.y, b.w, b.h, s.dim);
      r.fitText(text, b.x + b.w / 2, b.y + 5, b.w - 6, { color: main ? s.box : s.text, size: 8, font: s.font, bold: true, align: 'center' });
      return b;
    };
    this.hits.ok = btn({ x: lx, y: by, w: lw - lwLeave - 4, h: bh }, label, act === 'buy' || act === 'wear');
    this.hits.leave = btn({ x: lx + lw - lwLeave, y: by, w: lwLeave, h: bh }, 'Fermer', false);
  }
}

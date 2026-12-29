import { Scene } from '../../engine/index.js';
import { isTreasure, treasureMoment } from './moments.js';
import { drawPanel, roundRect, drawButton, isTall } from '../../engine/index.js';
import { btn, help, buttonText } from '../script/buttons.js';

// Magasin avec panier : choisir un article (Haut/Bas), sa quantité (Gauche/Droite, à partir de 0),
// puis « Payer » pour tout acheter d'un coup. La bourse est affichée en grand en haut,
// et le total du panier est posé sous la colonne « Total », comme une addition.
// Les prix sont en euros : c'est aussi un exercice de calcul !
// offers : [{ item, price, once?: true }]  — once : un seul exemplaire à vendre.
// fitting : { pieces: [objets], all } — le héros essaie ce qu'il a acheté (images « wear_… » posées sur lui) ; all : l'objet complet.

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const ROW = 17;
const FIT = 36; // hauteur du héros qui essaie son armure (téléphone droit)
const TOO_EXPENSIVE = '#c92a47';

export class ShopScene extends Scene {
  constructor(adv, { id = 'shop', title = 'Magasin', offers = [], currency = 'coin', fitting = null }, onClose) {
    super();
    this.transparent = true;
    this.adv = adv;
    this.id = id;
    this.title = title;
    this.offers = offers;
    this.currency = currency;
    this.fitting = fitting;
    this.onClose = onClose;
    this.sel = 0;
    this.scroll = 0;
    this.visible = 4;
    this.cart = offers.map(() => 0); // quantité choisie pour chaque article
    this.hits = []; // zones à toucher, mises à jour par draw : [{ x, y, w, h, tap }]
    this.msg = null; // { text, bad } : réponse du marchand après une action
  }

  /** Index des deux boutons du bas, après les articles. */
  get payIndex() {
    return this.offers.length;
  }

  get leaveIndex() {
    return this.offers.length + 1;
  }

  soldOut(o) {
    return o.once && this.adv.state.flag(`bought:${this.id}:${o.item}`);
  }

  /** Total du panier, en euros. */
  total() {
    return this.offers.reduce((s, o, k) => s + o.price * this.cart[k], 0);
  }

  /** Nombre d'articles dans le panier. */
  count() {
    return this.cart.reduce((s, q) => s + q, 0);
  }

  /** L'article prendrait-il une nouvelle case dans le sac ? */
  _needsSlot(item) {
    const adv = this.adv;
    return adv.inBag(item) && adv.state.count(item) === 0;
  }

  /** Cases du sac encore libres, sans compter les nouveaux objets déjà dans le panier (sauf `skip`). */
  _freeSlots(skip = -1) {
    const adv = this.adv;
    const taken = this.offers.filter((o, k) => k !== skip && this.cart[k] > 0 && this._needsSlot(o.item)).length;
    return adv.bagCapacity() - adv.bagItems().length - taken;
  }

  /** Quantité maximale pour cet article (exemplaire unique, maximum porté). */
  maxQty(o) {
    if (this.soldOut(o)) return 0;
    const def = this.adv.itemDef(o.item);
    let m = o.once ? 1 : 9;
    if (!def.instant && def.max) m = Math.min(m, def.max - this.adv.state.count(o.item));
    return Math.max(0, m);
  }

  /** Change la quantité d'un article du panier ; explique pourquoi si c'est impossible. */
  _changeQty(k, d) {
    const o = this.offers[k];
    const adv = this.adv;
    const q = this.cart[k] + d;
    const no = (text) => ((this.msg = { text, bad: true }), this.game.audio.play('menu_no'));
    if (q < 0) return;
    if (this.soldOut(o)) return no('Il n’y en a plus, désolé !');
    if (q > this.maxQty(o)) {
      if (o.once) return no('Il n’y en a qu’un seul.');
      const def = adv.itemDef(o.item);
      if (def.max && q > def.max - adv.state.count(o.item)) return no(`Tu ne peux pas porter plus de ${def.max} « ${adv.itemName(o.item, true)} ».`);
      return;
    }
    if (d > 0 && this.cart[k] === 0 && this._needsSlot(o.item) && this._freeSlots(k) <= 0) return no('Ton sac est plein ! Libère une place.');
    this.cart[k] = q;
    this.msg = null;
    this.game.audio.play('menu_move');
  }

  update() {
    const i = this.input;
    const n = this.offers.length + 2; // + « Payer » et « Au revoir »
    const move = (d) => {
      this.sel = (this.sel + d + n) % n;
      this.msg = null;
      this.game.audio.play('menu_move');
    };
    if (i.pressed('up')) move(-1);
    if (i.pressed('down')) move(1);
    if (i.pressed('left') || i.pressed('right')) {
      const right = i.pressed('right');
      if (this.sel < this.offers.length) this._changeQty(this.sel, right ? 1 : -1);
      else if (this.sel === this.payIndex && right) move(1);
      else if (this.sel === this.leaveIndex && !right) move(-1);
    }
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit) return hit.tap();
    this._keepVisible();
    if (i.validated()) {
      i.consume('action');
      if (this.sel === this.leaveIndex) return this._leave();
      if (this.sel === this.payIndex) return this._pay();
      // Sur un article : en prendre un s'il n'est pas encore choisi, sinon aller à « Payer ».
      if (this.cart[this.sel] === 0) this._changeQty(this.sel, 1);
      else move(this.payIndex - this.sel);
    } else if (i.cancelled()) {
      i.consume('start');
      this._leave();
    }
  }

  /** Au doigt : choisir un article (d = 0) ou en changer la quantité avec ◀ ▶. */
  _tapRow(k, d) {
    this.sel = k;
    this.msg = null;
    if (d) this._changeQty(k, d);
    else this.game.audio.play('menu_move');
  }

  _keepVisible() {
    // Sur les boutons du bas, la liste ne bouge pas.
    const k = this.sel;
    if (k < this.offers.length) {
      if (k < this.scroll) this.scroll = k;
      if (k >= this.scroll + this.visible) this.scroll = k - this.visible + 1;
    }
    this.scroll = Math.max(0, Math.min(this.scroll, this.offers.length - this.visible));
  }

  _leave() {
    this.close();
    this.onClose?.();
  }

  _pay() {
    const adv = this.adv;
    const st = adv.state;
    const no = (text) => ((this.msg = { text, bad: true }), this.game.audio.play('menu_no'));
    const total = this.total();
    if (!total) return no('Choisis d’abord des articles avec ◀ et ▶.');
    if (st.count(this.currency) < total) return no(`Il te manque ${total - st.count(this.currency)} €.`);
    if (this._freeSlots() < 0) return no('Ton sac est plein ! Libère une place.');
    st.take(this.currency, total);
    const all = this.fitting?.all;
    const whole = all && st.count(all) > 0;
    this.offers.forEach((o, k) => {
      const q = this.cart[k];
      if (!q) return;
      adv.collect(o.item, q, { force: true });
      if (isTreasure(adv, o.item, q)) adv.queueMoment(() => treasureMoment(adv, o.item)); // montré en sortant du magasin
      if (o.once) st.setFlag(`bought:${this.id}:${o.item}`);
    });
    if (all && !whole && st.count(all) > 0 && isTreasure(adv, all)) adv.queueMoment(() => treasureMoment(adv, all)); // les morceaux réunis
    const n = this.count();
    this.cart = this.offers.map(() => 0);
    this.msg = { text: `Merci ! ${n} article${n > 1 ? 's' : ''} pour ${total} €.` };
    this.game.audio.play('coin');
  }

  /** Le héros (32 x 32) avec les morceaux déjà achetés ; sur un téléphone droit, le compte est écrit à côté. */
  _drawFitting(r, x, y) {
    const s = this.game.style;
    const { chars, objects } = this.game.themes.current.sprites;
    const { state } = this.adv;
    const { pieces, all } = this.fitting;
    const worn = pieces.filter((p) => state.count(p) > 0 || state.count(all) > 0);
    chars.draw(r, this.adv.hero?.frameName?.('player_down_0') ?? 'player_down_0', x, y, { scale: 2 });
    for (const p of worn) objects.draw(r, p.replace(/^.*_/, 'wear_'), x, y, { scale: 2 });
    if (!isTall(r)) return;
    const full = worn.length === pieces.length;
    r.fitText(full ? 'Armure complète !' : `${worn.length} morceau${worn.length > 1 ? 'x' : ''} sur ${pieces.length}`, x + 42, y + 8, r.width - x - 60, { color: s.accent, size: 9, font: s.font, bold: true });
    r.fitText(full ? 'Le château t’est ouvert.' : 'Il faut tout pour entrer au château.', x + 42, y + 20, r.width - x - 60, { color: s.text, size: 6.5, font: s.font });
  }

  draw(r) {
    const s = this.game.style;
    const th = this.game.themes.current.sprites;
    const adv = this.adv;
    const money = adv.state.count(this.currency);
    r.withAlpha(0.55, () => r.rect(0, 0, r.width, r.height, '#000'));
    const x = 10;
    const h = Math.min(r.height - 16, Math.max(150, this.offers.length * ROW + 100 + (this.fitting ? FIT : 0))); // pas plus haute que la liste
    const y = Math.round((r.height - h) / 2);
    const w = r.width - 20;
    drawPanel(r, x, y, w, h, s);

    // En-tête : titre, sac, et la bourse en grand.
    const moneyTxt = `${money} €`;
    const mw = Math.max(r.measure(moneyTxt, 12, s.font, true), r.measure('TA BOURSE', 5, s.font, true));
    const pw = mw + 30;
    const px = x + w - 8 - pw;
    const py = y + 5;
    roundRect(r, px, py, pw, 22, 7, '#4c2fa6');
    th.objects.draw(r, adv.itemIcon(this.currency), px + 4, py + 3);
    r.text('TA BOURSE', px + 23, py + 2, { color: '#d6caf2', size: 5, font: s.font, bold: true });
    r.text(moneyTxt, px + 23, py + 8, { color: '#ffd35a', size: 12, font: s.font, bold: true });
    // Essayage : à côté du titre sur un écran large, sur sa propre ligne sur un téléphone droit.
    const tall = isTall(r);
    const tx = this.fitting && !tall ? x + 44 : x + 10;
    if (this.fitting) this._drawFitting(r, x + 8, tall ? y + 30 : y + 3);
    r.fitText(this.title, tx, y + 7, px - tx - 6, { color: s.accent, size: 9, font: s.font, bold: true });
    r.text(`Sac ${adv.bagItems().length}/${adv.bagCapacity()}`, tx, y + 18, { color: s.dim, size: 6, font: s.font });

    // Colonnes (alignées à droite) : prix, combien, total.
    const colTot = x + w - 10;
    const colQty = colTot - 50;
    const colPrice = colQty - 20;
    const hy = y + 30 + (this.fitting && tall ? FIT : 0);
    const head = { color: s.dim, size: 5, font: s.font, bold: true };
    r.text('PRIX', colPrice, hy, { ...head, align: 'right' });
    r.text('COMBIEN', colQty, hy, { ...head, align: 'center' });
    r.text('TOTAL', colTot, hy, { ...head, align: 'right' });

    const footY = y + h - 22;
    const listY = hy + 7;
    this.visible = Math.max(1, Math.floor((footY - 22 - listY) / ROW));
    this._keepVisible();
    const rows = this.offers.slice(this.scroll, this.scroll + this.visible);
    this.hits = [];
    rows.forEach((o, j) => {
      const k = this.scroll + j;
      const ty = listY + j * ROW;
      const row = { y: ty - 1, h: ROW };
      this.hits.push(
        { ...row, x: colQty - 24, w: 20, tap: () => this._tapRow(k, -1) },
        { ...row, x: colQty + 4, w: 20, tap: () => this._tapRow(k, 1) },
        { ...row, x, w, tap: () => this._tapRow(k, 0) },
      );
      const sel = k === this.sel;
      const out = this.soldOut(o);
      const q = this.cart[k];
      if (sel) {
        r.withAlpha(0.16, () => r.rect(x + 5, ty - 1, w - 10, ROW - 1, s.accent));
        r.strokeRect(x + 5, ty - 1, w - 10, ROW - 1, s.accent);
      }
      const color = out ? s.dim : sel ? s.accent : s.text;
      const o8 = { size: 8, font: s.font };
      th.objects.draw(r, adv.itemIcon(o.item), x + 9, ty);
      r.fitText(cap(adv.itemName(o.item)), x + 28, ty + 4, colPrice - 24 - (x + 28), { ...o8, color, bold: sel });
      r.text(out ? (this.fitting?.pieces.includes(o.item) ? 'acheté' : 'épuisé') : `${o.price} €`, colPrice, ty + (out ? 5 : 4), { ...o8, size: out ? 6 : 8, color, align: 'right' });
      if (out) return;
      const arrow = sel ? s.accent : s.dim;
      r.text('◀', colQty - 12, ty + 4, { ...o8, color: arrow, align: 'center' });
      r.text(String(q), colQty, ty + 4, { ...o8, color: q ? s.text : s.dim, align: 'center', bold: true });
      r.text('▶', colQty + 12, ty + 4, { ...o8, color: arrow, align: 'center' });
      r.text(q ? `${q * o.price} €` : '–', colTot, ty + 4, { ...o8, color: q ? s.accent : s.dim, align: 'right' });
    });

    // Autres articles cachés au-dessus / en dessous.
    const ay = listY + this.visible * ROW;
    const below = this.scroll + this.visible < this.offers.length;
    if (below || this.scroll > 0) this.hits.push({ x, y: ay - 1, w: 70, h: 14, tap: () => this._tapRow(below ? this.scroll + this.visible : this.scroll - 1, 0) });
    if (below || this.scroll > 0) r.text(below ? '▼ autres articles' : '▲ autres articles', x + 10, ay + 1, { color: s.dim, size: 5, font: s.font });

    // Total du panier, posé sous la colonne « Total ».
    const total = this.total();
    const over = total > money;
    const totColor = over ? TOO_EXPENSIVE : total ? s.accent : s.dim;
    const totTxt = `${total} €`;
    const tw = Math.max(32, r.measure(totTxt, 12, s.font, true) + 4);
    r.rect(colTot - tw, ay, tw, 1.5, over ? TOO_EXPENSIVE : s.accent);
    r.text(totTxt, colTot, ay + 4, { color: totColor, size: 12, font: s.font, bold: true, align: 'right' });
    const n = this.count();
    r.text(`Panier · ${n} article${n > 1 ? 's' : ''}`, colTot - tw - 6, ay + 8, { color: s.dim, size: 6, font: s.font, align: 'right' });

    // Bas : message ou description, puis les boutons « Payer » et « Au revoir ».
    r.rect(x + 6, footY, w - 12, 1, s.border);
    const btn = (label, bx, idx, enabled) => {
      const bw = r.measure(label, 7, s.font, true) + 10;
      const on = this.sel === idx;
      this.hits.push({ x: bx - bw - 2, y: footY + 1, w: bw + 4, h: 20, tap: () => ((this.sel = idx), idx === this.payIndex ? this._pay() : this._leave()) });
      drawButton(r, { x: bx - bw, y: footY + 3, w: bw, h: 15 }, label, { kind: !enabled ? 'off' : idx === this.payIndex ? 'go' : 'plain', focus: on, size: 7, font: s.font });
      return bx - bw - 4;
    };
    let bx = btn('Au revoir', x + w - 8, this.leaveIndex, true);
    bx = btn('Payer ✓', bx, this.payIndex, total > 0 && !over);
    const o = this.offers[this.sel];
    let line = this.msg?.text;
    if (!line) line = o ? buttonText(adv.itemDef(o.item).description ?? '') : this.sel === this.payIndex ? (total ? help('Touche « Payer » pour acheter.', `Appuie sur ${btn('action')} pour payer.`) : 'Ton panier est vide.') : 'Sortir du magasin.';
    const lineColor = this.msg ? (this.msg.bad ? TOO_EXPENSIVE : s.accent) : s.dim;
    r.fitText(line, x + 10, footY + 8, bx - x - 12, { color: lineColor, size: 7, font: s.font });
  }
}

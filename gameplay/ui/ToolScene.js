import { Scene, drawClose, drawPanel, drawPic, isTall, roundRect, wrapText } from '../../engine/index.js';
import { onTouch } from '../script/buttons.js';

// CHOISIR SON ARME — garder le bouton Objet appuyé (X, touche E) montre tous les outils ; le monde attend.
// Une ligne par outil : son dessin, son nom et son rôle (`role` de l'objet), rangés par usage (`family`).
// Au doigt : glisser jusqu'à l'outil et relâcher, ou relâcher tout de suite puis toucher l'outil.
// Clavier, manette : flèches puis relâcher, ou Action. B, la croix, ou toucher à côté : fermer sans changer.

/** Usages, dans l'ordre de la liste : titre, couleur du titre, fond des dessins. */
const FAMILIES = {
  fight: ['Pour se battre', '#b3321c', '#ffd2c2'],
  explore: ['Pour explorer', '#8a5a00', '#ffe3a1'],
  magic: ['Pour la magie', '#5a2fc2', '#6a47c4'],
};
const INK = '#35206b';
const SOFT = '#4d3d78';
const HEAD = 11; // hauteur du titre d'un usage

export class ToolScene extends Scene {
  constructor(adv) {
    super();
    this.transparent = true;
    this.holdsButton = 'item'; // le doigt reste sur son bouton et glisse : ne pas le relâcher en cachant les commandes
    this.adv = adv;
    const all = adv.tools();
    this.groups = Object.entries(FAMILIES)
      .map(([id, look]) => ({ look, tools: all.filter((k) => (adv.itemDef(k).family ?? 'explore') === id) }))
      .filter((g) => g.tools.length);
    this.tools = this.groups.flatMap((g) => g.tools); // dans l'ordre affiché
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
    if (!f || !this.start || Math.hypot(f.x - this.start.x, f.y - this.start.y) < 16) return -1; // un doigt qui tremble ne choisit pas
    const b = this.game.canvas.getBoundingClientRect();
    const x = ((f.x - b.left) * this.game.width) / b.width;
    const y = ((f.y - b.top) * this.game.height) / b.height;
    return this.cells.findIndex((c) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h);
  }

  /** Flèches : une ligne plus haut ou plus bas ; Gauche/Droite change de colonne quand il y en a deux. */
  _move(dx, dy) {
    const n = this.tools.length;
    const here = this.cells[this.sel];
    const side = dx && here ? this.cells.map((c, k) => ({ k, c })).filter(({ c }) => c.x !== here.x) : [];
    if (side.length) this.sel = side.sort((a, b) => Math.abs(a.c.y - here.y) - Math.abs(b.c.y - here.y))[0].k;
    else this.sel = (this.sel + (dy || dx) + n) % n;
    this.moved = true;
    this.game.audio.play('menu_move');
  }

  _choose() {
    const id = this.tools[this.sel];
    this.close();
    if (id !== this.adv.equipped) this.adv.equip(id);
  }

  update() {
    const i = this.input;
    const dx = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    const dy = (i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0);
    if (dx || dy) this._move(dx, dy);
    if (i.cancelled()) {
      i.consume('start');
      i.consume('secondary');
      return this.close();
    }
    const hit = this.cells.findIndex((c) => i.tappedIn(c));
    const outside = hit < 0 && i.taps.length > 0 && (!this.panel || !i.tappedIn(this.panel) || i.tappedIn(this.closeBox));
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
    const tall = isTall(r);
    r.withAlpha(0.45, () => r.rect(0, 0, r.width, r.height, '#000'));
    // Une colonne sur un téléphone tenu droit ; deux sur un écran large, s'il y a plusieurs usages.
    const cols = [this.groups];
    if (!tall && this.groups.length > 1) {
      const last = this.groups.at(-1);
      cols.splice(0, 1, this.groups.slice(0, -1), [last]);
    }
    const m = tall ? 3 : 2;
    const pad = tall ? 4 : 3;
    const top = tall ? 18 : 15;
    const w = Math.min(r.width - 2 * m, 168 * cols.length + 8);
    const room = r.height - 2 * m - top - pad;
    const rowH = Math.min(tall && this.tools.length > 5 ? 23 : 28, ...cols.map((gs) => (room - gs.length * HEAD) / gs.reduce((n, g) => n + g.tools.length, 0)));
    const h = top + pad + Math.max(...cols.map((gs) => gs.reduce((n, g) => n + HEAD + g.tools.length * rowH, 0)));
    const x = Math.round((r.width - w) / 2);
    const y = Math.round(tall ? r.height - h - m : (r.height - h) / 2);
    this.panel = { x, y, w, h };
    drawPanel(r, x, y, w, h, s);
    const size = tall ? 10 : 9;
    r.text('Choisis ton arme', x + 7, y + 4, { color: INK, size, font: s.titleFont ?? s.font, bold: true });
    if (!onTouch()) {
      const left = x + 13 + r.measure('Choisis ton arme', size, s.titleFont ?? s.font, true);
      const help = this.held ? 'Flèches, puis lâche la touche' : 'Flèches, puis Espace';
      r.fitText(help, x + w - 22, y + 6, x + w - 22 - left, { color: SOFT, size: 6.5, font: s.font, align: 'right' });
    }
    drawClose(r, x + w - 11, y + 10, 6.5);
    this.closeBox = { x: x + w - 24, y: y - 2, w: 26, h: top + 4 };
    const cw = (w - pad * (cols.length + 1)) / cols.length;
    this.cells = [];
    cols.forEach((gs, c) => {
      let cy = y + top;
      for (const { look, tools } of gs) {
        r.text(look[0], x + pad + c * (cw + pad) + 3, cy + 2, { color: look[1], size: 7, font: s.font, bold: true });
        cy += HEAD;
        for (const id of tools) {
          const b = { x: x + pad + c * (cw + pad), y: cy, w: cw, h: rowH };
          this.cells.push(b);
          this._row(r, id, b, look[2], this.cells.length - 1);
          cy += rowH;
        }
      }
    });
  }

  /** Une arme : dessin, nom, rôle, et « En main » pour celle que l'on tient. */
  _row(r, id, b, back, k) {
    const s = this.game.style;
    const { adv } = this;
    const def = adv.itemDef(id);
    const mine = id === adv.equipped;
    // Au doigt, rien n'est en jaune tant que le doigt n'est pas sur une ligne.
    const on = k === this.sel && (this.finger || this.moved || !onTouch());
    if (on) roundRect(r, b.x, b.y, b.w, b.h, 6, '#c98a00');
    if (on) roundRect(r, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 5, '#ffd977');
    else if (mine) roundRect(r, b.x, b.y, b.w, b.h, 6, '#dff5d9');
    const q = Math.min(b.h - 2.5, b.w * 0.15);
    const [px, py] = [b.x + 1.25, b.y + (b.h - q) / 2];
    roundRect(r, px, py, q, q, 5, def.darkBack ? FAMILIES.magic[2] : back);
    if (!drawPic(r, this.game.pictures?.get(`moments/${id}`), px, py, q)) this.game.themes.current.sprites.objects.draw(r, adv.itemIcon(id), px + (q - 16) / 2, py + (q - 16) / 2);
    const tag = mine ? 30 : 0;
    const tx = px + q + 3.5;
    const full = b.x + b.w - 2 - tx;
    const narrow = b.w < 140; // « En main » se met à côté du nom, le rôle prend toute la largeur
    const room = narrow ? full : full - tag;
    const mid = b.y + b.h / 2;
    const name = adv.itemName(id);
    const title = name.charAt(0).toUpperCase() + name.slice(1) + (def.showCount && adv.state.count(id) ? ` × ${adv.state.count(id)}` : '');
    const role = def.role ?? '';
    const small = b.h < 21;
    const rs = small ? 6 : 7;
    // Rôle trop long pour sa ligne : deux lignes un peu plus petites.
    const long = b.h >= 19 && r.measure(role, 5.5, s.font) > room;
    const lines = long ? wrapText(role, room, (t) => r.measure(t, 5.5, s.font)).slice(0, 2) : [role];
    r.fitText(title, tx, mid - (long ? 9.5 : small ? 7.5 : 9), full - tag, { color: INK, size: long || small ? 7 : 8.5, font: s.font, bold: true });
    lines.forEach((l, i) => r.fitText(l, tx, mid + (long ? -2 + i * 5.5 : 0.8), room, { color: SOFT, size: long ? 5.5 : rs, minSize: 5.5, font: s.font }));
    if (!mine) return;
    const ty = narrow ? mid - 4.5 : mid;
    const th = narrow ? 8.5 : 10;
    roundRect(r, b.x + b.w - tag, ty - th / 2, tag - 3, th, th / 2, '#1f8541');
    r.fitText('En main', b.x + b.w - tag / 2 - 1.5, ty + 0.3, tag - 7, { color: '#ffffff', size: 6, font: s.font, bold: true, align: 'center', baseline: 'middle' });
  }
}

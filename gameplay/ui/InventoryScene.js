import { Scene, MenuScene } from '../../engine/index.js';
import { drawPanel } from '../../engine/index.js';
import { btn, help, buttonText } from '../script/buttons.js';

// Le sac : une grille de cases (10 au départ). Chaque case contient un type d'objet,
// empilé jusqu'à son maximum. Action sur une case : Utiliser / Jeter.
// En dessous, rangés à part et sans limite : les outils et les objets de quête.
// Au doigt : toucher une case la montre, la toucher encore ouvre ses actions, toucher à côté du sac le ferme.
// L'argent, les clés et les indices ne prennent pas de place (ils sont dans le bandeau).

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const EXTRA = 72; // hauteur de la fenêtre sans les cases : titre et description

export class InventoryScene extends Scene {
  constructor(adv) {
    super();
    this.closable = true;
    this.transparent = true;
    this.adv = adv;
    this.sel = adv.bagItems().length || !adv.questItems().length ? 0 : adv.bagCapacity(); // la première case remplie
    this.msg = '';
    this.cells = []; // zones des cases, mises à jour par draw
    this.panel = null;
  }

  /** Contenu des cases : les places du sac (vides comprises), puis les outils et objets de quête. */
  get items() {
    const bag = this.adv.bagItems();
    return [...bag, ...Array(Math.max(0, this.adv.bagCapacity() - bag.length)).fill(null), ...this.adv.questItems()];
  }

  /** Rangement des cases selon l'écran : { cell, cols, n: cases du sac, all: toutes, rows, bagRows }. */
  _grid() {
    const all = this.items.length;
    const n = all - this.adv.questItems().length;
    const rowsFor = (cols) => Math.ceil(n / cols) + Math.ceil((all - n) / cols);
    // Les plus grandes cases qui tiennent à l'écran (téléphone couché : peu de hauteur).
    const { width, height } = this.game;
    const sizes = (width >= 230 ? [[10, 22]] : [[5, 26], [7, 25], [8, 22]]).concat([[10, 18], [11, 16], [12, 15]]);
    const [cols, cell] = sizes.find(([k, size]) => rowsFor(k) * size + EXTRA + 13 <= height - 4) ?? sizes.at(-1);
    return { cell, cols, n, all, bagRows: Math.ceil(n / cols), rows: rowsFor(cols) };
  }

  /** Haut / Bas : la case de la rangée voisine (la dernière si cette rangée est plus courte). */
  _moveRow(d) {
    const { cols, n, all, bagRows, rows } = this._grid();
    const inBag = this.sel < n;
    const k = inBag ? this.sel : this.sel - n;
    const row = (Math.floor(k / cols) + (inBag ? 0 : bagRows) + d + rows) % rows;
    const [first, end] = row < bagRows ? [row * cols, n] : [n + (row - bagRows) * cols, all];
    this.sel = Math.min(first + (k % cols), end - 1);
  }

  update() {
    const i = this.input;
    const n = this.items.length;
    if (i.pressed('left')) this.sel = (this.sel - 1 + n) % n;
    if (i.pressed('right')) this.sel = (this.sel + 1) % n;
    if (i.pressed('up')) this._moveRow(-1);
    if (i.pressed('down')) this._moveRow(1);
    const hit = this.cells.findIndex((c) => i.tappedIn(c));
    const outside = this.panel && i.taps.length > 0 && !i.tappedIn(this.panel);
    i.consumeTaps();
    if (outside) return this.close();
    const again = hit >= 0 && hit === this.sel;
    if (hit >= 0 && !again) (this.sel = hit), (this.msg = '');
    if (again || i.validated()) {
      i.consume('action');
      const entry = this.items[this.sel];
      if (entry) this._actions(entry[0]);
    } else if (i.cancelled() || i.pressed('bag')) {
      i.consume('start');
      this.close();
    }
  }

  _actions(item) {
    const adv = this.adv;
    const def = adv.itemDef(item);
    const options = [];
    if (def.tool) {
      options.push({
        label: adv.state.equipped === item ? 'Déjà équipé' : 'Équiper',
        onSelect: (m) => {
          m.close();
          adv.equip(item);
          this.msg = `${cap(adv.itemName(item))} : ${btn('item')} pour l’utiliser.`;
        },
      });
    }
    if (def.use) {
      options.push({
        label: 'Utiliser',
        onSelect: (m) => {
          m.close();
          const msg = def.use(adv, this);
          if (msg === false) return;
          if (!def.keep) adv.state.take(item, 1);
          this.msg = typeof msg === 'string' ? msg : `Tu as utilisé : ${adv.itemName(item)}.`;
        },
      });
    }
    if (!def.quest) {
      options.push({
        label: 'Jeter',
        onSelect: (m) => {
          m.close();
          adv.state.take(item, adv.state.count(item));
          this.game.audio.play('menu_no');
          this.msg = `Tu as jeté : ${adv.itemName(item, true)}.`;
        },
      });
    }
    options.push({ label: 'Retour', onSelect: (m) => m.close() });
    if (options.length === 1) return (this.msg = def.charm ? 'Sa magie agit toute seule.' : 'Objet de quête : garde-le bien !');
    this.game.scenes.push(new MenuScene({ title: cap(adv.itemName(item)), width: 140, items: options, dimBackground: false }));
  }

  draw(r) {
    const s = this.game.style;
    const { objects } = this.game.themes.current.sprites;
    const adv = this.adv;
    const items = this.items;
    const { cell, cols, n, rows, bagRows } = this._grid();
    if (this.sel >= items.length) this.sel = items.length - 1;
    r.withAlpha(0.55, () => r.rect(0, 0, r.width, r.height, '#000'));
    const w = Math.min(236, r.width - 8);
    const gx = Math.round((w - cols * cell) / 2) + 1;
    const gap = items.length > n ? 13 : 0; // titre de la seconde partie
    const h = rows * cell + gap + EXTRA;
    const x = Math.round((r.width - w) / 2);
    const y = Math.max(2, Math.round((r.height - h) / 2));
    drawPanel(r, x, y, w, h, s);
    this.panel = { x, y, w, h };
    const title = (text, ty) => r.text(text, r.width / 2, ty, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });
    title(`SAC  ${adv.bagItems().length}/${n}`, y + 7);
    if (gap) title('OUTILS ET QUÊTES', y + 21 + bagRows * cell);
    this.cells = items.map((_, k) => {
      const j = k < n ? k : k - n;
      const top = k < n ? y + 20 : y + 20 + bagRows * cell + gap;
      return { x: x + gx + (j % cols) * cell - 2, y: top + Math.floor(j / cols) * cell, w: cell, h: cell };
    });
    this.cells.forEach((c, k) => {
      const cx = c.x + 2;
      const cy = c.y + 2;
      r.rect(cx, cy, cell - 4, cell - 4, s.dim);
      r.rect(cx + 1, cy + 1, cell - 6, cell - 6, s.box);
      const entry = items[k];
      if (entry) {
        objects.draw(r, adv.itemIcon(entry[0]), cx + Math.round((cell - 20) / 2), cy + Math.round((cell - 20) / 2));
        if (entry[1] > 1) r.text(`${entry[1]}`, cx + cell - 6, cy + cell - 12, { color: s.text, size: 6, font: s.font, align: 'right', shadow: '#000' });
      }
      if (k === this.sel) r.strokeRect(cx - 1, cy - 1, cell - 2, cell - 2, s.accent, 2);
    });
    const ty = y + 24 + rows * cell + gap;
    const sel = items[this.sel];
    if (sel) {
      const def = adv.itemDef(sel[0]);
      r.fitText(cap(adv.itemName(sel[0], sel[1] > 1)) + (def.charm ? '  (enchanté)' : def.quest && !def.tool ? '  (quête)' : ''), x + 12, ty, w - 24, { color: s.accent, size: 8, font: s.font, bold: true });
      r.textBlock(buttonText(def.description ?? ''), x + 12, ty + 11, w - 24, { color: s.text, size: 7, font: s.font, lineHeight: 8.5, maxLines: 3 });
    } else r.text('Case vide', x + 12, ty, { color: s.dim, size: 8, font: s.font });
    r.fitText(this.msg || help('Touche encore l’objet pour l’utiliser', `Touche encore, ou ${btn('action')} : choisir · ${btn('back')} : fermer`), x + 12, ty + 38, w - 24, { color: s.dim, size: 6, font: s.font });
  }
}

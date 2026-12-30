import { MenuScene, isTall, drawPanel, drawButton, roundRect } from '../../engine/index.js';
import { onTouch } from '../script/buttons.js';

// RÉGLAGES — des lignes rangées par groupe, puis les boutons de la partie.
//   réglage : { group: 'Son', icon: 'note', label, choices: ['Coupé', 'Doux', 'Normal'], value: () => 2, set: (k) => {}, enabled? }
//             choices: ON_OFF → un interrupteur ; sinon toutes les réponses sont visibles, on touche celle qu'on veut
//   bouton  : { label, kind?, onSelect: (menu) => void, enabled? }
// Haut/Bas : passer d'une ligne à l'autre · Gauche/Droite : changer · Action : changer ou valider · Annuler, croix : fermer.
// Téléphone droit : une colonne. Écran large : deux colonnes, les réponses sous leur nom s'il y en a plus de deux.

export const ON_OFF = ['Non', 'Oui'];

export class SettingsScene extends MenuScene {
  constructor({ title = 'Réglages', items }) {
    super({ title, items: [...items.filter((it) => it.choices), ...items.filter((it) => !it.choices)] });
    this.closable = true;
    this.keys = !onTouch(); // contour doré de la ligne choisie : au clavier, ou dès qu'on se sert de la croix
  }

  update(dt = 0) {
    const i = this.input;
    if (['up', 'down', 'left', 'right'].some((k) => i.pressed(k))) this.keys = true;
    else if (i.taps.length) this.keys = !onTouch();
    for (const [key, d] of [['left', -1], ['right', 1]]) {
      if (!i.pressed(key)) continue;
      i.consume(key);
      const it = this.items[this.index];
      if (it.choices) this._choose(it, it.value() + d);
      else this._step(d);
    }
    super.update(dt);
  }

  _step(d) {
    const next = this.index + d;
    if (!this.items[next] || this.items[next].choices) return;
    this.index = next;
    this.game.audio.play('menu_move');
  }

  /** Choisit la réponse `k` ; le son est joué après, pour entendre le nouveau volume. */
  _choose(it, k) {
    if (!this._enabled(it)) return this.game.audio.play('menu_no');
    if (k < 0 || k >= it.choices.length || k === it.value()) return;
    it.set(k);
    this.game.audio.play('menu_ok');
  }

  _activate(it, hit) {
    if (!it.choices) return super._activate(it, hit);
    if (hit?.choice !== undefined) return this._choose(it, hit.choice);
    if (hit && it.choices !== ON_OFF) return; // le nom touché, pas une réponse
    this._choose(it, (it.value() + 1) % it.choices.length);
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    r.withAlpha(0.55, () => r.rect(0, 0, r.width, r.height, '#1a0b3c'));
    const rows = this.items.filter((it) => it.choices);
    const buttons = this.items.filter((it) => !it.choices);
    const groups = [...new Set(rows.map((it) => it.group))].map((g) => ({ name: g, rows: rows.filter((it) => it.group === g) }));
    // colonnes : le premier groupe à gauche, les autres à droite
    const cols = tall || groups.length < 2 ? [groups] : [groups.slice(0, 1), groups.slice(1)];
    const perLine = tall ? 1 : 2;
    const lines = Math.ceil(buttons.length / perLine);

    const pad = 8;
    const gap = 6;
    const top = tall ? 25 : 19;
    const head = tall ? 14 : 11;
    const w = Math.min(r.width - 8, tall ? 200 : 290);
    const cw = (w - pad * 2 - gap * (cols.length - 1)) / cols.length;
    const under = (it) => !tall && it.choices.length > 2; // réponses sous le nom
    const units = (col) => col.reduce((n, g) => n + g.rows.reduce((m, it) => m + (under(it) ? 1.6 : 1), 0), 0);
    const heads = Math.max(0, ...cols.map((c) => c.length));
    const total = Math.max(0, ...cols.map(units)) + lines;
    const fixed = top + heads * head + (tall && buttons.length ? head : 5) + pad;
    const rh = Math.min(tall ? 28 : 22, (r.height - 8 - fixed) / total); // les lignes se partagent la hauteur
    const h = fixed + total * rh;
    const x = (r.width - w) / 2;
    const y = Math.max(2, (r.height - h) / 2);
    drawPanel(r, x, y, w, h, s);
    r.biggest = { x, y, w, h };
    r.text(this.title, r.width / 2, y + (tall ? 7 : 5), { color: s.accent, size: tall ? 13 : 11, font: s.titleFont ?? s.font, bold: true, align: 'center' });

    this.hits = [];
    const heading = (text, hx, hy) => r.text(text, hx + 2, hy + (tall ? 4 : 2), { color: s.dim, size: tall ? 8 : 7, font: s.font, bold: true });
    cols.forEach((col, k) => {
      const cx = x + pad + k * (cw + gap);
      let cy = y + top;
      for (const g of col) {
        heading(g.name, cx, cy);
        cy += head;
        for (const it of g.rows) {
          const b = { x: cx, y: cy, w: cw, h: rh * (under(it) ? 1.6 : 1) - 2 };
          this._row(r, it, b, under(it));
          cy += b.h + 2;
        }
      }
    });

    let by = y + h - pad - lines * rh + 2;
    if (tall && buttons.length) heading('Ma partie', x + pad, by - head - 1);
    buttons.forEach((it, k) => {
      const alone = k === buttons.length - 1 && k % perLine === 0; // seul sur sa ligne : toute la largeur
      const bw = alone ? w - pad * 2 : (w - pad * 2 - gap * (perLine - 1)) / perLine;
      const b = { x: x + pad + (k % perLine) * (bw + gap), y: by + Math.floor(k / perLine) * rh, w: bw, h: rh - 3 };
      const index = this.items.indexOf(it);
      drawButton(r, b, this._label(it), { kind: this._enabled(it) ? (it.kind ?? 'plain') : 'off', size: tall ? 9 : 8, font: s.font, focus: this._focus(index) });
      this.hits.push({ index, ...b });
    });
  }

  _focus(index) {
    return index === this.index && this.keys;
  }

  _row(r, it, b, under) {
    const s = this.game.style;
    const index = this.items.indexOf(it);
    const on = this._enabled(it);
    const line = under ? b.h * 0.46 : b.h; // hauteur de la ligne du nom
    if (this._focus(index)) roundRect(r, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, 8, '#ffc53a');
    roundRect(r, b.x, b.y, b.w, b.h, 7, s.row ?? '#f1e6cc');
    const rad = Math.min(8, line / 2 - 1.5);
    const mid = b.y + line / 2 + (under ? 1 : 0);
    drawGlyph(r, it.icon, b.x + rad + 4, mid, rad, on ? s.accent : s.dim);

    const sw = !under && it.choices === ON_OFF;
    const area = under // zone des réponses
      ? { x: b.x + 4, y: b.y + line + 1, w: b.w - 8, h: b.h - line - 4 }
      : { x: 0, y: b.y + 3, w: sw ? 27 : it.choices.length * (it.choices.length > 2 ? 32 : 26), h: b.h - 6 };
    if (!under) area.x = b.x + b.w - area.w - 4;
    const tx = b.x + rad * 2 + 8;
    r.fitText(this._label(it), tx, mid + 0.5, (under ? b.x + b.w : area.x) - tx - 3, { color: on ? s.text : s.dim, size: isTall(r) ? 9 : 8, font: s.font, bold: true, baseline: 'middle' });

    const value = it.value();
    if (sw) this._switch(r, area, value === 1, on);
    else {
      roundRect(r, area.x, area.y, area.w, area.h, 6, '#dccba4');
      const cw = area.w / it.choices.length;
      it.choices.forEach((c, k) => {
        const z = { x: area.x + k * cw, y: area.y, w: cw, h: area.h };
        if (k === value) roundRect(r, z.x + 1, z.y + 1, z.w - 2, z.h - 2, 5, on ? s.accent : s.dim);
        r.fitText(c, z.x + cw / 2, z.y + z.h / 2 + 0.5, cw - 4, { color: k === value ? '#ffffff' : s.text, size: 7, font: s.font, bold: true, align: 'center', baseline: 'middle' });
        // zone du doigt : toute la hauteur de la ligne
        this.hits.push({ index, choice: k, x: z.x, y: under ? z.y - 3 : b.y, w: z.w, h: under ? b.y + b.h - z.y + 3 : b.h });
      });
    }
    this.hits.push({ index, ...b }); // après les réponses : elles passent avant
  }

  _switch(r, a, yes, on) {
    const h = Math.min(14, a.h);
    const y = a.y + (a.h - h) / 2;
    roundRect(r, a.x, y, a.w, h, h / 2, !on ? '#d8cdb4' : yes ? '#36b35a' : '#b9a988');
    const q = h - 3;
    roundRect(r, yes ? a.x + a.w - q - 1.5 : a.x + 1.5, y + 1.5, q, q, q / 2, '#ffffff');
  }
}

/** Petits dessins blancs dans une pastille ronde, dans un carré de -1 à 1. */
const GLYPHS = {
  heart: (c) => {
    c.beginPath();
    c.moveTo(0, 0.55);
    c.bezierCurveTo(-0.95, -0.1, -0.5, -0.75, 0, -0.28);
    c.bezierCurveTo(0.5, -0.75, 0.95, -0.1, 0, 0.55);
    c.fill();
  },
  bag: (c) => {
    c.beginPath();
    c.arc(0, -0.22, 0.25, Math.PI, 0);
    c.stroke();
    c.fillRect(-0.48, -0.2, 0.96, 0.7);
  },
  bulb: (c) => {
    c.beginPath();
    c.arc(0, -0.15, 0.38, 0, Math.PI * 2);
    c.fill();
    c.fillRect(-0.17, 0.2, 0.34, 0.35);
  },
  sword: (c) => {
    c.beginPath();
    c.moveTo(0.5, -0.5);
    c.lineTo(-0.45, 0.45);
    c.moveTo(-0.42, 0.02);
    c.lineTo(-0.02, 0.42);
    c.stroke();
  },
  ghost: (c) => {
    c.beginPath();
    c.arc(0, -0.12, 0.42, Math.PI, 0);
    c.lineTo(0.42, 0.55);
    c.lineTo(0.14, 0.36);
    c.lineTo(-0.14, 0.55);
    c.lineTo(-0.42, 0.36);
    c.fill();
  },
  note: (c) => (dot(c, -0.28, 0.42, 0.22), dot(c, 0.42, 0.28, 0.22), path(c, [[-0.08, 0.42], [-0.08, -0.45], [0.62, -0.58], [0.62, 0.28]])),
  speaker: (c) => (path(c, [[-0.6, -0.18], [-0.3, -0.18], [0.02, -0.48], [0.02, 0.48], [-0.3, 0.18], [-0.6, 0.18]], true), arc(c, 0.05, 0.32), arc(c, 0.05, 0.6)),
  buzz: (c) => (path(c, [[-0.24, -0.5], [0.24, -0.5], [0.24, 0.5], [-0.24, 0.5]], true), path(c, [[-0.52, -0.26], [-0.52, 0.26]]), path(c, [[0.52, -0.26], [0.52, 0.26]])),
  cube: (c) => (path(c, [[0, -0.6], [0.52, -0.3], [0.52, 0.3], [0, 0.6], [-0.52, 0.3], [-0.52, -0.3], [0, -0.6]]), path(c, [[-0.52, -0.3], [0, 0], [0.52, -0.3]]), path(c, [[0, 0], [0, 0.6]])),
  tree: (c) => (path(c, [[0, -0.65], [0.5, 0.25], [-0.5, 0.25]], true), path(c, [[0, 0.25], [0, 0.62]])),
  drop: (c) => (c.beginPath(), c.moveTo(0, -0.62), c.bezierCurveTo(0.7, 0.1, 0.45, 0.6, 0, 0.6), c.bezierCurveTo(-0.45, 0.6, -0.7, 0.1, 0, -0.62), c.fill()),
};
const dot = (c, x, y, q) => (c.beginPath(), c.arc(x, y, q, 0, Math.PI * 2), c.fill());
const arc = (c, x, q) => (c.beginPath(), c.arc(x, 0, q, -0.75, 0.75), c.stroke());
function path(c, pts, full = false) {
  c.beginPath();
  pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (full) (c.closePath(), c.fill());
  else c.stroke();
}

function drawGlyph(r, name, x, y, rad, color) {
  roundRect(r, x - rad, y - rad, rad * 2, rad * 2, rad, color);
  if (!GLYPHS[name]) return;
  const c = r.ctx;
  c.save();
  c.translate(x, y);
  c.scale(rad, rad);
  c.fillStyle = c.strokeStyle = '#ffffff';
  c.lineWidth = 0.17;
  c.lineCap = c.lineJoin = 'round';
  GLYPHS[name](c);
  c.restore();
}

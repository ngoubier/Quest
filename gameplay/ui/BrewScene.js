import { Scene, drawPanel, roundRect, wrapText } from '../../engine/index.js';
import { btn, help, onTouch } from '../script/buttons.js';
import { amount, explain, measure, orderText, recipeText } from './brew.js';

// LE CHAUDRON — l'enfant mesure lui-même ses ingrédients, puis mélange (le calcul : brew.js).
// Une erreur ? Un nuage vert, une explication, et on recommence : rien n'est perdu.
// Haut/Bas : choisir l'ingrédient ; Gauche/Droite : une mesure de moins ou de plus ; Action : mélanger ; B : refermer.
// Ou les boutons à l'écran. onDone(true) quand c'est réussi, onDone(false) si on referme.

const CLOUD = 1.3; // secondes de nuage vert
const DONE = 1.7;

export class BrewScene extends Scene {
  constructor({ recipe, age = 8, turn = 0, onDone }) {
    super();
    this.closable = true;
    this.transparent = true;
    this.recipe = recipe;
    this.onDone = onDone;
    this.m = measure(recipe, age, turn);
    this.values = recipe.parts.map(() => 0);
    this.max = Math.max(...this.m.good, ...this.m.base) + 4;
    this.row = 0;
    this.tries = 0;
    this.message = null;
    this.t = 0;
    this.time = 0;
    this.state = 'measure'; // measure | cloud | done
  }

  get box() {
    const r = this.game.renderer;
    const w = Math.min(r.width - 8, 216);
    const h = Math.min(r.height - 8, 178);
    return { x: Math.round((r.width - w) / 2), y: Math.round((r.height - h) / 2), w, h };
  }

  /** −1 et +1 pour chaque ingrédient, puis Mélanger. */
  get buttons() {
    const b = this.box;
    const rows = this.recipe.parts.flatMap((_, i) => {
      const y = b.y + 62 + i * 30;
      return [
        { id: [i, -1], label: '−', x: b.x + b.w - 74, y, w: 22, h: 20 },
        { id: [i, 1], label: '+', x: b.x + b.w - 28, y, w: 22, h: 20 },
      ];
    });
    return [...rows, { id: 'mix', label: 'Mélanger', x: b.x + b.w / 2 - 36, y: b.y + b.h - 32, w: 72, h: 18 }];
  }

  change(i, d) {
    this.row = i;
    const v = Math.max(0, Math.min(this.max, this.values[i] + d));
    this.game.audio.play(v === this.values[i] ? 'menu_no' : 'menu_move');
    this.values[i] = v;
  }

  mix() {
    this.t = 0;
    if (this.values.every((v, i) => v === this.m.good[i])) {
      this.state = 'done';
      return this.game.audio.play('quiz_ok');
    }
    this.state = 'cloud';
    this.tries++;
    this.message = explain(this.recipe, this.m, this.values, this.tries);
    this.row = this.values.findIndex((v, i) => v !== this.m.good[i]);
    this.game.audio.play('boss_smoke');
  }

  finish(ok) {
    this.close();
    this.onDone?.(ok);
  }

  update(dt) {
    const i = this.input;
    this.t += dt;
    this.time += dt;
    if (this.state === 'done') {
      if (this.t > DONE || (this.t > 0.7 && i.validated())) this.finish(true);
      return;
    }
    if (this.state === 'cloud') {
      if (this.t > CLOUD) this.state = 'measure';
      return i.consumeTaps();
    }
    if (i.cancelled()) return this.finish(false);
    const n = this.recipe.parts.length;
    if (i.pressed('up')) this.row = (this.row + n - 1) % n;
    if (i.pressed('down')) this.row = (this.row + 1) % n;
    if (i.pressed('left')) this.change(this.row, -1);
    if (i.pressed('right')) this.change(this.row, 1);
    for (const b of this.buttons) {
      if (!i.tappedIn(b)) continue;
      i.consumeTaps();
      return b.id === 'mix' ? this.mix() : this.change(...b.id);
    }
    if (i.validated()) {
      i.consume('action');
      this.mix();
    }
  }

  draw(r) {
    const s = this.game.style;
    const b = this.box;
    const { recipe, m } = this;
    const cx = b.x + b.w / 2;
    const text = (t, x, y, o = {}) => r.text(t, x, y, { color: s.text, size: 8, font: s.font, ...o });
    r.withAlpha(0.7, () => r.rect(0, 0, r.width, r.height, '#000'));
    drawPanel(r, b.x, b.y, b.w, b.h, s);
    r.fitText(recipe.name, cx, b.y + 5, b.w - 10, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });
    // la page du grimoire
    roundRect(r, b.x + 6, b.y + 18, b.w - 12, 39, 5, '#d8bc80');
    roundRect(r, b.x + 7, b.y + 19, b.w - 14, 37, 4, '#f4e4b8');
    wrapText(recipeText(recipe, m), b.w - 22, (t) => r.measure(t, 8, s.font)).slice(0, 2).forEach((l, i) => text(l, cx, b.y + 21 + i * 10, { color: '#4a2c14', align: 'center' }));
    text(orderText(m), cx, b.y + 43, { color: '#8a1a5a', size: 9, bold: true, align: 'center' });
    // les mesures
    const dots = this.tries && m.stage === 'young';
    recipe.parts.forEach((p, i) => {
      const y = b.y + 62 + i * 30;
      if (i === this.row && this.state === 'measure' && !onTouch()) roundRect(r, b.x + 4, y - 4, b.w - 8, 28, 6, '#dcccf4');
      this.game.themes.current.sprites.objects.draw(r, p.icon, b.x + 7, y + 2);
      r.fitText(this.values[i] > 1 ? p.many : p.one, b.x + 26, y + (dots ? 1 : 6), b.w - 104, { color: '#35206b', size: 8, font: s.font });
      if (dots) this._dots(r, b.x + 26, y + 13, this.values[i], m.base[i] / m.from, b.w - 104);
      text(String(this.values[i]), b.x + b.w - 40, y + 3, { color: '#35206b', size: 13, bold: true, align: 'center' });
    });
    for (const o of this.buttons) {
      const mix = o.id === 'mix';
      roundRect(r, o.x, o.y + 1, o.w, o.h, 7, mix ? '#74225e' : '#3c2478');
      roundRect(r, o.x, o.y, o.w, o.h - 1, 7, mix ? '#c23a9a' : '#6a48c0');
      text(o.label, o.x + o.w / 2, o.y + (o.h - (mix ? 9 : 13)) / 2 - 1, { color: '#ffffff', size: mix ? 9 : 13, bold: true, align: 'center' });
    }
    // les fioles à remplir ; après une erreur, l'explication prend leur place
    const y0 = b.y + 61 + recipe.parts.length * 30;
    if (this.message) {
      const lines = wrapText(this.message, b.w - 22, (t) => r.measure(t, 7, s.font)).slice(0, 3);
      roundRect(r, b.x + 6, y0 - 5, b.w - 12, lines.length * 8 + 4, 4, '#dcf4c8');
      lines.forEach((l, i) => text(l, cx, y0 - 3 + i * 8, { size: 7, color: '#1c5a1c', align: 'center' }));
    } else for (let i = 0; i < m.want; i++) this._vial(r, cx + (i - (m.want - 1) / 2) * 15, y0 - 2);
    r.fitText(help('Touche + et −, puis Mélanger', `▲▼ : ingrédient · ◀▶ : mesure · ${btn('action')} : mélanger · ${btn('back')} : refermer`), cx, b.y + b.h - 11, b.w - 8, { color: s.dim, size: 6, font: s.font, align: 'center' });
    if (this.state === 'cloud') this._cloud(r, b);
    if (this.state === 'done') this._bravo(r, b, s);
  }

  /** Une petite fiole, qui se remplit avec ce que l'on verse (sans dire si c'est juste). */
  _vial(r, x, y) {
    const k = Math.min(1, this.values.filter((v) => v > 0).length / this.values.length);
    const shape = (c, d) => { c.beginPath(); c.moveTo(x - 2 + d, y); c.lineTo(x - 2 + d, y + 6); c.lineTo(x - 6 + d, y + 15 - d); c.lineTo(x + 6 - d, y + 15 - d); c.lineTo(x + 2 - d, y + 6); c.lineTo(x + 2 - d, y); c.closePath(); };
    const c = r.ctx;
    c.save();
    shape(c, 0);
    c.fillStyle = '#e8f0ff';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = this.recipe.color;
    c.fillRect(x - 7, y + 15 - k * 7, 14, k * 7);
    c.restore();
    c.strokeStyle = '#8a7ab8';
    c.lineWidth = 0.8;
    c.stroke();
    c.fillStyle = '#a87a4a';
    c.fillRect(x - 2, y - 2, 4, 2.5);
    c.restore();
  }

  /** Les gouttes versées, rangées par fiole : on voit combien il en faut encore. */
  _dots(r, x, y, n, per, w) {
    let at = x;
    for (let k = 0; k < n && at < x + w - 3; k++) {
      r.rect(at, y, 3, 3, this.recipe.color);
      at += k % per === per - 1 ? 8 : 4;
    }
  }

  _cloud(r, b) {
    const k = this.t / CLOUD;
    r.withAlpha(Math.min(1, k * 8) * (1 - Math.max(0, k - 0.6) / 0.4), () => {
      const c = r.ctx;
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const d = Math.sqrt(i / 26) * (0.35 + 0.65 * Math.min(1, k * 2.5));
        c.fillStyle = ['#5ac04a', '#7ad860', '#a0f080'][i % 3];
        c.beginPath();
        c.arc(b.x + b.w / 2 + Math.cos(a) * d * b.w * 0.44, b.y + b.h * 0.55 + Math.sin(a) * d * b.h * 0.36 - k * 8, 17 + (i % 4) * 4, 0, Math.PI * 2);
        c.fill();
      }
      r.text('Pouf !', b.x + b.w / 2, b.y + b.h * 0.5 - k * 8, { color: '#1c4a14', size: 18, font: this.game.style.font, bold: true, align: 'center' });
    });
  }

  _bravo(r, b, s) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h * 0.6;
    r.withAlpha(Math.min(1, this.t * 4) * 0.94, () => roundRect(r, b.x + 6, b.y + 60, b.w - 12, b.h - 66, 8, '#2a1a4a'));
    for (let i = 0; i < 16; i++) {
      const q = (this.t * 0.8 + i / 16) % 1;
      r.withAlpha(Math.sin(q * Math.PI), () => r.rect(Math.round(cx + Math.sin(i * 2.4 + q * 2) * (20 + (i % 5) * 9)), Math.round(cy + 26 - q * 58), 2, 2, i % 2 ? this.recipe.color : '#ffe08a'));
    }
    this.game.themes.current.sprites.objects.draw(r, this.recipe.icon, cx - 20, cy - 30, { scale: 2.5 });
    r.text('C’est réussi !', cx, cy + 14, { color: '#ffe08a', size: 11, font: s.font, bold: true, align: 'center' });
    r.fitText(this.recipe.parts.map((p, i) => amount(p, this.m.good[i])).join(', '), cx, cy + 29, b.w - 20, { color: '#ffffff', size: 8, font: s.font, align: 'center' });
  }
}

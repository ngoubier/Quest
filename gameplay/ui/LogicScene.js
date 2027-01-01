import { Scene, createRng, drawButton, drawNight, drawPanel, drawPic, drawStar, isTall, roundRect, roundStroke } from '../../engine/index.js';
import { KINDS, levelFor, makePuzzle } from '../logic/puzzles.js';
import { drawCell, drawPoly, drawScale, EMOJI, INKS } from '../logic/draw.js';
import { ENCHANTED, NEEDED, SERIES, STARS, coinsFor, finishSeries } from '../logic/rewards.js';

// LES ÉNIGMES DU HIBOU — choix du jeu (LogicMenuScene), puis une série de 5 énigmes (LogicScene).
// progress : { stars: { jeu: 0 à 3 } } ; onWin({ coins, star, object }) : le jeu donne ce qui est gagné.

const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };
const LOOK = { suite: ['🚂', 'Que vient-il après ?'], grille: ['🧩', 'La case qui manque'], intrus: ['🔎', 'Un seul est différent'], balance: ['⚖️', 'Qui pèse combien ?'], tourne: ['🌀', 'Des formes à tourner'] };
const GOOD = '#1c8a43';
const BAD = '#c92a47';

/** Objet enchanté dans son halo ; pas encore gagné : une ombre. Sans son image : un émoji. */
function drawEnchanted(r, pictures, o, x, y, z, { won = true, t = 0 } = {}) {
  const c = r.ctx;
  const g = c.createRadialGradient(x, y, z * 0.1, x, y, z * 0.75);
  g.addColorStop(0, won ? o.color : '#e6dcc6');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(x - z, y - z, z * 2, z * 2);
  c.save();
  if (!won) (c.filter = 'grayscale(1)'), (c.globalAlpha *= 0.35);
  if (!drawPic(r, pictures?.get(`moments/${o.id}`), x - z * 0.55, y - z * 0.55, z * 1.1)) r.text(o.icon, x, y + z * 0.05, { size: z * 0.72, font: EMOJI, align: 'center', baseline: 'middle' });
  c.restore();
  if (won) for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.5, k = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 2);
    r.withAlpha(k, () => drawStar(r, x + Math.cos(a) * z * 0.55, y + Math.sin(a) * z * 0.5, z * 0.09, '#fff6c8', '#e0a52a'));
  }
}

const stars = (r, x, y, n, q, gap) => { for (let i = 0; i < STARS; i++) drawStar(r, x + i * gap, y, q, i < n ? '#ffc53a' : '#e6dcc6', i < n ? '#cf8f12' : '#cbbd9d'); };

export class LogicMenuScene extends Scene {
  /** @param {{ progress: { stars: object }, age: number, coins: () => number, onWin: (won: object) => void, chooseClass?: boolean }} o  chooseClass : montrer les classes */
  constructor(o) {
    super();
    Object.assign(this, { closable: 'screen', index: 0, hits: [], t: 0, info: null }, o);
    if (o.closable === false) this.closable = false;
  }

  update(dt) {
    const i = this.input;
    this.t += dt;
    if (this.info) {
      if (this.t > 0.2 && (i.taps.length || i.validated() || i.cancelled())) (this.info = null), i.consumeTaps(), i.consume('action'), i.consume('start');
      return;
    }
    if (i.cancelled() && this.closable) return this.close();
    const kinds = Object.keys(KINDS);
    const move = (d) => ((this.index = (this.index + d + kinds.length) % kinds.length), (this.keys = true), this.game.audio.play('menu_move'));
    if (i.pressed('up') || i.pressed('left')) move(-1);
    if (i.pressed('down') || i.pressed('right')) move(1);
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit) return hit.go();
    if (i.validated()) (i.consume('action'), this._play(kinds[this.index]));
  }

  _play(kind) {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new LogicScene({ kind, age: this.age, progress: this.progress, onWin: this.onWin }));
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    const W = r.width, pad = 8;
    const title = s.titleFont ?? s.font;
    drawNight(r);
    this.hits = [];
    const owl = this.game.pictures?.get('portraits/owl');
    const oz = tall ? 34 : 24;
    drawPic(r, owl, pad, tall ? 5 : 2, oz);
    r.fitText('Les énigmes du hibou', pad + oz + 5, tall ? 9 : 4, W - oz - 40, { color: '#fff', size: tall ? 13 : 12, font: title, bold: true });
    const coins = `${this.coins()} €`;
    drawPic(r, this.game.pictures?.get('icons/coin'), pad + oz + 5, tall ? 25 : 16.5, tall ? 10 : 8);
    r.text(coins, pad + oz + 18, tall ? 25 : 16, { color: '#ffd35a', size: tall ? 9 : 8, font: s.font, bold: true });
    let y = tall ? 44 : 28;
    if (this.chooseClass) {
      const cw = (W - pad * 2 - 12) / 5, ch = tall ? 23 : 16;
      Object.entries(CLASSES).forEach(([a, label], k) => {
        const b = { x: pad + k * (cw + 3), y, w: cw, h: ch, go: () => ((this.age = Number(a)), this.game.audio.play('menu_move')) };
        this.hits.push(b);
        drawButton(r, b, label, { kind: Number(a) === this.age ? 'gold' : 'main', size: tall ? 10 : 8.5, font: s.font });
      });
      y += ch + (tall ? 7 : 5);
    }
    const foot = tall ? 24 : 13;
    const gap = tall ? 5 : 4;
    const kinds = Object.keys(KINDS);
    const cols = tall ? 1 : 5;
    const rows = kinds.length / cols;
    const h = Math.min(tall ? 58 : 130, (r.height - foot - y - gap * (rows - 1)) / rows);
    const w = (W - pad * 2 - gap * (cols - 1)) / cols;
    kinds.forEach((kind, k) => {
      const b = { x: pad + (k % cols) * (w + gap), y: y + Math.floor(k / cols) * (h + gap), w, h, go: () => this._play(kind) };
      const n = this.progress.stars[kind] ?? 0;
      const o = ENCHANTED[kind];
      const oh = tall ? { x: b.x + w - 48, y: b.y, w: 48, h } : { x: b.x, y: b.y + h * 0.56, w, h: h * 0.44 };
      this.hits.push({ ...oh, go: () => ((this.info = kind), (this.t = 0), this.game.audio.play('menu_move')) }, b);
      drawButton(r, b, '', { kind: 'plain', focus: this.keys && k === this.index });
      if (tall) {
        r.text(LOOK[kind][0], b.x + 6, b.y + h / 2 - 1, { size: 21, font: EMOJI, baseline: 'middle' });
        r.fitText(KINDS[kind], b.x + 36, b.y + h / 2 - 17, w - 88, { color: s.text, size: 11, font: s.font, bold: true });
        r.fitText(LOOK[kind][1], b.x + 36, b.y + h / 2 - 3, w - 88, { color: s.dim, size: 8, font: s.font });
        stars(r, b.x + 41, b.y + h / 2 + 13, n, 5, 13);
        roundRect(r, b.x + w - 49, b.y + 7, 1, h - 16, 0.5, '#e6dcc6');
        drawEnchanted(r, this.game.pictures, o, b.x + w - 25, b.y + h / 2 - 1, 28, { won: n >= STARS, t: this.t + k });
      } else {
        r.text(LOOK[kind][0], b.x + w / 2, b.y + h * 0.17, { size: h * 0.2, font: EMOJI, align: 'center', baseline: 'middle' });
        r.fitText(KINDS[kind], b.x + w / 2, b.y + h * 0.33, w - 6, { color: s.text, size: 8.5, font: s.font, bold: true, align: 'center' });
        stars(r, b.x + w / 2 - 11, b.y + h * 0.5, n, 4.5, 11);
        drawEnchanted(r, this.game.pictures, o, b.x + w / 2, b.y + h * 0.76, Math.min(30, h * 0.3), { won: n >= STARS, t: this.t + k });
      }
    });
    r.fitText(`${STARS} étoiles dans un jeu : son objet enchanté !`, W / 2, r.height - foot + (tall ? 7 : 2), W - 16, { color: '#fff', size: tall ? 8.5 : 7.5, font: s.font, bold: true, align: 'center' });
    if (this.info) this._drawInfo(r, s, title);
  }

  _drawInfo(r, s, title) {
    const o = ENCHANTED[this.info];
    const n = this.progress.stars[this.info] ?? 0;
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#1a0d3a'));
    const w = Math.min(176, r.width - 16), h = 128, x = (r.width - w) / 2, y = (r.height - h) / 2;
    drawPanel(r, x, y, w, h, s);
    drawEnchanted(r, this.game.pictures, o, x + w / 2, y + 35, 44, { won: true, t: this.t });
    r.fitText(o.name, x + w / 2, y + 64, w - 12, { color: s.accent, size: 13, font: title, bold: true, align: 'center' });
    r.fitText(o.power, x + w / 2, y + 83, w - 12, { color: s.text, size: 8.5, font: s.font, align: 'center' });
    r.fitText(n >= STARS ? 'Il est à toi !' : `Encore ${STARS - n} étoile${STARS - n > 1 ? 's' : ''} dans « ${KINDS[this.info]} »`, x + w / 2, y + 102, w - 12, { color: n >= STARS ? GOOD : s.dim, size: 8.5, font: s.font, bold: true, align: 'center' });
  }
}

export class LogicScene extends Scene {
  constructor({ kind, age, progress, onWin, rng = createRng(Date.now() % 1e9) }) {
    super();
    Object.assign(this, { closable: 'screen', kind, age, progress, onWin, rng, tries: [], hits: [], sel: 0, t: 0 });
    this.owned = (progress.stars[kind] ?? 0) >= STARS;
    this._next();
  }

  _next() {
    const i = this.tries.length;
    if (i === SERIES) return this._end();
    const level = levelFor(this.age, i, this.tries.map((t) => t === 0));
    do this.p = makePuzzle(this.kind, level, this.rng); while (this.last === this.p.prompt + JSON.stringify(this.p.view));
    this.last = this.p.prompt + JSON.stringify(this.p.view);
    this.wrong = []; // réponses déjà essayées
    this.phase = 'ask'; // ask, done, end
    this.sel = 0;
    this.t = 0;
  }

  _end() {
    this.phase = 'end';
    this.t = 0;
    this.won = finishSeries(this.progress, this.kind, this.tries);
    this.onWin?.(this.won);
    this.game.audio.play(this.won.star ? 'quest_done' : 'coin');
  }

  _try(k) {
    if (this.wrong.includes(k)) return;
    this.sel = k;
    if (k === this.p.answer) {
      this.tries.push(this.wrong.length);
      this.phase = 'done';
      this.game.audio.play('quiz_ok');
    } else {
      this.wrong.push(k);
      this.game.audio.play('quiz_ko');
      if (this.wrong.length === 2) (this.tries.push(null), (this.phase = 'done'));
    }
    this.t = 0;
  }

  update(dt) {
    const i = this.input;
    this.t += dt;
    if (i.cancelled()) return this.close();
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (this.phase === 'ask') {
      const n = this.p.options.length;
      const move = (d) => ((this.keys = true), (this.sel = (this.sel + d + n) % n), this.game.audio.play('menu_move'));
      if (i.pressed('left')) move(-1);
      if (i.pressed('right')) move(1);
      if (i.pressed('up')) move(-this.cols);
      if (i.pressed('down')) move(this.cols);
      if (hit) return this._try(hit.k);
      if (i.validated()) (i.consume('action'), this._try(this.sel));
    } else if (this.t > 0.25 && (hit || i.validated())) {
      i.consume('action');
      this.game.audio.play('menu_ok');
      if (this.phase === 'end') this.close();
      else this._next();
    }
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    const W = r.width, H = r.height, pad = 8;
    drawNight(r);
    this.hits = [];
    const title = s.titleFont ?? s.font;
    const iz = tall ? 21 : 16;
    roundRect(r, pad - 2, tall ? 6 : 3, iz, iz, 6, '#fff7e4');
    r.text(LOOK[this.kind][0], pad - 2 + iz / 2, (tall ? 6 : 3) + iz / 2 + 0.5, { size: iz * 0.66, font: EMOJI, align: 'center', baseline: 'middle' });
    r.fitText(KINDS[this.kind], pad + (tall ? 23 : 19), tall ? 9 : 5, tall ? W - 60 : 110, { color: '#fff', size: tall ? 15 : 12, font: title, bold: true });
    // une pastille par énigme
    const px = tall ? pad + 6 : W - 105, py = tall ? 36 : 12;
    for (let k = 0; k < SERIES; k++) {
      const t = this.tries[k];
      const now = k === this.tries.length || (this.phase === 'done' && k === this.tries.length - 1);
      if (t === 0) drawStar(r, px + k * 15, py, 6, '#ffc53a', '#cf8f12');
      else roundRect(r, px + k * 15 - 4.5, py - 4.5, 9, 9, 4.5, t === undefined ? (now ? '#ffffff' : 'rgba(255,255,255,.28)') : t === 1 ? '#c9b6ff' : '#8d75c9');
    }
    if (this.phase === 'end') return this._drawEnd(r, s, title);

    const top = tall ? 48 : 24;
    const foot = tall ? 62 : 37; // aide, explication, « Continuer »
    const box = { x: pad - 2, y: top, w: W - pad * 2 + 4, h: H - top - foot };
    drawPanel(r, box.x, box.y, box.w, box.h, s);
    const p = this.p;
    const lines = r.textBlock(p.prompt, W / 2, box.y + 6, box.w - 14, { color: s.text, size: tall ? 10.5 : 9.5, font: s.font, bold: true, align: 'center', lineHeight: 12.5 });
    const area = { x: box.x + 7, y: box.y + 8 + lines, w: box.w - 14, h: box.h - lines - 14 };
    if (p.view.type === 'none') this._options(r, s, area, 3);
    else if (tall) {
      const oh = p.options.length === 3 ? 58 : 106;
      const small = Math.min(oh, area.h * 0.52);
      this._view(r, s, { ...area, h: area.h - small - 6 });
      this._options(r, s, { ...area, y: area.y + area.h - small, h: small }, p.options.length === 3 ? 3 : 2);
    } else if (p.view.type === 'row') {
      const oh = Math.min(48, area.h * 0.5);
      this._view(r, s, { ...area, h: area.h - oh - 5 });
      this._options(r, s, { ...area, y: area.y + area.h - oh, h: oh }, 4);
    } else {
      const vw = area.w * 0.54;
      this._view(r, s, { ...area, w: vw });
      this._options(r, s, { ...area, x: area.x + vw + 8, w: area.w - vw - 8 }, 2);
    }
    this._foot(r, s, { x: pad, y: H - foot + 4, w: W - pad * 2, h: foot - 8 }, tall);
  }

  _foot(r, s, b, tall) {
    const size = tall ? 8.5 : 8;
    const say = (text, color, w) => r.textBlock(text, b.x, b.y + 1, w, { color, size, font: s.font, bold: true, lineHeight: size + 2.5, maxLines: tall ? 3 : 3 });
    if (this.phase === 'ask') return void (this.wrong.length ? say(`Pas tout à fait. ${this.p.clue}`, '#ffe3a0', b.w) : null);
    const ok = this.tries.at(-1) != null;
    const coins = coinsFor(this.tries.at(-1), this.owned);
    const label = ok ? `+${coins} €  Continuer` : 'Continuer';
    const btn = tall ? { x: b.x, y: b.y + b.h - 22, w: b.w, h: 22 } : { x: b.x + b.w - 92, y: b.y + 4, w: 92, h: 21 };
    this.hits.push(btn);
    say(`${ok ? 'Bravo !' : 'Voici la réponse.'} ${this.p.why}`, '#ffffff', tall ? b.w : b.w - 98);
    drawButton(r, btn, label, { kind: ok ? 'go' : 'main', size: 10, font: s.font });
  }

  _view(r, s, a) {
    const v = this.p.view;
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    const o = { font: s.font };
    const good = this.p.options[this.p.answer];
    const tile = (x, y, z, cell) => {
      const hole = !cell;
      const shown = hole && this.phase === 'done';
      roundRect(r, x + 1, y + 1, z - 2, z - 2, z * 0.16, shown ? '#dff5e4' : hole ? '#7c5ae0' : '#ffffff');
      roundStroke(r, x + 1, y + 1, z - 2, z - 2, z * 0.16, shown ? GOOD : hole ? '#4c2fa6' : '#e6d6b4', 1);
      drawCell(r, shown ? good : cell, x + z / 2, y + z / 2, z - 4, o);
    };
    if (v.type === 'row') {
      const n = v.cells.length;
      const cols = a.w / n < 28 && a.h > 64 ? 4 : n; // écran étroit : deux rangées
      const rows = Math.ceil(n / cols);
      const z = Math.min(a.w / cols, a.h / rows, 44);
      v.cells.forEach((c, i) => tile(cx - (cols * z) / 2 + (i % cols) * z, cy - (rows * z) / 2 + Math.floor(i / cols) * z, z, c));
    } else if (v.type === 'grid') {
      const z = Math.min(a.w / v.size, a.h / v.size, 52);
      v.cells.forEach((c, i) => tile(cx - (v.size * z) / 2 + (i % v.size) * z, cy - (v.size * z) / 2 + Math.floor(i / v.size) * z, z, c));
    } else if (v.type === 'scales') {
      const n = v.scales.length;
      const cols = n > 1 && a.h / n < 40 ? 2 : 1;
      const rows = Math.ceil(n / cols);
      const h = Math.min(74, a.h / rows), w = Math.min(a.w / cols, 170);
      v.scales.forEach((x, i) => drawScale(r, x, cx - (cols * w) / 2 + (i % cols) * w + (cols > 1 && i === n - 1 && n % 2 ? w / 2 : 0), cy - (rows * h) / 2 + Math.floor(i / cols) * h, w, h - 5, o));
    } else if (v.type === 'hole') {
      const z = Math.min(a.w, a.h, 125) / v.size;
      const [x0, y0] = [cx - (v.size * z) / 2, cy - (v.size * z) / 2];
      for (let y = 0; y < v.size; y++) for (let x = 0; x < v.size; x++) {
        const hole = v.hole.some((q) => q[0] === x && q[1] === y);
        const full = hole && this.phase === 'done';
        roundRect(r, x0 + x * z + 0.4, y0 + y * z + 0.4, z - 0.8, z - 0.8, z * 0.14, full ? INKS[v.c] : hole ? '#4a3a78' : '#e9d5a8');
      }
    } else {
      const z = Math.min(a.w, a.h, 92);
      roundRect(r, cx - z / 2, cy - z / 2, z, z, 9, '#ffffff');
      roundStroke(r, cx - z / 2, cy - z / 2, z, z, 9, '#7c5ae0', 1.6);
      drawPoly(r, v.cell, cx, cy, z * 0.8);
    }
  }

  _options(r, s, a, cols) {
    const { options, answer } = this.p;
    cols = this.cols = Math.min(cols, options.length);
    const rows = Math.ceil(options.length / cols), gap = 5;
    const w = Math.min(84, (a.w - gap * (cols - 1)) / cols), h = Math.min(70, (a.h - gap * (rows - 1)) / rows);
    const x0 = a.x + (a.w - cols * w - gap * (cols - 1)) / 2, y0 = a.y + (a.h - rows * h - gap * (rows - 1)) / 2;
    const wide = Math.max(3, ...options.flatMap((o) => o.poly ?? []).map((q) => Math.max(q[0], q[1]) + 1)); // toutes les formes à la même échelle
    options.forEach((o, k) => {
      const bad = this.wrong.includes(k);
      const good = this.phase === 'done' && k === answer;
      const shake = bad && k === this.sel && this.t < 0.35 ? Math.sin(this.t * 50) * 2 : 0;
      const b = { k, x: x0 + (k % cols) * (w + gap) + shake, y: y0 + Math.floor(k / cols) * (h + gap), w, h };
      if (this.phase === 'ask' && !bad) this.hits.push(b);
      drawButton(r, b, '', { kind: 'plain', focus: this.keys && this.phase === 'ask' && k === this.sel });
      if (good) (roundRect(r, b.x, b.y, w, h - 2, 7, '#dff5e4'), roundStroke(r, b.x, b.y, w, h - 1, 7, GOOD, 1.8));
      r.withAlpha(bad || (this.phase === 'done' && !good) ? 0.35 : 1, () => (o.poly ? drawPoly(r, o, b.x + w / 2, b.y + (h - 2) / 2, 0, (Math.min(w, h) - 9) / wide) : drawCell(r, o, b.x + w / 2, b.y + (h - 2) / 2, Math.min(w, h) - 5, { font: s.font })));
      if (bad) r.text('✕', b.x + w - 5, b.y + 3, { color: BAD, size: 10, font: s.font, bold: true, align: 'right' });
    });
  }

  _drawEnd(r, s, title) {
    const { coins, star, object } = this.won;
    const n = this.progress.stars[this.kind] ?? 0;
    const w = Math.min(190, r.width - 12), h = Math.min(object ? 190 : 156, r.height - 32), x = (r.width - w) / 2, y = Math.max(26, (r.height - h) / 2);
    const cx = x + w / 2;
    drawPanel(r, x, y, w, h, s);
    const first = this.tries.filter((t) => t === 0).length;
    const line = (t, yy, size, color, bold = true, f = s.font) => r.fitText(t, cx, yy, w - 14, { color, size, font: f, bold, align: 'center' });
    const btn = { x: x + 14, y: y + h - 32, w: w - 28, h: 22 };
    if (object) {
      const z = Math.min(56, h * 0.3) * Math.min(1, 0.4 + this.t * 1.6);
      line('Objet enchanté !', y + 9, 14, s.accent, true, title);
      drawEnchanted(r, this.game.pictures, object, cx, y + h * 0.36, z, { t: this.t });
      line(object.name, y + h * 0.55, 13, s.text, true, title);
      line(object.power, y + h * 0.55 + 18, 9, s.text);
      if (h > 170) line(`et ${coins} euro${coins > 1 ? 's' : ''}`, y + h * 0.55 + 33, 9, s.dim);
    } else {
      line(star ? 'Une étoile gagnée !' : first >= 2 ? 'Bien joué !' : 'Tu progresses !', y + 10, 14, s.accent, true, title);
      line(`${first} sur ${SERIES} du premier coup`, y + 32, 9.5, s.text);
      stars(r, cx - 28, y + 60, n, 11, 28);
      line(`+${coins} pièce${coins > 1 ? 's' : ''}`, y + 80, 12, '#a86b00');
      if (h > 140) line(n >= STARS ? 'Son objet enchanté est déjà à toi.' : star ? `Encore ${STARS - n} pour l’objet enchanté.` : `Il en faut ${NEEDED} du premier coup pour l’étoile.`, y + 99, 8, s.dim);
    }
    this.hits.push(btn);
    drawButton(r, btn, 'Continuer', { kind: 'go', size: 11, font: s.font });
  }
}

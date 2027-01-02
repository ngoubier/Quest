import { Scene, drawButton, drawPic, isTall, roundRect } from '../../engine/index.js';
import { help, onTouch } from '../script/buttons.js';

// CADENAS À CHIFFRES (coffre à code) : le coffre en gros plan, avec une roue par chiffre sur sa plaque.
// Haut/Bas : tourner la roue · Gauche/Droite : roue suivante · Action : ouvrir · B : annuler.
// Tactile : toucher au-dessus ou au-dessous d'un chiffre, ou faire glisser la roue, puis « Ouvrir ».
// `check(code)` dit si les chiffres (ex. '42') sont bons. Faux : le coffre tremble et on peut réessayer.
// Juste : le couvercle se lève, l'écran se ferme, puis onOk().
// Images : img/coffre/<look>_0 (fermé) à _8 (ouvert). La plaque du coffre y occupe toujours PLATE.

const PLATE = { x: 0.2245, y: 0.56, w: 0.5466, h: 0.38 }; // part de l'image
const RATIO = 1000 / 760; // hauteur / largeur de l'image
const TOP = 0.312; // haut du coffre fermé dans l'image
const MOUTH = 0.5; // hauteur de l'ouverture
const FRAMES = 8;
const STEP = Math.PI / 5; // angle entre deux chiffres
const GLOW = 0.4; // secondes : les chiffres s'allument, puis le couvercle se lève, puis on le voit ouvert
const LIFT = 0.6;
const REST = 0.45;
const LOOKS = {
  fernand: { frame: '#5a3408', edge: '#f8dc8c', face: '#6a3714', low: '#3d1d08' },
  bleu: { frame: '#3a4252', edge: '#f2f5fb', face: '#2c5c92', low: '#173758' },
};
const mod = (n) => ((Math.round(n) % 10) + 10) % 10;

export class DigitLockScene extends Scene {
  constructor({ digits = 2, title = 'Coffre à code', look = 'fernand', hint = '', check = () => true, onOk, onCancel } = {}) {
    super();
    Object.assign(this, { title, look, hint, check, onOk, onCancel });
    this.closable = 'screen';
    this.transparent = true;
    this.swipes = true; // un toucher compte au lever du doigt : glisser sur une roue ne la fait pas avancer d'un cran de plus
    this.turns = Array(digits).fill(0); // où la roue s'arrête (elle peut faire plusieurs tours)
    this.pos = Array(digits).fill(0); // où elle en est
    this.pressed = []; // flèche enfoncée : { k, by, t }
    this.cursor = 0;
    this.keys = false; // montrer la roue choisie au clavier
    this.shake = 0;
    this.opening = null;
    this.message = null;
  }

  get values() {
    return this.turns.map(mod);
  }

  enter() {
    for (let i = 0; i <= FRAMES; i++) this._pic(i);
    const c = this.game.canvas;
    if (!c?.addEventListener) return;
    const at = (e) => {
      const b = c.getBoundingClientRect();
      return { x: ((e.clientX - b.left) * this.game.width) / b.width, y: ((e.clientY - b.top) * this.game.height) / b.height };
    };
    const down = (e) => {
      const p = at(e);
      const k = this.opening ? -1 : this.turns.findIndex((_, i) => inside(p, this.zone(i)));
      if (k >= 0 && !this.drag) this.drag = { k, y: p.y, from: this.turns[k], id: e.pointerId, moved: false };
    };
    const move = (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id || this.opening) return;
      const dy = at(e).y - d.y;
      if (!d.moved && Math.abs(dy) < 5) return;
      d.moved = true;
      this.cursor = d.k;
      const free = d.from + dy / (this.wheel(d.k).h * 0.34); // le chiffre du dessus descend avec le doigt
      this.pos[d.k] = free;
      if (Math.round(free) !== this.turns[d.k]) this._turn(d.k, Math.round(free));
    };
    const up = (e) => e.pointerId === this.drag?.id && (this.drag = null);
    this.listeners = [[c, 'pointerdown', down], [globalThis, 'pointermove', move], [globalThis, 'pointerup', up], [globalThis, 'pointercancel', up]];
    for (const [el, type, fn] of this.listeners) el.addEventListener(type, fn);
  }

  exit() {
    for (const [el, type, fn] of this.listeners ?? []) el.removeEventListener(type, fn);
    this.listeners = null;
  }

  onDrag() {} // glissé de côté : rien

  _pic(i) {
    return this.game.pictures?.get(`coffre/${this.look}_${i}`) ?? null;
  }

  // ---------------------------------------------------------------- mise en page
  /** L'image du coffre (fermé, elle commence plus bas que son haut : place du couvercle levé). */
  get chest() {
    const r = this.game.renderer;
    const tall = isTall(r);
    const room = r.height - (tall ? 130 : 52);
    const w = Math.min(r.width - 12, room / ((1 - TOP) * RATIO), 230);
    const h = w * RATIO;
    const seen = h * (1 - TOP);
    const y = tall ? (r.height - seen) / 2 + 2 : 25;
    return { x: (r.width - w) / 2, y: y - h * TOP, w, h, top: y, bottom: y + seen };
  }

  get plate() {
    const c = this.chest;
    return { x: c.x + PLATE.x * c.w, y: c.y + PLATE.y * c.h, w: PLATE.w * c.w, h: PLATE.h * c.h };
  }

  /** La fenêtre d'une roue, dans la plaque. */
  wheel(i) {
    const p = this.plate;
    const n = this.turns.length;
    const gap = p.w * 0.06;
    const w = Math.min(p.w * 0.35, (p.w * 0.8 - gap * (n - 1)) / n);
    const h = p.h * 0.5;
    return { x: p.x + p.w / 2 - (n * w + (n - 1) * gap) / 2 + i * (w + gap), y: p.y + (p.h - h) / 2, w, h };
  }

  arrow(i, by) {
    const w = this.wheel(i);
    const h = this.plate.h * 0.175;
    return { x: w.x, y: by > 0 ? w.y - h - this.plate.h * 0.035 : w.y + w.h + this.plate.h * 0.035, w: w.w, h };
  }

  /** Tout ce qui fait tourner une roue au doigt : sa flèche du haut, elle-même, sa flèche du bas. */
  zone(i) {
    const p = this.plate;
    const w = this.wheel(i);
    const side = p.w * 0.03;
    return { x: w.x - side, y: p.y - 2, w: w.w + side * 2, h: p.h + 4 };
  }

  get okButton() {
    const r = this.game.renderer;
    const c = this.chest;
    const tall = isTall(r);
    const w = tall ? 120 : 84;
    return { x: (r.width - w) / 2, y: c.bottom + (tall ? 10 : 4), w, h: tall ? 27 : 19 };
  }

  // ---------------------------------------------------------------- jeu
  _turn(k, to) {
    this.turns[k] = to;
    this.message = null;
    this.game.audio.play('menu_move');
  }

  change(k, by) {
    this.cursor = k;
    this.pressed = [{ k, by, t: 0.14 }];
    this._turn(k, this.turns[k] + by);
  }

  submit() {
    this.drag = null;
    if (this.check(this.values.join(''))) {
      this.opening = { t: 0 };
      this.closable = false;
      this.message = 'Clic ! C’est le bon code !';
      return this.game.audio.play('unlock');
    }
    this.shake = 0.45;
    this.message = `Ce n’est pas le bon code.${this.hint ? ` ${this.hint}` : ''}`;
    this.game.audio.play('menu_no');
  }

  update(dt) {
    const i = this.input;
    this.shake = Math.max(0, this.shake - dt);
    this.pressed = this.pressed.filter((p) => (p.t -= dt) > 0);
    this.turns.forEach((to, k) => {
      if (this.drag?.moved && this.drag.k === k) return;
      const d = to - this.pos[k];
      this.pos[k] = Math.abs(d) < 0.004 ? to : this.pos[k] + d * (1 - Math.exp(-dt * 18));
    });
    if (this.opening) {
      const o = this.opening;
      const was = o.t;
      o.t += dt;
      i.consumeTaps();
      for (const a of ['action', 'start', 'secondary', 'confirm']) i.consume(a);
      if (was < GLOW && o.t >= GLOW) this.game.audio.play('chest');
      if (o.t >= GLOW + LIFT + REST) (this.close(), this.onOk?.());
      return;
    }
    if (i.cancelled()) {
      this.close();
      return this.onCancel?.();
    }
    const n = this.turns.length;
    const side = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    const by = (i.pressed('up') ? 1 : 0) - (i.pressed('down') ? 1 : 0);
    if (side) (this.cursor = (this.cursor + side + n) % n), this.game.audio.play('menu_move');
    if (by) this.change(this.cursor, by);
    if (side || by) this.keys = true;
    if (i.takeTap(this.okButton)) return this.submit();
    for (let k = 0; k < n; k++) {
      const z = this.zone(k);
      const t = i.taps.find((p) => inside(p, z));
      if (t) (i.consumeTaps(), (this.keys = false), this.change(k, t.y < z.y + z.h / 2 ? 1 : -1));
    }
    if (i.validated()) {
      i.consume('action');
      this.submit();
    }
  }

  // ---------------------------------------------------------------- dessin
  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    const ctx = r.ctx;
    r.withAlpha(0.9, () => r.rect(0, 0, r.width, r.height, '#150a30'));
    const c = this.chest;
    const o = this.opening;
    const lift = o ? clamp01((o.t - GLOW) / LIFT) : 0;
    const open = lift * lift * (3 - 2 * lift);
    // lueur derrière le coffre
    glow(ctx, r.width / 2, c.top + (c.bottom - c.top) * 0.45, c.w * 0.85, `rgba(255,190,90,${0.2 + open * 0.3})`);

    const words = 1 - clamp01(open * 3); // le couvercle levé prend la place du titre
    const light = s.onDark ?? { text: '#fff', dim: '#ddd', accent: '#ffd35a' };
    const say = this.message ?? help('Fais tourner les roues, puis ouvre.', 'Flèches : tourner les roues');
    const ts = tall ? 14 : 11;
    const ms = tall ? 9 : 7;
    r.withAlpha(words, () => {
      r.fitText(this.title, r.width / 2, tall ? c.top - 46 : 3, r.width - 50, { color: light.accent, size: ts, font: s.titleFont ?? s.font, bold: true, align: 'center' });
      if (tall) r.textBlock(say, r.width / 2, c.top - 27, r.width - 16, { color: light.text, size: ms, lineHeight: 11, maxLines: 2, font: s.font, bold: true, align: 'center' });
      else r.fitText(say, r.width / 2, 15.5, r.width - 40, { color: light.text, size: ms, font: s.font, bold: true, align: 'center' });
    });

    ctx.save();
    if (this.shake > 0) ctx.translate(Math.sin(this.shake * 55) * this.shake * 7, 0);
    const f = open * FRAMES;
    const a = Math.floor(f);
    const shut = drawPic(r, this._pic(a), c.x, c.y, c.w, c.h);
    if (!shut) roundRect(r, c.x, c.top, c.w, c.bottom - c.top, 8, '#8a5226'); // image pas encore chargée
    if (f > a) r.withAlpha(f - a, () => drawPic(r, this._pic(a + 1), c.x, c.y, c.w, c.h));
    const lit = o ? clamp01(o.t / 0.25) : 0;
    this.turns.forEach((_, k) => this._drawWheel(r, k, lit));
    ctx.restore();
    if (open > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(r.width / 2, c.y + c.h * MOUTH);
      ctx.scale(1, 0.5);
      glow(ctx, 0, 0, c.w * 0.62, `rgba(255,200,90,${0.75 * open})`);
      ctx.restore();
    }
    if (!o) {
      const b = this.okButton;
      drawButton(r, b, 'Ouvrir', { kind: 'go', size: tall ? 12 : 9.5, font: s.font });
    }
  }

  _drawWheel(r, k, lit) {
    const ctx = r.ctx;
    const look = LOOKS[this.look] ?? LOOKS.fernand;
    const w = this.wheel(k);
    const s = this.game.style;
    const u = w.w / 30; // épaisseurs, pour une roue de 30
    const chosen = k === this.cursor && !lit && (this.keys || !onTouch());
    // cadre et creux
    if (chosen) roundRect(r, w.x - 3.6 * u, w.y - 3.6 * u, w.w + 7.2 * u, w.h + 7.2 * u, 6 * u, '#ffffff');
    roundRect(r, w.x - 2 * u, w.y - 2 * u, w.w + 4 * u, w.h + 4 * u, 5 * u, look.edge);
    roundRect(r, w.x - u, w.y - u, w.w + 2 * u, w.h + 2 * u, 4 * u, look.frame);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, w.h, 3 * u);
    ctx.clip();
    // la roue d'ivoire, éclairée au milieu
    const cy = w.y + w.h / 2;
    const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    for (const [t, col] of [[0, '#4a3620'], [0.14, '#a08a64'], [0.34, '#eadcb8'], [0.5, '#fffaea'], [0.66, '#e6d7b0'], [0.86, '#94805a'], [1, '#3e2c18']]) g.addColorStop(t, col);
    ctx.fillStyle = g;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    if (lit) (ctx.fillStyle = `rgba(255,205,80,${0.55 * lit})`), ctx.fillRect(w.x, w.y, w.w, w.h);
    const R = w.h * 0.56;
    const size = w.h * 0.56;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${size}px ${s.titleFont ?? s.font}`;
    const p = this.pos[k];
    for (let n = Math.floor(p) - 2; n <= Math.ceil(p) + 2; n++) {
      const a = (n - p) * STEP * 1.25; // le chiffre suivant attend au-dessus
      const flat = Math.cos(a);
      if (flat < 0.08) continue;
      // rainure entre deux chiffres
      const b = a + STEP * 0.625;
      if (Math.cos(b) > 0.05) {
        const y = cy - R * Math.sin(b);
        ctx.fillStyle = 'rgba(70,45,15,.4)';
        ctx.fillRect(w.x, y, w.w, 0.8 * u * Math.cos(b) + 0.2);
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        ctx.fillRect(w.x, y + 0.8 * u * Math.cos(b) + 0.2, w.w, 0.5 * u);
      }
      ctx.save();
      ctx.translate(w.x + w.w / 2, cy - R * Math.sin(a));
      ctx.scale(1, flat);
      ctx.globalAlpha *= 0.35 + 0.65 * Math.max(0, flat) ** 3;
      ctx.fillStyle = lit ? '#7a3c00' : '#2c180a';
      ctx.fillText(String(mod(n)), 0, size * 0.05);
      ctx.restore();
    }
    // ombre du cadre sur la roue
    const sh = ctx.createLinearGradient(w.x, 0, w.x + w.w, 0);
    for (const [t, al] of [[0, 0.42], [0.13, 0], [0.9, 0], [1, 0.3]]) sh.addColorStop(t, `rgba(40,20,5,${al})`);
    ctx.fillStyle = sh;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.restore();
    // repères : le chiffre choisi est entre les deux pointes
    for (const q of [-1, 1]) {
      const x = q < 0 ? w.x - u : w.x + w.w + u;
      tri(ctx, [x, cy - 4 * u], [x, cy + 4 * u], [x - q * 5 * u, cy], look.edge, look.frame, u * 0.8);
    }
    if (this.opening) return;
    for (const by of [1, -1]) {
      const b = this.arrow(k, by);
      const d = this.pressed.some((x) => x.k === k && x.by === by) ? 1.2 * u : 0;
      const rad = b.h * 0.42;
      roundRect(r, b.x, b.y + 0.6 * u, b.w, b.h + 1.2 * u, rad, look.frame);
      roundRect(r, b.x, b.y + d, b.w, b.h, rad, look.edge);
      roundRect(r, b.x + u, b.y + u + d, b.w - 2 * u, b.h - 2 * u, rad - u, look.low);
      roundRect(r, b.x + u, b.y + u + d, b.w - 2 * u, (b.h - 2 * u) * 0.8, rad - u, look.face);
      const mx = b.x + b.w / 2;
      const my = b.y + b.h / 2 + d;
      const q = b.h * 0.26;
      tri(ctx, [mx - q * 1.35, my + by * q * 0.8], [mx + q * 1.35, my + by * q * 0.8], [mx, my - by * q], '#fff4d2');
    }
  }
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const inside = (p, b) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;

function tri(ctx, a, b, c, fill, edge = null, t = 1) {
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.closePath();
  ctx.lineJoin = 'round';
  if (edge) (ctx.strokeStyle = edge), (ctx.lineWidth = t * 2), ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

function glow(ctx, x, y, rad, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, color);
  g.addColorStop(1, color.replace(/,[\d.e-]+\)$/, ',0)'));
  ctx.fillStyle = g;
  ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

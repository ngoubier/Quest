import { Scene, isTall, wrapText, roundRect, drawButton, drawPic, drawStar } from '../../engine/index.js';
import { formatText } from '../script/text.js';

// GRANDS MOMENTS : trésor, pierre magique, boss vaincu, quête réussie, défaite, fin de l'aventure.
// Tout l'écran : un titre, une grande image, le personnage du joueur, un cadre qui dit ce qu'on a gagné et la suite.
// L'image s'ouvre une fois, les confettis tombent une fois ; ensuite, plus rien ne bouge.
//
//   new MomentScene(adv, {
//     title: 'Trésor trouvé !', tone: 'gold',        // couleurs du fond (TONES) ou [haut, bas, rayons]
//     pic: 'moments/bow',                            // grande image (game.pictures) ; `icon` : dessin de secours (planche objects)
//     duo: 'beaten' | 'friend',                      // l'image est un personnage, à côté du héros : boss vaincu (penché, étoiles) ou ami
//     hero: 'win' | 'ko' | null, stones: ['givre'],  // les pierres déjà trouvées, en rang
//     name: 'Arc', text: '…', next: 'Va voir Basile', stats: [{ icon, value, label }],
//     sound: 'moment_treasure', buttons: [{ label, kind, enabled, onSelect }],
//   })

export const TONES = {
  gold: ['#8a5ae8', '#3a2288', '#ffd86a'],
  stone: ['#4a3ab0', '#1c1450', '#bfe8ff'],
  boss: ['#f0704a', '#6a1c4a', '#ffd86a'],
  quest: ['#3fb489', '#1a4f6a', '#e8ffb0'],
  sky: ['#5ab4f4', '#8a6ae0', '#ffffff'],
  night: ['#3a3f7a', '#15163a', '#8a92d8'],
};
const CONFETTI = ['#ffc53a', '#ef3f5b', '#36b35a', '#4aa8ff', '#ffffff', '#ff8ad0'];
const TAU = Math.PI * 2;
const INK = '#35206b';
const pop = (k) => (k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); // dépasse un peu, puis se pose

export class MomentScene extends Scene {
  constructor(adv, { title, tone = 'gold', pic = null, icon = null, loot = null, duo = null, hero = 'win', stones = null, allStones = [], name = '', text = '', next = '', stats = null, sound = null, confetti = true, music = 0.25, buttons = null, onDone = null }) {
    super();
    Object.assign(this, { adv, title, pic, icon, loot, duo, heroPose: hero, stones, allStones, name, text, next, stats, sound, confetti, onDone });
    this.tone = Array.isArray(tone) ? tone : TONES[tone];
    this.musicLevel = music;
    this.buttons = buttons ?? [{ label: 'Continuer', kind: 'go' }];
    this.sel = 0;
    this.hits = [];
    this.t = 0;
  }

  enter() {
    this.game.pictures?.get(this.heroPic); // chargées d'avance
    if (this.pic) this.game.pictures?.get(this.pic);
    if (this.loot) this.game.pictures?.get(this.loot);
    if (this.sound) this.game.audio.play(this.sound);
  }

  get heroPic() {
    return `moments/${this.adv.state.profile?.sex === 'f' ? 'f' : 'g'}_${this.heroPose ?? 'win'}`;
  }

  _enabled(b) {
    return b.enabled?.() ?? true;
  }

  _choose(b) {
    if (!this._enabled(b)) return void this.game.audio.play('menu_no');
    this.game.audio.play('menu_ok');
    if (b.onSelect) return b.onSelect(this);
    this.close();
    this.onDone?.();
  }

  update(dt) {
    const i = this.input;
    this.t += dt;
    // Un doigt déjà en train de frapper ne ferme pas l'écran avant qu'on l'ait vu.
    if (this.t < 0.6) return void i.consumeTaps();
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit) return this._choose(hit.button);
    const n = this.buttons.length;
    const d = (i.pressed('down') || i.pressed('right') ? 1 : 0) - (i.pressed('up') || i.pressed('left') ? 1 : 0);
    if (d && n > 1) {
      this.sel = (this.sel + d + n) % n;
      this.game.audio.play('menu_move');
    }
    const only = n === 1 && i.cancelled(); // un seul bouton : « annuler » continue aussi
    if (i.validated() || only) {
      i.consume('action');
      i.consume('start');
      this._choose(this.buttons[this.sel]);
    }
  }

  // ------------------------------------------------------------------ dessin
  draw(r) {
    const s = this.game.style;
    const title = s.titleFont ?? s.font;
    const tall = isTall(r);
    const W = r.width;
    const H = r.height;
    // Le cadre d'abord : l'image prend la place qui reste.
    const pw = tall ? W - 14 : Math.min(W * 0.5, 190);
    const panel = this._layout(r, pw, tall, title);
    panel.x = tall ? 7 : W - pw - 8;
    panel.y = tall ? H - panel.h - 8 : Math.max(26, Math.min(H - panel.h - 6, 28 + (H - 28 - panel.h) / 2));
    const top = tall ? 38 : 26;
    const box = tall ? { x: 0, y: top, w: W, h: panel.y - top - 4 } : { x: 0, y: top, w: panel.x, h: H - top - 4 };

    const [hi, lo, ray] = this.tone;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h * 0.42;
    this._background(r, hi, lo, ray, cx, cy);
    r.fitText(this.title, W / 2, tall ? 12 : 4, W - 16, { color: '#ffffff', size: tall ? 21 : 17, minSize: 11, font: title, bold: true, align: 'center', shadow: 'rgba(30,10,60,.55)' });
    this._picture(r, box, cx);
    if (this.confetti) this._confetti(r);
    this._panel(r, panel, title);
  }

  _background(r, hi, lo, ray, cx, cy) {
    const c = r.ctx;
    const R = Math.hypot(r.width, r.height);
    const g = c.createRadialGradient(cx, cy, 4, cx, cy, R * 0.75);
    g?.addColorStop?.(0, hi);
    g?.addColorStop?.(1, lo);
    r.rect(0, 0, r.width, r.height, lo);
    r.rect(0, 0, r.width, r.height, g ?? lo);
    if (!this.confetti) return; // défaite : ni rayons, ni fête
    const k = Math.min(1, this.t / 0.5);
    c.save();
    c.globalAlpha = 0.17;
    c.fillStyle = ray;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.12;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a - 0.12) * R * k, cy + Math.sin(a - 0.12) * R * k);
      c.lineTo(cx + Math.cos(a + 0.12) * R * k, cy + Math.sin(a + 0.12) * R * k);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  _shadow(r, x, y, w) {
    const c = r.ctx;
    c.beginPath();
    c.ellipse(x, y, w, w * 0.2, 0, 0, TAU);
    c.fillStyle = 'rgba(20,8,50,.32)';
    c.fill();
  }

  /** La grande image et le personnage du joueur : l'objet au-dessus de ses mains, ou le boss derrière lui. */
  _picture(r, box, cx) {
    const pics = this.game.pictures;
    const pic = this.pic && pics?.get(this.pic);
    const hero = this.heroPose && pics?.get(this.heroPic);
    const k = Math.max(0.01, pop(Math.min(1, this.t / 0.45)));
    const base = box.y + box.h;
    const place = (img, x, y, size, turn = 0) => {
      const c = r.ctx;
      c.save();
      c.translate(x, y);
      if (turn) c.rotate(turn);
      drawPic(r, img, -size / 2, -size / 2, size);
      c.restore();
    };
    if (this.duo) {
      const beaten = this.duo === 'beaten';
      const b = Math.min(box.w * 0.8, box.h * 0.82);
      const x = cx + (hero ? b * 0.2 : 0);
      const base = box.y + box.h - Math.max(0, (box.h - b * 1.15) / 2); // au milieu de la place libre
      const y = base - b * 0.54;
      this._shadow(r, x, base - b * 0.08, b * (beaten ? 0.4 : 0.24));
      if (pic) place(pic, x, y, b, (beaten ? 0.2 : 0) * Math.min(1, this.t / 0.6));
      for (let i = 0; beaten && i < 3; i++) {
        const a = this.t * 2.4 + (i * TAU) / 3;
        drawStar(r, x + b * 0.1 + Math.cos(a) * b * 0.26, y - b * 0.47 + Math.sin(a) * b * 0.06, b * 0.05, '#ffe27a', '#b0700a');
      }
      if (!hero) return;
      const h = b * 0.72;
      this._shadow(r, cx - b * 0.36, base - h * 0.05, h * 0.2);
      place(hero, cx - b * 0.36, base - h * 0.5, h);
      return;
    }
    if (this.heroPose === 'ko') {
      const h = Math.min(box.w * 0.95, box.h) * 0.92;
      this._shadow(r, cx, base - h * 0.14, h * 0.34);
      if (hero) place(hero, cx, base - h * 0.5, h);
      return;
    }
    // l'objet brille au-dessus du personnage qui lève les bras
    const rows = this.stones ? 20 : 0;
    const h = hero ? Math.min(box.w * 0.8, (box.h - rows) * 0.62) : 0;
    const size = Math.min(box.w * 0.62, box.h - rows - h * 0.86);
    const y = base - rows - h * 0.88 - size * 0.5;
    if (hero) {
      this._shadow(r, cx, base - rows - h * 0.05, h * 0.2);
      place(hero, cx, base - rows - h * 0.5, h);
    }
    if (pic) place(pic, cx, y, size * 1.12 * k);
    else if (this.icon) {
      const q = Math.max(1, Math.floor((size * 0.8) / 16));
      this.game.themes?.current?.sprites.objects.draw(r, this.icon, cx - 8 * q, y - 8 * q, { scale: q });
      // un coffre au trésor n'est jamais montré vide : `loot` est l'image qui le remplit
      const coin = this.loot && this.game.pictures?.get(this.loot);
      if (coin) for (const [a, b] of [[-3, -3.1], [0, -3.3], [3, -3.1], [-4, -1.5], [-1.5, -1.7], [1.5, -1.7], [4, -1.5]]) drawPic(r, coin, cx + (a - 1.7) * q, y + (b - 1.7) * q, 3.4 * q);
    }
    if (this.stones) this._stones(r, cx, base - 10, Math.min(17, box.w / 8));
  }

  /** Les pierres du royaume, en rang : celles qu'on a brillent. */
  _stones(r, cx, y, size) {
    const all = this.allStones;
    all.forEach((id, i) => {
      const x = cx + (i - (all.length - 1) / 2) * size * 1.2;
      const got = this.stones.includes(id);
      if (got) drawPic(r, this.game.pictures?.get(`moments/stone_${id}`), x - size * 0.7, y - size * 0.7, size * 1.4);
      else roundRect(r, x - size * 0.3, y - size * 0.3, size * 0.6, size * 0.6, size * 0.3, 'rgba(255,255,255,.2)');
    });
  }

  _confetti(r) {
    if (this.t > 2.4) return;
    const c = r.ctx;
    for (let k = 0; k < 60; k++) {
      const v = 0.6 + ((k * 37) % 29) / 34;
      const y = -10 + r.height * v * this.t * 0.7 - ((k * 13) % 50);
      if (y < -6) continue;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, (2.4 - this.t) * 2));
      c.translate((((k * 61) % 97) / 97) * r.width + Math.sin(this.t * 4 + k) * 4, y);
      c.rotate(this.t * 4 + k);
      c.fillStyle = CONFETTI[k % CONFETTI.length];
      c.fillRect(-2, -1.2, 4, 2.4);
      c.restore();
    }
  }

  /** Mesure le cadre du texte (lignes, chiffres, boutons). */
  _layout(r, w, tall, title) {
    const s = this.game.style;
    const fmt = (t) => formatText(t ?? '', { state: this.adv.state, word: (k, p) => this.game.themes.word(k, p) });
    const wrap = (t, size, bold) => (t ? wrapText(fmt(t), w - 20, (x) => r.measure(x, size, s.font, bold)) : []);
    const ts = tall ? 8.5 : 7.5;
    const lh = ts * 1.32;
    const nameSize = tall ? 14 : 12;
    const name = this.name ? wrapText(fmt(this.name), w - 16, (x) => r.measure(x, nameSize, title, true)).slice(0, 2) : [];
    const text = wrap(this.text, ts);
    const next = wrap(this.next, ts, true);
    const nh = name.length ? name.length * nameSize * 1.15 + 3 : 0;
    const sh = this.stats ? (tall ? 30 : 26) : 0;
    const bh = tall ? 25 : 19;
    const nx = next.length ? next.length * lh + 8 : 0;
    const h = 9 + nh + text.length * lh + nx + sh + this.buttons.length * (bh + 4) + 7;
    return { w, h, name, nameSize, text, next, nh, sh, bh, nx, ts, lh, title };
  }

  _panel(r, p, title) {
    const s = this.game.style;
    const mid = p.x + p.w / 2;
    roundRect(r, p.x, p.y + 2.5, p.w, p.h, 11, 'rgba(20,8,50,.4)');
    roundRect(r, p.x, p.y, p.w, p.h, 11, '#fff7e4');
    let y = p.y + 9;
    p.name.forEach((l, i) => r.fitText(l, mid, y - 1 + i * p.nameSize * 1.15, p.w - 14, { color: INK, size: p.nameSize, minSize: 8, font: title, bold: true, align: 'center' }));
    y += p.nh;
    for (const l of p.text) (r.text(l, mid, y, { color: '#4a3a68', size: p.ts, font: s.font, align: 'center' }), (y += p.lh));
    if (p.next.length) {
      roundRect(r, p.x + 6, y + 1, p.w - 12, p.nx - 2, 6, '#ece2fb');
      for (const [i, l] of p.next.entries()) r.text(l, mid, y + 3.5 + i * p.lh, { color: '#4c2fa6', size: p.ts, font: s.font, bold: true, align: 'center' });
      y += p.nx;
    }
    if (this.stats) {
      const n = this.stats.length;
      const cw = (p.w - 12) / n;
      this.stats.forEach((k, i) => {
        const x = p.x + 6 + cw * (i + 0.5);
        const icon = 13;
        const vw = r.measure(String(k.value), 11, title, true);
        drawPic(r, this.game.pictures?.get(k.icon), x - (icon + 2 + vw) / 2, y + 2, icon);
        r.text(String(k.value), x - (icon + 2 + vw) / 2 + icon + 2, y + 2.5, { color: INK, size: 11, font: title, bold: true });
        r.fitText(k.label, x, y + 17, cw - 2, { color: '#6a5a88', size: 6.5, minSize: 5, font: s.font, align: 'center' });
      });
      y += p.sh;
    }
    y += 4;
    this.hits = this.buttons.map((button, i) => {
      const b = { x: p.x + 10, y: y + i * (p.bh + 4), w: p.w - 20, h: p.bh, button };
      const on = this._enabled(button);
      drawButton(r, b, button.label, { kind: on ? (button.kind ?? 'plain') : 'off', size: button.kind === 'go' ? 12 : 9, font: title, focus: this.sel === i && this.buttons.length > 1 });
      return b;
    });
  }
}

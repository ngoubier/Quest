import { Scene, Speech, drawButton, isTall, roundRect } from '../../engine/index.js';
import { QUIZ, drawQuizBack } from '../quiz/look.js';
import { SUBJECTS } from '../quiz/QuestionBank.js';
import { QuizScene } from '../quiz/QuizScene.js';
import { MessageScene } from './message.js';
import { onTouch } from '../script/buttons.js';
import { QuizProgressScene } from './QuizProgressScene.js';
import { drawFace } from './face.js';

// MODE QUIZ : on choisit sa classe, une matière, puis un thème ; une série de 10 questions à choix multiples commence.
// Premier écran : les matières. Deuxième : les thèmes d'une matière. Au retour d'une série, les barres ont avancé.
// En haut : le joueur (le toucher en change). En bas : « Mes progrès » (QuizProgressScene.js).
// Flèches : choisir · A : ouvrir · B ou la croix : retour. Au doigt : tout se touche.

const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";
export const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };
export const LOOK = {
  maths: ['🧮', '#7c5ae0'], francais: ['📖', '#ef5f7f'], dictee: ['✏️', '#f0913a'], histoire: ['🏰', '#d99a2b'],
  images: ['🗺️', '#3f9be0'], ecoute: ['🎧', '#2aa7a0'],
  geographie: ['🌍', '#3f9be0'], sciences: ['🔬', '#36b35a'], anglais: ['💬', '#2aa7a0'], quotidien: ['🏠', '#e2725b'],
};
export const SHORT = { maths: 'Maths', quotidien: 'Quotidien', ecoute: 'Écoute' }; // carte étroite (téléphone couché)
const SMALLEST = 4; // un thème plus petit n'a pas son bouton : ses questions sont dans « Tout mélanger »

export class QuizModeScene extends Scene {
  /** @param {{ practice: import('../quiz/practice.js').Practice, profile: { age: number }, onPlayer?: () => void, lesson?: (q: object) => (() => void) | null, count?: number }} o  onPlayer : changer de joueur ; lesson : voir QuizScene.js */
  constructor({ practice, profile, onPlayer = null, lesson = null, count = 10 }) {
    super();
    this.closable = 'screen';
    this.margin = QUIZ.margin;
    this.practice = practice;
    this.count = count;
    this.profile = profile;
    this.onPlayer = onPlayer;
    this.lesson = lesson;
    this.age = Math.max(6, Math.min(10, profile.age ?? 8));
    this.subject = null; // null : écran des matières
    this.index = 0;
    this.hits = [];
    this._refresh();
  }

  /** Boutons de l'écran, calculés une fois par changement (et non à chaque image). */
  _refresh() {
    const { practice: p, age, subject } = this;
    const wrong = p.review(Infinity, this.age).length;
    const review = wrong && !subject ? [{ kind: 'gold', label: `Mes erreurs (${wrong})`, go: () => this._play(p.review(this.count, this.age), 'Mes erreurs') }] : [];
    const rows = subject
      ? p.topics(age, subject).filter((t) => t.endless || t.total >= SMALLEST).map((t) => ({ ...t, go: () => this._series(subject, t.id, t.label) }))
      : [...p.subjects, ...Object.keys(p.modes)].map((s) => ({ id: s, label: this._name(s), look: LOOK[s], ...p.progress(age, s), go: () => this._open(s) }));
    this.cards = subject && rows.length < 2 ? [] : rows;
    this.wide = [{ kind: 'go', label: subject ? 'Tout mélanger' : 'Toutes les matières', go: () => this._series(subject, null, 'Questions mélangées') }, ...review, ...(subject ? [] : [{ kind: 'plain', label: 'Mes progrès', go: () => this._progress() }])];
    this.items = [...this.cards, ...this.wide];
    this.index = Math.min(this.index, this.items.length - 1);
  }

  /** Nom d'une matière ou d'un mode. */
  _name(id) {
    return SUBJECTS[id] ?? this.practice.modes[id].label;
  }

  _open(subject) {
    if (subject === 'ecoute' && !Speech.has('en-GB')) return this.game.scenes.push(new MessageScene('Cet appareil n’a pas de voix anglaise. Un parent peut en ajouter une dans ses réglages : « Synthèse vocale ».'));
    this.subject = subject;
    this.index = 0;
    this._refresh();
  }

  _setAge(age) {
    if (!CLASSES[age] || age === this.age) return;
    this.age = age;
    this._refresh();
    this.game.audio.play('menu_move');
  }

  _series(subject, topic, title) {
    this._play(this.practice.series({ age: this.age, subject, topic, count: this.count }), title);
  }

  _play(questions, title) {
    if (!questions.length) return;
    const scene = new QuizScene({
      questions,
      speaker: title,
      quittable: true,
      lesson: this.lesson,
      onAnswer: (res) => this.practice.record([res]),
      onDone: () => this._refresh(),
    });
    this.game.scenes.push(scene);
  }

  _progress() {
    this.game.scenes.push(new QuizProgressScene({ practice: this.practice, profile: this.profile, age: this.age }));
  }

  update() {
    const i = this.input;
    if (i.cancelled()) {
      i.consume('start');
      this.game.audio.play('menu_move');
      return this.subject ? this._open(null) : this.close();
    }
    const n = this.items.length;
    const cols = this.cols ?? 1;
    const step = (d) => ((this.index = Math.max(0, Math.min(n - 1, this.index + d))), this.game.audio.play('menu_move'));
    if (i.pressed('left')) step(-1);
    if (i.pressed('right')) step(1);
    if (i.pressed('up')) step(-cols);
    if (i.pressed('down')) step(cols);
    if (this.player && i.takeTap(this.player)) return (this.game.audio.play('menu_ok'), this.onPlayer());
    if (i.pressed('hint') && this.onPlayer && !this.subject) return this.onPlayer(); // touche H
    if (i.pressed('select')) this._setAge(this.age === 10 ? 6 : this.age + 1); // touche Tab
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit?.age) return this._setAge(hit.age);
    if (hit) this.index = hit.index;
    if (!hit && !i.validated()) return;
    i.consume('action');
    i.consume('start');
    this.game.audio.play('menu_ok');
    this.items[this.index].go();
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    const title = s.titleFont ?? s.font;
    const W = r.width;
    const pad = 8;
    drawQuizBack(r);
    this.hits = [];
    const look = LOOK[this.subject];
    if (look) r.text(look[0], pad, tall ? 10 : 6, { size: tall ? 17 : 13, font: EMOJI });
    r.fitText(this.subject ? this._name(this.subject) : 'Quiz', pad + (look ? (tall ? 25 : 20) : 0), tall ? 10 : 5, W - 60, { color: '#ffffff', size: tall ? 18 : 14, font: title, bold: true });

    this._drawPlayer(r, s, tall);

    // Classes
    let y = tall ? 38 : 25;
    const ch = tall ? 26 : 17;
    const cw = (W - pad * 2 - 4 * 3) / 5;
    Object.entries(CLASSES).forEach(([a, label], k) => {
      const b = { age: Number(a), x: pad + k * (cw + 3), y, w: cw, h: ch };
      this.hits.push(b);
      drawButton(r, b, label, { kind: b.age === this.age ? 'gold' : 'blue', size: tall ? 10 : 8.5, font: s.font });
    });
    y += ch + (tall ? 8 : 5);

    // En bas : les boutons larges
    const wh = tall ? 30 : 20;
    const lines = tall && this.wide.length > 1 ? [this.wide.slice(0, 1), this.wide.slice(1)] : [this.wide]; // écran droit : le premier bouton a sa ligne
    const foot = r.height - (tall ? 8 : 4) - lines.length * wh - (lines.length - 1) * 5;
    const first = this.cards.length;
    this.wide.forEach((b, k) => {
      const row = lines.findIndex((l) => l.includes(b));
      const ww = (W - pad * 2 - 5 * (lines[row].length - 1)) / lines[row].length;
      const box = { index: first + k, x: pad + lines[row].indexOf(b) * (ww + 5), y: foot + row * (wh + 5), w: ww, h: wh };
      this.hits.push(box);
      drawButton(r, box, b.label, { kind: b.kind, size: tall ? 12 : 9.5, font: title, focus: this._focus(box.index) });
    });

    // Matières ou thèmes
    const cols = (this.cols = tall && this.subject ? 1 : tall || this.subject ? 2 : 5);
    const rows = Math.ceil(this.cards.length / cols) || 1;
    const gap = tall ? 5 : 4;
    const h = Math.min(this.subject ? 34 : 72, (foot - (tall ? 8 : 5) - y - gap * (rows - 1)) / rows);
    const w = (W - pad * 2 - gap * (cols - 1)) / cols;
    this.cards.forEach((c, k) => {
      const b = { index: k, x: pad + (k % cols) * (w + gap), y: y + Math.floor(k / cols) * (h + gap), w, h };
      this.hits.push(b);
      drawButton(r, b, '', { kind: 'plain', focus: this._focus(k) });
      this._card(r, s, c, b, c.look?.[1] ?? look[1]);
    });
  }

  /** Le joueur, à côté de la croix : son visage et son prénom. */
  _drawPlayer(r, s, tall) {
    this.player = null;
    if (!this.onPlayer || this.subject) return;
    const h = tall ? 22 : 16;
    const size = tall ? 9.5 : 8;
    const w = Math.min(r.width - (tall ? 96 : 84), h + 17 + r.measure(this.profile.name, size, s.font, true));
    const b = (this.player = { x: r.width - 26 - w, y: tall ? 9 : 4, w, h });
    roundRect(r, b.x, b.y, w, h, h / 2, 'rgba(255,255,255,.22)');
    drawFace(r, this.game.pictures, this.profile, b.x + h / 2, b.y + h / 2, h / 2 - 1.5);
    r.fitText(this.profile.name, b.x + h + 2, b.y + h / 2 + 0.5, w - h - 14, { color: '#ffffff', size, font: s.font, bold: true, baseline: 'middle' });
    r.text('▾', b.x + w - 7, b.y + h / 2 + 0.5, { color: '#ffffff', size: size - 1, font: s.font, align: 'center', baseline: 'middle' });
  }

  /** Au doigt, rien ne semble choisi d'avance. */
  _focus(k) {
    return k === this.index && !onTouch();
  }

  /** Une matière (icône au-dessus) ou un thème (une ligne) : son nom, le nombre de questions, la barre des réussites. */
  _card(r, s, c, { x, y, w, h }, color) {
    const count = c.endless ? 'sans fin' : `${c.done} / ${c.total}`;
    const inside = w - 12;
    if (!c.look) {
      const k = Math.min(1, h / 27);
      const ty = y + h / 2 - (c.endless ? 6 : 9.5) * k; // sans barre : au milieu
      r.fitText(c.label, x + 6, ty, inside - 34, { color: s.text, size: 9.5 * k, font: s.font, bold: true });
      r.fitText(count, x + w - 6, ty + k, 32, { color: s.dim, size: 7.5 * k, font: s.font, align: 'right' });
      return this._bar(r, x + 6, y + h - 9 * k - 1, inside, c, color);
    }
    if (h < 50 && w > 70) {
      // Carte basse : l'icône à gauche, le nom à droite.
      const e = Math.min(18, h * 0.46);
      r.text(c.look[0], x + 5, y + (h - 9 - e) / 2, { size: e, font: EMOJI });
      r.fitText(c.label, x + e + 10, y + (h - 9) / 2 - 4, w - e - 14, { color: s.text, size: 8.5, font: s.font, bold: true });
      r.fitText(count, x + w - 6, y + h - 11.5, 34, { color: s.dim, size: 6.5, font: s.font, align: 'right' });
      return this._bar(r, x + 6, y + h - 9.5, inside - 36, c, color);
    }
    const icon = Math.min(24, h * 0.36);
    const top = y + (h - 2 - icon - 24) / 2;
    r.text(c.look[0], x + w / 2, top - 1, { size: icon, font: EMOJI, align: 'center' });
    r.fitText((w < 64 && SHORT[c.id]) || c.label, x + w / 2, top + icon + 2.5, w - 8, { color: s.text, size: Math.min(9.5, h * 0.18), font: s.font, bold: true, align: 'center' });
    if (w < 64 && !c.endless) return this._bar(r, x + 6, y + h - 10, inside, c, color); // petite carte : la barre seule
    r.fitText(count, x + w - 6, y + h - 12.5, 34, { color: s.dim, size: 6.5, font: s.font, align: 'right' });
    this._bar(r, x + 6, y + h - 10.5, inside - 34, c, color);
  }

  _bar(r, x, y, w, c, color) {
    if (!c.total || c.endless) return;
    roundRect(r, x, y, w, 4, 2, '#eadfc6');
    if (c.done) roundRect(r, x, y, Math.max(4, (w * c.done) / c.total), 4, 2, color);
  }
}

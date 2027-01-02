import { Scene, drawButton, drawPanel, isTall, roundRect } from '../../engine/index.js';
import { QUIZ, drawQuizBack } from '../quiz/look.js';
import { SUBJECTS } from '../quiz/QuestionBank.js';
import { describe } from '../quiz/QuizScene.js';
import { drawFace } from './face.js';

// PROGRÈS DU QUIZ d'un enfant. Il ouvre sa semaine depuis « Mes progrès » (game/apprendre/menus.js) ; aucune classe n'y est écrite.
// Les parents, depuis leur espace : en plus, ses matières, l'évolution sur six semaines, les pourcentages et les erreurs à revoir.
// Onglets en haut (parents) ; gauche et droite : changer d'onglet ; haut et bas : classe (matières) ou page (erreurs).

const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };
const LOOK = {
  maths: ['🧮', '#7c5ae0'], francais: ['📖', '#ef5f7f'], dictee: ['✏️', '#f0913a'], histoire: ['🏰', '#d99a2b'],
  images: ['🗺️', '#3f9be0'], ecoute: ['🎧', '#2aa7a0'],
  geographie: ['🌍', '#3f9be0'], sciences: ['🔬', '#36b35a'], anglais: ['💬', '#2aa7a0'], quotidien: ['🏠', '#e2725b'],
};
const SHORT = { maths: 'Maths', quotidien: 'Quotidien', ecoute: 'Écoute' }; // carte étroite (téléphone couché)
const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const pct = (x) => `${Math.round(x * 100)} %`;
const many = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

export class QuizProgressScene extends Scene {
  /** @param {{ practice: import('../quiz/practice.js').Practice, profile: { name: string, age: number, sex?: string }, age?: number, parent?: boolean, now?: number }} o */
  constructor({ practice, profile, age = profile.age ?? 8, parent = false, now = Date.now() }) {
    super();
    this.closable = 'screen';
    this.back = !parent; // l'enfant vient de « Mes progrès »
    this.margin = QUIZ.margin;
    Object.assign(this, { practice, profile, parent, now });
    this.age = Math.max(6, Math.min(10, age));
    this.tabs = parent ? ['Semaine', 'Évolution', 'Matières', 'Erreurs'] : ['Ma semaine'];
    this.tab = 0;
    this.page = 0;
    this.pages = 1;
    this.hits = [];
    // Calculé une fois : rien ne change pendant qu'on regarde.
    this.days = practice.lastDays(7, now);
    this.weeks = practice.lastWeeks(6, now);
    this.missed = [...practice.missed.values()].reverse(); // les plus récentes d'abord
    this._rows();
  }

  /** Les matières et les modes, pour la classe choisie. */
  _rows() {
    const { practice: p, age } = this;
    this.rows = [...p.subjects, ...Object.keys(p.modes).filter((m) => !p.modes[m].dans)].map((id) => ({ id, label: SUBJECTS[id] ?? p.modes[id].label, look: LOOK[id], ...p.progress(age, id), ...p.trend(age, id, this.now) }));
  }

  get kind() {
    return this.parent ? ['week', 'weeks', 'subjects', 'missed'][this.tab] : 'week';
  }

  _go({ tab, age, page }) {
    if (tab != null) (this.tab = (tab + this.tabs.length) % this.tabs.length), (this.page = 0);
    if (CLASSES[age]) (this.age = age), this._rows();
    if (page != null) this.page = Math.max(0, Math.min(this.pages - 1, page));
    this.game.audio.play('menu_move');
  }

  update() {
    const i = this.input;
    if (i.cancelled()) {
      i.consume('start');
      this.game.audio.play('menu_move');
      return this.close();
    }
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit) return this._go(hit.go);
    if (i.pressed('left')) return this._go({ tab: this.tab - 1 });
    if (i.pressed('right') || i.validated()) return (i.consume('action'), this._go({ tab: this.tab + 1 }));
    const d = (i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0);
    if (d) this._go(this.kind === 'missed' ? { page: this.page + d } : this.kind === 'subjects' ? { age: this.age + d } : {});
  }

  draw(r) {
    const s = this.game.style;
    const tall = (this.tall = isTall(r));
    const W = r.width;
    this.hits = [];
    drawQuizBack(r);
    const rad = tall ? 12 : 8;
    const left = this.back ? 32 : 8;
    drawFace(r, this.game.pictures, this.profile, left + rad, (tall ? 7 : 3) + rad, rad);
    const title = this.parent ? `Quiz de ${this.profile.name}` : 'Ma semaine de quiz';
    r.fitText(title, left + 6 + rad * 2, (tall ? 7 : 3) + rad + 0.5, W - left - 36 - rad * 2, { color: '#ffffff', size: tall ? 15 : 12, font: s.titleFont ?? s.font, bold: true, baseline: 'middle' });
    const y = tall ? 38 : 22;
    const h = tall ? 24 : 16;
    if (this.tabs.length > 1) this._buttons(r, this.tabs.map((label, tab) => ({ label, go: { tab }, on: tab === this.tab })), { x: 8, y, w: W - 16, h, size: tall ? 9 : 8 });
    const p = { x: 6, y: this.tabs.length > 1 ? y + h + (tall ? 7 : 4) : y + 2, w: W - 12 };
    p.h = r.height - p.y - (tall ? 8 : 4);
    drawPanel(r, p.x, p.y, p.w, p.h, s);
    const box = { x: p.x + 8, y: p.y + (tall ? 10 : 6), w: p.w - 16 };
    box.h = p.y + p.h - (tall ? 10 : 6) - box.y;
    this[`_${this.kind}`](r, s, box);
  }

  /** Une rangée de boutons ; `on` : celui qui est choisi. */
  _buttons(r, list, { x, y, w, h, size }) {
    const bw = (w - 3 * (list.length - 1)) / list.length;
    list.forEach((b, k) => {
      const box = { x: x + k * (bw + 3), y, w: bw, h, go: b.go };
      this.hits.push(box);
      drawButton(r, box, b.label, { kind: b.on ? 'gold' : 'blue', size, font: this.game.style.font, pad: 2 });
    });
  }

  /** Trois nombres côte à côte. */
  _facts(r, s, { x, y, w }, facts) {
    const cw = w / facts.length;
    facts.forEach(([value, label], k) => {
      const cx = x + cw * (k + 0.5);
      r.fitText(value, cx, y, cw - 4, { color: s.text, size: this.tall ? 20 : 15, font: s.titleFont ?? s.font, bold: true, align: 'center' });
      r.fitText(label, cx, y + (this.tall ? 25 : 18), cw - 4, { color: s.dim, size: this.tall ? 7.5 : 7, font: s.font, align: 'center' });
    });
    return y + (this.tall ? 42 : 29);
  }

  /** La légende : ce que veulent dire les deux couleurs. */
  _legend(r, s, x, y) {
    for (const [color, label] of [[QUIZ.good, 'Justes'], [QUIZ.rest, 'À revoir']]) {
      roundRect(r, x, y + 1, 6, 6, 2, color);
      r.text(label, x + 9, y, { color: s.text, size: 7, font: s.font });
      x += 15 + r.measure(label, 7, s.font);
    }
  }

  /** Des colonnes : les réponses justes en bas, les autres au-dessus. `tip(v)` : ce qui est écrit sur la colonne. */
  _columns(r, s, { x, y, w, h }, list, { name, tip }) {
    const top = Math.max(10, ...list.map((v) => v.n));
    const base = y + h - 12;
    const room = base - y - 11;
    const cw = w / list.length;
    const bw = Math.min(18, cw * 0.62);
    list.forEach((v, k) => {
      const cx = x + cw * (k + 0.5);
      const [all, ok] = [v.n, v.ok].map((n) => (n ? Math.max(2, (room * n) / top) : 0));
      const last = k === list.length - 1;
      if (v.n > v.ok) roundRect(r, cx - bw / 2, base - all, bw, v.ok ? all - ok - 1 : all, 3, QUIZ.rest);
      if (v.ok) roundRect(r, cx - bw / 2, base - ok, bw, ok, 3, QUIZ.good);
      if (v.n) r.fitText(tip(v), cx, base - all - 9.5, cw - 1, { color: s.text, size: 7, font: s.font, bold: true, align: 'center' });
      r.fitText(name(v), cx, base + 3.5, cw - 1, { color: last ? s.text : s.dim, size: 7, font: s.font, bold: last, align: 'center' });
    });
    r.rect(x, base, w, 0.7, s.dim);
  }

  /** Rien à montrer encore. */
  _empty(r, s, { x, y, w, h }, text) {
    r.textBlock(text, x + w / 2, y + h / 2 - 12, w - 12, { color: s.dim, size: 8.5, font: s.font, align: 'center', lineHeight: 11, maxLines: 4 });
  }

  _week(r, s, box) {
    const { x, w } = box;
    const sum = this.days.reduce((a, d) => ({ n: a.n + d.n, ok: a.ok + d.ok, days: a.days + (d.n ? 1 : 0) }), { n: 0, ok: 0, days: 0 });
    const end = box.y + box.h;
    const since = many(this.practice.ok.size, 'question');
    r.fitText(`${since} réussie${this.practice.ok.size > 1 ? 's' : ''} depuis le début`, x + w / 2, end - 9, w, { color: s.text, size: 8, font: s.font, bold: true, align: 'center' });
    r.fitText('Les 7 derniers jours', x, box.y, w, { color: QUIZ.title, size: 9, font: s.font, bold: true });
    const room = { x, y: box.y + 15, w, h: end - 15 - box.y - 15 };
    if (!sum.n) return this._empty(r, s, room, this.practice.answers().n ? 'Pas de quiz ces 7 derniers jours.' : 'Le suivi jour par jour commence à la prochaine réponse.');
    let y = this._facts(r, s, { x, y: box.y + 15, w }, [[sum.n, sum.n > 1 ? 'réponses' : 'réponse'], [this.parent ? pct(sum.ok / sum.n) : sum.ok, sum.ok > 1 || this.parent ? 'justes' : 'juste'], [sum.days, sum.days > 1 ? 'jours de quiz' : 'jour de quiz']]);
    this._legend(r, s, x, y);
    y += 12;
    this._columns(r, s, { x, y, w, h: Math.min(170, end - 16 - y) }, this.days, { name: (d) => DAYS[d.date.getDay()], tip: (d) => d.n });
  }

  _weeks(r, s, box) {
    const { x, w } = box;
    const end = box.y + box.h;
    r.fitText('Six dernières semaines', x, box.y, w, { color: QUIZ.title, size: 9, font: s.font, bold: true });
    if (!this.weeks.some((v) => v.n)) return this._empty(r, s, box, 'Pas de quiz ces six dernières semaines.');
    this._legend(r, s, x, box.y + 15);
    const y = box.y + 28;
    const note = this.tall ? 24 : 11;
    this._columns(r, s, { x, y, w, h: Math.min(200, end - note - y) }, this.weeks, { name: (v) => `${v.date.getDate()}/${v.date.getMonth() + 1}`, tip: (v) => pct(v.ok / v.n) });
    r.textBlock(this.tall ? 'Hauteur : nombre de réponses. En haut : part de réponses justes. En bas : le lundi.' : 'En haut : part de réponses justes. En bas : le lundi.', x + w / 2, end - note + 4, w, { color: s.dim, size: 6.5, font: s.font, align: 'center', lineHeight: 9, maxLines: this.tall ? 2 : 1 });
  }

  _subjects(r, s, box) {
    const { x, w } = box;
    const ch = this.tall ? 20 : 14;
    this._buttons(r, Object.entries(CLASSES).map(([a, label]) => ({ label, go: { age: Number(a) }, on: Number(a) === this.age })), { x, y: box.y, w, h: ch, size: this.tall ? 9 : 8 });
    const y = box.y + ch + (this.tall ? 7 : 4);
    const cols = this.tall ? 1 : 2;
    const lines = Math.ceil(this.rows.length / cols);
    const gap = 12;
    const cw = (w - gap * (cols - 1)) / cols;
    const h = Math.min(36, (box.y + box.h - y) / lines);
    this.rows.forEach((row, k) => this._subject(r, s, row, { x: x + Math.floor(k / lines) * (cw + gap), y: y + (k % lines) * h, w: cw, h }));
  }

  /** Une matière : nom, questions réussies, barre ; pour les parents, la part de réponses justes et son évolution. */
  _subject(r, s, c, { x, y, w, h }) {
    const k = Math.max(0.85, Math.min(1, h / 24));
    const narrow = w < 150;
    const size = 8.5 * k;
    r.text(c.look[0], x, y, { size: size + 1, font: "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif" });
    const tx = x + 15;
    const right = c.endless ? many(c.ok, 'juste') : `${c.done} / ${c.total}`;
    r.fitText((narrow && SHORT[c.id]) || c.label, tx, y, w - 62, { color: s.text, size, font: s.font, bold: true });
    r.fitText(right, x + w, y, 45, { color: s.text, size: size - 1, font: s.font, align: 'right' });
    let ly = y + size + 3 * k;
    if (this.parent) {
      const now = c.rate ?? (c.before == null && c.n ? c.ok / c.n : null);
      const text = !c.n ? 'pas encore de réponse suivie' : now == null ? `${many(c.n, 'réponse')}, peu ces 4 semaines` : `${pct(now)} justes${c.rate != null && c.before != null ? ` (avant : ${pct(c.before)})` : ''}${narrow && c.before != null ? '' : ` · ${many(c.n, 'réponse')}`}`;
      r.fitText(text, tx, ly, w - 15, { color: s.dim, size: 7 * k, font: s.font });
      ly += 9.5 * k;
      if (h < 26) return;
    }
    if (c.endless) return;
    roundRect(r, tx, ly, w - 15, 4, 2, '#eadfc6');
    if (c.done) roundRect(r, tx, ly, Math.max(4, ((w - 15) * c.done) / c.total), 4, 2, c.look[1]);
  }

  _missed(r, s, box) {
    const { x, w } = box;
    if (!this.missed.length) return this._empty(r, s, box, 'Aucune erreur à revoir.');
    const foot = this.tall ? 24 : 15;
    const step = this.tall ? 35 : 30;
    const per = Math.max(1, Math.floor((box.h - 14 - foot) / step));
    this.pages = Math.ceil(this.missed.length / per);
    this.page = Math.min(this.page, this.pages - 1);
    r.fitText(`${many(this.missed.length, 'question')} à revoir`, x, box.y, w, { color: QUIZ.title, size: 9, font: s.font, bold: true });
    this.missed.slice(this.page * per, (this.page + 1) * per).forEach((q, k) => {
      const y = box.y + 15 + k * step;
      const used = r.textBlock(describe(q), x, y, w, { color: s.text, size: 7.5, font: s.font, lineHeight: 9.5, maxLines: 2 });
      r.fitText(`Réponse : ${q.answer}`, x, y + used + 0.5, w, { color: QUIZ.title, size: 7.5, font: s.font, bold: true });
    });
    if (this.pages < 2) return;
    const y = box.y + box.h - foot + 3;
    const b = { y, w: 34, h: foot - 3 };
    for (const [label, bx, d] of [['‹', x, -1], ['›', x + w - 34, 1]]) {
      const box2 = { ...b, x: bx, go: { page: this.page + d } };
      this.hits.push(box2);
      const off = this.page + d < 0 || this.page + d >= this.pages;
      drawButton(r, box2, label, { kind: off ? 'off' : 'blue', size: 13, font: s.font });
    }
    r.text(`${this.page + 1} / ${this.pages}`, x + w / 2, y + (foot - 3) / 2, { color: s.text, size: 8, font: s.font, align: 'center', baseline: 'middle' });
  }
}

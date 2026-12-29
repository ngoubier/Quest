import { onTouch } from '../script/buttons.js';
import { Scene, TextField, wrapText, isTall, createRng, Speech } from '../../engine/index.js';
import { checkAnswer } from './answers.js';
import { englishOf } from './english.js';
import { SUBJECTS } from './QuestionBank.js';
import { drawPicture, describePicture, isBig } from './pictures.js';
import { drawPanel } from '../../engine/index.js';

// Écran de questions (énigmes scolaires) : QCM, réponse à écrire, image à nommer.
// Après chaque réponse : correction bienveillante, avec la bonne réponse si besoin.
// À la fin : bilan, puis onDone({ correct, total, results }).

const PRAISE = ['Bravo !', 'Excellent !', 'Bien joué !', 'Super !', 'Parfait !'];
const EMOJI_FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";

export class QuizScene extends Scene {
  /**
   * @param {object} o
   * @param {{ left: () => number, spend: () => boolean }} [o.hints]
   *   indices du jeu (compteur) : 2 au plus par question, chacun coûte 1 indice
   */
  constructor({ questions, speaker = null, onDone = null, hints = null }) {
    super();
    this.hints = hints;
    this.transparent = true;
    this.questions = questions;
    this.speaker = speaker;
    this.onDone = onDone;
    this.rng = createRng(Date.now() % 1e9);
    this.results = [];
    this.optionHits = []; // zones des réponses à toucher, mises à jour par draw
  }

  enter() {
    this.field = new TextField(this.game);
    // Safari (iPhone, iPad) n'accepte la voix que si elle est lancée PENDANT le toucher :
    // on écoute donc le toucher directement, sans attendre la boucle de jeu.
    this._onPointer = (e) => {
      if (this.phase !== 'ask' && this.phase !== 'feedback') return;
      const c = this.game.canvas.getBoundingClientRect();
      const x = ((e.clientX - c.left) * this.game.width) / c.width;
      const y = ((e.clientY - c.top) * this.game.height) / c.height;
      const inside = (b) => b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
      // Boutons gérés ici, dans le geste (exigé pour la voix).
      if (inside(this.sayButton)) return this._say();
      if (this.phase !== 'ask') return;
      if (inside(this.hintButton)) return this._hint();
      if (this.q.type !== 'dictation') return;
      if (inside(this.listenButton)) this._listen();
      else if (inside(this.fallbackButton)) this._fallback();
    };
    this.game.canvas.addEventListener('pointerdown', this._onPointer);
    this._start(0);
  }

  exit() {
    this.field.close();
    this.game.canvas.removeEventListener('pointerdown', this._onPointer);
    Speech.stop();
  }

  get q() {
    return this.questions[this.i];
  }

  _start(i) {
    this.i = i;
    this.phase = 'ask';
    this.t = 0;
    const q = this.q;
    this.musicLevel = q.type === 'dictation' ? 0 : 0.35; // calme pour réfléchir, silence pour écouter le mot
    if (q.type === 'choice') {
      this.options = [...q.choices].sort(() => this.rng() - 0.5);
      this.sel = 0;
      this.hintLevel = 0;
      this.hintMsg = '';
    } else {
      const numeric = q.type !== 'dictation' && /^[\d\s.,]+$/.test(String(q.answer));
      // Dictée : Tab = écouter (ou voir), ? = indice.
      const onKey = (e) => {
        if (e.key === '?') return this._hint(), true;
        if (q.type === 'dictation' && e.key === 'Tab') return this._listen(), true;
        return false;
      };
      this.flashT = 0;
      this.triedVoice = false;
      this.showImage = false;
      this.hintLevel = 0;
      this.hintMsg = '';
      const fw = isBig(q.image) && this.wide ? 116 : 160;
      this.field.open({ x: Math.round(this.mid - fw / 2), y: this.fieldY, w: fw, h: 18 }, { onSubmit: (v) => this._answer(v), onKey, placeholder: 'Ta réponse', inputMode: numeric ? 'decimal' : 'text' });
    }
  }

  /** L'appareil sait-il parler ? */
  get voiceOk() {
    return Speech.available;
  }

  /**
   * Mode de la dictée :
   *  - 'voice' : la voix dicte le mot ;
   *  - 'image' : l'appareil ne parle pas (ou « Pas de son ? ») → on montre l'objet à écrire ;
   *  - 'flash' : ni voix ni image (mot ajouté par les parents) → le mot s'affiche 3 s.
   */
  get mode() {
    const q = this.q;
    if (this.voiceOk && !this.showImage) return 'voice';
    return q.image ? 'image' : 'flash';
  }

  /** Bouton principal : écouter (voix) ou voir le mot (flash). Pas de bouton en mode image. */
  _listen() {
    if (this.q.type !== 'dictation') return;
    if (this.mode === 'flash') return this._flash();
    if (this.mode !== 'voice') return;
    this.spoke = Speech.speak(this.q.say ?? `Écris le mot : ${this.q.answer}.`);
    this.triedVoice = true;
    if (!this.spoke) this._fallback();
  }

  /** Le mot anglais à écouter maintenant, ou null (pas d'anglais, pas de voix anglaise, ou ce serait donner la réponse). */
  get english() {
    const e = englishOf(this.q);
    if (!e || !(this.phase === 'feedback' || (this.phase === 'ask' && e.now)) || !Speech.has('en-GB')) return null;
    return e.text;
  }

  /** Prononce le mot anglais ; la musique se tait jusqu'à la question suivante. */
  _say() {
    if (!this.english) return;
    this.musicLevel = 0;
    Speech.speak(this.english, { lang: 'en-GB', rate: 0.8 });
  }

  /** « Pas de son ? » : image de l'objet si elle existe, sinon le mot quelques secondes. */
  _fallback() {
    if (this.q.image) this.showImage = true;
    else this._flash();
  }

  _flash() {
    this.flashT = 3;
    this.spoke = true;
  }

  /** Indices restants dans le jeu (compteur du bandeau). */
  get hintsLeft() {
    return this.hints ? this.hints.left() : 0;
  }

  /** Un indice est-il possible pour cette question ? (2 au plus) */
  get canHint() {
    if (!this.hints || this.phase !== 'ask' || this.hintLevel >= 2) return false;
    if (this.q.type === 'choice') return this.options.length > 2; // on garde toujours 2 choix
    return true;
  }

  /**
   * Utilise un indice du jeu :
   *  - réponse écrite / dictée : 1 = un tiret par lettre (ou chiffre), 2 = une ou deux lettres dévoilées ;
   *  - QCM : retire une mauvaise réponse.
   */
  _hint() {
    if (!this.canHint) return;
    if (this.hintsLeft <= 0 || !this.hints.spend()) {
      this.hintMsg = 'Plus d’indice ! Gagnes-en avec les quêtes ou au magasin.';
      this.game.audio.play('menu_no');
      return;
    }
    this.hintLevel++;
    this.hintMsg = '';
    this.game.audio.play('secret');
    if (this.q.type === 'choice') {
      const wrong = this.options.filter((o) => o !== this.q.answer);
      const out = wrong[Math.floor(this.rng() * wrong.length)];
      const cur = this.options[this.sel];
      this.options = this.options.filter((o) => o !== out);
      this.sel = Math.max(0, this.options.indexOf(cur));
    }
  }

  /** Motif d'indice : « _ _ _ _ » puis « é _ _ _ _ a _ t » (lettres et chiffres). */
  hintPattern() {
    const isChar = (c) => /[\p{L}\p{N}]/u.test(c);
    const chars = [...String(this.q.answer)];
    const letters = chars.map((c, i) => (isChar(c) ? i : -1)).filter((i) => i >= 0);
    const shown = new Set();
    if (this.hintLevel >= 2) {
      shown.add(letters[0]);
      if (letters.length >= 8) shown.add(letters[Math.floor(letters.length / 2)]);
    }
    return chars.map((c, i) => (isChar(c) ? (shown.has(i) ? c : '_') : c)).join(' ');
  }

  // --- zones des boutons (pixels logiques)
  get listenButton() {
    if (this.q?.type !== 'dictation' || this.mode === 'image') return null;
    const W = this.game.width;
    return { x: Math.round(W / 2 - 64), y: 32, w: 128, h: 20 };
  }

  get fallbackButton() {
    if (this.q?.type !== 'dictation' || this.mode !== 'voice' || !this.triedVoice) return null;
    const W = this.game.width;
    return { x: Math.round(W / 2 - 70), y: 55, w: 140, h: 11 };
  }

  /** Milieu de la colonne de la question (à droite de l'image sur un écran large). */
  get mid() {
    const w = this.game.width - 16;
    return isBig(this.q?.image) && this.wide ? 8 + Math.round(w * 0.46) + (w - Math.round(w * 0.46)) / 2 : this.game.width / 2;
  }

  /** Hauteur du champ de réponse : plus bas sous une grande image. */
  get fieldY() {
    if (!isBig(this.q?.image)) return 142;
    return isTall(this.game.renderer) ? 196 : this.game.height - 44;
  }

  /** Bouton « Écouter » d'une question d'anglais : au-dessus de l'indice, ou de la ligne d'aide après la réponse. */
  get sayButton() {
    if (!this.english) return null;
    const w = Math.min(this.game.width - 40, 150);
    const h = isTall(this.game.renderer) ? 20 : 15;
    const bottom = this.phase === 'ask' ? (this.hintButton?.y ?? this.game.height - 26) - 3 : this.game.height - 25;
    return { x: Math.round(this.mid - w / 2), y: bottom - h, w, h };
  }

  _drawSayButton(r, s) {
    const b = this.sayButton;
    if (!b) return;
    r.rect(b.x, b.y, b.w, b.h, s.accent);
    r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, s.box);
    r.fitText(`🔊 Écouter « ${this.english} »`, this.mid, b.y + (b.h - 8) / 2 - 0.5, b.w - 8, { color: s.accent, size: 8, font: s.font, bold: true, align: 'center' });
  }

  get hintButton() {
    if (!this.q || !this.canHint) return null;
    const w = 112;
    const y = this.q.type === 'choice' ? this.game.height - 36 : this.fieldY - 16;
    return { x: Math.round(this.mid - w / 2), y, w, h: 13 };
  }

  /** Bouton et message d'indice (tous types de questions). */
  _drawHintButton(r, s) {
    const hb = this.hintButton;
    const mid = this.mid;
    const W = isBig(this.q.image) && this.wide ? this.game.width * 0.54 : this.game.width;
    if (hb) {
      const left = this.hintsLeft;
      r.rect(hb.x, hb.y, hb.w, hb.h, left > 0 ? s.border : s.dim);
      r.rect(hb.x + 1, hb.y + 1, hb.w - 2, hb.h - 2, s.box);
      r.fitText(`💡 Indice ${this.hintLevel + 1}/2 · il t’en reste ${left}`, mid, hb.y + 3, hb.w - 6, { color: left > 0 ? s.text : s.dim, size: 6, font: s.font, align: 'center' });
    }
    if (this.hintMsg) {
      const top = this.sayButton ?? hb;
      const y = top ? top.y - 18 : this.q.type === 'choice' ? this.game.height - 42 : this.fieldY - 22;
      r.textBlock(this.hintMsg, mid, y, W - 36, { color: '#ff7a6a', size: 6, font: s.font, align: 'center', lineHeight: 8, maxLines: 2 });
    }
  }

  _answer(value) {
    if (this.phase !== 'ask') return;
    const q = this.q;
    const ok = checkAnswer(q, value);
    this.results.push({ id: q.id, subject: q.subject, ok, given: value, prompt: describe(q), answer: q.answer, hints: this.hintLevel ?? 0, question: JSON.parse(JSON.stringify(q)) });
    this.hintMsg = '';
    this.field.close();
    this.phase = 'feedback';
    this.t = 0;
    this.praise = this.rng.pick(PRAISE);
    this.game.audio.play(ok ? 'quiz_ok' : 'quiz_ko');
  }

  update(dt) {
    this.t += dt;
    const input = this.input;
    if (input.pressed('select')) this._say(); // touche Tab
    if (this.sayButton && input.tappedIn(this.sayButton)) input.consumeTaps(); // prononcé dans le geste (voir enter)
    if (this.phase === 'ask') {
      if (this.q.type === 'dictation') input.consumeTaps(); // boutons gérés dans le geste (voir enter)
      if (this.flashT > 0) this.flashT -= dt;
      if (this.q.type === 'choice') {
        const n = this.options.length;
        const move = (d) => ((this.sel = (this.sel + d + n) % n), this.game.audio.play('menu_move'));
        const c = this.cols ?? 1;
        if (input.pressed('up')) move(-c);
        if (input.pressed('down')) move(c);
        if (input.pressed('left')) move(-1);
        if (input.pressed('right')) move(1);
        const hit = this.t > 0.2 ? this.optionHits.findIndex((b) => input.tappedIn(b)) : -1;
        if (hit >= 0) this.sel = hit;
        if (hit >= 0 || (input.validated() && this.t > 0.2)) this._answer(this.options[this.sel]);
        if (input.pressed('hint')) this._hint();
      } else if (input.pressed('action') && this.t > 0.2) {
        // Bouton A tactile : valide ce qui est écrit.
        if (this.field.value.trim()) this._answer(this.field.value);
      }
      if (input.pressed('secondary') && this.t > 0.2) this._answer(null); // « Je ne sais pas »
    } else if (this.phase === 'feedback') {
      if (this.t > 0.4 && this._next) {
        if (this.i + 1 < this.questions.length) this._start(this.i + 1);
        else {
          this.phase = 'summary';
          this.t = 0;
          this.game.audio.play(this.correct === this.questions.length ? 'quest_done' : 'menu_ok');
        }
      }
    } else if (this.phase === 'summary') {
      if (this.t > 0.4 && this._next) {
        this.close();
        this.onDone?.({ correct: this.correct, total: this.questions.length, results: this.results });
      }
    }
    input.consumeTaps();
    input.consume('action');
    input.consume('start');
  }

  /** Passer à la suite : A, B, Start, ou toucher l'écran n'importe où. */
  get _next() {
    const i = this.input;
    return i.taps.length > 0 || i.pressed('action') || i.pressed('secondary') || i.pressed('start');
  }

  get correct() {
    return this.results.filter((r) => r.ok).length;
  }

  _wrapped(r, text, width, size) {
    const s = this.game.style;
    return wrapText(text, width, (str) => r.measure(str, size, s.font));
  }

  draw(r) {
    const s = this.game.style;
    const W = r.width;
    r.withAlpha(0.6, () => r.rect(0, 0, W, r.height, '#000'));
    const x = 8;
    const y = 8;
    const w = W - 16;
    const h = r.height - 16;
    drawPanel(r, x, y, w, h, s);

    if (this.phase === 'summary') {
      const n = this.questions.length;
      r.fitText('BILAN', W / 2, y + 24, w - 16, { color: s.accent, size: 10, font: s.font, bold: true, align: 'center' });
      r.fitText(`${this.correct} bonne${this.correct > 1 ? 's' : ''} réponse${this.correct > 1 ? 's' : ''} sur ${n}`, W / 2, y + 56, w - 16, { color: s.text, size: 10, font: s.font, align: 'center' });
      const stars = n <= 8 ? '★'.repeat(this.correct) + '☆'.repeat(n - this.correct) : `★ ${this.correct} / ${n}`;
      r.fitText(stars, W / 2, y + 82, w - 16, { color: s.accent, size: 18, font: s.font, align: 'center' });
      const msg = this.correct === n ? 'Sans faute, félicitations !' : this.correct >= n / 2 ? 'Très bien, continue comme ça !' : 'Tu progresseras en t’entraînant !';
      r.fitText(msg, W / 2, y + 120, w - 16, { color: s.text, size: 8, font: s.font, align: 'center' });
      r.fitText('Touche l’écran ou A : continuer', W / 2, y + h - 18, w - 16, { color: s.dim, size: 7, font: s.font, align: 'center' });
      return;
    }

    const q = this.q;
    // En-tête : qui demande, matière, progression.
    const sub = `${SUBJECTS[q.subject] ?? q.subject} · ${this.i + 1}/${this.questions.length}`;
    const subW = r.measure(sub, 7, s.font);
    r.text(sub, x + w - 8, y + 7, { color: s.dim, size: 7, font: s.font, align: 'right' });
    r.fitText(this.speaker ?? '', x + 8, y + 7, w - 24 - subW, { color: s.accent, size: 8, font: s.font, bold: true });
    r.rect(x + 6, y + 19, w - 12, 1, s.border);

    let ty = y + 26;
    if (isBig(q.image) && this.wide) {
      // Écran large : l'image à gauche, la question et les réponses à droite.
      const pw = Math.round(w * 0.46);
      const ph = h - 42;
      const used = drawPicture(r, q.image, x + 6 + pw / 2, r.height + 999, { w: pw - 8, h: ph });
      drawPicture(r, q.image, x + 6 + pw / 2, ty + Math.max(0, (ph - used) / 2), { w: pw - 8, h: ph });
      return this._drawBody(r, s, { x: x + pw, y, w: w - pw, h, ty });
    }
    if (q.image && typeof q.image === 'object') {
      ty += drawPicture(r, q.image, W / 2, ty, { w: w - 16, h: !isBig(q.image) ? 44 : isTall(r) ? 118 : 58 }) + 6;
    } else if (q.image && q.type !== 'dictation') {
      const count = [...q.image].length;
      const size = count > 6 ? 16 : count > 3 ? 22 : 34;
      r.fitText(q.image, W / 2, ty, w - 16, { size, font: EMOJI_FONT, align: 'center', color: s.text });
      ty += size + 8;
    }
    if (q.type === 'dictation') {
      const mode = this.mode;
      const b = this.listenButton;
      if (b) {
        const pulse = this.phase === 'ask' && !this.spoke && Math.floor(this.game.time * 2) % 2 === 0;
        r.rect(b.x, b.y, b.w, b.h, pulse ? s.accent : s.border);
        r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, s.box);
        r.fitText(mode === 'voice' ? '🔊 Écouter l’énigme' : '👁 Voir le mot (3 s)', W / 2, b.y + 6, w - 16, { color: s.accent, size: 8, font: s.font, bold: true, align: 'center' });
        ty = b.y + b.h + 4;
      }
      const fb = this.fallbackButton;
      if (fb) {
        r.fitText(q.image ? 'Pas de son ? 🖼 Voir l’image' : 'Pas de son ? 👁 Voir le mot', W / 2, fb.y + 2, w - 16, { color: s.dim, size: 7, font: s.font, align: 'center' });
        ty = fb.y + fb.h + 2;
      }
      if (mode === 'image') {
        // L'objet à écrire
        const size = b ? 24 : 34;
        r.fitText(q.image, W / 2, ty + 2, w - 16, { size, font: EMOJI_FONT, align: 'center', color: s.text });
        ty += size + 8;
      }
      if (this.flashT > 0 && this.phase === 'ask') {
        r.fitText(q.answer, W / 2, ty + 2, w - 16, { color: s.text, size: 18, font: s.font, bold: true, align: 'center' });
        ty += 26;
      }
      const prompt = mode === 'voice' ? 'Écris le mot que tu entends.' : mode === 'image' ? 'Écris le nom de ce que tu vois.' : 'Regarde bien le mot, puis écris-le.';
      r.fitText(prompt, W / 2, ty, w - 16, { color: s.text, size: 8, font: s.font, align: 'center' });
      ty += 12;
      // Indices
      if (this.hintLevel > 0 && this.phase === 'ask') {
        r.fitText(this.hintPattern(), W / 2, ty, w - 16, { color: s.accent, size: 10, font: s.font, bold: true, align: 'center' });
        ty += 14;
      }
    }
    this._drawBody(r, s, { x, y, w, h, ty });
  }

  /** Écran assez large pour deux colonnes ? */
  get wide() {
    return this.game.width >= 230 && !isTall(this.game.renderer);
  }

  /** Question, réponses et correction, dans la colonne { x, w } à partir de ty. */
  _drawBody(r, s, { x, y, w, h, ty }) {
    const q = this.q;
    const mid = x + w / 2;
    const prompt = q.type === 'dictation' ? '' : q.prompt;
    // Écran haut (téléphone tenu droit) : question et réponses plus grandes.
    const tall = isTall(r);
    const ps = tall ? 11 : 9;
    if (tall && prompt) ty += 6;
    for (const line of prompt ? this._wrapped(r, prompt, w - 24, ps) : []) {
      r.fitText(line, mid, ty, w - 16, { color: s.text, size: ps, font: s.font, align: 'center' });
      ty += ps + 3;
    }
    if (q.type === 'text' && this.hintLevel > 0 && this.phase === 'ask') {
      ty += 2;
      r.fitText(this.hintPattern(), mid, ty, w - 16, { color: s.accent, size: 10, font: s.font, bold: true, align: 'center' });
      ty += 12;
    }
    if (this.phase === 'ask') this._drawHintButton(r, s);
    this._drawSayButton(r, s);
    ty += 4;

    if (this.phase === 'ask') {
      if (q.type === 'choice') {
        if (tall) ty += 8;
        // Les réponses se resserrent si la place manque au-dessus du bouton Indice.
        const free = (this.sayButton?.y ?? this.hintButton?.y ?? r.height - 26) - (this.hintMsg ? 18 : 0) - 2 - ty;
        // Place trop juste (téléphone couché, avec une image) : deux colonnes, plus faciles à toucher.
        const half = (w - 20) / 2;
        const short = this.options.every((o) => r.measure(o, 8, s.font, true) < half - 8);
        const cols = (this.cols = free / this.options.length < 14 && short ? 2 : 1);
        const row = Math.min(tall ? 23 : 15, free / Math.ceil(this.options.length / cols));
        const size = tall && row > 17 ? 10 : 8;
        const barH = Math.min(row - 1, size + 7);
        const bw = cols === 2 ? half : w - 20;
        this.optionHits = this.options.map((o, i) => ({ x: x + 10 + (i % cols) * half, y: ty - 2 + Math.floor(i / cols) * row, w: bw, h: row }));
        this.options.forEach((o, i) => {
          const sel = i === this.sel;
          const b = this.optionHits[i];
          if (sel) r.rect(b.x + 1, b.y, bw - 2, barH, s.accent);
          else r.strokeRect(b.x + 1, b.y, bw - 2, barH, s.border);
          r.fitText(o, b.x + bw / 2, b.y + (barH - size) / 2 - 0.5, bw - 8, { color: sel ? s.box : s.text, size, font: s.font, align: 'center', bold: sel });
        });
        r.fitText(onTouch() ? 'Touche ta réponse · B : passer' : 'Clique, ou ▲▼ puis Espace · H : indice · Maj : passer', mid, y + h - 12, w - 16, { color: s.dim, size: 6, font: s.font, align: 'center' });
      } else {
        this.field.place();
        const narrow = w < 200;
        const hint = onTouch()
          ? 'A : valider · B : je ne sais pas'
          : q.type === 'dictation'
            ? narrow
              ? 'Entrée : valider · ? : indice'
              : (this.mode === 'voice' ? 'Bouton (ou Tab) : écouter' : this.mode === 'image' ? 'Écris le mot' : 'Bouton (ou Tab) : voir le mot') + ' · Entrée : valider · ? : indice'
            : narrow
              ? 'Entrée : valider · ? : indice'
              : 'Entrée : valider · ? : indice';
        r.fitText(hint, mid, y + h - 12, w - 16, { color: s.dim, size: 6, font: s.font, align: 'center' });
      }
      return;
    }

    // Correction.
    const res = this.results[this.results.length - 1];
    // Le tout reste au-dessus de la ligne d'aide, même sur un écran bas.
    const answerLines = res.ok ? 0 : this._wrapped(r, `La bonne réponse : ${q.answer}`, w - 20, 8).length;
    const explainLines = q.explain ? this._wrapped(r, q.explain, w - 24, 7).length : 0;
    const needed = 18 + answerLines * 10 + explainLines * 9;
    const fy = Math.max(ty, Math.min(Math.max(ty, 112), (this.sayButton?.y ?? y + h - 12) - 2 - needed));
    let answerH = 0;
    if (res.ok) {
      r.fitText(`✓ ${this.praise}`, mid, fy, w - 16, { color: '#5adc5a', size: 12, font: s.font, bold: true, align: 'center' });
    } else {
      r.fitText(res.given == null ? 'Pas grave !' : '✗ Pas tout à fait...', mid, fy, w - 16, { color: '#ff7a6a', size: 10, font: s.font, bold: true, align: 'center' });
      answerH = r.textBlock(`La bonne réponse : ${q.answer}`, mid, fy + 16, w - 20, { color: s.text, size: 8, font: s.font, align: 'center', lineHeight: 10 });
    }
    if (q.explain) {
      let ey = fy + (res.ok ? 18 : 18 + answerH);
      for (const line of this._wrapped(r, q.explain, w - 24, 7)) {
        r.fitText(line, mid, ey, w - 16, { color: s.text, size: 7, font: s.font, align: 'center' });
        ey += 9;
      }
    }
    r.fitText('Touche l’écran ou A : continuer', mid, y + h - 12, w - 16, { color: s.dim, size: 6, font: s.font, align: 'center' });
  }
}

/** Texte de la question pour le bilan des parents (image décrite). */
function describe(q) {
  const img = q.image;
  if (q.type === 'dictation') return `Dictée : « ${q.answer} »`;
  if (!img) return q.prompt;
  if (typeof img === 'string') return `${img} ${q.prompt}`;
  return `[${describePicture(img)}] ${q.prompt}`;
}

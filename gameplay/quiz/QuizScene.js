import { onTouch } from '../script/buttons.js';
import { Scene, TextField, wrapText, isTall, createRng, Speech, roundRect, drawButton, drawPic, drawStar } from '../../engine/index.js';
import { QUIZ, drawQuizBack } from './look.js';
import { checkAnswer } from './answers.js';
import { englishOf } from './english.js';
import { SUBJECTS } from './QuestionBank.js';
import { drawPicture, describePicture, isBig } from './pictures.js';
import { drawPanel } from '../../engine/index.js';

// Écran de questions (énigmes scolaires) : QCM, réponse à écrire, image à nommer.
// Après chaque réponse : correction bienveillante, avec la bonne réponse si besoin.
// À la fin : bilan, puis onDone({ correct, total, results }).
// Mode Quiz (`quittable`) : on feuillette les questions en glissant le doigt, en boucle (après la dernière, la première).
// Une question répondue garde ses réponses, avec la bonne en vert. Le bilan vient quand tout est répondu.
// En haut : qui demande (portrait), la matière, une étoile par question. En bas, sous la fenêtre : les boutons.

const CONFETTI = ['#ffc53a', '#ef3f5b', '#36b35a', '#4aa8ff', '#ffffff', '#ff8ad0'];
const PRAISE = ['Bravo !', 'Excellent !', 'Bien joué !', 'Super !', 'Parfait !'];
const EMOJI_FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";

/** Ce que chaque question garde quand on passe à une autre. */
const PAGE = ['phase', 'options', 'sel', 'hintLevel', 'hintMsg', 'res', 'praise', 'spoke', 'flashT', 'triedVoice', 'showImage', 'draft'];

export class QuizScene extends Scene {
  /**
   * @param {object} o
   * @param {{ left: () => number, spend: () => boolean }} [o.hints]
   *   indices du jeu (compteur) : 2 au plus par question, chacun coûte 1 indice
   * @param {(res: object) => void} [o.onAnswer]  après chaque réponse (mode Quiz : rien n'est perdu si on ferme le jeu)
   * @param {(q: object) => (() => void) | null} [o.lesson]  mode Quiz, après une erreur : de quoi ouvrir la fiche qui donne la réponse
   * @param {boolean} [o.quittable]  mode Quiz : une flèche « retour » arrête la série avant la fin, et les questions se feuillettent
   */
  constructor({ questions, speaker = null, portrait = null, onDone = null, onAnswer = null, hints = null, lesson = null, quittable = false }) {
    super();
    this.hints = hints;
    this.margin = QUIZ.margin;
    this.transparent = true;
    this.questions = questions;
    this.speaker = speaker;
    this.portrait = portrait;
    this.onDone = onDone;
    this.onAnswer = onAnswer;
    this.lesson = lesson;
    this.rng = createRng(Date.now() % 1e9);
    this.results = [];
    this.pages = []; // état de chaque question déjà vue
    this.free = quittable;
    this.tight = false; // correction serrée (petit écran)
    this.slide = 0; // décalage de la question pendant un glissement
    Object.defineProperty(this, 'swipes', { get: () => this.free && this.questions.length > 1 && this.phase !== 'summary' });
    if (quittable) (this.closable = 'screen'), (this.back = true), (this.onCross = () => this._finish());
    this.optionHits = []; // zones des réponses à toucher, mises à jour par draw
  }

  enter() {
    this.field = new TextField(this.game);
    // Safari (iPhone, iPad) n'accepte la voix que si elle est lancée PENDANT le toucher :
    // on écoute donc le toucher directement, sans attendre la boucle de jeu.
    this._onPointer = (e) => {
      if (this.swipes) return; // le jeu appelle onPress au lever du doigt
      const c = this.game.canvas.getBoundingClientRect();
      const x = ((e.clientX - c.left) * this.game.width) / c.width;
      const y = ((e.clientY - c.top) * this.game.height) / c.height;
      this.onPress(x, y);
    };
    this.game.canvas.addEventListener('pointerdown', this._onPointer);
    this._start(0);
  }

  /** Un toucher, dans le geste même. */
  onPress(x, y) {
    if (this.phase !== 'ask' && this.phase !== 'feedback') return;
    const inside = (b) => b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
    // Boutons gérés ici, dans le geste (exigé pour la voix).
    if (inside(this.sayButton)) return this._say();
    if (inside(this.slowButton)) return this._say(0.5);
    if (this.phase !== 'ask') return;
    if (inside(this.hintButton)) return this._hint();
    if (this.q.type !== 'dictation') return;
    if (inside(this.listenButton)) this._listen();
    else if (inside(this.fallbackButton)) this._fallback();
  }

  exit() {
    this.field.close();
    this.game.canvas.removeEventListener('pointerdown', this._onPointer);
    Speech.stop();
  }

  get q() {
    return this.questions[this.i];
  }

  /** L'état d'une question : gardé si on l'a déjà vue. */
  _page(i) {
    const q = this.questions[i];
    return (this.pages[i] ??= {
      phase: 'ask', options: q.type === 'choice' ? [...q.choices].sort(() => this.rng() - 0.5) : null, sel: 0,
      hintLevel: 0, hintMsg: '', res: null, praise: '', spoke: false, flashT: 0, triedVoice: false, showImage: false, draft: '',
    });
  }

  /** Range la question en cours. */
  _keep() {
    if (this.field.isOpen) this.draft = this.field.value;
    if (this.i != null && this.phase !== 'summary') this.pages[this.i] = Object.fromEntries(PAGE.map((k) => [k, this[k]]));
  }

  /** Le doigt glisse : la question suit ; au lever, on change de question si le geste est assez long ou assez vif. */
  onDrag(dx, end = null) {
    this.dragging = !end;
    this.slide = dx;
    if (end && (Math.abs(dx) > this.game.width * 0.22 || (Math.abs(dx) > 14 && Math.abs(dx) / end.ms > 0.2))) this._turn(dx < 0 ? 1 : -1);
  }

  /** Question voisine, en boucle. */
  _turn(d) {
    const n = this.questions.length;
    if (n < 2) return;
    const from = this.slide;
    this._keep();
    Speech.stop();
    this._start((this.i + d + n) % n);
    this.slide = from + d * this.game.width; // l'ancienne question finit de sortir
    this.game.audio.play('menu_move');
  }

  /** « Continuer » : la prochaine question sans réponse ; le bilan s'il n'y en a plus. */
  _continue() {
    const n = this.questions.length;
    for (let d = 1; d < n; d++) {
      const i = (this.i + d) % n;
      if (this._page(i).res) continue;
      this._keep();
      return this._start(i);
    }
    this._keep();
    this.phase = 'summary';
    this.slide = 0;
    this.t = 0;
    this.game.audio.play(this.correct === n ? 'quest_done' : 'menu_ok');
  }

  get finished() {
    return this.results.length === this.questions.length;
  }

  _start(i) {
    this.field.close();
    this.i = i;
    this.askY = 0;
    Object.assign(this, this._page(i));
    this.t = this.res ? 9 : 0; // déjà répondue : ni confettis ni attente
    this.slide = 0;
    const q = this.q;
    this.musicLevel = q.type === 'dictation' ? 0 : 0.35; // calme pour réfléchir, silence pour écouter le mot
    if (q.type === 'choice') {
      if (q.listen && !this.res) this._say(); // question à l'oreille : dite d'elle-même, et autant de fois qu'on veut
    } else if (!this.res) {
      const numeric = q.type !== 'dictation' && /^[\d\s.,]+$/.test(String(q.answer));
      // Dictée : Tab = écouter (ou voir), ? = indice.
      const onKey = (e) => {
        if (e.key === '?') return this._hint(), true;
        if (q.type === 'dictation' && e.key === 'Tab') return this._listen(), true;
        return false;
      };
      this.field.open(this.fieldBox, { onSubmit: (v) => this._answer(v), onKey, placeholder: onTouch() ? 'Touche ici pour écrire' : 'Ta réponse', inputMode: numeric ? 'decimal' : 'text', below: this.tall ? 34 : 4, focus: !onTouch() });
      if (this.draft) this.field.el.value = this.draft;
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
  _say(rate = 0.8) {
    if (!this.english) return;
    this.musicLevel = 0;
    Speech.speak(this.english, { lang: 'en-GB', rate });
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
  get tall() {
    return isTall(this.game.renderer);
  }

  /** La fenêtre crème, entre l'en-tête et la rangée de boutons. */
  get panelBox() {
    const { width: W, height: H } = this.game;
    const top = this.tall ? 58 : 23;
    return { x: 6, y: top, w: W - 12, h: H - top - (this.tall ? 36 : 19) };
  }

  /** Rangée de boutons du bas : moitié gauche, moitié droite, ou toute la largeur. */
  _foot(part) {
    const { width: W, height: H } = this.game;
    const h = this.tall ? 25 : 15;
    const y = H - h - (this.tall ? 7 : 2);
    const half = (W - 16) / 2;
    const aw = this.tall ? 32 : 30;
    if (part === 'prev') return { x: 6, y, w: aw, h };
    if (part === 'next') return { x: W - 6 - aw, y, w: aw, h };
    if (part === 'mid') return this.swipes ? { x: 10 + aw, y, w: W - 20 - aw * 2, h } : this._foot('all');
    if (part === 'all') return { x: 6, y, w: W - 12, h };
    return { x: part === 'left' ? 6 : 10 + half, y, w: half, h };
  }

  get listenButton() {
    if (this.q?.type !== 'dictation' || this.mode === 'image') return null;
    const W = this.game.width;
    return { x: Math.round(W / 2 - 64), y: this.panelBox.y + (this.tall ? 14 : 8), w: 128, h: this.tall ? 26 : 20 };
  }

  get fallbackButton() {
    if (this.q?.type !== 'dictation' || this.mode !== 'voice' || !this.triedVoice) return null;
    const W = this.game.width;
    const b = this.listenButton;
    return { x: Math.round(W / 2 - 70), y: b.y + b.h + 2, w: 140, h: 12 };
  }

  /** Une carte du monde : plus grande que les autres images, avec l'explication dessous quand elle est à gauche. */
  get world() {
    return this.q?.image?.map === 'monde';
  }

  /** Écran large : la part de la fenêtre laissée à l'image. La carte du monde est la plus grande. */
  get share() {
    return !this.world ? 0.46 : this.game.width < 230 ? 0.63 : 0.58;
  }

  /** Milieu de la colonne de la question (à droite de l'image sur un écran large). */
  get mid() {
    const { x, w } = this.panelBox;
    return isBig(this.q?.image) && this.wide ? x + (w * (1 + this.share)) / 2 : this.game.width / 2;
  }

  /** Champ de réponse (le bouton Valider est à côté, ou dessous sur un écran haut). */
  get fieldBox() {
    const p = this.panelBox;
    if (this.tall) return { x: this.game.width / 2 - 78, y: p.y + (isBig(this.q?.image) ? 184 : 122), w: 156, h: 22 };
    const w = isBig(this.q?.image) ? 78 : 112;
    const low = p.y + p.h - 24;
    // Téléphone couché : juste sous la question, pour voir les deux au-dessus du clavier.
    const y = onTouch() && this.askY ? Math.min(low, this.askY + (this.english ? 19 : 0) + (this.hintMsg ? 20 : 0)) : low;
    return { x: Math.round(this.mid - (w + 46) / 2), y, w, h: 18 };
  }

  get fieldY() {
    return this.fieldBox.y;
  }

  get okButton() {
    if (!this.q || this.phase !== 'ask' || this.q.type === 'choice') return null;
    const f = this.fieldBox;
    return this.tall ? { x: f.x, y: f.y + f.h + 6, w: f.w, h: 24 } : { x: f.x + f.w + 4, y: f.y, w: 42, h: f.h };
  }

  get skipButton() {
    return this.q && this.phase === 'ask' ? this._foot(this.free ? 'mid' : 'right') : null;
  }

  /** « Revoir la fiche », après une erreur : { x, y, w, h, go }. Prend la place de la flèche de gauche. */
  get lessonButton() {
    if (!this.free || !this.lesson || this.phase !== 'feedback' || this.res.ok) return null;
    const go = this.lesson(this.q);
    return go && { ...this._foot('left'), go };
  }

  /** Mode Quiz : une flèche à chaque bout de la rangée du bas. */
  get arrows() {
    return this.swipes && !this.lessonButton ? [{ ...this._foot('prev'), d: -1 }, { ...this._foot('next'), d: 1 }] : [];
  }

  /** Bouton « Écouter » d'une question d'anglais : en bas de la fenêtre. */
  get sayButton() {
    if (!this.english) return null;
    const p = this.panelBox;
    if (this.ear) return { x: p.x + 10, y: p.y + (this.tall ? 14 : 7), w: (p.w - 26) * 0.6, h: this.tall ? 34 : 22 };
    const w = Math.min(this.game.width - 40, 150);
    const h = this.tall ? 22 : 15;
    const field = this.phase === 'ask' && this.q.type !== 'choice';
    return { x: Math.round(this.mid - w / 2), y: (field ? this.fieldY : p.y + p.h - 4) - h - 2, w, h };
  }

  /** Question à l'oreille en cours : le mot ne doit pas être écrit. */
  get ear() {
    return !!this.q?.listen && this.phase === 'ask';
  }

  /** « Lentement », à côté du grand bouton d'écoute. */
  get slowButton() {
    const b = this.ear && this.sayButton;
    return b ? { ...b, x: b.x + b.w + 6, w: this.panelBox.w - 26 - b.w } : null;
  }

  /** Bas de la place libre : le bouton « Écouter » d'une question écrite, sinon `y`. */
  _floor(y) {
    return this.ear ? y : (this.sayButton?.y ?? y);
  }

  _drawSayButton(r, s) {
    const b = this.sayButton;
    if (b && this.ear) {
      const size = this.tall ? 11 : 9;
      drawButton(r, b, '🔊 Écouter', { kind: 'blue', size, font: s.font });
      return drawButton(r, this.slowButton, '🐢 Lentement', { kind: 'plain', size: size - 1.5, font: s.font });
    }
    if (b) drawButton(r, b, `🔊 Écouter « ${this.english} »`, { kind: 'blue', size: 8, font: s.font });
  }

  get hintButton() {
    return this.q && this.canHint ? this._foot('left') : null;
  }

  /** Boutons du bas et message d'indice (tous types de questions). */
  _drawFoot(r, s) {
    const size = this.tall ? 8.5 : 7;
    const keys = !onTouch();
    const big = { kind: 'go', size: size + 2, font: s.titleFont ?? s.font };
    for (const b of this.arrows) drawButton(r, b, b.d < 0 ? '‹' : '›', { kind: 'blue', size: size + 7, font: s.font });
    if (this.free && this.phase === 'summary') {
      drawButton(r, this._foot('left'), 'Revoir', { ...big, kind: 'plain' });
      return drawButton(r, this._foot('right'), 'Terminer', big);
    }
    const lesson = this.lessonButton;
    if (lesson) {
      drawButton(r, lesson, '📖 Revoir la fiche', { kind: 'gold', size: size + 0.5, font: s.font });
      return drawButton(r, this._foot('right'), this.finished ? 'Voir le bilan' : 'Continuer', big);
    }
    if (this.free && this.phase !== 'ask') return drawButton(r, this._foot('mid'), this.finished ? 'Voir le bilan' : 'Continuer', big);
    if (this.phase !== 'ask') return drawButton(r, this._foot('all'), keys ? 'Continuer (Espace)' : 'Continuer', { kind: 'go', size: size + 2, font: s.titleFont ?? s.font });
    const left = this.hintsLeft;
    if (this.hintButton) drawButton(r, this.hintButton, `💡 Indice${keys && this.q.type === 'choice' ? ' (H)' : ''} · reste ${left}`, { kind: left > 0 ? 'gold' : 'off', size, font: s.font });
    drawButton(r, this.skipButton, `Je ne sais pas${keys ? ' (Maj)' : ''}`, { kind: 'plain', size, font: s.font });
    if (this.hintMsg) {
      const W = isBig(this.q.image) && this.wide ? this.game.width * (1 - this.share) : this.game.width;
      const p = this.panelBox;
      const y = this._floor(this.q.type === 'choice' ? p.y + p.h - 2 : this.fieldY) - 18;
      r.textBlock(this.hintMsg, this.mid, y, W - 36, { color: s.bad, size: 6.5, font: s.font, align: 'center', lineHeight: 8, maxLines: 2 });
    }
  }

  _answer(value) {
    if (this.phase !== 'ask') return;
    const q = this.q;
    const ok = checkAnswer(q, value);
    this.res = { id: q.id, subject: q.subject, ok, given: value, prompt: describe(q.source ?? q), answer: q.answer, hints: this.hintLevel ?? 0, question: JSON.parse(JSON.stringify(q.source ?? q)) };
    this.results.push(this.res);
    this.onAnswer?.(this.res);
    this.hintMsg = '';
    this.field.close();
    this.phase = 'feedback';
    this.t = 0;
    this.praise = this.rng.pick(PRAISE);
    this.game.audio.play(ok ? 'quiz_ok' : 'quiz_ko');
  }

  /** Ferme l'écran et rend les réponses données. */
  _finish() {
    this.close();
    this.onDone?.({ correct: this.correct, total: this.questions.length, results: this.results });
  }

  update(dt) {
    this.t += dt;
    const input = this.input;
    if (!this.dragging && this.slide) this.slide = Math.abs(this.slide) < 0.5 ? 0 : this.slide * Math.exp(-dt * 16);
    if (this.free) this._followField();
    const leave = input.pressed('start') && !input.pressed('confirm');
    if (this.free && leave && this.phase !== 'summary') return this._finish();
    const arrow = this.arrows.find((b) => input.tappedIn(b));
    // Au clavier, gauche et droite changent de question (sauf si les réponses sont sur deux colonnes).
    const key = this.swipes && (this.phase !== 'ask' || (this.cols ?? 1) === 1) ? (input.pressed('right') ? 1 : 0) - (input.pressed('left') ? 1 : 0) : 0;
    if (arrow || key) {
      input.consumeTaps();
      return this._turn(arrow?.d ?? key);
    }
    if (Math.abs(this.slide) > 4) return input.consumeTaps(); // la question arrive : on ne touche rien
    if (this.closable && this.phase === 'ask' && input.pressed('start') && !input.pressed('confirm')) return this._finish(); // Échap
    if (input.pressed('select')) this._say(); // touche Tab
    if ([this.sayButton, this.slowButton].some((b) => b && input.tappedIn(b))) input.consumeTaps(); // prononcé dans le geste (voir enter)
    if (this.phase === 'ask') {
      if (this.t > 0.2 && this.skipButton && input.takeTap(this.skipButton)) return this._answer(null);
      if (this.t > 0.2 && this.okButton && input.takeTap(this.okButton) && this.field.value.trim()) return this._answer(this.field.value);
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
      const lesson = this.lessonButton;
      if (lesson && this.t > 0.2 && (input.pressed('hint') || input.takeTap(lesson))) { // touche H
        input.consumeTaps();
        this.game.audio.play('menu_ok');
        return lesson.go();
      }
      if (this.t > 0.4 && this._next) {
        this._continue();
      }
    } else if (this.phase === 'summary') {
      if (this.free && this.t > 0.4 && input.tappedIn(this._foot('left'))) {
        this._start(0);
      } else if (this.t > 0.4 && this._next) {
        this._finish();
      }
    }
    input.consumeTaps();
    input.consume('action');
    input.consume('start');
  }

  /** La saisie d'une réponse à écrire disparaît pendant le glissement, puis revient avec ce qui était écrit. */
  _followField() {
    if (this.phase !== 'ask' || this.q.type === 'choice') return;
    if (this.slide && this.field.isOpen) (this.draft = this.field.value), this.field.close();
    else if (!this.slide && !this.field.isOpen) this._keep(), this._start(this.i);
  }

  /** Passer à la suite : A, B, Start, ou toucher l'écran n'importe où (mode Quiz : le bouton du bas). */
  get _next() {
    const i = this.input;
    const foot = this.free && this._foot(this.phase === 'summary' || this.lessonButton ? 'right' : 'mid');
    return (foot ? i.tappedIn(foot) : i.taps.length > 0) || i.pressed('action') || i.pressed('secondary') || i.pressed('start');
  }

  get correct() {
    return this.results.filter((r) => r.ok).length;
  }

  _wrapped(r, text, width, size) {
    const s = this.game.style;
    return wrapText(text, width, (str) => r.measure(str, size, s.font));
  }

  /** Une étoile par question : gagnée, ratée, en cours, à venir. */
  _drawStars(r, right, y, rad) {
    const n = this.questions.length;
    if (n > (this.free ? 10 : 8)) return r.text(`${Math.min(n, this.i + 1)}/${n}`, right, y - 5, { color: '#ffffff', size: 9, font: this.game.style.font, bold: true, align: 'right' });
    const step = rad * 2.3;
    for (let k = 0; k < n; k++) {
      const res = k === this.i ? this.res : this.pages[k]?.res;
      const x = right - rad - (n - 1 - k) * step;
      const now = k === this.i && !res;
      if (this.free && k === this.i) roundRect(r, x - rad * 0.8, y + rad + 1.5, rad * 1.6, 1.8, 0.9, '#ffffff');
      drawStar(r, x, y, now ? rad * 1.05 : rad, res?.ok ? '#ffc53a' : res ? (this.free ? '#ff8a6a' : '#8fa6d0') : now ? '#ffffff' : 'rgba(255,255,255,.28)', res?.ok ? '#cf8f12' : null);
    }
  }

  /** Qui demande : portrait, prénom, matière ; et les étoiles. */
  _drawHead(r, s) {
    const p = this.panelBox;
    const tall = this.tall;
    const pic = this.portrait ? this.game.pictures?.get(`portraits/${this.portrait}`) : null;
    const ps = tall ? 54 : 30;
    if (pic) drawPic(r, pic, 6, p.y - ps + (tall ? 2 : 5), ps);
    const x = this.back ? 32 : pic ? ps + 10 : 10;
    const font = s.titleFont ?? s.font;
    const n = Math.min(this.questions.length, this.free ? 10 : 8);
    const rad = tall ? 6 : 5;
    const cross = this.closable && !this.back ? 22 : 0; // place de la croix
    const starsW = n * rad * 2.3 + 4 + cross;
    const sub = `${this.q.rubrique ?? SUBJECTS[this.q.subject] ?? this.q.subject}`; // rubrique : la matière des modes Apprendre et Quiz
    if (tall) {
      r.fitText(this.speaker ?? '', x, 13, r.width - x - 6 - cross, { color: '#ffffff', size: 10, font, bold: true });
      if (sub !== this.speaker) r.fitText(sub, x, 28, r.width - x - 6, { color: QUIZ.soft, size: 8, font: s.font });
      this._drawStars(r, r.width - 10, 47, rad);
    } else {
      r.fitText(`${this.back && this.speaker ? this.speaker : this.speaker && this.speaker !== sub ? `${this.speaker} · ${sub}` : sub}`, x, 7, r.width - x - starsW - 14, { color: '#ffffff', size: 9, font, bold: true });
      this._drawStars(r, r.width - 10 - cross, 12, rad);
    }
  }

  /** Confettis d'une bonne réponse : ils tombent une fois. */
  _drawConfetti(r) {
    const t = this.t;
    if (t > 1.8) return;
    const c = r.ctx;
    for (let k = 0; k < 42; k++) {
      const x = ((k * 61) % 97) / 97;
      const v = 0.7 + ((k * 37) % 29) / 40;
      const y = -10 + r.height * v * t * 0.85 - ((k * 13) % 40);
      if (y < -6) continue;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, (1.8 - t) * 2));
      c.translate(x * r.width + Math.sin(t * 5 + k) * 4, y);
      c.rotate(t * 5 + k);
      c.fillStyle = CONFETTI[k % CONFETTI.length];
      c.fillRect(-2, -1.2, 4, 2.4);
      c.restore();
    }
  }

  /** Cadre sombre sous un dessin (traits clairs), comme un tableau. Renvoie la hauteur du dessin. */
  _drawBoard(r, img, cx, y, size) {
    size = { ...size, solved: this.phase === 'feedback' };
    if (img.map === 'france') size.w = Math.min(size.w, size.h * 1.6); // pas de bandes vides autour de la carte
    const used = drawPicture(r, img, cx, r.height + 999, size);
    roundRect(r, cx - size.w / 2 - 3, y - 3, size.w + 6, used + 6, 6, img.flag ? QUIZ.flag : QUIZ.board);
    drawPicture(r, img, cx, y, size);
    return used;
  }

  draw(r) {
    const s = this.game.style;
    const W = r.width;
    drawQuizBack(r);
    const p = this.panelBox;
    this._drawHead(r, s);
    const sheet = () => {
      drawPanel(r, p.x, p.y, p.w, p.h, s);
      if (this.phase === 'summary') this._drawSummary(r, s, p);
      else this._drawQuestion(r, s, { ...p, W });
    };
    if (this.slide) this._drawSlide(r, sheet);
    else sheet();
    this._drawFoot(r, s);
    const won = this.phase === 'feedback' ? this.res.ok : this.phase === 'summary' && this.correct === this.questions.length;
    if (won) this._drawConfetti(r);
  }

  /** Pendant un glissement : la question en cours décalée, et sa voisine à côté. */
  _drawSlide(r, sheet) {
    const c = r.ctx;
    const n = this.questions.length;
    const side = this.slide < 0 ? 1 : -1;
    const shifted = (x) => (c.save(), c.translate(x, 0), sheet(), c.restore());
    shifted(this.slide);
    const mine = Object.fromEntries([...PAGE, 'i', 'optionHits', 'cols'].map((k) => [k, this[k]]));
    this.i = (this.i + side + n) % n;
    Object.assign(this, this._page(this.i));
    shifted(this.slide + side * r.width);
    Object.assign(this, mine);
  }

  _drawSummary(r, s, { x, y, w, h }) {
    const n = this.questions.length;
    const k = this.correct;
    const mid = x + w / 2;
    const top = y + Math.max(8, (h - 110) / 2.4);
    const font = s.titleFont ?? s.font;
    r.fitText(k === n ? 'Sans faute !' : k >= n / 2 ? 'Bien joué !' : 'C’est fini !', mid, top, w - 16, { color: QUIZ.title, size: 18, font, bold: true, align: 'center' });
    if (n <= 8) {
      const rad = Math.min(15, (w - 20) / n / 2.3);
      for (let i = 0; i < n; i++) drawStar(r, mid + (i - (n - 1) / 2) * rad * 2.3, top + 46, rad, i < k ? '#ffc53a' : '#e6dac0', i < k ? '#cf8f12' : null);
    }
    r.fitText(`${k} bonne${k > 1 ? 's' : ''} réponse${k > 1 ? 's' : ''} sur ${n}`, mid, top + 70, w - 16, { color: s.text, size: 11, font: s.font, bold: true, align: 'center' });
    const msg = k === n ? 'Félicitations !' : k >= n / 2 ? 'Très bien, continue comme ça !' : 'Tu progresseras en t’entraînant !';
    r.fitText(msg, mid, top + 88, w - 16, { color: s.dim, size: 8, font: s.font, align: 'center' });
  }

  _drawQuestion(r, s, { x, y, w, h, W }) {
    const q = this.q;
    let ty = y + 8;
    this.tight = false;
    if (this.ear && this.sayButton) ty = this.sayButton.y + this.sayButton.h + 4;
    if (isBig(q.image) && this.wide) {
      // Écran large : l'image à gauche, la question et les réponses à droite.
      const pw = Math.round(w * this.share);
      const ph = h - 18;
      const used = this._drawBoard(r, q.image, x + 6 + pw / 2, ty, { w: pw - 10, h: ph });
      if (this.world && this.phase === 'feedback') {
        let ey = ty + used + 9;
        for (const l of this._wrapped(r, q.explain ?? '', pw - 10, 7.5)) (r.fitText(l, x + 6 + pw / 2, ey, pw - 8, { color: s.text, size: 7.5, font: s.font, align: 'center' }), (ey += 10.5));
      }
      return this._drawBody(r, s, { x: x + pw, y, w: w - pw, h, ty });
    }
    if (q.image && typeof q.image === 'object') {
      ty += this._drawBoard(r, q.image, W / 2, ty + 2, { w: w - (this.world ? 8 : 20), h: this._imageRoom(r, w, h) }) + 8;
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
        drawButton(r, b, mode === 'voice' ? '🔊 Écouter l’énigme' : '👁 Voir le mot (3 s)', { kind: 'blue', focus: pulse, size: 9, font: s.font });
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
        r.fitText(this.hintPattern(), W / 2, ty, w - 16, { color: QUIZ.title, size: 10, font: s.font, bold: true, align: 'center' });
        ty += 14;
      }
    }
    this._drawBody(r, s, { x, y, w, h, ty });
  }

  /** Hauteur de l'image : choisie une fois, pour que la question ET la correction tiennent. Elle ne change donc jamais quand la réponse arrive. */
  _imageRoom(r, w, h) {
    const q = this.q;
    const tall = isTall(r);
    const full = q.image.clock ? (tall ? 92 : 52) : q.image.money ? (tall && q.image.money.length > 4 ? 76 : 44) : !isBig(q.image) ? 44 : tall ? 128 : 58;
    if (this.world) return full;
    const phase = this.phase;
    const marked = q.type === 'choice';
    const two = marked ? [q.answer, [...q.choices].filter((o) => o !== q.answer).sort((a, b) => b.length - a.length)[0]] : null;
    const at = (ph, tight, fn) => ((this.phase = ph), (this.tight = tight), fn());
    const ask = at('ask', false, () => this._room(r, w, h) - (marked ? q.choices.length * 19 : 60));
    const least = at('feedback', true, () => this._room(r, w, h) - (marked ? this._marks(r, w, { options: two, pair: true, tight: true }).least : 74));
    const size = Math.max(tall ? 40 : 20, Math.min(full, ask, least));
    this.tight = phase === 'feedback' && marked && at('feedback', false, () => this._room(r, w, h) - this._marks(r, w, { options: two, pair: true, tight: false }).least) < size;
    this.phase = phase;
    return size;
  }

  get promptSize() {
    if (this.world && this.tall && this.panelBox.h < 225) return 9; // téléphone court : la place va à la carte et aux réponses
    return !this.tall ? (this.world && this.game.width < 230 ? 7.5 : 9) : this.tight && this.phase === 'feedback' ? 10 : 13;
  }

  /** Hauteur qui reste pour l'image et la correction, une fois la question écrite. */
  _room(r, w, h) {
    const ps = this.promptSize;
    return h - 40 - (this.tall ? 6 : 0) - (this.sayButton ? this.sayButton.h + 4 : 0) - this._wrapped(r, this.q.prompt, w - 24, ps).length * (ps + 3);
  }

  /** Textes et hauteur de la correction. */
  _correction(r, w) {
    const { q, res } = this;
    const tall = isTall(r);
    const big = tall ? 24 : 15;
    const as = q.kind === 'image' ? (tall ? 40 : 24) : tall ? 13 : 10;
    const es = tall ? 9 : 7.5;
    const answer = this._wrapped(r, q.answer, w - 24, as);
    const explain = q.explain && !(this.world && this.wide) ? this._wrapped(r, q.explain, w - 28, es) : [];
    const lead = res.ok ? 0 : es + 4;
    return { big, as, es, answer, explain, lead, needed: big + 6 + lead + answer.length * (as + 3) + 6 + explain.length * (es + 3) };
  }

  /** Mesures des réponses marquées : colonnes, texte dessous, plus petite hauteur possible. */
  _marks(r, w, { options = this.options, tight = this.tight, pair = false, short = false } = {}) {
    const { q } = this;
    const tall = isTall(r);
    const es = tall ? 9 : 7.5;
    const big = tight ? 0 : tall ? 17 : 12;
    const explain = q.explain && !(this.world && this.wide) ? this._wrapped(r, q.explain, w - 28, es) : [];
    const under = 4 + (big && big + 7) + explain.length * (es + 3);
    const half = (w - 22) / 2;
    const cols = options.length > 1 && (!tall || tight || pair) && options.every((o) => r.measure(`✓ ${o}`, 8, this.game.style.font, true) < half - 12) ? 2 : 1;
    const rows = Math.ceil(options.length / cols);
    const low = tall ? (short ? 14 : 18) : 13;
    return { options, es, big, explain, under, cols, rows, low, least: under + rows * low };
  }

  /** Écran assez large pour deux colonnes ? */
  get wide() {
    return (this.game.width >= 230 || this.world) && !isTall(this.game.renderer);
  }

  /** Question, réponses et correction, dans la colonne { x, w } à partir de ty. */
  _drawBody(r, s, { x, y, w, h, ty }) {
    const q = this.q;
    const mid = x + w / 2;
    const prompt = q.type === 'dictation' ? '' : q.prompt;
    // Écran haut (téléphone tenu droit) : question et réponses plus grandes.
    const tall = isTall(r);
    const ps = this.promptSize;
    if (tall && prompt) ty += 6;
    for (const line of prompt ? this._wrapped(r, prompt, w - 24, ps) : []) {
      r.fitText(line, mid, ty, w - 16, { color: s.text, size: ps, font: s.font, align: 'center' });
      ty += ps + 3;
    }
    if (q.type === 'text' && this.hintLevel > 0 && this.phase === 'ask') {
      ty += 2;
      r.fitText(this.hintPattern(), mid, ty, w - 16, { color: QUIZ.title, size: 10, font: s.font, bold: true, align: 'center' });
      ty += 12;
    }
    this._drawSayButton(r, s);
    ty += 4;

    if (this.phase === 'ask') {
      if (q.type === 'choice') {
        if (tall) ty += 8;
        // Les réponses se resserrent si la place manque au-dessus du bouton Indice.
        const free = this._floor(y + h - 6) - (this.hintMsg ? 18 : 0) - 2 - ty;
        // Place trop juste (téléphone couché, avec une image) : deux colonnes, plus faciles à toucher.
        const half = (w - 20) / 2;
        const short = this.options.every((o) => r.measure(o, 8, s.font, true) < half - 8);
        const cols = (this.cols = free / this.options.length < 14 && (short || this.world) ? 2 : 1);
        const row = Math.min(tall ? 33 : 19, free / Math.ceil(this.options.length / cols));
        const size = q.kind === 'image' ? Math.min(20, row * 0.62) : tall && row > 17 ? 11 : 8;
        const barH = row - (row > 14 ? 3 : 1.5);
        const bw = cols === 2 ? half : w - 20;
        this.optionHits = this.options.map((o, i) => ({ x: x + 10 + (i % cols) * half, y: ty - 2 + Math.floor(i / cols) * row, w: bw, h: row }));
        this.options.forEach((o, i) => {
          const sel = i === this.sel;
          const b = this.optionHits[i];
          // au doigt, aucune réponse ne semble déjà choisie ; au clavier, la réponse visée est pleine
          this._drawOption(r, { x: b.x + 1, y: b.y, w: bw - 2, h: barH }, o, { kind: sel && !onTouch() ? 'blue' : 'plain', focus: sel && !onTouch(), size, font: s.font });
        });
      } else {
        this.askY = ty; // bas de la question
        this.field.rect = this.fieldBox; // suit l'écran s'il tourne
        this.field.place();
        drawButton(r, this.okButton, 'Valider', { kind: 'go', size: tall ? 11 : 8, font: s.titleFont ?? s.font });
      }
      return;
    }

    const res = this.res;
    if (this._drawVerdict(r, s, { x, y, w, h, ty })) return;
    // Correction, au milieu de la place qui reste.
    if (q.type === 'choice' && this._drawMarked(r, s, { x, y, w, h, ty })) return;
    const font = s.titleFont ?? s.font;
    const { big, as, es, answer, explain, lead, needed } = this._correction(r, w);
    const floor = this._floor(y + h - 4) - 2;
    let fy = Math.max(ty, Math.min(floor - needed, ty + Math.max(0, floor - ty - needed) * 0.4));
    const title = res.ok ? this.praise : res.given == null ? 'Pas grave !' : 'Regarde la réponse !';
    r.fitText(title, mid, fy, w - 16, { color: res.ok ? s.good : '#c2561a', size: big, font, bold: true, align: 'center' });
    fy += big + 6;
    if (!res.ok) {
      r.fitText('La bonne réponse était :', mid, fy, w - 16, { color: s.dim, size: es, font: s.font, align: 'center' });
      fy += lead;
    }
    for (const l of answer) {
      r.fitText(l, mid, fy, w - 16, { color: res.ok ? s.text : QUIZ.title, size: as, font: s.font, bold: true, align: 'center' });
      fy += as + 3;
    }
    fy += 6;
    for (const l of explain) {
      r.fitText(l, mid, fy, w - 16, { color: s.text, size: es, font: s.font, align: 'center' });
      fy += es + 3;
    }
  }

  /** Une réponse. Trop longue pour sa colonne (carte du monde, téléphone couché) : écrite sur deux lignes. */
  _drawOption(r, b, text, o) {
    if (!this.world || r.measure(text, 6.5, o.font, true) < b.w - 8) return drawButton(r, b, text, o);
    let size = Math.min(6.5, b.h * 0.42);
    const split = () => wrapText(text, b.w - 6, (t) => r.measure(t, size, o.font, true));
    while (split().length > 2 && size > 4.5) size -= 0.25;
    const lines = split();
    drawButton(r, b, '', o);
    const color = { go: '#ffffff', stop: '#ffffff', blue: '#ffffff', off: '#8d8098' }[o.kind] ?? this.game.style.text;
    lines.forEach((l, i) => r.fitText(l, b.x + b.w / 2, b.y + b.h * 0.46 + (i - lines.length / 2) * (size + 0.4), b.w - 4, { color, size, font: o.font, bold: true, align: 'center' }));
  }

  /**
   * Le verdict, comme dans le mode Apprendre (game/apprendre/bravo.js) : « Bravo ! » en vert dans un contour vert, ou « Regarde la réponse ! » en orange
   * dans un contour orange. Au-dessus, la bonne réponse en vert et celle de l'enfant en rouge. L'image garde sa taille : si la place manque, les autres
   * réponses s'en vont, puis le titre rapetisse. Rend false si rien ne tient.
   */
  _drawVerdict(r, s, { x, y, w, h, ty }) {
    const { q, res } = this;
    const title = res.ok ? this.praise : res.given == null ? 'Pas grave !' : 'Regarde la réponse !';
    const color = res.ok ? QUIZ.won : QUIZ.lost;
    const tall = isTall(r);
    const mid = x + w / 2;
    const free = this._floor(y + h - 5) - 1 - ty;
    const es = tall ? 9 : 7.5;
    const choice = q.type === 'choice';
    const explain = q.explain && !(this.world && this.wide) ? this._wrapped(r, q.explain, w - 36, es) : [];
    const band = (big) => 6 + big + 3 + explain.length * (es + 3) + 4;
    const sizes = tall ? (res.ok ? [26, 20, 15] : [22, 18, 14]) : res.ok ? [18, 14, 11] : [16, 13, 10];
    const all = choice && { ...this._marks(r, w, { pair: true }), options: this.options };
    // ce qui reste quand la place manque : la bonne réponse, et celle de l'enfant si elle est fausse
    const kept = res.ok || res.given == null || res.given === '' ? [q.answer] : choice ? this.options.filter((o) => o === q.answer || o === res.given) : [String(res.given), q.answer];
    const pair = kept.length > 1 && kept.every((o) => r.measure(`✓ ${o}`, tall ? 9 : 7, s.font, true) < (w - 22) / 2 - 10) ? 2 : 1;
    const one = { options: kept, cols: pair, rows: Math.ceil(kept.length / pair) };
    const top = tall ? 26 : 17;
    const low = tall ? 17 : 13;
    const tries = [...(all ? [{ ...all, big: sizes[0] }] : []), ...sizes.map((big) => ({ ...one, big }))];
    if (kept.length > 1) tries.push(...[sizes[2], 0].flatMap((big) => [low, tall ? 14 : 11].map((least) => ({ options: kept, cols: 2, rows: 1, big, least })))); // 0 : sans titre, le contour orange et la croix suffisent
    if (res.ok) tries.push(...sizes.slice(1).map((big) => ({ options: [], cols: 1, rows: 0, big })));
    const fit = tries.find((m) => band(m.big) + m.rows * (m.least ?? low) + 3 <= free);
    if (!fit) return false;
    const { options, cols, rows, big } = fit;
    const row = rows && Math.min(top, (free - 3 - band(big)) / rows);
    const bw = (w - 22) / cols;
    const size = q.kind === 'image' ? row * 0.58 : Math.min(tall ? 11 : 8, row * 0.55);
    options.forEach((o, i) => {
      const good = o === q.answer;
      const mine = !good && !res.ok && o === (choice ? res.given : String(res.given));
      this._drawOption(r, { x: x + 11 + (i % cols) * bw, y: ty + Math.floor(i / cols) * row, w: bw - (cols - 1) * 3, h: row - 2.5 }, `${good ? '✓ ' : mine ? '✗ ' : ''}${o}`, { kind: good ? 'go' : mine ? 'stop' : 'off', size, font: s.font });
    });
    const by = ty + rows * row + 3;
    const bh = Math.min(free - rows * row - 3, band(big) + (tall ? 16 : 6));
    roundRect(r, x + 7, by, w - 14, bh, 7, color);
    roundRect(r, x + 8.3, by + 1.3, w - 16.6, bh - 2.6, 5.8, '#fffdf6');
    let fy = by + (bh - band(big)) / 2 + 6;
    if (big) r.fitText(rows ? title : `${title} ${q.answer}`, mid, fy, w - 30, { color, size: big, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    fy += big + 3;
    for (const l of explain) {
      r.fitText(l, mid, fy, w - 30, { color: s.text, size: es, font: s.font, align: 'center' });
      fy += es + 3;
    }
    return true;
  }

  /** Question répondue du mode Quiz : la bonne réponse en vert, celle de l'enfant en rouge si elle est fausse. Rend false si la place manque. */
  _drawMarked(r, s, { x, y, w, h, ty }) {
    const { q, res } = this;
    const tall = isTall(r);
    const mid = x + w / 2;
    const free = this._floor(y + h - 4) - 2 - ty;
    let marks = this._marks(r, w);
    if (marks.least > free) {
      // Place juste : la carte garde sa taille, on retire les réponses qui ne servent plus (ni la bonne, ni celle de l'enfant),
      // puis on met ces deux-là côte à côte, puis on enlève « Bravo ! ».
      const options = this.options.filter((o) => o === q.answer || o === res.given);
      const tries = [{ options }, { options, pair: true }, { options, pair: true, tight: true }, { options, pair: true, tight: true, short: true }].map((o) => this._marks(r, w, o));
      marks = tries.find((m) => m.least <= free) ?? tries.at(-1);
    }
    const { options, es, big, explain, under, cols, rows, low } = marks;
    const row = Math.min(tall ? 28 : 18, (free - under) / rows);
    if (row < low - 1) return false;
    const bw = (w - 22) / cols;
    const size = q.kind === 'image' ? row * 0.58 : Math.min(tall ? 11 : 8, row * 0.55);
    options.forEach((o, i) => {
      const good = o === q.answer;
      const mine = !good && o === res.given;
      this._drawOption(r, { x: x + 11 + (i % cols) * bw, y: ty + Math.floor(i / cols) * row, w: bw - (cols - 1) * 3, h: row - 2.5 }, `${good ? '✓ ' : mine ? '✗ ' : ''}${o}`, { kind: good ? 'go' : mine ? 'stop' : 'off', size, font: s.font });
    });
    let fy = ty + rows * row + (big ? 6 : 4);
    if (big) r.fitText(res.ok ? this.praise : res.given == null ? 'Pas grave !' : 'Regarde la réponse !', mid, fy, w - 16, { color: res.ok ? s.good : '#c2561a', size: big, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    fy += big && big + 5;
    for (const l of explain) {
      r.fitText(l, mid, fy, w - 16, { color: s.text, size: es, font: s.font, align: 'center' });
      fy += es + 3;
    }
    return true;
  }
}

/** Texte de la question pour le bilan des parents (image décrite). */
export function describe(q) {
  const img = q.image;
  if (q.type === 'dictation') return `Dictée : « ${q.answer} »`;
  if (!img) return q.prompt;
  if (typeof img === 'string') return `${img} ${q.prompt}`;
  return `[${describePicture(img)}] ${q.prompt}`;
}

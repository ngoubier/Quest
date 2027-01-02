import { EventBus } from '../../engine/index.js';
import { moveGauge, QUESTION_GAUGE, COMBAT_GAUGE } from '../difficulty.js';

// L'ÉTAT DU JEU : tout ce qui doit être sauvegardé et que les quêtes / énigmes consultent.
//  - flags     : vrai/faux    ex. 'coffre_donjon1_ouvert', 'porte_nord_deverrouillee'
//  - counters  : nombres      ex. 'kills_blob' (monstres vaincus)
//  - items     : inventaire   ex. { coin: 42, key: 1, amulet: 1 }
//  - hp/maxHp  : vie du héros, en demi-cœurs (6 = 3 cœurs)
//  - quests    : progression  ex. { amulette: { status: 'active', step: 1 } }
//  - profile   : le joueur    ex. { age: 8 } (adapte la difficulté des questions)
//  - quiz      : questions déjà vues, statistiques par matière, erreurs à retravailler
//  - difficulty : niveau des combats (-2 à +2) et sa jauge ; celui des questions est dans quiz (voir difficulty.js)
//  - daily     : défi du jour { offered, done : derniers jours où il a été proposé / réussi, count : nombre de défis }
//  - album     : fiches « Le savais-tu ? » gagnées (identifiants de questions, voir quiz/album.js)
//  - logic     : jeux de logique { stars: { jeu: 0 à 3 } } (voir logic/rewards.js)
//  - kept      : gardé d'un monde recommencé { items, flags, hearts } (voir restart.js) ; null : rien
//  - playTime  : temps de jeu (s) ; cooldowns : délais d'attente (en temps de jeu)
// Chaque modification émet 'change' : les quêtes et les énigmes se réévaluent.

export class GameState {
  constructor({ maxHp = 6 } = {}) {
    this.events = new EventBus();
    this.reset(maxHp);
  }

  reset(maxHp = 6) {
    this.flags = {};
    this.counters = {};
    this.items = {};
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.quests = {};
    this.profile = this.profile ?? { age: 8 };
    this.quiz = { seen: [], stats: {}, missed: {}, level: {}, gauge: {}, review: {} };
    this.difficulty = { combat: 0, gauge: 0 };
    this.daily = { offered: null, done: null, count: 0 };
    this.album = [];
    this.logic = { stars: {} };
    this.kept = null;
    this.playTime = 0;
    this.cooldowns = {};
    this.bagSize = 10;
    this.petTime = 0;
    this.lastQuest = null; // dernière quête terminée (rappel « La dernière fois »)
    this.equipped = null; // objet utilisé avec le bouton Objet
  }

  /** Change l'âge (la classe) : la difficulté automatique des questions repart de ce niveau. */
  setAge(age) {
    this.profile = { ...(this.profile ?? {}), age };
    this.quiz.level = {};
    this.quiz.gauge = {};
  }

  // --- difficulté automatique (règles : voir difficulty.js)
  /** Âge utilisé pour choisir les questions d'une matière. */
  effectiveAge(subject) {
    const age = this.profile?.age ?? 8;
    return Math.max(6, Math.min(10, age + (this.quiz.level?.[subject] ?? 0)));
  }

  /** Réponse à une question : le niveau de la matière monte ou descend (décalage d'âge, -2 à +2). */
  _adaptQuestions(subject, points) {
    const q = this.quiz;
    const { gauge, step } = moveGauge(q.gauge[subject] ?? 0, points, QUESTION_GAUGE.limit);
    q.gauge[subject] = gauge;
    if (!step) return;
    const age = this.profile?.age ?? 8;
    const next = Math.max(6, age - 2, Math.min(10, age + 2, this.effectiveAge(subject) + step));
    q.level[subject] = next - age;
  }

  /** Réussite (points > 0) ou coup reçu (points < 0) en combat. */
  recordCombat(points) {
    const d = this.difficulty;
    const { gauge, step } = moveGauge(d.gauge, points, COMBAT_GAUGE.limit);
    d.gauge = gauge;
    d.combat = Math.max(-2, Math.min(2, d.combat + step));
  }

  /** Le héros est à terre : un niveau de moins, tout de suite. */
  recordDefeat() {
    this.recordCombat(-2 * COMBAT_GAUGE.limit);
  }

  // --- révision des erreurs (répétition espacée)
  /** Questions ratées dont la date de révision est arrivée. */
  dueReviews(subject = null, now = Date.now()) {
    return Object.values(this.quiz.review ?? {})
      .filter((r) => r.due <= now && (!subject || r.q.subject === subject))
      .sort((a, b) => a.due - b.due)
      .map((r) => r.q);
  }

  // --- délais (ex. attendre avant de retenter des questions)
  setCooldown(key, seconds) {
    this.cooldowns[key] = this.playTime + seconds;
  }

  cooldownLeft(key) {
    return Math.max(0, (this.cooldowns[key] ?? 0) - this.playTime);
  }

  // --- questions scolaires
  /**
   * Enregistre une série de réponses.
   * - statistiques par matière, erreurs à retravailler (bilan) ;
   * - difficulté automatique : 3 bonnes réponses de suite → un niveau au-dessus,
   *   2 erreurs de suite → un niveau en dessous ;
   * - révision : une question ratée revient après `reviewDays[0]` jours, puis de plus en plus tard
   *   (dès le matin du jour prévu, même si l'enfant joue plus tôt que la fois d'avant).
   */
  recordQuiz(results, { now = Date.now(), reviewDays = [1, 3, 7] } = {}) {
    const inDays = (n) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      return d.setDate(d.getDate() + n);
    };
    const q = this.quiz;
    q.level ??= {};
    q.gauge ??= {};
    q.review ??= {};
    for (const r of results) {
      // Difficulté automatique
      this._adaptQuestions(r.subject, !r.ok ? QUESTION_GAUGE.wrong : r.hints ? 0 : QUESTION_GAUGE.ok);
      // Révision espacée
      const key = r.id ?? r.prompt;
      if (r.question) {
        const rv = q.review[key];
        if (!r.ok) q.review[key] = { q: r.question, step: 0, due: inDays(reviewDays[0]) };
        else if (rv && rv.due <= now) {
          rv.step++;
          if (rv.step >= reviewDays.length) delete q.review[key];
          else rv.due = inDays(reviewDays[rv.step]);
        }
      }
    }
    for (const r of results) {
      if (r.id && !r.id.startsWith('gen:')) {
        this.quiz.seen = this.quiz.seen.filter((id) => id !== r.id);
        this.quiz.seen.push(r.id);
      }
      const st = (this.quiz.stats[r.subject] ??= { ok: 0, total: 0 });
      st.total++;
      if (r.ok) st.ok++;
      // Erreurs à retravailler (pour le bilan des parents).
      const key = r.id ?? r.prompt;
      const m = this.quiz.missed[key];
      if (!r.ok) this.quiz.missed[key] = { prompt: r.prompt, answer: r.answer, subject: r.subject, wrong: (m?.wrong ?? 0) + 1, fixed: false, at: this.playTime };
      else if (m) m.fixed = true;
    }
    const keys = Object.keys(this.quiz.missed);
    if (keys.length > 60) {
      keys.sort((a, b) => this.quiz.missed[a].at - this.quiz.missed[b].at);
      for (const k of keys.slice(0, keys.length - 60)) delete this.quiz.missed[k];
    }
    if (this.quiz.seen.length > 300) this.quiz.seen = this.quiz.seen.slice(-300);
    this._changed('quiz');
  }

  _changed(kind, key) {
    this.events.emit('change', { kind, key });
  }

  // --- drapeaux
  flag(name) {
    return !!this.flags[name];
  }

  setFlag(name, value = true) {
    if (this.flag(name) === !!value) return;
    if (value) this.flags[name] = true;
    else delete this.flags[name];
    this._changed('flag', name);
  }

  // --- compteurs
  counter(name) {
    return this.counters[name] || 0;
  }

  addCounter(name, by = 1) {
    this.counters[name] = this.counter(name) + by;
    this._changed('counter', name);
  }

  setCounter(name, value) {
    this.counters[name] = value;
    this._changed('counter', name);
  }

  // --- inventaire
  count(item) {
    return this.items[item] || 0;
  }

  give(item, n = 1, max = Infinity) {
    this.items[item] = Math.min(max, this.count(item) + n);
    this._changed('item', item);
  }

  /** Retire n exemplaires. Renvoie false (et ne retire rien) s'il n'y en a pas assez. */
  take(item, n = 1) {
    if (this.count(item) < n) return false;
    this.items[item] -= n;
    if (this.items[item] <= 0) delete this.items[item];
    this._changed('item', item);
    return true;
  }

  // --- vie
  heal(n) {
    this.hp = Math.min(this.maxHp, this.hp + n);
    this._changed('hp');
  }

  damage(n) {
    this.hp = Math.max(0, this.hp - n);
    this._changed('hp');
    return this.hp;
  }

  setMaxHp(n, fill = false) {
    this.maxHp = n;
    if (fill) this.hp = n;
    this.hp = Math.min(this.hp, n);
    this._changed('hp');
  }

  // --- quêtes ('none' | 'active' | 'done')
  questStatus(id) {
    return this.quests[id]?.status ?? 'none';
  }

  // --- sauvegarde
  toJSON() {
    return structuredClone({ flags: this.flags, counters: this.counters, items: this.items, hp: this.hp, maxHp: this.maxHp, quests: this.quests, profile: this.profile, quiz: this.quiz, playTime: this.playTime, cooldowns: this.cooldowns, bagSize: this.bagSize, petTime: this.petTime, equipped: this.equipped, difficulty: this.difficulty, daily: this.daily, album: this.album, logic: this.logic, kept: this.kept, lastQuest: this.lastQuest });
  }

  load(data) {
    this.reset(data.maxHp);
    const d = structuredClone(data);
    d.quiz = { seen: [], stats: {}, missed: {}, level: {}, gauge: {}, review: {}, ...d.quiz };
    this.album = null; // partie d'avant l'album : rempli par fillAlbum
    Object.assign(this, d);
    this._changed('load');
  }
}

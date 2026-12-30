import { createRng } from '../../engine/index.js';
import { SUBJECTS } from './QuestionBank.js';

// MODE QUIZ, sans l'aventure : les questions d'une classe, par matière et par thème, toujours en choix multiples.
// À côté des matières, des modes (« En images », « Écoute l'anglais ») ont leurs propres questions et thèmes.
// `content` : { topics, topicOf, makeFor, toChoice, makeModes } (voir content/quiz/qcm.js).
// Un thème est adapté à la classe : on commence par ce qui est nouveau dans cette classe, puis on révise.
// Les progrès ont leur propre sauvegarde, `quiz-<profil>` : { ok: [identifiants réussis], missed: { id: question } }.

const MAX_MISSED = 60;
const PARENTS = 3; // questions des parents en tête d'une série, au plus

export class Practice {
  constructor({ bank, content, saves, profile, rng = createRng(Date.now() % 1e9) }) {
    Object.assign(this, { bank, content, saves, rng });
    this.modes = content.makeModes(bank);
    this.slot = `quiz-${profile.id}`;
    this.custom = saves?.load(`custom-${profile.id}`)?.data ?? []; // questions des parents : dans « Tout mélanger » de leur matière
    const kept = saves?.load(this.slot)?.data;
    this.ok = new Set(kept?.ok ?? []);
    this.missed = new Map(Object.entries(kept?.missed ?? {}).filter(([id, q]) => !q.custom || this.custom.some((c) => c.id === id))); // un parent a pu supprimer la sienne
  }

  /** Matières, dans l'ordre d'affichage. */
  get subjects() {
    return Object.keys(SUBJECTS).filter((s) => this.content.topics[s]);
  }

  /** Questions de la banque pour cette classe ; matière et thème au choix (null : tous). */
  pool(age, subject = null, topic = null) {
    const mode = this.modes[subject];
    if (mode) {
      const t = mode.topics.find((x) => x.id === topic);
      return mode.questions.filter((q) => age >= q.ages[0] && age <= q.ages[1] && (!t || t.test(q)));
    }
    return [...this.bank.questions, ...this.custom].filter((q) => age >= q.ages[0] && age <= q.ages[1] && (!subject || q.subject === subject) && (!topic || (!q.custom && this.content.topicOf(q)?.id === topic)));
  }

  /** Thèmes d'une matière qui ont des questions dans cette classe : { id, label, total, done, endless }. */
  topics(age, subject) {
    return this._topics(subject).map((t) => ({ id: t.id, label: t.label, ...this.progress(age, subject, t.id) })).filter((t) => t.total || t.endless);
  }

  /** Où en est-on ? `endless` : le jeu fabrique aussi des questions (calculs). */
  progress(age, subject, topic = null) {
    const list = this.pool(age, subject, topic);
    return { total: list.length, done: list.filter((q) => this.ok.has(q.id)).length, endless: this._makers(age, subject, topic).length > 0 };
  }

  _topics(subject) {
    return subject ? (this.modes[subject]?.topics ?? this.content.topics[subject]) : Object.values(this.content.topics).flat();
  }

  _makers(age, subject, topic) {
    return this._topics(subject)
      .filter((t) => (t.kinds || t.images) && (!topic || t.id === topic) && this.content.makeFor(t, this.rng, age));
  }

  /** Une série : quelques questions des parents, puis celles jamais réussies (d'abord les nouvelles de la classe), puis les autres. */
  series({ age, subject = null, topic = null, count = 10 }) {
    const { rng } = this;
    const mix = (list) => list.map((q) => [rng(), q]).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
    const all = this.pool(age, subject, topic);
    const steps = (list) => mix(list).sort((a, b) => (a.ages[0] === age ? 0 : 1) - (b.ages[0] === age ? 0 : 1));
    const fresh = steps(all.filter((q) => !this.ok.has(q.id)));
    const parents = fresh.filter((q) => q.custom).slice(0, PARENTS);
    const fixed = [...parents, ...fresh.filter((q) => !q.custom), ...steps(all.filter((q) => this.ok.has(q.id)))];
    const makers = this._makers(age, subject, topic);
    // Toutes matières : les calculs ne prennent qu'une place sur huit, comme les autres matières.
    // En images : une sur trois. Matière de calculs : presque toutes ; un thème qui a aussi des questions écrites : la moitié.
    const share = !subject ? 1 / 8 : this.modes[subject] ? 1 / 3 : topic ? 0.5 : 0.85;
    const out = [];
    for (let tries = 0; out.length < count && tries < count * 30; tries++) {
      const made = makers.length && out.length >= parents.length && (!fixed.length || rng() < share);
      const q = made ? this.content.makeFor(rng.pick(makers), rng, age) : fixed.shift();
      if (!q) break;
      // Un parent n'écrit que la bonne réponse : sauf pour un nombre, sa question garde la réponse à écrire.
      const c = this.content.toChoice(q, { rng, questions: this.bank.questions }) ?? (q.custom ? q : null);
      if (!c || out.some((o) => o.id === c.id)) continue;
      // Au CP, trois réponses au plus : moins à lire.
      const choices = age === 6 && c.choices?.length > 3 ? [c.answer, ...c.choices.filter((x) => x !== c.answer).slice(0, 2)] : c.choices;
      out.push({ ...c, ...(choices && { choices }), age });
    }
    return out;
  }

  /** Les erreurs à revoir, les plus anciennes d'abord. Avec `age` : celles faites dans cette classe. */
  review(count = 10, age = null) {
    return [...this.missed.values()].filter((q) => !age || !q.age || q.age === age).slice(0, count);
  }

  /** Retient une série : une erreur se revoit jusqu'à ce qu'elle soit réussie. */
  record(results) {
    for (const r of results) {
      this.missed.delete(r.id);
      if (!r.ok) this.missed.set(r.id, r.question);
      else if (!r.id.startsWith('gen:')) this.ok.add(r.id);
    }
    while (this.missed.size > MAX_MISSED) this.missed.delete(this.missed.keys().next().value);
    this.saves?.save(this.slot, { ok: [...this.ok], missed: Object.fromEntries(this.missed) });
  }
}

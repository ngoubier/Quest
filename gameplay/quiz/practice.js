import { createRng } from '../../engine/index.js';
import { SUBJECTS } from './QuestionBank.js';
import { dayKey } from './daily.js';

// MODE QUIZ, sans l'aventure : les questions d'une classe, par matière et par thème, toujours en choix multiples.
// À côté des matières, des modes (« En images », « Écoute l'anglais ») ont leurs propres questions et thèmes.
// `content` : { topics, topicOf, makeFor, toChoice, makeModes } (voir content/quiz/qcm.js).
// Un thème est adapté à la classe : on commence par ce qui est nouveau dans cette classe, puis on révise.
// Les progrès ont leur propre sauvegarde, `quiz-<profil>`, écrite après chaque réponse :
// { ok: [identifiants réussis], missed: { id: question }, days: { '2027-01-02': { '8:maths': [réponses, justes] } } }.
// `days` : par classe (l'âge) et par matière ou mode ; au-delà d'un an, tout est ajouté au jour OLD.

const MAX_MISSED = 60;
const MAX_DAYS = 366;
const ENOUGH = 10; // réponses : en dessous, un pourcentage ne veut rien dire
const OLD = '0000-00-00'; // réponses de plus d'un an
const PARENTS = 3; // questions des parents en tête d'une série, au plus

/** Nombre de réponses données dans le Quiz, d'après sa sauvegarde. */
export const quizAnswers = (data) => Object.values(data?.days ?? {}).reduce((n, d) => n + Object.values(d).reduce((a, [k]) => a + k, 0), 0);

/** Le jour du calendrier, `back` jours avant `now` (à midi : sans effet du changement d'heure). */
function dayBefore(now, back) {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back, 12);
}

export class Practice {
  constructor({ bank, content, saves, profile, rng = createRng(Date.now() % 1e9) }) {
    Object.assign(this, { bank, content, saves, rng });
    this.age = profile.age ?? 8;
    this.modes = content.makeModes(bank);
    this.slot = `quiz-${profile.id}`;
    this.custom = saves?.load(`custom-${profile.id}`)?.data ?? []; // questions des parents : dans « Tout mélanger » de leur matière
    const kept = saves?.load(this.slot)?.data;
    this.ok = new Set(kept?.ok ?? []);
    this.days = { ...kept?.days };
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
      out.push({ ...c, ...(choices && { choices }), age, part: this.modes[subject] ? subject : c.subject });
    }
    return out;
  }

  /** Quelques questions sur un sujet précis (`ids`), celles de la classe de l'enfant d'abord ; complétées par le thème. */
  about({ subject, topic, ids, count = 3 }) {
    const { rng, age } = this;
    const far = (q) => Math.max(0, q.ages[0] - age, age - q.ages[1]);
    const mix = (list) => list.map((q) => [rng(), q]).sort((a, b) => far(a[1]) - far(b[1]) || this.ok.has(a[1].id) - this.ok.has(b[1].id) || a[0] - b[0]).map(([, q]) => q);
    const mine = mix(this.bank.questions.filter((q) => q.subject === subject && ids.test(q.id)));
    const list = [...mine, ...this.series({ age, subject, topic, count })];
    const out = [];
    for (const q of list) {
      if (out.length === count) break;
      const c = q.part ? q : this.content.toChoice(q, { rng, questions: this.bank.questions });
      if (c && !out.some((o) => o.id === c.id)) out.push({ ...c, age, part: c.part ?? c.subject });
    }
    return out;
  }

  /** Les erreurs à revoir, les plus anciennes d'abord. Avec `age` : celles faites dans cette classe. */
  review(count = 10, age = null) {
    return [...this.missed.values()].filter((q) => !age || !q.age || q.age === age).slice(0, count);
  }

  /** Retient des réponses : une erreur se revoit jusqu'à ce qu'elle soit réussie. */
  record(results, now = Date.now()) {
    const day = (this.days[dayKey(now)] ??= {});
    for (const r of results) {
      const part = r.question?.part ?? r.question?.subject;
      if (part) {
        const sum = (day[`${r.question.age ?? this.age}:${part}`] ??= [0, 0]);
        sum[0]++;
        if (r.ok) sum[1]++;
      }
      this.missed.delete(r.id);
      if (!r.ok) this.missed.set(r.id, r.question);
      else if (!r.id.startsWith('gen:')) this.ok.add(r.id);
    }
    while (this.missed.size > MAX_MISSED) this.missed.delete(this.missed.keys().next().value);
    this._fold(now);
    this._save();
  }

  /** Efface des réponses : ces questions réussies, ces erreurs, et les parties du suivi par jour que `part` retient. Sans rien : tout. */
  reset({ ok = null, missed = null, part = () => true }) {
    for (const id of ok ?? [...this.ok]) this.ok.delete(id);
    for (const id of missed ?? [...this.missed.keys()]) this.missed.delete(id);
    this.days = Object.fromEntries(Object.entries(this.days).map(([d, parts]) => [d, Object.fromEntries(Object.entries(parts).filter(([k]) => !part(k.split(':')[1])))]).filter(([, parts]) => Object.keys(parts).length));
    this._save();
  }

  /** Remet ce que `reset` vient d'effacer. */
  restore({ ok, missed, days }) {
    Object.assign(this, { ok: new Set(ok), missed: new Map(missed), days });
    this._save();
  }

  _save() {
    this.saves?.save(this.slot, { ok: [...this.ok], missed: Object.fromEntries(this.missed), days: this.days });
  }

  /** Les jours de plus d'un an deviennent un seul total. */
  _fold(now) {
    const limit = dayKey(dayBefore(now, MAX_DAYS));
    for (const k of Object.keys(this.days)) {
      if (k >= limit || k === OLD) continue;
      const old = (this.days[OLD] ??= {});
      for (const [id, [n, ok]] of Object.entries(this.days[k])) old[id] = [(old[id]?.[0] ?? 0) + n, (old[id]?.[1] ?? 0) + ok];
      delete this.days[k];
    }
  }

  /** Réponses du jour `from` au jour `to` compris (null : sans limite), dans une classe et une matière au choix : { n, ok }. */
  answers({ from = null, to = null, age = null, part = null } = {}) {
    const out = { n: 0, ok: 0 };
    for (const [day, parts] of Object.entries(this.days)) {
      if ((from && day < from) || (to && day > to)) continue;
      for (const [id, [n, ok]] of Object.entries(parts)) {
        const [a, p] = id.split(':');
        if ((age && Number(a) !== age) || (part && p !== part)) continue;
        out.n += n;
        out.ok += ok;
      }
    }
    return out;
  }

  /** Les `count` derniers jours, le plus ancien d'abord : { date, n, ok }. */
  lastDays(count = 7, now = Date.now()) {
    return Array.from({ length: count }, (_, k) => {
      const date = dayBefore(now, count - 1 - k);
      return { date, ...this.answers({ from: dayKey(date), to: dayKey(date) }) };
    });
  }

  /** Les `count` dernières semaines, du lundi au dimanche, la plus ancienne d'abord : { date (lundi), n, ok }. */
  lastWeeks(count = 6, now = Date.now()) {
    const monday = (new Date(now).getDay() + 6) % 7; // jours depuis lundi
    return Array.from({ length: count }, (_, k) => {
      const back = monday + 7 * (count - 1 - k);
      const date = dayBefore(now, back);
      return { date, ...this.answers({ from: dayKey(date), to: dayKey(dayBefore(now, back - 6)) }) };
    });
  }

  /** Une matière dans une classe : { n, ok } depuis le début ; `rate` : les 4 dernières semaines, `before` : avant (null s'il y a trop peu de réponses). */
  trend(age, part, now = Date.now()) {
    const rate = ({ n, ok }) => (n >= ENOUGH ? ok / n : null);
    const from = dayKey(dayBefore(now, 27));
    return { ...this.answers({ age, part }), rate: rate(this.answers({ age, part, from })), before: rate(this.answers({ age, part, to: dayKey(dayBefore(now, 28)) })) };
  }
}

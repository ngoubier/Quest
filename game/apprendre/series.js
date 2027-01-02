// LES SÉRIES DU QUIZ, par thème du plan commun (content/apprendre/plan.js) et au niveau caché de l'enfant (progres.js).
// `P` : les progrès du Quiz (gameplay/quiz/practice.js). `age(niv)` : l'âge scolaire (6 à 10) de ce niveau.
import { matiereDe } from '../../content/apprendre/plan.js';

const SERIE = 10, PARENTS = 3; // questions des parents en tête d'une série, au plus
const index = new WeakMap();

/** Toutes les questions écrites d'un thème, à tout niveau : leurs identifiants. */
export function idsQuiz(P, theme) {
  let m = index.get(P);
  if (!m) {
    index.set(P, (m = {}));
    const range = (k, id) => (m[k] ??= []).push(id);
    for (const q of P.bank.questions) range(`${q.subject}/${P.content.topicOf(q)?.id}`, q.id);
    for (const [k, mode] of Object.entries(P.modes)) for (const q of mode.questions) for (const t of mode.topics) if (t.test(q)) range(`${k}/${t.id}`, q.id);
  }
  return [...new Set(theme.questions.flatMap((z) => (z.kinds ? [] : m[z.join('/')] ?? [])))];
}

/** Questions d'un thème dans une classe : chaque source à son tour. */
function dansClasse(P, theme, age, count) {
  const listes = theme.questions.map((z) => {
    if (!z.kinds) return P.series({ age, subject: z[0], topic: z[1], count });
    const l = [];
    for (let k = 0; k < count * 3 && l.length < count; k++) {
      const q = P.content.makeFor(z, P.rng, age), c = q && P.content.toChoice(q, { rng: P.rng, questions: P.bank.questions });
      if (!q) break;
      if (!c || l.some((x) => x.id === c.id)) continue;
      const choices = age === 6 && c.choices.length > 3 ? [c.answer, ...c.choices.filter((x) => x !== c.answer).slice(0, 2)] : c.choices; // CP : moins à lire
      l.push({ ...c, choices, age, part: c.subject });
    }
    return l;
  });
  return Array.from({ length: count }, (_, k) => melange(P.rng, listes).map((l) => l[k])).flat().filter(Boolean);
}
const melange = (rng, l) => l.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/** Une série sur ces thèmes, à leur niveau ; un niveau qui a trop peu de questions est complété par les plus proches. */
export function serieDe(P, themes, age, count = SERIE) {
  const listes = melange(P.rng, themes).map((t) => {
    const a = age(t.niv), l = [];
    for (const b of [6, 7, 8, 9, 10].sort((x, y) => Math.abs(x - a) - Math.abs(y - a) || x - y)) {
      if (l.length >= count) break;
      for (const q of dansClasse(P, t, b, count)) if (!l.some((x) => x.id === q.id)) l.push({ ...q, niv: t.niv, rubrique: t.mat.nom, ...(t.mat.id === 'vie' && { part: 'quotidien' }), ...(P.modes[q.part]?.dans && { part: P.modes[q.part].dans }) }); // l'heure et les pièces : suivies avec la Vie quotidienne
    }
    return l;
  });
  const out = [];
  for (let k = 0; out.length < count && listes.some((l) => l[k]); k++) for (const l of listes) if (l[k] && out.length < count && !out.some((x) => x.id === l[k].id)) out.push(l[k]);
  return out;
}

/** « Tout mélanger » : les questions des parents d'abord, puis un peu de chaque thème ; sans `matiere`, un thème par matière. */
export function melangeDe(P, matieres, age, count = SERIE) {
  const siennes = P.custom.filter((q) => !P.ok.has(q.id) && P.age >= q.ages[0] && P.age <= q.ages[1] && matieres.includes(matiereDe(q))).slice(0, PARENTS)
    .map((q) => ({ ...(P.content.toChoice(q, { rng: P.rng, questions: P.bank.questions }) ?? q), age: P.age, part: q.subject, rubrique: matiereDe(q).nom }));
  const themes = matieres.length > 1 ? melange(P.rng, matieres).map((m) => P.rng.pick(m.themes)) : matieres[0].themes;
  return [...siennes, ...serieDe(P, themes, age, count - siennes.length)];
}

// DÉFI DU JOUR : quelques questions une fois par jour (jour du calendrier de l'appareil).
// D'abord les erreurs à revoir, puis au plus une question des parents, puis les matières les moins
// travaillées, une question chacune. Suivi dans GameState.daily : { offered, done, count }.

/** Jour du calendrier local : '2026-12-29'. */
export function dayKey(now = Date.now()) {
  const d = new Date(now);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

/**
 * Questions du défi. `accept(q)` écarte celles que l'appareil ne peut pas poser (dictée sans voix).
 * Renvoie { questions, reviews } ; reviews = combien sont des erreurs à revoir.
 */
export function pickDaily({ state, bank, custom = [], count = 3, accept = () => true, now = Date.now(), random = Math.random }) {
  const questions = [];
  const add = (q) => {
    if (q && questions.length < count && accept(q) && !questions.some((o) => o.id === q.id || o.prompt === q.prompt)) questions.push(q);
  };
  state.dueReviews(null, now).forEach(add);
  const reviews = questions.length;
  const { seen, stats } = state.quiz;
  add(custom.find((q) => !seen.includes(q.id)));
  const subjects = bank
    .subjects(state.profile?.age ?? 8)
    .map((id) => ({ id, total: stats[id]?.total ?? 0, tie: random() }))
    .sort((a, b) => a.total - b.total || a.tie - b.tie);
  for (const { id } of subjects) {
    if (questions.length >= count) break;
    add(bank.pick({ age: state.effectiveAge(id), subject: id, count: 1, seen, accept })[0]);
  }
  return { questions, reviews };
}

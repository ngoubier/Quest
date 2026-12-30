// Un calcul par passage, selon l'âge : trois anneaux, une seule bonne réponse.
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = (l) => l[R(0, l.length - 1)], mixUp = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
const plus = (a, b) => [`${a} + ${b}`, a + b], less = (a, b) => [`${a} − ${b}`, a - b], times = (a, b) => [`${a} × ${b}`, a * b], share = (a, b) => [`${a * b} ÷ ${b}`, a];
const LEVEL = {
  6: [() => plus(R(2, 5), R(1, 4)), () => less(R(5, 9), R(1, 4)), () => plus(R(3, 5), R(3, 5)), () => plus(10, R(2, 8))],
  7: [() => plus(R(6, 9), R(3, 7)), () => less(R(11, 18), R(2, 7)), () => plus(R(2, 6) * 10, R(1, 3) * 10), () => times(2, R(3, 9))],
  8: [() => times(R(3, 5), R(3, 6)), () => plus(R(24, 48), R(13, 29)), () => times(pick([2, 5, 10]), R(6, 9)), () => less(R(42, 75), R(6, 9))],
  9: [() => times(R(6, 8), R(4, 9)), () => plus(R(125, 240), R(35, 75)), () => share(R(3, 9), R(2, 5)), () => less(R(100, 150), R(15, 45))],
  10: [() => times(R(7, 9), R(6, 9)), () => share(R(6, 9), R(6, 9)), () => times(R(12, 25), pick([3, 4, 5])), () => plus(R(280, 560), R(145, 290))],
};
export function questionsFor(age, n) { const kinds = LEVEL[age] ?? LEVEL[8]; return Array.from({ length: n }, (_, i) => { const [text, answer] = kinds[i % kinds.length](), near = new Set(); const steps = answer > 40 ? [1, 2, 10, -10, -1, -2] : [1, 2, -1, -2, 3]; while (near.size < 2) { const v = answer + pick(steps); if (v > 0 && v !== answer) near.add(v); } return { text: `${text} = ?`, full: `${text} = ${answer}`, answer, choices: mixUp([answer, ...near]), at: [[-7, 0.4], [0, i % 2 ? 2.4 : -1.6], [7, 0.4]] }; }); }

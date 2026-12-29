// Mathématiques : questions GÉNÉRÉES selon l'âge (infinies, jamais identiques).
// Repères : CP 6 ans, CE1 7 ans, CE2 8 ans, CM1 9 ans, CM2 10 ans.

const between = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const fmt = (n) => String(n);
const tenths = (t) => `${Math.floor(t / 10)},${t % 10}`; // 38 -> "3,8"

/** Transforme une question à réponse numérique en QCM une fois sur deux. */
function finish(rng, prompt, answer, { image, accept, choiceRatio = 0.5, spread = 10, explain } = {}) {
  const q = { subject: 'maths', prompt, answer: fmt(answer), accept, image, explain };
  if (typeof answer === 'number' && rng() < choiceRatio) {
    const set = new Set([answer]);
    let guard = 0;
    while (set.size < 4 && guard++ < 50) {
      const d = between(rng, 1, spread) * (rng() < 0.5 ? -1 : 1);
      if (answer + d >= 0) set.add(answer + d);
    }
    q.type = 'choice';
    q.choices = [...set].map(fmt);
  } else q.type = 'text';
  q.id = `gen:maths:${prompt}`;
  return q;
}

// ---------------------------------------------------------------- explications (affichées avec la correction)
/** Découpe un nombre : 347 -> [300, 40, 7]. */
const parts = (n) => [...String(n)].map((d, i, a) => Number(d) * 10 ** (a.length - 1 - i)).filter(Boolean);

/** Addition ou soustraction par étapes : « 47 + 30 = 77, puis 77 + 5 = 82. » */
function bySteps(a, b, sign) {
  if (!b) return sign > 0 ? 'Ajouter 0 ne change rien.' : 'Enlever 0 ne change rien.';
  if (sign < 0 && a === b) return 'Quand on enlève tout, il reste 0.';
  // Tout petits nombres : on compte sur ses doigts, en partant du plus grand.
  if (a + b <= 10 || (sign < 0 && a <= 10)) {
    const from = sign > 0 ? Math.max(a, b) : a;
    const n = sign > 0 ? Math.min(a, b) : b;
    const list = Array.from({ length: n }, (_, i) => from + sign * (i + 1)).join(', ');
    return `Pars de ${from} et ${sign > 0 ? 'avance' : 'recule'} de ${n} : ${list}.`;
  }
  const op = sign > 0 ? '+' : '−';
  let steps = parts(b);
  // Un seul morceau d'unités qui passe la dizaine : on s'arrête à la dizaine.
  if (steps.length === 1 && b < 10) {
    const toTen = sign > 0 ? (10 - (a % 10)) % 10 : a % 10;
    if (toTen && toTen < b) steps = [toTen, b - toTen];
  }
  let cur = a;
  return `${steps.map((n) => `${cur} ${op} ${n} = ${(cur += sign * n)}`).join(', puis ')}.`;
}

/** Multiplication expliquée avec ce que l'enfant sait déjà. */
function byTimes(a, b) {
  if (a === 1 || b === 1) return 'Multiplier par 1 ne change pas le nombre.';
  if (a === 10 || b === 10) return `Multiplier par 10 : on écrit un 0 à la fin de ${a === 10 ? b : a}.`;
  if (a > 10) {
    const [tens, units] = parts(a);
    return units ? `${tens} × ${b} = ${tens * b} et ${units} × ${b} = ${units * b}. En tout : ${a * b}.` : `${a / 10} × ${b} = ${(a / 10) * b}, puis on multiplie par 10.`;
  }
  if (a <= 5) return `${a} × ${b}, c’est ${a} fois ${b} : ${Array(a).fill(b).join(' + ')} = ${a * b}.`;
  if (a === 9) return `10 × ${b} = ${10 * b}, moins une fois ${b} : ${9 * b}.`;
  return `5 × ${b} = ${5 * b} et ${a - 5} × ${b} = ${(a - 5) * b}. En tout : ${a * b}.`;
}

/** Partage en parts égales, vérifié par la multiplication. */
const byShare = (n, d) => `En ${d} parts égales, chaque part vaut ${n / d}, car ${d} × ${n / d} = ${n}.`;

const FRUITS = ['🍎', '🍌', '🍓', '🍐', '🍒', '⭐', '🐟', '🌸'];

const KINDS = {
  add10: (rng) => {
    const a = between(rng, 1, 9);
    const b = between(rng, 0, 10 - a);
    return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 3, explain: bySteps(a, b, 1) });
  },
  sub10: (rng) => {
    const a = between(rng, 2, 10);
    const b = between(rng, 0, a);
    return finish(rng, `${a} − ${b} = ?`, a - b, { spread: 3, explain: bySteps(a, b, -1) });
  },
  count: (rng) => {
    const n = between(rng, 2, 9);
    const f = rng.pick(FRUITS);
    return finish(rng, `Combien y en a-t-il ?`, n, { image: f.repeat(n), spread: 2, explain: `Compte-les un par un avec le doigt : ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}.` });
  },
  compare20: (rng) => {
    const a = between(rng, 0, 20);
    let b = between(rng, 0, 20);
    if (b === a) b = (a + 3) % 21;
    return { id: `gen:maths:cmp${a}-${b}`, subject: 'maths', type: 'choice', prompt: 'Quel nombre est le plus grand ?', choices: [fmt(a), fmt(b)], answer: fmt(Math.max(a, b)), explain: `Quand on compte, ${Math.max(a, b)} vient après ${Math.min(a, b)} : il est plus grand.` };
  },
  add100: (rng) => {
    const a = between(rng, 10, 80);
    const b = between(rng, 2, 99 - a);
    return finish(rng, `${a} + ${b} = ?`, a + b, { explain: bySteps(a, b, 1) });
  },
  sub100: (rng) => {
    const a = between(rng, 20, 99);
    const b = between(rng, 2, a - 5);
    return finish(rng, `${a} − ${b} = ?`, a - b, { explain: bySteps(a, b, -1) });
  },
  double: (rng) => {
    const n = between(rng, 2, 25);
    return finish(rng, `Quel est le double de ${n} ?`, 2 * n, { explain: `Le double, c’est deux fois : ${n} + ${n} = ${2 * n}.` });
  },
  table2510: (rng) => {
    const a = rng.pick([2, 5, 10]);
    const b = between(rng, 1, 10);
    return finish(rng, `${a} × ${b} = ?`, a * b, { explain: byTimes(a, b) });
  },
  add1000: (rng) => {
    const a = between(rng, 100, 800);
    const b = between(rng, 10, 999 - a);
    return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 100, explain: bySteps(a, b, 1) });
  },
  table5: (rng) => {
    const a = between(rng, 2, 5);
    const b = between(rng, 2, 10);
    return finish(rng, `${a} × ${b} = ?`, a * b, { explain: byTimes(a, b) });
  },
  half: (rng) => {
    const n = 2 * between(rng, 1, 25);
    return finish(rng, `Quelle est la moitié de ${n} ?`, n / 2, { explain: `La moitié, c’est partager en 2 : ${n / 2} + ${n / 2} = ${n}.` });
  },
  table9: (rng) => {
    const a = between(rng, 2, 9);
    const b = between(rng, 2, 9);
    return finish(rng, `${a} × ${b} = ?`, a * b, { explain: byTimes(a, b) });
  },
  div: (rng) => {
    const a = between(rng, 2, 9);
    const q = between(rng, 2, 9);
    return finish(rng, `${a * q} ÷ ${a} = ?`, q, { spread: 3, explain: `On cherche combien de fois ${a} dans ${a * q} : ${a} × ${q} = ${a * q}.` });
  },
  sub1000: (rng) => {
    const a = between(rng, 200, 999);
    const b = between(rng, 10, a - 50);
    return finish(rng, `${a} − ${b} = ?`, a - b, { spread: 100, explain: bySteps(a, b, -1) });
  },
  quarter: (rng) => {
    const n = 4 * between(rng, 1, 10);
    return finish(rng, `Quel est le quart de ${n} ?`, n / 4, { spread: 3, explain: byShare(n, 4) });
  },
  bigMul: (rng) => {
    const a = between(rng, 11, 25);
    const b = between(rng, 2, 5);
    return finish(rng, `${a} × ${b} = ?`, a * b, { explain: byTimes(a, b) });
  },
  decimal: (rng) => {
    const a = between(rng, 11, 59);
    const b = between(rng, 11, 39);
    const q = { id: `gen:maths:dec${a}+${b}`, subject: 'maths', type: 'text', prompt: `${tenths(a)} + ${tenths(b)} = ?`, answer: tenths(a + b), explain: `Aligne les virgules : ${a} dixièmes + ${b} dixièmes = ${a + b} dixièmes, donc ${tenths(a + b)}.` };
    if ((a + b) % 10 === 0) q.accept = [String((a + b) / 10)];
    return q;
  },
};

// Problèmes : petites histoires à comprendre avant de calculer.
const NAMES = ['Léa', 'Tom', 'Inès', 'Hugo', 'Jade', 'Noah', 'Lina', 'Sami'];
const THINGS = [['billes', '🔵'], ['bonbons', '🍬'], ['pommes', '🍎'], ['cartes', '🃏'], ['fleurs', '🌸']];
KINDS.problemAdd = (rng) => {
  const n = rng.pick(NAMES);
  const [t] = rng.pick(THINGS);
  const a = between(rng, 3, 30);
  const b = between(rng, 2, 20);
  return finish(rng, `${n} a ${a} ${t}. On lui en donne ${b}. Combien en a-t-${n === 'Tom' || n === 'Hugo' || n === 'Noah' || n === 'Sami' ? 'il' : 'elle'} maintenant ?`, a + b, { explain: `On lui en donne : on ajoute. ${a} + ${b} = ${a + b}.` });
};
KINDS.problemSub = (rng) => {
  const n = rng.pick(NAMES);
  const [t] = rng.pick(THINGS);
  const a = between(rng, 10, 40);
  const b = between(rng, 2, a - 2);
  const pr = n === 'Tom' || n === 'Hugo' || n === 'Noah' || n === 'Sami' ? 'il' : 'elle';
  return finish(rng, `${n} a ${a} ${t}. ${pr === 'il' ? 'Il' : 'Elle'} en perd ${b}. Combien lui en reste-t-il ?`, a - b, { explain: `${pr === 'il' ? 'Il' : 'Elle'} en perd : on enlève. ${a} − ${b} = ${a - b}.` });
};
KINDS.problemMul = (rng) => {
  const boxes = between(rng, 2, 9);
  const per = between(rng, 2, 9);
  const [t] = rng.pick(THINGS);
  return finish(rng, `Il y a ${boxes} sacs de ${per} ${t}. Combien de ${t} en tout ?`, boxes * per, { explain: `${boxes} fois ${per} : ${boxes} × ${per} = ${boxes * per}.` });
};
KINDS.problemShare = (rng) => {
  const kids = between(rng, 2, 6);
  const per = between(rng, 2, 8);
  const [t] = rng.pick(THINGS);
  return finish(rng, `On partage ${kids * per} ${t} entre ${kids} enfants. Combien chacun en reçoit-il ?`, per, { spread: 3, explain: `On partage : on divise. ${kids * per} ÷ ${kids} = ${per}, car ${kids} × ${per} = ${kids * per}.` });
};

// ---------------------------------------------------------------- lire l'heure (QCM)
const hm = (h, m) => (m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`);
function clockQuestion(rng, minutes) {
  const h = between(rng, 1, 12);
  const m = rng.pick(minutes);
  const answer = hm(h, m);
  const set = new Set([answer]);
  // Pièges classiques : aiguilles inversées, heure voisine.
  const swapH = m === 0 ? 12 : Math.round(m / 5) || 12;
  const tries = [hm(swapH, (h % 12) * 5), hm((h % 12) + 1, m), hm(h === 1 ? 12 : h - 1, m), hm(h, (m + 30) % 60), hm(h, (m + 15) % 60)];
  for (const t of tries) if (set.size < 4) set.add(t);
  return { id: `gen:maths:clock${h}:${m}`, subject: 'maths', type: 'choice', prompt: 'Quelle heure est-il ?', image: { clock: [h, m] }, choices: [...set], answer, explain: m ? `La grande aiguille est sur le ${m / 5} : 5 × ${m / 5} = ${m} minutes. La petite a dépassé le ${h} : ${h} heure${h > 1 ? 's' : ''}.` : `La grande aiguille est sur le 12 : l’heure est juste. La petite est sur le ${h}.` };
}
KINDS.clockHour = (rng) => clockQuestion(rng, [0]);
KINDS.clockHalf = (rng) => clockQuestion(rng, [0, 15, 30, 45]);
KINDS.clockFive = (rng) => clockQuestion(rng, [5, 10, 20, 25, 35, 40, 50, 55, 15, 30, 45]);

// ---------------------------------------------------------------- monnaie (euros)
const euros = (cents) => (cents % 100 ? `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}` : String(cents / 100));
function moneyCount(rng, values, maxCount) {
  const n = between(rng, 2, maxCount);
  const items = Array.from({ length: n }, () => rng.pick(values)).sort((a, b) => b - a);
  const cents = items.reduce((t, v) => t + Math.round(v * 100), 0);
  const q = { id: `gen:maths:money${items.join('+')}`, subject: 'maths', type: 'text', prompt: 'Combien d’euros y a-t-il en tout ?', image: { money: items }, answer: euros(cents), explain: `${items.map((v) => euros(Math.round(v * 100))).join(' + ')} = ${euros(cents)} €.` };
  return q;
}
KINDS.moneyCoins = (rng) => moneyCount(rng, [1, 2], 4);
KINDS.moneyNotes = (rng) => moneyCount(rng, [1, 2, 5, 10, 20], 4);
KINDS.moneyChange = (rng) => {
  const note = rng.pick([5, 10, 20]);
  const price = between(rng, 1, note - 1);
  return finish(rng, `Tu achètes un livre à ${price} €. Tu paies avec un billet de ${note} €. Combien te rend-on ?`, note - price, { image: { money: [note] }, spread: 3, explain: `On rend la différence : ${note} − ${price} = ${note - price} €.` });
};
KINDS.moneyCents = (rng) => moneyCount(rng, [2, 1, 0.5, 0.2, 0.1], 4);

// ---------------------------------------------------------------- nombres, mesures, géométrie
KINDS.complement10 = (rng) => {
  const a = between(rng, 1, 9);
  return finish(rng, `${a} + ? = 10`, 10 - a, { spread: 3, explain: `De ${a} pour aller à 10, il faut avancer de ${10 - a} : ${a} + ${10 - a} = 10.` });
};
KINDS.sequence = (rng) => {
  const step = rng.pick([1, 2, 5, 10]);
  const start = between(rng, 0, 10) * (step === 1 ? 1 : 1);
  const seq = [0, 1, 2].map((i) => start + i * step);
  return finish(rng, `Quel nombre vient ensuite ? ${seq.join(', ')}, ?`, start + 3 * step, { spread: step === 1 ? 2 : step, explain: `On avance de ${step} en ${step} : ${seq[2]} + ${step} = ${start + 3 * step}.` });
};
KINDS.measures = (rng) => {
  const [unit, big, small, k] = rng.pick([['m', 'm', 'cm', 100], ['kg', 'kg', 'g', 1000], ['km', 'km', 'm', 1000], ['h', 'h', 'min', 60]]);
  const n = between(rng, 1, 5);
  return finish(rng, `${n} ${big} = combien de ${small} ?`, n * k, { spread: k / 2, choiceRatio: 0.7, explain: n === 1 ? `À retenir : 1 ${big} = ${k} ${small}.` : `1 ${big} = ${k} ${small}, donc ${n} ${big} = ${n} × ${k} = ${n * k} ${small}.` });
};
KINDS.perimeter = (rng) => {
  const a = between(rng, 2, 12);
  const b = between(rng, 2, 12);
  return finish(rng, `Quel est le périmètre d’un rectangle de ${a} cm sur ${b} cm (en cm) ?`, 2 * (a + b), { explain: `Périmètre = tour de la figure : ${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} cm.` });
};
KINDS.area = (rng) => {
  const a = between(rng, 2, 9);
  const b = between(rng, 2, 9);
  return finish(rng, `Quelle est l’aire d’un rectangle de ${a} cm sur ${b} cm (en cm²) ?`, a * b, { explain: `Aire = longueur × largeur : ${a} × ${b} = ${a * b} cm².` });
};
KINDS.percent = (rng) => {
  const [p, mult] = rng.pick([[50, 2], [25, 4], [10, 10]]);
  const n = mult * between(rng, 2, 12);
  return finish(rng, `Combien font ${p} % de ${n} ?`, (n * p) / 100, { explain: `${p} %, c’est ${{ 50: 'la moitié', 25: 'le quart', 10: 'le dixième' }[p]} : ${n} ÷ ${mult} = ${n / mult}.` });
};
KINDS.fraction = (rng) => {
  const d = rng.pick([2, 3, 4, 5]);
  const n = d * between(rng, 2, 8);
  const name = { 2: 'la moitié', 3: 'le tiers', 4: 'le quart', 5: 'le cinquième' }[d];
  return finish(rng, `Combien fait ${name} de ${n} ?`, n / d, { spread: 3, explain: byShare(n, d) });
};

const BY_AGE = {
  6: ['add10', 'sub10', 'count', 'compare20', 'complement10', 'sequence', 'moneyCoins'],
  7: ['add100', 'sub100', 'double', 'table2510', 'count', 'problemAdd', 'clockHour', 'moneyCoins', 'sequence'],
  8: ['add1000', 'sub100', 'table5', 'half', 'double', 'problemAdd', 'problemSub', 'clockHalf', 'moneyNotes', 'measures'],
  9: ['table9', 'add1000', 'sub1000', 'div', 'half', 'problemSub', 'problemMul', 'clockFive', 'moneyChange', 'perimeter', 'fraction'],
  10: ['table9', 'div', 'decimal', 'quarter', 'bigMul', 'sub1000', 'problemMul', 'problemShare', 'clockFive', 'moneyCents', 'percent', 'area', 'measures'],
};

export const MATHS_GENERATOR = {
  subject: 'maths',
  ages: [6, 10],
  make(rng, age) {
    const kinds = BY_AGE[Math.max(6, Math.min(10, age))];
    return KINDS[rng.pick(kinds)](rng);
  },
};

/** Fabrique une question d'un type donné (utilisé par d'autres matières, ex. vie quotidienne). */
export function makeKind(kind, rng) {
  return KINDS[kind](rng);
}

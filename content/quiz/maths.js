// Mathématiques : questions GÉNÉRÉES selon l'âge (infinies, jamais identiques).
// Repères : CP 6 ans, CE1 7 ans, CE2 8 ans, CM1 9 ans, CM2 10 ans.
// Programmes : cycle 2 (BO n° 41 du 31/10/2024) et cycle 3 (BO n° 16 du 17/04/2025). Voir docs/04.

const between = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
// Grands nombres avec une espace insécable : 45312 -> "45 312".
export const fmt = (n) => (Math.abs(n) >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : String(n));
/** Nombre décimal exact à partir d'un entier : dec(375, 2) -> "3,75", dec(40, 1) -> "4". */
function dec(n, places) {
  const s = String(n).padStart(places + 1, '0');
  const tail = places ? s.slice(-places).replace(/0+$/, '') : '';
  const whole = fmt(Number(places ? s.slice(0, -places) : s));
  return tail ? `${whole},${tail}` : whole;
}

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
  return `${steps.map((n) => `${fmt(cur)} ${op} ${fmt(n)} = ${fmt((cur += sign * n))}`).join(', puis ')}.`;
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

/** QCM dont les pièges sont choisis à la main (fractions, décimaux) : trois au plus, tous différents. */
function pickOne(id, prompt, answer, wrong, explain) {
  const choices = [...new Set([answer, ...wrong])].slice(0, 4);
  return { id: `gen:maths:${id}`, subject: 'maths', type: 'choice', prompt, choices, answer, explain };
}

/** Réponse décimale à écrire (« 4,5 » ou « 4,50 » : comparée par valeur). */
const write = (prompt, answer, explain) => ({ id: `gen:maths:${prompt}`, subject: 'maths', type: 'text', prompt, answer, explain });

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
  add1000: (rng) => {
    const a = between(rng, 100, 800);
    const b = between(rng, 10, 999 - a);
    return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 100, explain: bySteps(a, b, 1) });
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
  bigMul: (rng) => {
    const a = between(rng, 11, 25);
    const b = between(rng, 2, 5);
    return finish(rng, `${a} × ${b} = ?`, a * b, { explain: byTimes(a, b) });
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
const hour = (n) => ((n - 1) % 12) + 1;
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
KINDS.clockDemi = (rng) => clockQuestion(rng, [0, 30]);
KINDS.clockHalf = (rng) => clockQuestion(rng, [0, 15, 30, 45]);
KINDS.clockFive = (rng) => clockQuestion(rng, [5, 10, 20, 25, 35, 40, 50, 55, 15, 30, 45]);

// CM2 : lire l'heure, puis avancer (en passant souvent à l'heure suivante).
KINDS.clockLater = (rng) => {
  const h = between(rng, 1, 12);
  const m = 5 * between(rng, 1, 11);
  const plus = rng.pick([20, 25, 35, 40, 45, 50]);
  const at = (total) => hm(hour(h + Math.floor(total / 60)), total % 60);
  const answer = at(m + plus);
  const choices = [...new Set([answer, at(m + plus + 60), at(m + plus + 10), at(m + plus - 5)])];
  const next = m + plus > 60 ? ` Jusqu’à ${hour(h + 1)} h : ${60 - m} min, puis encore ${m + plus - 60} min.` : '';
  return { id: `gen:maths:later${h}:${m}+${plus}`, subject: 'maths', type: 'choice', prompt: `Quelle heure sera-t-il dans ${plus} minutes ?`, image: { clock: [h, m] }, choices, answer, explain: `Il est ${hm(h, m)}.${next || ` ${m} + ${plus} = ${m + plus}.`} Il sera ${answer}.` };
};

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
KINDS.moneySmall = (rng) => moneyCount(rng, [1, 2, 5, 10], 3);
KINDS.moneyNotes = (rng) => moneyCount(rng, [1, 2, 5, 10, 20], 4);
KINDS.moneyChange = (rng) => {
  const note = rng.pick([5, 10, 20]);
  const price = between(rng, 1, note - 1);
  return finish(rng, `Tu achètes un livre à ${price} €. Tu paies avec un billet de ${note} €. Combien te rend-on ?`, note - price, { image: { money: [note] }, spread: 3, explain: `On rend la différence : ${note} − ${price} = ${note - price} €.` });
};
KINDS.moneyCents = (rng) => moneyCount(rng, [2, 1, 0.5, 0.2, 0.1], 4);

KINDS.moneyMissing = (rng) => {
  const q = moneyCount(rng, [5, 2, 1, 0.5, 0.2, 0.1], 4);
  const cents = q.image.money.reduce((t, v) => t + Math.round(v * 100), 0);
  const goal = 1000 * Math.ceil((cents + 1) / 1000);
  return { ...q, id: `${q.id}<${goal}`, prompt: `Combien d’euros manque-t-il pour faire ${goal / 100} € ?`, answer: euros(goal - cents), explain: `Il y a ${euros(cents)} €. ${goal / 100} − ${euros(cents)} = ${euros(goal - cents)} €.` };
};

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
KINDS.fraction = (rng) => {
  const d = rng.pick([2, 3, 4, 5]);
  const n = d * between(rng, 2, 8);
  const name = { 2: 'la moitié', 3: 'le tiers', 4: 'le quart', 5: 'le cinquième' }[d];
  return finish(rng, `Combien fait ${name} de ${n} ?`, n / d, { spread: 3, explain: byShare(n, d) });
};

// ---------------------------------------------------------------- CP : tables d'addition, nombres jusqu'à 100
KINDS.add20 = (rng) => {
  const a = between(rng, 2, 10);
  const b = between(rng, 2, 10);
  return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 3, explain: bySteps(a, b, 1) });
};
KINDS.hole20 = (rng) => {
  const a = between(rng, 2, 10);
  const b = between(rng, 2, 10);
  return finish(rng, `${a} + ? = ${a + b}`, b, { spread: 3, explain: `De ${a} pour aller à ${a + b}, il faut avancer de ${b} : ${a} + ${b} = ${a + b}.` });
};
KINDS.tens = (rng) => {
  const a = between(rng, 11, 79);
  const b = 10 * between(rng, 1, Math.floor((99 - a) / 10));
  return finish(rng, `${a} + ${b} = ?`, a + b, { explain: `On ajoute ${b / 10} dizaine${b > 10 ? 's' : ''}, les unités ne changent pas : ${a} + ${b} = ${a + b}.` });
};
KINDS.smallDouble = (rng) => {
  const n = between(rng, 1, 10);
  return finish(rng, `Quel est le double de ${n} ?`, 2 * n, { spread: 3, explain: `Le double, c’est deux fois : ${n} + ${n} = ${2 * n}.` });
};
KINDS.smallHalf = (rng) => {
  const n = between(rng, 1, 10);
  return finish(rng, `Quelle est la moitié de ${2 * n} ?`, n, { spread: 3, explain: `La moitié, c’est partager en 2 : ${n} + ${n} = ${2 * n}.` });
};

// ---------------------------------------------------------------- comparer et lire les nombres, de plus en plus grands
function compare(rng, max) {
  const a = between(rng, Math.ceil(max / 20), max);
  // Nombres proches ou aux chiffres mélangés : il faut regarder chaque chiffre.
  const near = between(rng, 1, Math.ceil(max / 20)) * (rng() < 0.5 ? -1 : 1);
  const b = a + near > max ? a - Math.abs(near) : a + near;
  const [hi, lo] = [Math.max(a, b), Math.min(a, b)];
  const [h, l] = [String(hi), String(lo)];
  const i = [...h].findIndex((c, k) => c !== l[k]);
  const explain = h.length > l.length ? `${fmt(hi)} a plus de chiffres que ${fmt(lo)} : il est plus grand.` : `On compare chiffre par chiffre, depuis la gauche : ${h[i]} est plus grand que ${l[i]}.`;
  return { id: `gen:maths:cmp${a}-${b}`, subject: 'maths', type: 'choice', prompt: 'Quel nombre est le plus grand ?', choices: [fmt(a), fmt(b)], answer: fmt(hi), explain };
}
KINDS.compare100 = (rng) => compare(rng, 100);
KINDS.compare1000 = (rng) => compare(rng, 1000);
KINDS.compare10000 = (rng) => compare(rng, 10000);
KINDS.compareBig = (rng) => compare(rng, 999999);
KINDS.compareHuge = (rng) => compare(rng, 999999999);

const RANKS = ['unités', 'dizaines', 'centaines', 'unités de mille', 'dizaines de mille', 'centaines de mille'];
function digit(rng, length) {
  // Chiffres tous différents : une seule réponse possible.
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const digits = Array.from({ length }, () => pool.splice(between(rng, 0, pool.length - 1), 1)[0]);
  const n = Number(digits.join(''));
  const r = between(rng, 0, length - 1);
  const answer = String(digits[length - 1 - r]);
  const wrong = digits.map(String).filter((d) => d !== answer).slice(0, 3);
  return pickOne(`rang${n}-${r}`, `Dans ${fmt(n)}, quel est le chiffre des ${RANKS[r]} ?`, answer, wrong, `En partant de la droite, le chiffre des ${RANKS[r]} est le ${r ? `${r + 1}e` : '1er'} : ${answer}.`);
}
KINDS.digit1000 = (rng) => digit(rng, 3);
KINDS.digit10000 = (rng) => digit(rng, 4);
KINDS.digitBig = (rng) => digit(rng, 6);

// ---------------------------------------------------------------- calculs sur de plus grands nombres
KINDS.hundreds = (rng) => {
  const a = between(rng, 101, 799);
  const b = rng.pick([10, 20, 30, 100, 200]);
  return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 100, explain: bySteps(a, b, 1) });
};
KINDS.add10000 = (rng) => {
  const a = between(rng, 1000, 7000);
  const b = 10 * between(rng, 2, 250);
  return finish(rng, `${a} + ${b} = ?`, a + b, { spread: 200, explain: bySteps(a, b, 1) });
};
KINDS.addBig = (rng) => {
  const a = 100 * between(rng, 101, 5000);
  const b = 1000 * between(rng, 2, 90);
  return finish(rng, `${fmt(a)} + ${fmt(b)} = ?`, a + b, { spread: 9000, explain: bySteps(a, b, 1) });
};
KINDS.times10 = (rng) => {
  const a = between(rng, 3, 99);
  const k = rng.pick([10, 100]);
  return finish(rng, `${a} × ${k} = ?`, a * k, { spread: k, explain: `Chaque chiffre prend une valeur ${k} fois plus grande : ${a} × ${k} = ${a * k}.` });
};
KINDS.timesHole = (rng) => {
  const a = between(rng, 2, 9);
  const b = between(rng, 2, 9);
  return finish(rng, `${a} × ? = ${a * b}`, b, { spread: 3, explain: `On cherche dans la table de ${a} : ${a} × ${b} = ${a * b}.` });
};
KINDS.remainder = (rng) => {
  const d = between(rng, 3, 9);
  const q = between(rng, 3, 12);
  const r = between(rng, 1, d - 1);
  const n = d * q + r;
  return finish(rng, `On range ${n} œufs dans des boîtes de ${d}. Combien d’œufs restent hors des boîtes pleines ?`, r, { spread: 2, explain: `${d} × ${q} = ${d * q} et ${n} − ${d * q} = ${r}. Il reste ${r} œuf${r > 1 ? 's' : ''}.` });
};

KINDS.mulTwo = (rng) => {
  const a = between(rng, 12, 49);
  const b = between(rng, 11, 29);
  const [t, u] = [10 * Math.floor(b / 10), b % 10];
  return finish(rng, `${a} × ${b} = ?`, a * b, { spread: 30, explain: u ? `${a} × ${t} = ${a * t} et ${a} × ${u} = ${a * u}. En tout : ${a * b}.` : `${a} × ${t / 10} = ${(a * t) / 10}, puis on multiplie par 10.` });
};
KINDS.divBig = (rng) => {
  const d = between(rng, 3, 9);
  const q = between(rng, 12, 60);
  return finish(rng, `${d * q} ÷ ${d} = ?`, q, { spread: 8, explain: `On vérifie en multipliant : ${d} × ${q} = ${d * q}.` });
};
KINDS.problemSteps = (rng) => {
  const n = between(rng, 3, 9);
  const price = between(rng, 3, 8);
  const book = between(rng, 9, 19);
  const left = 100 - n * price - book;
  return finish(rng, `J’ai 100 €. J’achète ${n} cahiers à ${price} € chacun et un livre à ${book} €. Combien d’euros me reste-t-il ?`, left, { explain: `${n} × ${price} = ${n * price}, plus ${book} : ${n * price + book} €. Et 100 − ${n * price + book} = ${left}.` });
};

// ---------------------------------------------------------------- fractions (toujours en QCM : pas de barre à taper)
const sameDen = (rng, dens) => {
  const d = rng.pick(dens);
  const a = between(rng, 1, d - 2);
  const b = between(rng, 1, d - 1 - a);
  const more = rng() < 0.5;
  // La soustraction reprend l'addition à l'envers.
  const [x, y, r] = more ? [a, b, a + b] : [a + b, b, a];
  const op = more ? '+' : '−';
  return pickOne(`frac${x}${op}${y}/${d}`, `${x}/${d} ${op} ${y}/${d} = ?`, `${r}/${d}`, [`${r}/${2 * d}`, `${r + 1}/${d}`, `${x}/${d}`].filter((f) => f !== `${r}/${d}`), `Les parts ont la même taille : ${x} part${x > 1 ? 's' : ''} ${more ? 'et' : 'moins'} ${y} part${y > 1 ? 's' : ''}, cela fait ${r}/${d}.`);
};
KINDS.addFraction = (rng) => sameDen(rng, [4, 5, 6, 8, 10]);
KINDS.addFractionBig = (rng) => sameDen(rng, [6, 7, 9, 12, 15, 20]);
KINDS.compareFraction = (rng) => {
  const d = rng.pick([3, 4, 5, 6, 8, 10]);
  const a = between(rng, 1, d - 1);
  let b = between(rng, 1, d - 1);
  if (b === a) b = a === 1 ? 2 : a - 1;
  const hi = Math.max(a, b);
  return pickOne(`fcmp${a}-${b}/${d}`, 'Quelle fraction est la plus grande ?', `${hi}/${d}`, [`${Math.min(a, b)}/${d}`], `Les parts ont la même taille : ${hi} parts, c’est plus que ${Math.min(a, b)}.`);
};
KINDS.equalFraction = (rng) => {
  const [n, d] = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]]);
  const k = rng.pick([2, 3, 4, 5].filter((v) => v * d <= 12));
  const good = `${n * k}/${d * k}`;
  const wrong = [`${n}/${d * k}`, `${n * k}/${d}`, `${n * k + 1}/${d * k}`];
  return pickOne(`feq${n}/${d}x${k}`, `Quelle fraction est égale à ${n}/${d} ?`, good, wrong, `On coupe chaque part en ${k} : ${n} × ${k} = ${n * k} parts sur ${d} × ${k} = ${d * k}.`);
};
KINDS.fractionOf = (rng) => {
  const d = rng.pick([3, 4, 5]);
  const n = between(rng, 2, d - 1);
  const one = between(rng, 2, 10);
  const all = d * one;
  return finish(rng, `Combien font les ${n}/${d} de ${all} billes ?`, n * one, { spread: 4, explain: `1/${d} de ${all}, c’est ${all} ÷ ${d} = ${one}. Donc ${n}/${d}, c’est ${n} × ${one} = ${n * one}.` });
};
KINDS.fractionDecimal = (rng) => {
  const places = rng.pick([1, 2]);
  const base = 10 ** places;
  let n = between(rng, 1, base * 2 - 1);
  if (n % 10 === 0) n++;
  const answer = dec(n, places);
  const wrong = [dec(n, places === 1 ? 2 : 1), dec(n, places + 1), `${n},${base}`];
  return pickOne(`fdec${n}/${base}`, `Comment écrit-on ${n}/${base} avec une virgule ?`, answer, wrong, `${base === 10 ? 'Des dixièmes : 1 chiffre' : 'Des centièmes : 2 chiffres'} après la virgule. ${n}/${base} = ${answer}.`);
};

// ---------------------------------------------------------------- nombres décimaux
const PLACE = ['unités', 'dixièmes', 'centièmes', 'millièmes'];
function addDecimal(rng, places, minus) {
  const k = 10 ** places;
  let a = between(rng, k + 1, 9 * k);
  let b = between(rng, Math.ceil(k / 10) + 1, 5 * k);
  if (a % 10 === 0) a++;
  if (b % 10 === 0) b++;
  if (minus) [a, b] = [a + b, b];
  const op = minus ? '−' : '+';
  const r = minus ? a - b : a + b;
  return write(`${dec(a, places)} ${op} ${dec(b, places)} = ?`, dec(r, places), `Aligne les virgules et calcule en ${PLACE[places]} : ${a} ${op} ${b} = ${r}, donc ${dec(r, places)}.`);
}
KINDS.addTenths = (rng) => addDecimal(rng, 1, rng() < 0.4);
KINDS.addHundredths = (rng) => addDecimal(rng, 2, rng() < 0.4);
function compareDecimal(rng, places) {
  // Le piège classique : « 3,45 » paraît plus grand que « 3,6 » parce que 45 > 6.
  const whole = between(rng, 0, 20);
  const t = between(rng, 2, 9);
  const small = (t - 1) * 10 ** (places - 1) + between(rng, 1, 10 ** (places - 1) - 1);
  const hi = `${whole},${t}`;
  const lo = dec(whole * 10 ** places + small, places);
  return pickOne(`dcmp${hi}-${lo}`, 'Quel nombre est le plus grand ?', hi, [lo], `Même partie entière : on compare les dixièmes. ${t} dixièmes, c’est plus que ${t - 1}.`);
}
KINDS.compareHundredths = (rng) => compareDecimal(rng, 2);
KINDS.compareThousandths = (rng) => compareDecimal(rng, 3);
KINDS.decimalTimes = (rng) => {
  const n = between(rng, 11, 999);
  const places = 2;
  const p = rng.pick([1, 2, 3]);
  const k = 10 ** p;
  const r = n * k;
  return write(`${dec(n, places)} × ${fmt(k)} = ?`, dec(r, places), `Chaque chiffre vaut ${k} fois plus : ${dec(n, places)} × ${k} = ${dec(r, places)}.`);
};
KINDS.decimalOver = (rng) => {
  const n = between(rng, 11, 999);
  const p = rng.pick([1, 2]);
  const k = 10 ** p;
  return write(`${n} ÷ ${k} = ?`, dec(n, p), `Chaque chiffre vaut ${k} fois moins : ${n} ÷ ${k} = ${dec(n, p)}.`);
};
KINDS.halfOdd = (rng) => {
  const n = 2 * between(rng, 1, 14) + 1;
  return write(`Quelle est la moitié de ${n} ?`, dec(n * 5, 1), `La moitié de ${n - 1} est ${(n - 1) / 2}, et la moitié de 1 est 0,5. En tout : ${dec(n * 5, 1)}.`);
};
KINDS.divDecimal = (rng) => {
  const d = rng.pick([2, 4, 5]);
  let n = between(rng, d + 1, 40);
  if (n % d === 0) n++;
  const r = dec((n * 100) / d, 2);
  return write(`${n} ÷ ${d} = ?`, r, `On continue après la virgule. Vérifie : ${d} × ${r} = ${n}.`);
};

// ---------------------------------------------------------------- durées et proportionnalité
KINDS.seconds = (rng) => {
  const m = between(rng, 1, 5);
  const s = 5 * between(rng, 1, 11);
  return finish(rng, `${m} min ${s} s = combien de secondes ?`, 60 * m + s, { spread: 30, explain: `1 min = 60 s, donc ${m} × 60 = ${60 * m}, et ${60 * m} + ${s} = ${60 * m + s}.` });
};
KINDS.proportion = (rng) => {
  const n = between(rng, 2, 6);
  let price = between(rng, 3, 9);
  if (price % n === 0) price++; // le prix d'un seul pain ne tombe pas juste : on raisonne en « fois plus »
  const k = between(rng, 2, 5);
  return finish(rng, `${n} pains coûtent ${price} €. Combien coûtent ${n * k} pains (en euros) ?`, price * k, { spread: 6, explain: `${n * k} pains, c’est ${k} fois plus de pains, donc ${k} fois plus cher : ${price} × ${k} = ${price * k}.` });
};

/** Types de questions de chaque âge. */
export const MATHS_KINDS = {
  6: ['add10', 'sub10', 'add20', 'hole20', 'tens', 'smallDouble', 'smallHalf', 'count', 'compare100', 'complement10', 'sequence', 'clockHour', 'moneyCoins'],
  7: ['add100', 'sub100', 'hundreds', 'table9', 'table9', 'timesHole', 'double', 'half', 'compare1000', 'digit1000', 'addFraction', 'compareFraction', 'problemAdd', 'problemSub', 'clockDemi', 'moneySmall', 'sequence'],
  8: ['add1000', 'sub1000', 'add10000', 'table9', 'timesHole', 'div', 'times10', 'bigMul', 'half', 'compare10000', 'digit10000', 'equalFraction', 'addFraction', 'problemMul', 'problemShare', 'clockHalf', 'moneyNotes', 'moneyChange', 'measures'],
  9: ['table9', 'div', 'remainder', 'bigMul', 'times10', 'addBig', 'compareBig', 'digitBig', 'addFractionBig', 'fraction', 'fractionDecimal', 'addTenths', 'addHundredths', 'compareHundredths', 'proportion', 'problemMul', 'clockFive', 'moneyCents', 'perimeter', 'measures'],
  10: ['div', 'remainder', 'mulTwo', 'divBig', 'compareHuge', 'digitBig', 'addFractionBig', 'fractionOf', 'addHundredths', 'compareThousandths', 'decimalTimes', 'decimalOver', 'halfOdd', 'divDecimal', 'proportion', 'problemSteps', 'seconds', 'clockLater', 'moneyMissing', 'area', 'measures'],
};

export const MATHS_GENERATOR = {
  subject: 'maths',
  ages: [6, 10],
  make(rng, age) {
    const kinds = MATHS_KINDS[Math.max(6, Math.min(10, age))];
    return KINDS[rng.pick(kinds)](rng);
  },
};

/** Fabrique une question d'un type donné (utilisé par d'autres matières, ex. vie quotidienne). */
export function makeKind(kind, rng) {
  return KINDS[kind](rng);
}

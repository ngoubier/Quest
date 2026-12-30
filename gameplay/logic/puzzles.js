// JEUX DE LOGIQUE — fabrique des énigmes, sans écran. Aucune question écrite à la main : elles ne s'épuisent pas.
//   makePuzzle(kind, level, rng) → { kind, level, prompt, view, options, answer, clue, why }
//   level : 0 (CP) à 4 (CM2), et 5 pour la fin d'une série au CM2.
//   options : ce que l'on peut choisir ; answer : la place de la bonne réponse ; clue : l'aide après une erreur ; why : l'explication.
// Un dessin est décrit par des mots (l'écran le dessine, voir logic/draw.js) :
//   { s: forme, c: couleur, n: combien, f: 'plein' | 'vide' | 'raye', rot: degrés, in: petite forme dedans }
//   { v: nombre }   { e: émoji (fruit) }   { poly: [[x, y]…], c, mark }

export const KINDS = {
  suite: 'Les suites',
  grille: 'La grille magique',
  intrus: 'Trouve l’intrus',
  balance: 'Les balances',
  tourne: 'Tourne-tourne',
};
export const SHAPES = ['rond', 'carre', 'triangle', 'etoile', 'losange', 'coeur'];
const COLORS = [0, 1, 2, 3];
export const FILLS = ['plein', 'raye'];

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const int = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const mix = (rng, list) => list.map((x) => [rng(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const some = (rng, list, n) => mix(rng, list).slice(0, n);
const shape = (s, c, o = {}) => ({ s, c, n: 1, f: 'plein', rot: 0, ...o });

/** Mélange la bonne réponse avec des réponses fausses, toutes différentes. CP : trois réponses, sinon quatre. */
function choose(rng, level, good, wrong) {
  const list = [good];
  for (const w of wrong) if (list.length < (level ? 4 : 3) && !list.some((x) => same(x, w))) list.push(w);
  const options = mix(rng, list);
  return { options, answer: options.findIndex((x) => same(x, good)) };
}

/** Nombres faux mais proches. */
function nearby(rng, v, extra = []) {
  const close = mix(rng, [v + 1, v - 1, v + 2, v - 2, v + 10]);
  return [...extra, ...close, v + 3, v + 4].filter((x) => x >= 0 && x !== v).map((x) => ({ v: x }));
}

// ------------------------------------------------------------------ les suites
const step = (d) => (d < 0 ? `On enlève ${-d}` : `On ajoute ${d}`);
const run = (first, next, n = 6) => Array.from({ length: n }, () => 0).reduce((l, _, i) => (l.push(i ? next(l, i) : first), l), []);
const NUMBERS = [
  null,
  (r) => { const d = pick(r, [1, 2, 2, 5, 10, -1]); return [run(d < 0 ? int(r, 12, 20) : int(r, 1, 9), (l) => l.at(-1) + d), `${step(d)} à chaque fois.`]; },
  (r) => { const d = pick(r, [3, 4, -2, -3, 'x']); return d === 'x' ? [run(int(r, 1, 3), (l) => l.at(-1) * 2), 'On double à chaque fois.'] : [run(d < 0 ? int(r, 22, 40) : int(r, 2, 15), (l) => l.at(-1) + d), `${step(d)} à chaque fois.`]; },
  (r) => { const a = int(r, 3, 6), b = int(r, 1, a - 1); return pick(r, [[run(int(r, 2, 9), (l, i) => l.at(-1) + (i % 2 ? a : -b)), `On ajoute ${a}, puis on enlève ${b}, et on recommence.`], [run(int(r, 80, 99), (l) => l.at(-1) - (a + 3)), `On enlève ${a + 3} à chaque fois.`], [run(int(r, 1, 2), (l) => l.at(-1) * 3, 5), 'On multiplie par 3 à chaque fois.']]); },
  (r) => { const a = int(r, 1, 6), [p, q] = [int(r, 2, 4), int(r, 5, 9)]; return pick(r, [
    [run(a, (l, i) => l.at(-1) + i), 'On ajoute 1, puis 2, puis 3… un de plus à chaque fois.'],
    [run(int(r, 1, 3), (l, i) => (i === 1 ? l[0] + int(r, 1, 3) : l[i - 1] + l[i - 2])), 'Chaque nombre est la somme des deux nombres juste avant.'],
    [run(a, (l, i) => (i === 1 ? 20 + a : l[i - 2] + (i % 2 ? q : p))), `Deux suites sont mélangées, un nombre sur deux : l’une avance de ${p}, l’autre de ${q}.`]]); },
  (r) => { const a = int(r, 2, 4), b = pick(r, [1, -1]); return pick(r, [
    [run(a, (l) => l.at(-1) * 2 + b), `On double, puis on ${b > 0 ? 'ajoute' : 'enlève'} 1.`],
    [run(a, (l, i) => l.at(-1) + 2 * i), 'On ajoute 2, puis 4, puis 6… deux de plus à chaque fois.'],
    [run(a * a, (l, i) => (a + i) ** 2), `Chaque nombre est multiplié par lui-même : ${a} × ${a}, ${a + 1} × ${a + 1}…`]]); },
];

function suiteNumbers(level, rng) {
  const [list, why] = NUMBERS[level](rng);
  const v = list.pop();
  const last = list.at(-1);
  return {
    prompt: 'Quel nombre vient après ?',
    view: { type: 'row', cells: [...list.map((x) => ({ v: x })), null] },
    ...choose(rng, level, { v }, nearby(rng, v, [last + list[1] - list[0]])),
    clue: level < 4 ? 'Regarde ce qu’on fait pour passer d’un nombre au suivant.' : 'Écris les écarts entre les nombres, ou regarde un nombre sur deux.',
    why,
  };
}

function suiteShapes(level, rng) {
  const shapes = some(rng, SHAPES, 4);
  const colors = some(rng, COLORS, 4);
  const n = 7;
  let at, why, wrong;
  if (level <= 1) {
    const core = pick(rng, level ? ['AABB', 'ABC', 'ABCB', 'AAB'] : ['AB', 'AAB', 'ABB', 'ABC']);
    const item = (ch) => shape(shapes['ABCD'.indexOf(ch)], colors['ABCD'.indexOf(ch)]);
    at = (i) => item(core[i % core.length]);
    wrong = ['A', 'B', 'C', 'D'].map(item);
    why = `Le même petit groupe de ${core.length} images recommence toujours.`;
  } else if (level === 2) {
    at = (i) => shape(shapes[i % 2], colors[i % 3]);
    why = 'Les formes changent une fois sur deux, et les couleurs reviennent toutes les trois images.';
  } else if (level === 3) {
    const turn = pick(rng, [90, -90, 45]);
    at = (i) => shape('fleche', colors[i % 2], { rot: (((i * turn) % 360) + 360) % 360 });
    why = `La flèche tourne ${Math.abs(turn) === 90 ? 'd’un quart de tour' : 'd’un demi-quart de tour'} à chaque fois, et la couleur change une fois sur deux.`;
    wrong = [at(n), at(n - 2), at(n - 3), at(n + 1)].map((x) => ({ ...x }));
  } else {
    at = (i) => shape(shapes[i % 3], colors[i % 2], { n: level === 4 ? 1 + (i % 2) : 1 + Math.floor(i / 2), f: level === 4 ? 'plein' : FILLS[i % 2] });
    why = level === 4 ? 'La forme revient toutes les trois images ; la couleur et le nombre changent une fois sur deux.' : 'Trois règles à la fois : la forme va par trois, la couleur et le remplissage par deux, et il y a une image de plus toutes les deux cases.';
  }
  const good = at(n - 1);
  wrong ??= [{ ...good, c: at(n).c }, { ...good, s: at(n).s }, { ...at(n) }, { ...good, n: (good.n % 3) + 1 }];
  return {
    prompt: 'Quelle image vient après ?',
    view: { type: 'row', cells: [...Array.from({ length: n - 1 }, (_, i) => at(i)), null] },
    ...choose(rng, level, good, [...mix(rng, wrong), { ...good, c: colors[3] }, { ...good, s: shapes[3] }]),
    clue: level < 2 ? 'Dis les images à voix haute, une par une.' : 'Regarde d’abord seulement les formes, puis seulement les couleurs.',
    why,
  };
}

const suite = (level, rng) => (level && rng() < 0.5 ? suiteNumbers : suiteShapes)(level, rng);

// ------------------------------------------------------------------ la grille magique
function grille(level, rng) {
  const size = level ? 3 : 2;
  const S = some(rng, SHAPES, 4);
  const C = some(rng, COLORS, 4);
  const [a, b] = [mix(rng, [1, 2, 3]), mix(rng, [1, 2, 3])];
  const rules = [
    [(r, c) => shape(S[r], C[c]), 'Sur une ligne, la forme reste la même. Dans une colonne, la couleur reste la même.'],
    [(r, c) => shape(S[r], C[c]), 'Sur une ligne, la forme reste la même. Dans une colonne, la couleur reste la même.'],
    [(r, c) => shape(S[(r + c) % 3], C[r]), 'Une couleur par ligne, et chaque ligne a les trois formes.'],
    [(r, c) => shape(S[(r + c) % 3], C[(r + 2 * c) % 3]), 'Chaque ligne a les trois formes et les trois couleurs, une seule fois chacune.'],
    [(r, c) => shape(S[(r + c) % 3], C[(r + 2 * c) % 3], { n: 1 + c }), 'Chaque ligne a les trois formes et les trois couleurs, et il y a une image de plus à chaque colonne.'],
    [(r, c) => shape(S[r], C[c], { n: [a[r], b[r], a[r] + b[r]][c] }), 'Sur chaque ligne, les deux premières cases s’additionnent pour donner la troisième.'],
  ];
  const [at, why] = rules[level];
  const [mr, mc] = level === 5 ? [int(rng, 0, 2), 2] : [int(rng, 0, size - 1), int(rng, 0, size - 1)];
  const good = at(mr, mc);
  const s2 = S.filter((s) => s !== good.s), c2 = C.filter((c) => c !== good.c);
  const wrong = [{ ...good, c: c2[0] }, { ...good, s: s2[0] }, { ...good, s: s2[1], c: c2[1] }, { ...good, c: c2[1] }];
  if (level >= 4) wrong.unshift({ ...good, n: good.n > 1 ? good.n - 1 : 2 }, ...(level === 5 ? [{ ...good, n: good.n + 1 }] : []));
  return {
    prompt: 'Quelle image va dans la case vide ?',
    view: { type: 'grid', size, cells: Array.from({ length: size * size }, (_, i) => (i === mr * size + mc ? null : at(Math.floor(i / size), i % size))) },
    ...choose(rng, level, good, wrong),
    clue: level === 5 ? 'Compte les images de chaque case, ligne par ligne.' : 'Regarde les autres lignes : qu’est-ce qui change, qu’est-ce qui reste pareil ?',
    why,
  };
}

// ------------------------------------------------------------------ trouve l'intrus
/** Six valeurs, chacune au moins deux fois : aucune ne se fait remarquer. */
const pairs = (rng, list) => { const [x, y, z] = some(rng, list, 3); return mix(rng, [x, x, y, y, z, z]); };
const inTable = (rng, t, from, to) => some(rng, Array.from({ length: to - from + 1 }, (_, i) => (i + from) * t), 5);

function oddNumbers(level, rng) {
  if (level === 2) {
    const odd = int(rng, 0, 1);
    const list = some(rng, Array.from({ length: 40 }, (_, i) => 10 + 2 * i + odd), 5);
    return [list, int(rng, 10, 45) * 2 + 1 - odd, `Tous les autres nombres sont ${odd ? 'impairs' : 'pairs'}.`, 'Regarde le dernier chiffre de chaque nombre.'];
  }
  if (level === 5) {
    const all = Array.from({ length: 89 }, (_, i) => i + 10);
    const sum = (n) => (n % 10) + Math.floor(n / 10);
    const t = int(rng, 7, 11);
    return [some(rng, all.filter((n) => sum(n) === t), 5), pick(rng, all.filter((n) => Math.abs(sum(n) - t) === 1)), `Dans tous les autres nombres, les deux chiffres additionnés font ${t}.`, 'Additionne les deux chiffres de chaque nombre.'];
  }
  const t = pick(rng, level === 3 ? [3, 4, 5] : [6, 7, 8]);
  const list = inTable(rng, t, 2, 10);
  return [list, int(rng, 3, 9) * t + pick(rng, t === 5 ? [1, -1, 2] : [2, -2]), `Tous les autres nombres sont dans la table de ${t}.`, 'Cherche une table de multiplication.'];
}

function intrus(level, rng) {
  let items, odd, why, clue;
  const [s1, s2] = some(rng, SHAPES, 2), [c1, c2] = some(rng, COLORS, 2);
  if (level >= 2 && rng() < 0.5) {
    [items, odd, why, clue] = oddNumbers(level, rng);
    [items, odd] = [items.map((v) => ({ v })), { v: odd }];
  } else if (level === 0) {
    const byShape = rng() < 0.5;
    [items, odd] = [[1, 2, 3].map(() => shape(s1, c1)), byShape ? shape(s2, c1) : shape(s1, c2)];
    [why, clue] = [byShape ? 'Il n’a pas la même forme que les autres.' : 'Il n’a pas la même couleur que les autres.', 'Compare les images deux par deux.'];
  } else if (level <= 2) {
    // La règle (forme, couleur ou remplissage) ; ce qui varie sans compter va par deux ou par trois.
    const rule = level === 1 ? pick(rng, ['s', 'c']) : 'f';
    const noise = { s: pairs(rng, SHAPES), c: pairs(rng, COLORS) };
    const [f1, f2] = some(rng, FILLS, 2);
    const at = (i, bad) => shape(rule === 's' ? (bad ? s2 : s1) : noise.s[i], rule === 'c' ? (bad ? c2 : c1) : noise.c[i], rule === 'f' ? { f: bad ? f2 : f1 } : {});
    [items, odd] = [[0, 1, 2, 3, 4].map((i) => at(i)), at(5, true)];
    why = { s: 'Tous les autres ont la même forme. La couleur ne compte pas.', c: 'Tous les autres ont la même couleur. La forme ne compte pas.', f: 'Tous les autres sont remplis de la même façon.' }[rule];
    clue = 'Quelque chose change, mais ce n’est pas ça qui compte. Cherche ce qui est pareil presque partout.';
  } else if (level === 3) {
    const S = pairs(rng, SHAPES), C = pairs(rng, COLORS), D = pairs(rng, COLORS);
    const at = (i, s) => shape(S[i], C[i], { in: { s, c: C[i] === D[i] ? (D[i] + 1) % 4 : D[i] } });
    [items, odd] = [[0, 1, 2, 3, 4].map((i) => at(i, S[i])), at(5, pick(rng, SHAPES.filter((s) => s !== S[5])))];
    [why, clue] = ['Chez tous les autres, la petite forme est la même que la grande.', 'Regarde la petite forme à l’intérieur de la grande.'];
  } else {
    const p = chiral(rng, level);
    const c = pick(rng, COLORS);
    const turns = mix(rng, [0, 1, 2, 3]);
    items = [...turns, turns[0]].map((k) => ({ poly: turnPoly(p, k), c }));
    odd = { poly: turnPoly(mirror(p), int(rng, 0, 3)), c };
    [why, clue] = ['Tous les autres sont la même forme qui tourne. L’intrus est retourné, comme dans un miroir.', 'Fais tourner chaque forme dans ta tête.'];
  }
  const options = mix(rng, [...items, odd]);
  return { prompt: items[0].v == null ? 'Une seule image ne va pas avec les autres. Laquelle ?' : 'Un seul nombre ne va pas avec les autres. Lequel ?', view: { type: 'none' }, options, answer: options.indexOf(odd), clue, why };
}

// ------------------------------------------------------------------ les balances
const FRUITS = [['🍉', 'pastèque'], ['🍍', 'ananas'], ['🍎', 'pomme'], ['🍋', 'citron'], ['🍐', 'poire'], ['🍓', 'fraise'], ['🍒', 'cerise']];
const NAMES = { rond: 'le rond', carre: 'le carré', triangle: 'le triangle', etoile: 'l’étoile', losange: 'le losange', coeur: 'le cœur' };
const plural = (n, w) => `${n} ${w}${n > 1 && !w.endsWith('s') ? 's' : ''}`;
const many = (f, n) => Array(n).fill({ e: f[0] });

function balance(level, rng) {
  const [A, B, C] = some(rng, FRUITS.map((_, i) => i), 3).sort((x, y) => x - y).map((i) => FRUITS[i]); // du plus gros au plus petit
  const scale = (l, r, tilt = 0) => ({ l, r, tilt }); // tilt 1 : la gauche est plus lourde, -1 : la droite
  if (level === 0 || (level === 2 && rng() < 0.5)) {
    // Des objets sans poids connu : il faut regarder les balances.
    const colors = some(rng, COLORS, 4);
    const order = some(rng, SHAPES, level ? 4 : 3).map((s, i) => shape(s, colors[i])); // du plus lourd au plus léger
    const heavy = rng() < 0.6;
    const good = heavy ? order[0] : order.at(-1);
    const scales = mix(rng, order.slice(1).map((f, i) => (rng() < 0.5 ? scale([order[i]], [f], 1) : scale([f], [order[i]], -1))));
    const options = mix(rng, order);
    return {
      prompt: `Quel objet est le plus ${heavy ? 'lourd' : 'léger'} ?`, view: { type: 'scales', scales }, options, answer: options.indexOf(good),
      clue: 'Le plateau qui descend porte le plus lourd.', why: `Du plus lourd au plus léger : ${order.map((f) => NAMES[f.s]).join(', ')}.`,
    };
  }
  let scales, good, prompt, why, extra = [];
  if (level <= 2) {
    const [k, m] = [int(rng, 2, level + 2), int(rng, 2, level + 1)];
    scales = [scale(many(A, 1), many(B, k))];
    good = k * m;
    prompt = `Combien de ${B[1]}s pèsent autant que ${plural(m, A[1])} ?`;
    why = `1 ${A[1]} = ${plural(k, B[1])}. Donc ${plural(m, A[1])} = ${m} × ${k} = ${good}.`;
    extra = [k + m, k];
  } else if (level === 3) {
    const [p, q] = [int(rng, 2, 4), int(rng, 2, 4)];
    scales = [scale(many(A, 1), many(B, p)), scale(many(B, 1), many(C, q))];
    good = p * q;
    prompt = `Combien de ${plural(2, C[1]).slice(2)} pèsent autant que 1 ${A[1]} ?`;
    why = `1 ${A[1]} = ${plural(p, B[1])}, et chaque ${B[1]} = ${plural(q, C[1])}. Donc ${p} × ${q} = ${good}.`;
    extra = [p + q, q];
  } else {
    const a = int(rng, 2, 4), b = int(rng, 1, 4) + (a > 3 ? 0 : 1), twice = level === 5;
    scales = [scale(many(A, twice ? 2 : 1), many(C, twice ? 2 * a : a)), scale([...many(A, 1), ...many(B, 1)], many(C, a + b))];
    good = b;
    prompt = `Combien de ${plural(2, C[1]).slice(2)} pèsent autant que 1 ${B[1]} ?`;
    why = `${twice ? `2 ${plural(2, A[1]).slice(2)} = ${2 * a}, donc 1 ${A[1]} = ${a}` : `1 ${A[1]} = ${a}`}. Il reste ${a + b} − ${a} = ${b} pour 1 ${B[1]}.`;
    extra = [a + b, a];
  }
  // Pluriel français : « ananas » ne prend pas de s de plus.
  prompt = prompt.replace('ananass', 'ananas').replace('Combien de ananas', 'Combien d’ananas');
  return { prompt, view: { type: 'scales', scales }, ...choose(rng, level, { v: good }, nearby(rng, good, mix(rng, extra)).filter((x) => x.v > 0)), clue: 'Quand la balance est droite, les deux côtés pèsent pareil. Tu peux remplacer un fruit par ce qu’il pèse.', why };
}

// ------------------------------------------------------------------ tourne-tourne
const norm = (p) => {
  const x0 = Math.min(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1]));
  return p.map(([x, y, m]) => (m ? [x - x0, y - y0, 1] : [x - x0, y - y0])).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
export const turnPoly = (p, k) => norm(Array.from({ length: k }).reduce((q) => q.map(([x, y, m]) => [-y, x, m]), p));
export const mirror = (p) => norm(p.map(([x, y, m]) => [-x, y, m]));
/** La même clé pour une forme et toutes ses rotations. */
export const polyKey = (p) => [0, 1, 2, 3].map((k) => JSON.stringify(turnPoly(p, k))).sort()[0];

/** Forme de n cases collées, qui tient dans un carré de 4. */
function grow(rng, n) {
  for (;;) {
    const p = [[0, 0]];
    while (p.length < n) {
      const [x, y] = pick(rng, p), [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
      if (!p.some((q) => q[0] === x + dx && q[1] === y + dy)) p.push([x + dx, y + dy]);
    }
    const q = norm(p);
    if (q.every(([x, y]) => x < 4 && y < 4) && !q.every(([x]) => !x) && !q.every(([, y]) => !y)) return q;
  }
}

/** Forme qui change quand on la retourne, et dont les quatre positions sont différentes. */
function chiral(rng, level) {
  for (;;) {
    const p = grow(rng, level >= 5 ? 6 : 5);
    if (polyKey(p) !== polyKey(mirror(p)) && new Set([0, 1, 2, 3].map((k) => JSON.stringify(turnPoly(p, k)))).size === 4) return p;
  }
}

/** Déplace une case : presque la même forme. */
function cousin(rng, p) {
  for (;;) {
    const q = p.map((x) => [...x]);
    const i = int(rng, 0, q.length - 1), [x, y] = pick(rng, p), [dx, dy] = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (q[i][2]) continue;
    q[i] = [x + dx, y + dy];
    const cells = new Set(q.map(([a, b]) => `${a},${b}`));
    if (cells.size < p.length) continue;
    const seen = [q[0]]; // d'un seul morceau ?
    for (const s of seen) for (const o of q) if (!seen.includes(o) && Math.abs(o[0] - s[0]) + Math.abs(o[1] - s[1]) === 1) seen.push(o);
    const out = norm(q);
    if (seen.length === q.length && out.every(([a, b]) => a < 4 && b < 4)) return out;
  }
}

function tourne(level, rng) {
  const c = pick(rng, COLORS);
  const cell = (poly) => ({ poly, c });
  if (level === 0) {
    const p = grow(rng, int(rng, 3, 4));
    const wrong = Array.from({ length: 30 }, () => cousin(rng, p)).filter((q) => !same(q, p));
    const [w, h] = [Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
    const at = [int(rng, 0, 4 - w), int(rng, 0, 4 - h)];
    return { prompt: 'Quelle pièce bouche le trou ?', view: { type: 'hole', size: 5, hole: p.map(([x, y]) => [x + at[0], y + at[1]]), c }, ...choose(rng, 0, cell(p), wrong.map(cell)), clue: 'Compte les cases du trou, ligne par ligne.', why: 'Cette pièce a exactement la forme du trou.' };
  }
  const p = level >= 3 ? chiral(rng, level) : grow(rng, level + 3);
  if (level >= 4) p[int(rng, 0, p.length - 1)][2] = 1; // une case marquée
  const key = polyKey(p);
  const good = turnPoly(p, level === 1 ? 1 : int(rng, 1, 3));
  const wrong = [];
  if (level >= 3) wrong.push(mirror(p));
  if (level >= 4) {
    const i = p.findIndex((q) => q[2]);
    const j = pick(rng, p.map((_, k) => k).filter((k) => k !== i));
    wrong.push(norm(p.map(([x, y], k) => (k === j ? [x, y, 1] : [x, y]))));
  }
  while (wrong.length < 12) wrong.push(cousin(rng, p));
  // Au CE1 et au CE2, pas de piège du miroir.
  const bad = wrong.filter((q) => polyKey(q) !== key && (level >= 3 || polyKey(mirror(q)) !== key));
  const uniq = bad.filter((q, i) => bad.findIndex((o) => polyKey(o) === polyKey(q)) === i);
  while (uniq.length < 3) { const q = cousin(rng, cousin(rng, p)); if (![p, ...uniq].some((o) => polyKey(o) === polyKey(q) || (level < 3 && polyKey(o) === polyKey(mirror(q))))) uniq.push(q); }
  return {
    prompt: 'Laquelle est la même forme, seulement tournée ?', view: { type: 'model', cell: cell(p) },
    ...choose(rng, level, cell(good), uniq.map((q) => cell(turnPoly(q, int(rng, 0, 3))))),
    clue: level >= 3 ? 'Attention au miroir : une forme retournée n’est pas une forme tournée.' : 'Penche la tête, ou imagine que tu tournes la feuille.',
    why: level >= 3 ? 'Les autres sont retournées comme dans un miroir, ou une case a bougé.' : 'Dans les autres, une case a changé de place.',
  };
}

const MAKERS = { suite, grille, intrus, balance, tourne };

export function makePuzzle(kind, level, rng) {
  return { kind, level, ...MAKERS[kind](Math.max(0, Math.min(5, level)), rng) };
}

/** Niveau d'une énigme : la classe, un cran de plus pour les deux dernières de la série, un de moins si l'enfant se trompe. */
export function levelFor(age, index, firstTry) {
  const misses = firstTry.filter((ok) => !ok).length;
  return Math.max(0, Math.min(5, age - 6 + (index >= 3 && !misses ? 1 : 0) - (misses >= 2 ? 1 : 0)));
}

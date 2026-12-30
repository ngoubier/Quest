// LES MESURES D'UNE POTION — le calcul, sans écran (l'écran : BrewScene.js).
// Le grimoire donne la recette pour un nombre de fioles ; il en faut un autre. L'enfant mesure lui-même chaque ingrédient.
//   CP, CE1 : on part d'une fiole (« 1 fiole : 2 gouttes »), et on ajoute ou on multiplie ;
//   CE2 : la moitié ou le double ;
//   CM1, CM2 : on passe par une seule fiole (proportionnalité).
//
// recette.parts  : les ingrédients, [{ icon, one: 'goutte de baie', many: 'gouttes de baie' }, ...]
// recette.tables : { young, mid, old }, listes de [fioles du grimoire, mesure 1, mesure 2, ..., fioles voulues]
//                  (les préparations suivantes prennent la ligne d'après)

export const stageOf = (age) => (age >= 10 ? 'old' : age >= 8 ? 'mid' : 'young');
const vials = (n) => `${n} fiole${n > 1 ? 's' : ''}`;
export const amount = (part, n) => `${n} ${n > 1 ? part.many : part.one}`;

/** L'exercice : { stage, from, want, base: [mesures du grimoire], good: [mesures justes] }. */
export function measure(recipe, age, turn = 0) {
  const stage = stageOf(age);
  const list = recipe.tables[stage];
  const [from, ...rest] = list[turn % list.length];
  const want = rest.pop();
  return { stage, from, want, base: rest, good: rest.map((n) => (n / from) * want) };
}

export const recipeText = (recipe, m) => `Pour ${vials(m.from)}, il faut ${recipe.parts.map((p, i) => amount(p, m.base[i])).join(' et ')}.`;
export const orderText = (m) => `Prépare ${vials(m.want)} !`;

/** Ce qu'on explique après une erreur : la façon de chercher, sur le premier ingrédient faux, jamais la réponse.
 *  À partir de la troisième (`tries`), l'opération à faire. */
export function explain(recipe, m, values, tries = 1) {
  const i = values.findIndex((v, k) => v !== m.good[k]);
  const [p, b] = [recipe.parts[i], m.base[i]];
  if (tries >= 3) return m.want < m.from && m.from % m.want === 0 ? `Il faut couper ${amount(p, b)} en ${m.from / m.want} parts égales. Une part, ça fait combien ?` : `Une fiole, c’est ${amount(p, b / m.from)}. Combien font ${m.want} fois ${b / m.from} ?`;
  if (m.stage === 'young') return `Une fiole, c’est ${amount(p, b)}. Encore une fiole, c’est encore ${b}. Compte pour ${vials(m.want)} !`;
  if (m.want * 2 === m.from) return `${vials(m.want)}, c’est la moitié de ${vials(m.from)}. Alors il faut aussi la moitié de ${amount(p, b)}.`;
  if (m.stage === 'mid' && m.want % m.from === 0) return `${vials(m.want)}, c’est ${m.want / m.from} fois ${vials(m.from)}. Alors il faut aussi ${m.want / m.from} fois ${amount(p, b)}.`;
  return `Cherche d’abord pour une seule fiole : partage ${amount(p, b)} en ${m.from}. Ensuite, multiplie par ${m.want}.`;
}

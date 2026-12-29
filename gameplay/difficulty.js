// DIFFICULTÉ CROISSANTE : le jeu suit les réussites et les échecs du joueur.
// Une jauge monte à chaque réussite et descend à chaque échec ; pleine, on passe au niveau
// au-dessus ; vide, au niveau en dessous. Elle repart ensuite de zéro.
//
//  - Questions : un niveau par matière, en classe (CP à CM2), à 2 classes au plus de celle du joueur.
//      bonne réponse sans indice : +1 · avec indice : 0 · erreur : −2 · seuil : 3
//      (3 bonnes réponses de suite → plus difficile ; 2 erreurs de suite → plus facile)
//  - Combats : 5 niveaux, de −2 à +2.
//      monstre vaincu : +1 · boss vaincu : +8 · toute sa vie perdue en coups reçus : −8 · seuil : 8
//      héros à terre : un niveau de moins, tout de suite
//
// Un monstre prend le niveau du moment quand il apparaît à l'écran : rien ne change en plein combat.

export const QUESTION_GAUGE = { ok: 1, wrong: -2, limit: 3 };
export const COMBAT_GAUGE = { kill: 1, boss: 8, life: -8, limit: 8 };

//  hp : points de vie des monstres (×) ; pace : vitesse et cadence de tir (×) ;
//  damage : demi-cœurs en plus ou en moins par coup (jamais moins de 1) ;
//  reach : pixels ajoutés tout autour de l'épée, contre les monstres seulement (frapper un peu à côté compte) ;
//  open : secondes pendant lesquelles le bouclier d'un boss reste baissé.
export const COMBAT_LEVELS = [
  { level: -2, label: 'Très facile', hp: 0.5, pace: 0.75, damage: -1, open: 9, reach: 9 },
  { level: -1, label: 'Facile', hp: 0.75, pace: 0.88, damage: -1, open: 7.5, reach: 6 },
  { level: 0, label: 'Normal', hp: 1, pace: 1, damage: 0, open: 6, reach: 0 },
  { level: 1, label: 'Difficile', hp: 1.25, pace: 1.12, damage: 0, open: 5, reach: 0 },
  { level: 2, label: 'Très difficile', hp: 1.5, pace: 1.25, damage: 1, open: 4.5, reach: 0 },
];

export const combatSettings = (level) => COMBAT_LEVELS.find((l) => l.level === level) ?? COMBAT_LEVELS[2];

/** Fait bouger une jauge. step : +1 (niveau au-dessus), −1 (en dessous) ou 0. */
export function moveGauge(gauge, points, limit) {
  const g = gauge + points;
  // petite tolérance : les coups reçus comptent en fractions de vie
  if (g >= limit - 1e-6) return { gauge: 0, step: 1 };
  if (g <= -limit + 1e-6) return { gauge: 0, step: -1 };
  return { gauge: g, step: 0 };
}

/** Le coup vient-il d'un adversaire ? (pas une chute, un piège ou sa propre bombe) */
export const isFoe = (from) => !!from && !!(from.has?.('enemy') || from.hostile || from.foe);

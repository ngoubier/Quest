// LES TRÉSORS CACHÉS — trois par monde, derrière une cachette que l'on ouvre avec un outil.
// Trouver un trésor : un objet à garder et 10 pièces ; les trois d'un monde : un cœur de vie en plus.
//
//   [objet, nom, carte, colonne, ligne, cachette, indice]
// Cachettes (gameplay/objects/Hideout.js) : leaves (épée), ice (feu), rock (bombe), mound (pelle) ;
//   wall : un mur fissuré déjà dessiné sur la carte, dont la case est donnée après l'indice.
// Certaines demandent un outil gagné dans un monde suivant : une raison de revenir.
// Un trésor est mémorisé par son nom (`tresor:<objet>`) : on peut déplacer sa cachette sans abîmer les parties.

const LIST = {
  prebois: [
    ['tr_gland', 'gland doré', 'overworld', 38, 19, 'leaves', 'Un buisson à baies dorées, tout à l’est, contre la falaise.'],
    ['tr_cloche', 'cloche du village', 'overworld', 2, 21, 'rock', 'Un rocher fissuré, tout au sud-ouest.'],
    ['tr_trefle', 'trèfle à quatre feuilles', 'overworld', 6, 1, 'mound', 'De la terre remuée, tout au nord.'],
  ],
  givre: [
    ['tr_flocon', 'flocon de cristal', 'givre', 37, 3, 'ice', 'Un bloc de glace, au nord-est.'],
    ['tr_boule', 'boule à neige', 'givre', 2, 22, 'rock', 'Un rocher fissuré, au sud-ouest.'],
    ['tr_moufle', 'moufle rouge', 'givre', 37, 17, 'mound', 'De la neige remuée, à l’est.'],
  ],
  seve: [
    ['tr_plume', 'plume de chouette', 'seve', 37, 2, 'leaves', 'Un buisson à baies dorées, dans le coin nord-est.'],
    ['tr_flute', 'flûte de bois', 'seve', 1, 20, 'rock', 'Un rocher fissuré, dans le coin sud-ouest.'],
    ['tr_jade', 'champignon de jade', 'seve', 36, 20, 'mound', 'De la terre remuée, au sud-est.'],
  ],
  aurore: [
    ['tr_lampion', 'lampion bleu', 'aurore', 33, 11, 'leaves', 'Un buisson à baies dorées, au bord du canal, à l’est.'],
    ['tr_masque', 'masque de fête', 'aurore', 2, 21, 'rock', 'Un rocher fissuré, dans le coin sud-ouest.'],
    ['tr_musique', 'boîte à musique', 'aurore', 8, 6, 'mound', 'De la terre remuée, près des massifs du nord-ouest.'],
  ],
  temps: [
    ['tr_toupie', 'toupie', 'temps', 38, 31, 'leaves', 'Un buisson à baies dorées, dans la cour, à l’est.'],
    ['gold_watch', 'montre en or', 'temps', 22, 24, 'wall', 'Un mur fissuré, juste après la porte du labyrinthe.', [21, 24]],
    ['tr_de', 'dé de pierre', 'temps', 2, 31, 'mound', 'De la terre remuée, dans la cour, à l’ouest.'],
  ],
  soleil: [
    ['tr_scarabee', 'scarabée bleu', 'soleil', 2, 1, 'mound', 'Du sable remué, dans le coin nord-ouest.'],
    ['tr_lampe', 'lampe magique', 'soleil', 24, 20, 'rock', 'Un rocher fissuré, au sud-est, avant la tempête.'],
    ['tr_pyramide', 'pyramide d’or', 'soleil', 28, 22, 'leaves', 'Un buisson sec à baies dorées, au bout d’un passage, au sud.'],
  ],
  marees: [
    ['tr_coquillage', 'coquillage nacré', 'marees', 38, 11, 'leaves', 'Des algues à baies dorées, derrière les rochers de l’est.'],
    ['tr_ancre', 'ancre d’argent', 'marees', 1, 15, 'rock', 'Un rocher fissuré, à l’ouest de la plage.'],
    ['tr_etoile', 'étoile de mer', 'marees', 31, 21, 'mound', 'Du sable remué, au sud-est.'],
  ],
  sylve: [
    ['tr_harpe', 'petite harpe d’elfe', 'sylve', 6, 25, 'leaves', 'Un buisson à baies dorées, tout à l’ouest du village.'],
    ['tr_miroir', 'miroir de lune', 'sylve', 4, 9, 'rock', 'Un rocher fissuré, au nord du lac de lune.'],
    ['tr_lune', 'broche en croissant', 'sylve', 37, 21, 'mound', 'De la terre remuée, au nord-est du village, près de la rivière.'],
  ],
  volcan: [
    ['tr_oeuf', 'œuf de dragon', 'volcan', 1, 10, 'leaves', 'Un buisson à baies dorées, au bord, à l’ouest.'],
    ['tr_rubis', 'rubis de feu', 'volcan', 38, 21, 'rock', 'Un rocher fissuré, au sud-est.'],
    ['tr_casque', 'casque de chevalier', 'volcan', 1, 21, 'mound', 'De la cendre remuée, au sud-ouest.'],
  ],
};

/** Le monstre doré : il ne blesse pas, il s'enfuit (gameplay/actors/golden.js). */
export const GOLDEN = { kind: 'goldblob', sprite: 'goldblob', hp: 1, speed: 56, damage: 0, behavior: 'runaway' };

// Couleurs de la terre remuée et du buisson, selon le lieu.
const LOOK = { givre: { mound: 'snow' }, soleil: { mound: 'sand', leaves: 'dry' }, marees: { mound: 'sand', leaves: 'weed' }, volcan: { mound: 'ash', leaves: 'dry' } };

/** Tous les trésors : { item, name, world, map, at, cover, look, clue, wall }. */
export const HIDDEN = Object.entries(LIST).flatMap(([world, list]) =>
  list.map(([item, name, map, x, y, cover, clue, wall]) => ({ item, name, world, map, at: [x, y], cover, look: LOOK[world]?.[cover] ?? '', clue, wall })),
);

export const HIDDEN_ITEMS = Object.fromEntries(HIDDEN.map((t) => [t.item, { icon: t.item, name: t.name, description: 'Un trésor caché.', max: 1, bag: false }]));

/** Trésors trouvés dans un monde (ou partout) : { found, of }. */
export function hiddenCount(state, world = null) {
  const list = HIDDEN.filter((t) => !world || t.world === world);
  return { found: list.filter((t) => state.count(t.item) > 0).length, of: list.length };
}

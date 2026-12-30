// TOUS LES MONDES — ce que le héros a déjà quand il arrive directement dans un monde : comme s'il avait
// fini les mondes d'avant, dans l'ordre de la carte. Rien d'autre : le monde choisi est neuf, son boss aussi.
// Nouveau monde : une ligne dans KINGDOM ou SYLVELUNE (un test vérifie que chaque lieu des cartes y est).

/** Le royaume d'Iris, dans l'ordre : ce qu'on gagne dans chaque monde. */
export const KINGDOM = [
  { id: 'prebois', quests: ['relic', 'bridge'], flags: ['bridge_built', 'world_open', 'boss_defeated'], items: ['royal_map'], hearts: 1 },
  { id: 'givre', quests: ['givre'], flags: ['yeti_defeated'], items: ['fire_staff', 'stone_givre'], hearts: 1 },
  { id: 'seve', quests: ['seve'], flags: ['ronce_defeated'], items: ['bow', 'stone_seve'], hearts: 1 },
  { id: 'aurore', quests: ['aurore'], flags: ['masks_defeated'], items: ['boomerang', 'stone_aurore'], hearts: 1 },
  { id: 'temps', quests: ['temps'], flags: ['minotaur_defeated'], items: ['bomb', 'stone_temps'], hearts: 1 },
  { id: 'soleil', quests: ['soleil'], flags: ['worm_defeated'], items: ['shovel', 'stone_soleil'], hearts: 1 },
  { id: 'marees', quests: ['marees'], flags: ['kraken_defeated'], items: ['trident', 'diving_suit', 'stone_marees'], hearts: 1 },
  { id: 'volcan' },
];

const fill = (map, xs, ys) => xs.flatMap((x) => ys.map((y) => `fill:${map}:${x},${y}`));

/** Sylvelune, étape par étape ; `opens` : les lieux où l'on arrive avec les étapes d'avant. */
export const SYLVELUNE = [
  { opens: ['sylve'], quests: ['sylve'], flags: ['sy_told', 'sy_home', 'sy_malombre', 'sy_lamp_1', 'sy_lamp_2', 'sy_lamp_3', ...fill('sylve', [27, 28], [18, 19]), ...fill('sylve', [10, 9, 8, 7], [11, 12])], counters: { sy_lamps: 3 }, items: ['spell_grow'], hearts: 1 },
  { opens: ['sy_lac', 'sy_ecole', 'sy_jardin', 'sy_arbres'], quests: ['licornes', 'livres', 'moon_petals'], flags: ['sy_petals', 'sy_ondin', 'sy_foal', 'sy_etoile', 'sy_books', 'sy_plate'], items: ['spell_lift', 'spell_fox', 'silver_flute', 'grimoire'], hearts: 1 },
  { opens: ['sy_marais', 'sy_plage'], quests: ['marais', 'crapotins'], flags: ['sy_roselle', 'sy_malombre2', 'gobelune_defeated', 'sy_marsh', 'sy_toadlets', 'sy_feather'], items: ['phoenix_feather'], hearts: 1 },
  { opens: ['sy_iles'], quests: ['iles', 'brouteur'], flags: ['sy_zephyrin', 'sy_azurine', 'sy_baby_1', 'sy_baby_2', 'sy_baby_3', 'sy_sky_plate', 'orageon_defeated', 'sy_malombre3', 'sy_skies', 'sy_sheep', 'sy_clue_1', 'sy_clue_2', 'sy_clue_3', 'sy_tower', ...fill('sylve_iles', [15, 14, 13, 12, 11], [14, 15]), ...fill('sylve_iles', [37, 38], [19, 20, 21, 22, 23])], counters: { sy_babies: 3, sy_clues: 3 }, items: ['spell_echo', 'dragon_scale'], hearts: 1 },
  { opens: ['sy_tour'], quests: ['tour', 'lueurs'], flags: ['sy_tw_lamp', 'sy_tw_plate_1', 'sy_tw_plate_2', 'sy_tw_fox', 'sy_crow_1', 'sy_crow_2', 'sy_crow_3', 'sy_password', 'malombre_defeated', 'sy_freed', 'sy_feast', 'sy_lights'], counters: { sy_tw_rocks: 2, sy_crows: 3 }, items: ['star_staff'], hearts: 1 },
  { opens: ['sy_vol'] },
];

/** Lieux où l'on ne va, dans l'aventure, qu'avec une quête reçue ailleurs : on l'a déjà en arrivant, avec ce que donnait l'habitant. */
const STARTS = {
  sy_lac: { quests: ['licornes'], items: ['spell_lift'] }, // Ondin
  sy_marais: { quests: ['marais'] }, // Ondin
  sy_iles: { quests: ['iles'] }, // Ondin
  sy_tour: { quests: ['tour'] }, // Azurine
};
export const startsAt = (id) => STARTS[id]?.quests ?? [];

/** Étapes déjà faites quand on arrive au lieu `id`, ou null si le lieu est inconnu. */
export function stepsBefore(id) {
  const k = KINGDOM.findIndex((w) => w.id === id);
  if (k >= 0) return KINGDOM.slice(0, k);
  const s = SYLVELUNE.findIndex((w) => w.opens.includes(id));
  return s < 0 ? null : [...KINGDOM.slice(0, 4), ...SYLVELUNE.slice(0, s)]; // Sylvelune s'ouvre avec trois pierres
}

/** Équipe un état neuf pour le lieu `id`. */
export function equip(state, id) {
  const steps = stepsBefore(id);
  if (!steps) throw new Error(`Lieu "${id}" inconnu : l’ajouter dans game/data/libre.js`);
  let tool = null;
  let hearts = 0;
  for (const s of steps) {
    for (const f of s.flags) state.flags[f] = true;
    Object.assign(state.counters, s.counters);
    for (const i of s.items) state.items[i] = i === 'bomb' ? 10 : 1;
    for (const q of s.quests) state.quests[q] = { status: 'done' };
    tool = s.items.find((i) => /^(fire_staff|bow|boomerang|bomb|shovel|trident|spell_grow|spell_lift|spell_echo)$/.test(i)) ?? tool;
    hearts += s.hearts;
  }
  if (steps.length) Object.assign(state.items, { coin: 50, potion: 1, hint: 3 });
  else state.items.hint = 1;
  for (const i of STARTS[id]?.items ?? []) state.items[tool = i] = 1;
  state.equipped = tool;
  state.maxHp = state.hp = 6 + 2 * hearts;
}

/** « Tous les objets » : les armes, les sorts, les pierres et ce qui donne un pouvoir. */
export const ALL_ITEMS = [
  'fire_staff', 'bow', 'boomerang', 'bomb', 'shovel', 'trident', 'iris_heart', 'spell_grow', 'spell_lift', 'spell_fox', 'spell_echo',
  'stone_givre', 'stone_seve', 'stone_aurore', 'stone_temps', 'stone_soleil', 'stone_marees', 'iris_armor', 'diving_suit',
  'ench_boots', 'ench_magnet', 'ench_lens', 'ench_purse',
];

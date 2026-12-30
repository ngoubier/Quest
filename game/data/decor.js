// Ce qui habille chaque carte (règles : gameplay/decor.js ; objets : game/art/decor.js).
// place : posé à la main [objet, colonne, ligne, répétition] ; scatter : semé, part des cases [objet, part, sols].
// corners : posé dans les coins des salles. clear : rien de solide (tirs, blocs à pousser) ; empty : rien du tout.

export const DECOR = {
  sylve: {
    place: [
      ['grand_arbre', 19, 20], ['maison_elfe', 8, 22], ['maison_elfe', 33, 21], ['tour_sorcier', 30, 7],
      ['table_potions', 34, 10], ['lampe_elfe', 21, 27], ['lampe_elfe', 24, 25], ['lampe_elfe', 26, 21], ['lampe_elfe', 29, 21], ['lampe_elfe', 26, 16], ['lampe_elfe', 29, 16], ['lampe_elfe', 18, 12], ['lampe_elfe', 14, 23], ['lampe_elfe', 31, 23],
      ['cristaux_lune', 3, 9], ['cristaux_lune', 13, 8], ['cristaux_lune', 42, 11], ['cristaux_lune', 7, 3], ['cristaux_lune', 15, 3], ['cristaux_lune', 39, 25],
      ['giant_shroom', 15, 27], ['giant_shroom', 34, 28], ['log', 33, 26], ['moss_rock', 24, 16],
      ['shrooms_glow', 10, 4], ['shrooms_glow', 12, 4], ['shrooms_glow', 35, 9], ['shrooms_glow', 37, 26], ['shrooms_glow', 12, 26],
    ],
    clear: [[10, 4, 12, 8], [26, 14, 29, 26], [29, 11, 34, 14], [11, 9, 13, 14], [15, 20, 18, 24], [22, 25, 30, 31]],
    scatter: [['fern', 0.09], ['shrooms_glow', 0.016], ['tuft', 0.045], ['moss_rock', 0.01]],
  },

  sylve_iles: {
    place: [
      ['lampe_elfe', 20, 24], ['lampe_elfe', 25, 25], ['lampe_elfe', 18, 11], ['lampe_elfe', 27, 12], ['lampe_elfe', 24, 17],
      ['cristaux_lune', 35, 6], ['cristaux_lune', 8, 2], ['cristaux_lune', 5, 27], ['barrel', 17, 28], ['log', 19, 29], ['stump', 9, 28], ['moss_rock', 9, 4], ['moss_rock', 38, 14], ['moss_rock', 34, 28], ['moss_rock', 9, 17],
    ],
    clear: [[20, 9, 24, 30], [26, 26, 27, 28], [11, 26, 16, 28], [28, 25, 31, 28]],
    scatter: [['fern', 0.03], ['tuft', 0.06], ['flowers', 0.015]],
  },
  // la tour : les potions au 1er étage, des colonnes contre les murs ; rien sur le chemin des rochers qui s'envolent
  sylve_malombre: {
    place: [
      ['table_potions', 18, 38], ['table_potions', 27, 38], ['barrels', 22, 42], ['crates', 30, 37], ['column', 1, 34], ['column', 13, 34], ['column_broken', 12, 42], ['cristaux_lune', 1, 42],
      ['column', 1, 23], ['column', 14, 23], ['column', 1, 31], ['column', 30, 13], ['column_broken', 18, 13], ['cristaux_lune', 30, 20], ['column', 17, 20],
      ['column', 1, 20], ['column', 14, 20], ['cristaux_lune', 14, 18], ['column', 1, 2], ['column', 14, 2], ['column', 1, 8], ['column_broken', 14, 9], ['cristaux_lune', 13, 9],
      ['cristaux_lune', 18, 2], ['cristaux_lune', 29, 8], ['column', 30, 2], ['column_broken', 17, 9], ['column', 1, 47], ['column', 1, 51], ['cristaux_lune', 12, 46], ['lampe_elfe', 12, 51],
    ],
    clear: [[2, 23, 13, 30], [5, 45, 9, 53]],
  },
  sylve_cime: { place: [['cristaux_lune', 6, 2], ['cristaux_lune', 11, 2]], empty: [[1, 3, 14, 10]] },
  sylve_nid: { place: [['cristaux_lune', 2, 4], ['cristaux_lune', 13, 4]], empty: [[1, 4, 14, 9]] },
  sylve_plage: {
    ground: ['sand'],
    place: [
      ['rowboat', 6, 9], ['rowboat', 23, 10], ['parasol', 9, 13], ['parasol', 21, 14], ['sandcastle', 11, 11], ['sandcastle', 24, 13], ['driftwood', 4, 13], ['driftwood', 19, 9], ['amphora', 26, 11],
      ['lampe_elfe', 12, 9], ['lampe_elfe', 17, 9], ['lampe_elfe', 12, 14], ['lampe_elfe', 17, 14], ['cristaux_lune', 3, 10], ['cristaux_lune', 26, 15], ['cristaux_lune', 8, 15], ['shells', 13, 10], ['shells', 16, 11], ['starfish', 10, 9], ['starfish', 15, 9],
    ],
    clear: [[13, 7, 16, 16]],
    scatter: [['shells', 0.16], ['starfish', 0.08], ['sand_stones', 0.06], ['dry_grass', 0.1]],
  },
  sylve_marais: {
    place: [
      ['hutte_sorciere', 8, 7], ['saule_tordu', 11, 17], ['saule_tordu', 4, 7], ['saule_tordu', 23, 7], ['saule_tordu', 21, 14], ['saule_tordu', 36, 9], ['saule_tordu', 10, 23], ['saule_tordu', 25, 15],
      ['lampe_elfe', 6, 10], ['lampe_elfe', 34, 12], ['lampe_elfe', 3, 15], ['log', 6, 18], ['stump', 3, 21], ['giant_shroom', 3, 18], ['giant_shroom', 32, 22], ['giant_shroom', 37, 17], ['moss_rock', 22, 8], ['barrel', 11, 13],
      ['roseaux', 12, 13], ['roseaux', 13, 8], ['roseaux', 11, 21], ['roseaux', 21, 9], ['roseaux', 22, 17], ['roseaux', 11, 16], ['roseaux', 23, 21], ['roseaux', 17, 9], ['roseaux', 18, 19], ['roseaux', 24, 14], ['roseaux', 33, 15],
      ['shrooms_glow', 23, 3], ['shrooms_glow', 27, 3], ['shrooms_glow', 28, 24], ['shrooms_glow', 32, 24],
    ],
    clear: [[14, 5, 20, 21], [22, 2, 27, 4], [27, 22, 32, 24], [9, 4, 9, 6], [2, 8, 5, 10], [23, 20, 25, 21]],
    scatter: [['fern', 0.05], ['shrooms_glow', 0.03], ['tuft', 0.06], ['roseaux', 0.03]],
  },
  sylve_mare: {
    place: [['roseaux', 4, 1], ['roseaux', 11, 1], ['roseaux', 3, 2], ['roseaux', 12, 2], ['roseaux', 3, 8], ['roseaux', 12, 8], ['roseaux', 4, 9], ['roseaux', 11, 9], ['shrooms_glow', 2, 7], ['shrooms_glow', 13, 7]],
    empty: [[1, 3, 14, 7]],
  },

  overworld: {
    place: [
      ['house_elder', 2, 2], ['house_blue', 21, 2], ['house_red', 10, 12], ['house_straw', 35, 9], ['house_red', 2, 17], ['windmill', 25, 1],
      ['well', 14, 8], ['bench', 17, 7], ['bench', 12, 7], ['lantern', 9, 5], ['lantern', 20, 5], ['lantern', 26, 5], ['lantern', 23, 7], ['lantern', 8, 9], ['lantern', 8, 15], ['lantern', 6, 19], ['lantern', 26, 19],
      ['flowerpots', 10, 4], ['flowerpots', 15, 4], ['flowerpots', 24, 3], ['flowerpots', 13, 13], ['crates', 10, 3], ['barrel', 6, 3],
      ['garden', 22, 10], ['garden', 25, 10], ['garden', 36, 13], ['fence', 34, 12], ['fence', 35, 12, 4], ['hay', 33, 10], ['hay', 38, 10], ['beehive', 32, 14], ['beehive', 34, 14],
      ['cart', 28, 8], ['laundry', 2, 20], ['barrels', 9, 17], ['fence', 9, 15, 4], ['crates', 31, 22], ['apple_tree', 4, 8], ['apple_tree', 2, 10], ['apple_tree', 12, 16], ['apple_tree', 19, 20], ['apple_tree', 15, 21], ['apple_tree', 22, 21], ['apple_tree', 25, 14], ['apple_tree', 28, 18], ['apple_tree', 21, 8], ['apple_tree', 33, 5], ['apple_tree', 28, 11], ['log', 26, 18], ['stump', 28, 22], ['moss_rock', 38, 4], ['rowboat', 25, 4],
    ],
    // Pas de petits champignons : ici, un champignon dans l'herbe est à ramasser. La ligne reste, à 0 : l'enlever déplacerait tout ce qui la suit.
    scatter: [['flowers', 0.11], ['flowers_blue', 0.075], ['tuft', 0.1], ['pebbles', 0.02], ['shrooms', 0], ['apple_tree', 0.03], ['moss_rock', 0.03], ['stump', 0.01]],
  },
  cave: { ground: ['cave_floor'], corners: ['cave_crystals', 'stalagmite', 'barrel'], scatter: [['pebbles', 0.08], ['bones', 0.03], ['shrooms_glow', 0.05], ['stalagmite', 0.12], ['cave_crystals', 0.09], ['barrel', 0.02]] },

  givre: {
    ground: ['snow', 'snow_alt'],
    place: [
      ['lantern', 18, 9], ['lantern', 20, 13], ['lantern', 18, 18], ['lantern', 4, 13], ['lantern', 20, 21], ['snowman', 15, 6], ['snowman', 35, 5], ['snowman', 9, 18], ['ice_crystals', 24, 8], ['ice_crystals', 24, 15], ['ice_crystals', 38, 9], ['ice_crystals', 31, 2], ['ice_crystals', 9, 2],
      ['sled', 7, 14], ['sled', 25, 17], ['woodpile', 8, 9], ['woodpile', 14, 16], ['bench', 15, 13], ['fishnet', 5, 19], ['barrel', 14, 15], ['crates', 7, 16], ['log', 33, 19],
    ],
    scatter: [['snow_tuft', 0.24], ['snow_stones', 0.1], ['snow_bush', 0.08], ['ice_crystals', 0.02], ['log', 0.01]],
  },
  givre_temple: { ground: ['ice_floor'], corners: ['ice_crystals', 'ice_crystals', 'snow_bush'], scatter: [['snow_stones', 0.08], ['ice_crystals', 0.12]] },

  seve: {
    place: [
      ['log', 25, 8], ['log', 33, 9], ['log', 35, 12], ['crates', 14, 18], ['stump', 14, 20], ['stump', 26, 15], ['bench', 29, 20], ['campfire', 27, 19], ['lantern', 22, 18], ['lantern', 24, 11], ['lantern', 22, 7], ['lantern', 35, 18], ['lantern', 18, 21], ['laundry', 13, 16], ['giant_shroom', 36, 3], ['giant_shroom', 27, 11], ['giant_shroom', 38, 21], ['giant_shroom', 7, 9], ['moss_rock', 18, 9], ['moss_rock', 37, 16], ['giant_shroom', 3, 5], ['giant_shroom', 8, 11], ['giant_shroom', 20, 9], ['giant_shroom', 30, 16], ['giant_shroom', 11, 21], ['moss_rock', 6, 3], ['moss_rock', 29, 11], ['log', 2, 9], ['log', 15, 12], ['log', 32, 16], ['moss_rock', 2, 21], ['stump', 35, 8],
    ],
    clear: [[0, 14, 12, 18], [11, 1, 15, 8], [24, 1, 30, 7]],
    scatter: [['fern', 0.24], ['shrooms_glow', 0.045], ['flowers', 0.008], ['tuft', 0.075], ['giant_shroom', 0.05], ['moss_rock', 0.05], ['stump', 0.03]],
  },
  // Les champignons rouges y montrent la bonne sortie : ici, seulement des bleus et des fougères.
  ...Object.fromEntries(['seve_bois1', 'seve_bois2', 'seve_bois3', 'seve_clairiere'].map((id) => [id, { scatter: [['fern', 0.26], ['shrooms_glow', 0.12], ['tuft', 0.12], ['giant_shroom', 0.06], ['moss_rock', 0.05]] }])),
  seve_chene: { ground: ['oak_floor'], corners: ['giant_shroom', 'stump', 'moss_rock'], scatter: [['fern', 0.07], ['shrooms_glow', 0.09], ['giant_shroom', 0.07], ['stump', 0.05]] },

  aurore: {
    place: [
      ['flowerpots', 12, 3], ['flowerpots', 29, 3], ['flowerpots', 36, 3], ['barrel', 13, 3], ['barrels', 37, 1], ['statue', 15, 3], ['statue', 23, 3],
      ['bench', 3, 11], ['bench', 10, 11], ['bench', 34, 11], ['bench', 16, 7], ['topiary', 18, 11], ['topiary', 22, 11], ['topiary', 13, 14], ['topiary', 27, 18], ['topiary', 13, 18], ['bench', 17, 13], ['bench', 22, 13], ['cart', 25, 13],
      ['barrels', 5, 17], ['laundry', 10, 21], ['bench', 32, 22], ['flowerpots', 7, 20], ['crates', 13, 21], ['barrel', 38, 15], ['fence', 34, 7, 2], ['garden', 11, 16], ['apple_tree', 4, 22], ['apple_tree', 27, 22], ['apple_tree', 35, 22], ['apple_tree', 24, 11],
    ],
    scatter: [['flowers', 0.18], ['flowers_blue', 0.18], ['tuft', 0.16], ['pebbles', 0.05], ['topiary', 0.01]],
  },
  aurore_egouts: { ground: ['sewer_floor'], corners: ['barrel', 'crates', 'barrel'], scatter: [['pebbles', 0.07], ['bones', 0.03], ['shrooms_glow', 0.07], ['barrel', 0.07], ['crates', 0.07]] },

  temps: {
    place: [
      ['column', 18, 27], ['column', 22, 27], ['column', 18, 31], ['column', 22, 31], ['column', 6, 28], ['column', 33, 28], ['column_broken', 8, 31], ['column_broken', 31, 27], ['column_broken', 37, 31], ['column_broken', 14, 27],
      ['sundial', 15, 30], ['sundial', 25, 31], ['statue', 10, 28], ['statue', 29, 28], ['topiary', 4, 30], ['topiary', 8, 28], ['topiary', 12, 32], ['topiary', 27, 27], ['topiary', 32, 31], ['topiary', 36, 30], ['topiary', 16, 27], ['topiary', 24, 27],
      ['bench', 14, 32], ['bench', 24, 29], ['bench', 34, 32], ['bench', 5, 32], ['apple_tree', 5, 29], ['apple_tree', 11, 30], ['apple_tree', 34, 30], ['apple_tree', 30, 32], ['garden', 1, 27], ['garden', 37, 27], ['flowerpots', 19, 29], ['flowerpots', 21, 29],
    ],
    scatter: [['flowers', 0.24], ['flowers_blue', 0.24], ['tuft', 0.18], ['pebbles', 0.04], ['gears', 0.03], ['gears', 0.07, ['maze_floor']], ['pebbles', 0.08, ['maze_floor']], ['bones', 0.03, ['maze_floor']]],
  },
  temps_arene: { ground: ['maze_floor'], corners: ['column', 'column_broken'], scatter: [['gears', 0.1], ['bones', 0.07], ['pebbles', 0.1]] },

  soleil: {
    ground: ['sand'],
    place: [
      ['column', 14, 4], ['column', 24, 4], ['column', 13, 1], ['column_broken', 11, 3], ['ruin', 9, 2], ['ruin', 22, 13], ['ruin', 3, 2], ['ribs', 5, 4], ['skull', 8, 5], ['ribs', 17, 12], ['skull', 20, 14],
      ['jars', 6, 17], ['jars', 1, 17], ['jars', 11, 17], ['carpets', 8, 18], ['carpets', 2, 18], ['cart', 14, 18], ['campfire', 6, 20], ['bench', 5, 21], ['column_broken', 20, 18], ['lantern', 12, 18], ['jars', 15, 21], ['rowboat', 10, 9],
    ],
    clear: [[15, 4, 24, 10]],
    empty: [[26, 0, 39, 18]],
    scatter: [['dry_grass', 0.18], ['sand_stones', 0.12], ['desert_bloom', 0.12], ['bones', 0.02], ['skull', 0.02], ['ruin', 0.02]],
  },
  soleil_temple: { ground: ['temple_floor'], corners: ['jars', 'column', 'jars'], scatter: [['sand_stones', 0.07], ['bones', 0.03], ['jars', 0.1], ['column_broken', 0.07]] },

  marees: {
    ground: ['sand'],
    place: [
      ['rowboat', 4, 10], ['rowboat', 27, 10], ['fishnet', 8, 10], ['fishnet', 29, 12], ['house_straw', 16, 12], ['house_blue', 22, 13], ['anchor', 18, 10], ['lantern', 19, 15], ['lantern', 21, 16], ['lantern', 23, 10], ['barrels', 16, 15], ['crates', 25, 14], ['laundry', 26, 14],
      ['parasol', 9, 15], ['parasol', 22, 19], ['parasol', 32, 18], ['parasol', 4, 17], ['sandcastle', 11, 19], ['sandcastle', 30, 20], ['sandcastle', 36, 17], ['driftwood', 13, 21], ['driftwood', 35, 21], ['driftwood', 5, 13], ['amphora', 12, 13], ['amphora', 37, 20], ['bench', 15, 19],
    ],
    scatter: [['shells', 0.15], ['starfish', 0.09], ['sand_stones', 0.08], ['dry_grass', 0.08], ['sandcastle', 0.01]],
  },
  marees_fond: {
    ground: ['seabed'],
    place: [['anchor', 8, 5], ['clam', 11, 3], ['amphora', 15, 5], ['coral_fan', 5, 3], ['coral_fan', 29, 3], ['clam', 33, 4], ['anchor', 26, 21], ['amphora', 11, 21], ['coral_fan', 18, 20]],
    clear: [[17, 2, 23, 6], [24, 5, 34, 6], [7, 17, 37, 20], [2, 18, 7, 20]],
    scatter: [['seagrass', 0.26], ['starfish', 0.09], ['shells', 0.1], ['sand_stones', 0.06], ['coral_fan', 0.12], ['clam', 0.05], ['amphora', 0.05]],
  },

  volcan: {
    ground: ['ash'],
    place: [
      ['campfire', 5, 17], ['cauldron', 7, 18], ['barrels', 7, 14], ['crates', 10, 15], ['bench', 2, 18], ['lava_rock', 18, 11], ['lava_rock', 23, 15], ['fire_crystals', 16, 16], ['fire_crystals', 22, 9], ['fire_crystals', 33, 14], ['fire_crystals', 7, 21], ['ribs', 24, 20], ['skull', 13, 20], ['ribs', 12, 9], ['lava_rock', 28, 14], ['fire_crystals', 37, 12],
    ],
    scatter: [['ash_stones', 0.16], ['ember_cracks', 0.14], ['bones', 0.05], ['lava_rock', 0.07], ['fire_crystals', 0.06], ['skull', 0.02]],
  },
  volcan_chateau: { ground: ['castle_floor'], corners: ['column', 'fire_crystals', 'column'], scatter: [['ash_stones', 0.05], ['bones', 0.04], ['column', 0.08], ['fire_crystals', 0.08], ['column_broken', 0.05]] },
};

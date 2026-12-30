// Le mobilier des mondes : taille au sol (cases), et s'il arrête le héros.
// Modèle : game/vue3d/props.js. Image 2D : game/img/decor/<nom>.webp, un carré de `span` cases, l'objet posé au milieu en bas.
const low = (span = 1.3) => ({ w: 1, h: 1, solid: false, span });
const one = (span = 1.8) => ({ w: 1, h: 1, solid: true, span });
const big = (w, h, span) => ({ w, h, solid: true, span });

export const DECOR_KINDS = {
  // maisons et grands objets
  house_elder: big(4, 3, 5), house_red: big(3, 2, 4), house_blue: big(3, 2, 4), house_straw: big(3, 2, 4),
  well: big(2, 2, 2.6), windmill: big(2, 2, 3.4), garden: big(2, 2, 2.3),
  grand_arbre: big(5, 3, 6), maison_elfe: big(4, 3, 5), tour_sorcier: big(4, 3, 5), hutte_sorciere: big(4, 3, 5), table_potions: big(2, 1, 2.2),
  // une case, on ne les traverse pas
  saule_tordu: one(2.2),
  lampe_elfe: one(), cristaux_lune: one(1.5),
  fence: one(1.2), lantern: one(), barrel: one(1.4), crates: one(1.6), hay: one(1.4), stump: one(1.4), beehive: one(1.4),
  snowman: one(), snow_bush: one(1.4), ice_crystals: one(1.5), giant_shroom: one(), moss_rock: one(1.5),
  flowerpots: one(1.4), statue: one(1.9), topiary: one(1.9), column: one(2.1), column_broken: one(1.5), sundial: one(1.5),
  apple_tree: one(2.1), skull: one(1.4), jars: one(1.4), ruin: one(1.8), sandcastle: one(1.5), amphora: one(1.5), anchor: one(1.7), clam: one(1.4), coral_fan: one(1.4),
  fire_crystals: one(1.5), lava_rock: one(1.5), campfire: one(1.4), cauldron: one(1.4), stalagmite: one(1.4), cave_crystals: one(1.5),
  // deux cases de large
  bench: big(2, 1, 2.2), barrels: big(2, 1, 2.2), log: big(2, 1, 2.2), cart: big(2, 1, 2.6), laundry: big(2, 1, 2.3), woodpile: big(2, 1, 2.2), sled: big(2, 1, 2.2),
  ribs: big(2, 1, 2.3), parasol: big(2, 1, 2.6), driftwood: big(2, 1, 2.2), rowboat: big(2, 1, 2.3), fishnet: big(2, 1, 2.3),
  // au ras du sol : on marche dessus
  roseaux: low(1.5),
  flowers: low(), flowers_blue: low(), tuft: low(), pebbles: low(), snow_tuft: low(), snow_stones: low(), fern: low(), shrooms: low(), shrooms_glow: low(),
  gears: low(), desert_bloom: low(), dry_grass: low(), sand_stones: low(), carpets: { w: 2, h: 1, solid: false, span: 2.2 },
  shells: low(), starfish: low(), seagrass: low(), ash_stones: low(), ember_cracks: low(), bones: low(),
};

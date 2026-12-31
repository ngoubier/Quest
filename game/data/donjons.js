// L'ATELIER DES DONJONS — ce qu'on peut poser, les portes, les décors, et des donjons d'exemple.
//
// Un donjon gardé : { id, name, by, look, rooms: { 'colonne,ligne': 7 lignes de 9 signes }, doors: { 'r:0,0': 'key' }, proven, plays }
//   rooms : au plus 3 x 3 salles ; un signe = une case (THINGS) ; les murs du tour ne sont pas écrits
//   doors : 'r:c,l' = entre la salle et sa voisine de droite ; 'b:c,l' = avec celle du dessous ; absente = mur
import { BOSSES, MONSTERS } from './arene.js';

export const GRID = 3; // salles par côté
export const COLS = 9; // cases d'une salle
export const ROWS = 7;
export const CROWD = 6; // monstres par salle, au plus

const beast = Object.fromEntries(MONSTERS.map((m) => [m.kind, m]));
const DROPS = [['heart', 0.25], ['coin', 0.35]]; // le même butin pour tous : pas de bombe qui tombe du ciel
const SHORT = { shroom: 'Champi', bat: 'Souris' }; // noms trop longs pour une petite carte
const monster = (kind, text) => ({ tab: 'monsters', name: beast[kind].name, short: SHORT[kind], text, icon: `${beast[kind].def.sprite}_0`, monster: true, object: { type: 'enemy', ...beast[kind].def, drops: DROPS } });

const boss = (sprite, name, text, need = null) => {
  const { name: _, shieldText, defeatedText, ...def } = BOSSES.find((b) => b.sprite === sprite).def;
  return { tab: 'boss', name, text, pic: `portraits/${sprite}`, boss: true, once: true, need, object: { type: 'boss', ...def, sprite, name, defeatedText: `${name} : vaincu ! Le trésor apparaît.` } };
};
const chest = (item, name, text) => ({ tab: 'loot', name, text, item, chest: true, object: { type: 'chest', item } });

/** Tout ce qui se pose dans une salle, par signe. `tile` : le sol change ; `object` : un objet du jeu ; `decor` : un meuble. */
export const THINGS = {
  // construire
  '#': { tab: 'build', name: 'Mur', text: 'Bloque le passage', wall: true, paint: true },
  o: { tab: 'build', name: 'Trou', text: 'On y tombe : un demi-cœur en moins', tile: 'pit', paint: true },
  l: { tab: 'build', name: 'Lave', text: 'Personne ne passe, sauf avec la Pierre de Givre', tile: 'lava', paint: true },
  1: { tab: 'build', name: 'Colonne', text: 'Pour se cacher derrière', decor: 'column' },
  2: { tab: 'build', name: 'Tonneau', text: 'Pour décorer, il bloque le passage', decor: 'barrel' },
  3: { tab: 'build', name: 'Lanterne', text: 'Pour décorer, elle éclaire', decor: 'lantern' },
  4: { tab: 'build', name: 'Cristaux', text: 'Pour décorer, ils bloquent le passage', decor: 'cave_crystals' },
  5: { tab: 'build', name: 'Os', text: 'Pour faire peur ; on marche dessus', decor: 'bones', soft: true },
  // pièges et mécanismes
  s: { tab: 'traps', name: 'Piques', text: 'Elles sortent et rentrent : il faut attendre', icon: 'spikes_up', object: { type: 'spikes' } },
  c: { tab: 'traps', name: 'Dalle fragile', short: 'Fragile', text: 'Elle s’effondre quand on marche dessus', icon: 'crumble', object: { type: 'crumble' } },
  v: { tab: 'traps', name: 'Lance-flèches', short: 'Flèches', text: 'Touche-le encore pour le tourner', icon: 'trap_down', turn: '<', object: { type: 'arrowtrap', dir: 'down' } },
  '<': { name: 'Lance-flèches', icon: 'trap_left', turn: '^', like: 'v', object: { type: 'arrowtrap', dir: 'left' } },
  '^': { name: 'Lance-flèches', icon: 'trap_up', turn: '>', like: 'v', object: { type: 'arrowtrap', dir: 'up' } },
  '>': { name: 'Lance-flèches', icon: 'trap_right', turn: 'v', like: 'v', object: { type: 'arrowtrap', dir: 'right' } },
  L: { tab: 'traps', name: 'Levier', text: 'Tous les leviers baissés ouvrent les portes à leviers', icon: 'lever_off', object: { type: 'lever' } },
  d: { tab: 'traps', name: 'Dalle', text: 'Pousse un bloc sur chaque dalle : les portes à dalles s’ouvrent', icon: 'plate', object: { type: 'plate' } },
  b: { tab: 'traps', name: 'Bloc', text: 'On le pousse, par exemple sur une dalle', icon: 'block', object: { type: 'block' } },
  // trésors
  S: { tab: 'loot', name: 'Départ', text: 'Le héros commence ici', hero: true, once: true },
  T: { tab: 'loot', name: 'Le trésor', text: 'Le but du donjon : qui l’ouvre a gagné !', icon: 'chest', star: true, once: true, object: { type: 'dungeon_treasure' } },
  k: { tab: 'loot', name: 'Clé', text: 'Ouvre une porte à clé', icon: 'key', object: { type: 'pickup', item: 'key' } },
  h: { tab: 'loot', name: 'Cœur', text: 'Rend un cœur', icon: 'heart', object: { type: 'pickup', item: 'heart' } },
  $: { tab: 'loot', name: 'Pièces', text: 'Cinq pièces à ramasser', icon: 'coin', object: { type: 'pickup', item: 'coin', count: 5 } },
  B: chest('bow', 'Arc', 'Dans un coffre. Tire loin, même par-dessus un trou'),
  R: chest('boomerang', 'Boomerang', 'Dans un coffre. Étourdit, et actionne un levier de loin'),
  F: chest('fire_staff', 'Bâton de feu', 'Dans un coffre. Fait fondre les portes de glace'),
  O: chest('bomb', 'Bombes', 'Dans un coffre. Ouvrent les murs fissurés'),
  G: chest('stone_givre', 'Pierre de Givre', 'Dans un coffre. Avec elle, on traverse la lave'),
  // monstres
  A: monster('blob', 'Lent, il se promène'),
  C: monster('rat', 'Petit et rapide'),
  D: monster('snake', 'Il te suit doucement'),
  E: monster('shroom', 'Il avance par bonds'),
  H: monster('bat', 'Elle fonce sur toi'),
  I: monster('snowman', 'Il lance des boules de neige'),
  J: monster('wolf', 'Très rapide'),
  K: monster('boar', 'Il charge tout droit'),
  M: monster('skeleton', 'Il te poursuit'),
  N: monster('ghost', 'Il traverse les murs'),
  P: monster('mummy', 'Lente mais solide'),
  Q: monster('golem', 'Le plus résistant'),
  // boss : un seul par donjon ; il garde le trésor
  U: boss('boss', 'Le Roi Gluant', 'Frappe-le, son bouclier tombe'),
  V: boss('minotaure', 'Le Minotaure', 'Il faut le faire foncer dans un mur'),
  W: boss('worm', 'Le Ver des Dunes', 'On le frappe quand il sort du sol'),
  X: boss('yeti', 'Le Yéti', 'Il craint le bâton de feu', 'fire_staff'),
  Y: boss('ronce', 'Ronce-Noire', 'Vise ses yeux avec l’arc', 'bow'),
  Z: boss('masque', 'Le Chef des Masques', 'Il craint le boomerang', 'boomerang'),
};
export const EMPTY = '.';

export const TABS = [
  { id: 'build', label: 'Murs', icon: '#' },
  { id: 'traps', label: 'Pièges', icon: 's' },
  { id: 'loot', label: 'Trésors', icon: 'T' },
  { id: 'monsters', label: 'Monstres', icon: 'M' },
  { id: 'boss', label: 'Boss', icon: 'U' },
];
export const thingsOf = (tab) => Object.keys(THINGS).filter((k) => THINGS[k].tab === tab).sort((a, b) => Boolean(THINGS[a].decor) - Boolean(THINGS[b].decor)); // les décors à la fin

/** Portes entre deux salles. `text` : pour celui qui construit ; `hint` : pour celui qui s'y cogne. */
export const DOORS = {
  open: { name: 'Passage', text: 'Toujours ouvert' },
  key: { name: 'Porte à clé', text: 'Il faut une clé', icon: 'locked' },
  kill: { name: 'Porte des monstres', text: 'Bats tous les monstres', icon: 'lava_gate', hint: 'Bats tous les monstres : la grille s’ouvrira.' },
  lever: { name: 'Porte à leviers', text: 'Baisse tous les leviers', icon: 'cage_gate', hint: 'Baisse tous les leviers du donjon : la grille s’ouvrira.' },
  plate: { name: 'Porte à dalles', text: 'Un bloc sur chaque dalle', icon: 'gate', hint: 'Pousse un bloc sur chaque dalle : la grille s’ouvrira.' },
  quiz: { name: 'Gardien', text: 'Il pose une question', icon: 'seal' },
  bomb: { name: 'Mur fissuré', text: 'Il faut des bombes', cracked: true },
  ice: { name: 'Porte de glace', text: 'Il faut le bâton de feu', icon: 'icewall' },
  wall: { name: 'Mur', text: 'On ne passe pas', wall: true },
};

/** Décors : murs, sol, lumière et musique d'un vrai donjon du jeu. */
export const LOOKS = {
  labyrinthe: { name: 'Labyrinthe', wall: 'maze_wall', floor: 'maze_floor', cracked: 'cracked_wall', level: 'temps_arene', region: 'temps' },
  chateau: { name: 'Château', wall: 'castle_block', floor: 'castle_floor', cracked: 'cracked_block', level: 'volcan_chateau', region: 'volcan' },
  glace: { name: 'Temple de glace', wall: 'ice_brick', floor: 'ice_floor', cracked: 'cracked_wall', level: 'givre_temple', region: 'givre' },
  sable: { name: 'Temple du désert', wall: 'temple_wall', floor: 'temple_floor', cracked: 'cracked_wall', level: 'soleil_temple', region: 'soleil' },
  grotte: { name: 'Grotte', wall: 'cave_wall', floor: 'cave_floor', cracked: 'cracked_wall', level: 'souterrains', region: 'prebois' },
};

// Noms tout prêts : pas de clavier à sortir sur un téléphone.
const PLACES = ['Le donjon', 'Le cachot', 'Le palais', 'Le labyrinthe', 'Le repaire', 'La tour', 'La grotte', 'La cave'];
const ENDINGS = ['du Roi Grognon', 'des Mille Pièges', 'du Gluant Géant', 'de la Clé Perdue', 'des Chaussettes Perdues', 'du Dragon Endormi', 'de la Peur Bleue', 'du Fantôme Farceur', 'de la Momie Pressée', 'des Rats Malins'];
export const randomName = (rng = Math.random) => `${PLACES[Math.floor(rng() * PLACES.length)]} ${ENDINGS[Math.floor(rng() * ENDINGS.length)]}`;

const blank = () => Array.from({ length: ROWS }, () => EMPTY.repeat(COLS));
export const blankRoom = blank;

/** Points de départ : trois salles vides, ou un donjon fini à changer. */
export const MODELS = [
  {
    name: 'Donjon vide', text: 'Trois salles à remplir', look: 'labyrinthe',
    rooms: { '0,1': ['.........', '.........', '.........', '.S.......', '.........', '.........', '.........'], '1,1': blank(), '2,1': ['.........', '.........', '.........', '.......T.', '.........', '.........', '.........'] },
    doors: { 'r:0,1': 'open', 'r:1,1': 'open' },
  },
  {
    name: 'Le cachot des Rats Malins', text: 'Facile : une clé, des rats', look: 'chateau',
    rooms: {
      '0,1': ['2.......3', '.........', '.........', '.S.......', '.........', '.........', '2.......3'],
      '1,1': ['1.......1', '....C....', '.........', '.........', '.........', '....C....', '1.......1'],
      '1,0': ['..#...#..', '.k#.A.#h.', '..#...#..', '..s...s..', '.........', '.........', '.........'],
      '2,1': ['3...5...3', '.........', '....M....', '.......T.', '....M....', '.........', '3.......3'],
    },
    doors: { 'r:0,1': 'open', 'b:1,0': 'open', 'r:1,1': 'key' },
  },
  {
    name: 'Le temple des Mille Pièges', text: 'Malin : leviers, bloc, gardien', look: 'sable',
    rooms: {
      '0,2': ['.........', '..#...#..', '.........', '.S.......', '.........', '..#...#..', '.........'],
      '0,1': ['ooo...ooo', 'oL.....oo', 'ooo...ooo', 'ooocccooo', 'ooocccooo', 'ooo...ooo', 'ooo...ooo'],
      '1,2': ['.........', '.v..v..v.', '.........', '.........', '.........', '......h..', '.L.......'],
      '1,1': ['.........', '.D.....D.', '.........', '..b...d..', '.........', '.........', '.........'],
      '2,1': ['1.......1', '.........', '..s.s.s..', '..s.s.sT.', '..s.s.s..', '.........', '1.......1'],
    },
    doors: { 'b:0,1': 'open', 'r:0,2': 'open', 'b:1,1': 'lever', 'r:1,1': 'plate' },
  },
  {
    name: 'Le repaire du Yéti', text: 'Costaud : un boss, une arme cachée', look: 'glace',
    rooms: {
      '1,2': ['4.......4', '.........', '.........', '....S....', '.........', '.........', '4.......4'],
      '0,2': ['.........', '.J.....I.', '.........', '....F....', '.........', '.I.....J.', '.........'],
      '2,2': ['l.......l', '....#....', '...#k#...', '...#.....', '...###.s.', '.......N.', 'l.......l'],
      '1,1': ['.........', '..#...#..', '....h....', '.........', '....E....', '..#...#..', '.........'],
      '1,0': ['4.......4', '....T....', '.........', '....X....', '.........', '.........', '4.......4'],
    },
    doors: { 'r:0,2': 'open', 'r:1,2': 'open', 'b:1,1': 'ice', 'b:1,0': 'key' },
  },
];

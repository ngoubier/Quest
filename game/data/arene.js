// L'ARÈNE — un seul lieu pour tout essayer : un ring de sable au milieu, un atelier par outil autour.
// Elle n'est pas dans MAPS : elle ne fait pas partie de l'aventure (voir game/arene.js).
import { MAPS } from './index.js';
import { GOLDEN } from './treasures.js';

const W = 'maze_floor';
const sign = (title, text) => ({ type: 'sign', tile: W, title, text });
const treat = (item, tile = W, count = 1) => ({ type: 'pickup', tile, item, count });

export const ARENA_MAP = {
  name: 'L’Arène',
  level: 'temps_arene', // lumière, sons et ciel de l'arène du Minotaure
  camera: 'follow',
  ring: [3, 6, 20, 16], // murs du ring compris : les adversaires y apparaissent, les boss n'en sortent pas
  darkArea: [13, 19, 22, 21],
  legend: { '#': 'maze_wall', _: W, '.': 'sand', '~': 'canal', O: 'pit', L: 'lava', k: 'cracked_wall', a: 'algae', '*': 'coral', K: 'castle_block', ':': 'castle_floor', z: 'secret_wall', P: { tile: 'sand', marker: 'start' } },
  rows: [
    '########################',
    '#_$_h#_t_t_#_$h_#h_$_h##',
    '#IIII#~~~~~#LLLL#kkkkk##',
    '#f__f#_____#____#_____##',
    '#_A___B______C____D____#',
    '#______________________#',
    '#__########__########__#',
    '#__#................#__#',
    '#__#................#__#',
    '#__#................#__#',
    '#__#................#__#',
    '#_H..................__#',
    '#__#................#__#',
    '#__#................#__#',
    '#__#.......P........#__#',
    '#__#................#__#',
    '#__########__########__#',
    '#______________________#',
    '#_E____F_______G_______#',
    '#___#g#aaaaa#K:KKKKKKKK#',
    '#OOO#$#*****#::::z:$:h:#',
    '#_l_#h#T_T_T#::::K:::$:#',
    '########################',
  ],
  objects: {
    A: sign('Atelier du feu', 'Prends le bâton de feu : allume les braseros et fais fondre la glace.'),
    B: sign('Atelier de l’arc', 'Prends l’arc : touche les cibles, de l’autre côté de l’eau.'),
    C: sign('Atelier du givre', 'Avec la Pierre de Givre, marche contre la lave : elle se fige.'),
    D: sign('Atelier des bombes', 'Pose une bombe contre le mur fissuré, puis recule !'),
    E: sign('Atelier du boomerang', 'Lance le boomerang par-dessus le trou : il actionne le levier, et la grille s’ouvre.'),
    F: sign('Atelier du trident', 'Lance le trident : il coupe les algues et passe au-dessus du corail pour toucher les cibles.'),
    G: sign('Grotte noire', 'Avec la Pierre d’Aurore, on y voit clair, et le passage secret s’ouvre. Enlève-la pour comparer !'),
    H: sign('Atelier de la pelle', 'Prends la pelle et creuse le sable du ring. Une croix montre où est un trésor.'),
    I: { type: 'icewall', tile: W },
    f: { type: 'brazier', tile: W },
    t: { type: 'target', tile: W },
    T: { type: 'target', tile: 'seabed', hitBy: 'trident', hint: 'Cette cible attend le trident.' },
    l: { type: 'lever', tile: W, flag: 'arene_grille' },
    g: { type: 'gate', tile: W, openWhen: 'arene_grille' },
    $: treat('coin', W, 5),
    h: treat('heart'),
  },
};
// Trésors enterrés du ring.
export const BURIED = [[5, 8], [18, 8], [7, 14], [16, 13], [11, 10]].map((at, k) => ({ at, item: k % 2 ? 'heart' : 'coin', count: k % 2 ? 1 : 5 }));

// ----------------------------------------------------------------- objets et pouvoirs
/** Outils, avec ce qu'ils font (cartes de l'onglet « Objets »). */
export const TOOLS = {
  fire_staff: 'Brûle et fait fondre la glace',
  bow: 'Tire loin et vite',
  boomerang: 'Étourdit et revient tout seul',
  bomb: 'Explose : recule ! Sans limite ici',
  shovel: 'Creuse le sable',
  trident: 'Coup double, coupe les algues',
  iris_heart: 'Rayon arc-en-ciel, coup double',
  spell_lift: 'Soulève Gobe-Lune, le crapaud géant',
  spell_grow: 'Ses lianes attrapent les bois de Malombre',
  spell_echo: 'Renvoie son tonnerre à Orageon',
};
/** Objets magiques à garder sur soi (onglet « Pouvoirs »). */
export const POWERS = {
  stone_soleil: 'Épée de feu : coups doubles',
  stone_givre: 'Fige la lave au contact',
  stone_seve: 'Rend 1 cœur en 10 secondes',
  stone_aurore: 'Éclaire le noir, ouvre les secrets',
  stone_temps: 'Ralentit les monstres rapides',
  stone_marees: 'Une bulle bloque un coup sur elle',
  iris_armor: 'Gros coups 2 fois moins forts',
};

// ----------------------------------------------------------------- adversaires, repris de l'aventure
const placed = [...Object.values(MAPS).flatMap((m) => Object.values(m.objects ?? {})), { type: 'enemy', ...GOLDEN }];

const NAMES = {
  blob: 'Gluant', goldblob: 'Doré', flyer: 'Volant', snowman: 'Bonhomme', wolf: 'Loup', penguin: 'Manchot', boar: 'Sanglier', wasp: 'Guêpe', squirrel: 'Écureuil', shroom: 'Champignon',
  rat: 'Rat', bat: 'Chauve-souris', thief: 'Voleur', skeleton: 'Squelette', ghost: 'Fantôme', armor: 'Armure', snake: 'Serpent', scorpion: 'Scorpion', vulture: 'Vautour', mummy: 'Momie',
  wisp: 'Feu follet', toad: 'Crapotin', nimbus: 'Petit orage', crab: 'Crabe', jelly: 'Méduse', eel: 'Anguille', lantern: 'Lanterne', firebat: 'Chauve-feu', imp: 'Diablotin', lavawolf: 'Loup de lave', golem: 'Golem',
};

/** Un exemplaire de chaque monstre de l'aventure : { kind, name, def }. Un nouveau monstre arrive ici tout seul. */
export const MONSTERS = [...new Map(placed.filter((o) => o.type === 'enemy' && !o.ofBoss).map((o) => [o.kind, o])).values()].map(({ type, tile, ...def }) => ({ kind: def.kind, name: NAMES[def.kind] ?? def.kind, fast: !!def.fast, def }));

const BOSS_TIPS = {
  boss: 'Frappe-le, son bouclier tombe', yeti: 'Il craint le bâton de feu', ronce: 'Vise ses yeux avec l’arc', masque: 'Il craint le boomerang', minotaure: 'Fais-le foncer dans un mur',
  worm: 'Frappe quand il sort du sable', kraken: 'Attention à ses tourbillons', morgor: 'Seul le Cœur d’Iris le perce',
  gobelune: 'Le sort Lévitation le retourne',
  orageon: 'Le sort Écho lui renvoie son tonnerre',
  malombre: 'Croissance, Lévitation, puis Écho',
};

/** Les boss, sans ce qui les lie à leur donjon (réveil, gardiens, drapeau, présentation). */
export const BOSSES = placed
  .filter((o) => o.type === 'boss')
  .map(({ type, tile, flag, intro, hiddenUntil, guardedBy, guardText, ...def }) => ({ sprite: def.sprite ?? 'boss', tip: BOSS_TIPS[def.sprite ?? 'boss'] ?? '', def }));

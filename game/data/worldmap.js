// LES CARTES DU MONDE — le royaume d'Iris (ses lieux, ses couleurs perdues) et, à part, Sylvelune, le royaume des elfes.
import { enterGarden } from './sylve-minuscule.js';
import { enterBook } from './sylve-livre.js';
import { enterTrees } from './sylve-arbres.js';
import { enterCity } from './sylve-cite.js';
import { enterGiant } from './sylve-geant.js';
import { enterHouse } from './sylve-maison.js';
import { enterForest } from './sylve-foret.js';
import { enterTheatre } from './sylve-ombres.js';
import { AFTER_TOWER, takeOff } from './sylve-vol.js';
import { paintKingdom, placeOn } from '../art/royaume.js';
import { paintSylvelune } from '../art/sylvelune.js';
import { check } from '../../gameplay/index.js';
import { hiddenCount } from './treasures.js';
import { STONE_COLORS } from '../themes.js';

export const STONES = ['givre', 'seve', 'aurore', 'temps', 'soleil', 'marees'];
const ALL_STONES = { all: STONES.map((k) => ({ item: `stone_${k}` })) };

/** Au moins trois pierres : toutes les façons d'en choisir trois. */
const SOME_STONES = { any: STONES.flatMap((a, i) => STONES.slice(i + 1).flatMap((b, j) => STONES.slice(i + j + 2).map((c) => [a, b, c].map((k) => ({ item: `stone_${k}` }))))) };

// Positions (0..1) du pied de chaque monument : tall (téléphone droit), wide (écran large). sign : nom écrit sur la carte.
// Le dessin est dans art/royaume.js. boss : drapeau levé quand le boss est vaincu (on peut alors faire revenir les monstres).
export const WORLD_NODES = [
  { id: 'prebois', boss: 'boss_defeated', label: 'Prébois', kind: 'start', tall: [0.44, 0.845], wide: [0.41, 0.86], sign: ['Prébois'], color: '#ffd35a', open: null, mapId: 'overworld', at: [1, 6], facing: 'right', doneText: 'Ton village' },
  { id: 'givre', boss: 'yeti_defeated', label: '2 · Le Mont Givré (Pierre de Givre)', kind: 'stone', tall: [0.42, 0.2], wide: [0.46, 0.27], sign: ['Mont Givré'], region: 'givre', open: null, mapId: 'givre', at: [19, 21], facing: 'up' },
  { id: 'seve', boss: 'ronce_defeated', label: '3 · La Forêt des Murmures (Pierre de Sève)', kind: 'stone', tall: [0.19, 0.39], wide: [0.18, 0.4], sign: ['Forêt des', 'Murmures'], region: 'seve', open: null, mapId: 'seve', at: [34, 22], facing: 'up' },
  { id: 'aurore', boss: 'masks_defeated', label: '4 · Bourg-Lanterne (Pierre d’Aurore)', kind: 'stone', tall: [0.78, 0.8], wide: [0.68, 0.86], sign: ['Bourg-Lanterne'], region: 'aurore', open: null, mapId: 'aurore', at: [20, 22], facing: 'up' },
  { id: 'temps', boss: 'minotaur_defeated', label: '5 · Le Labyrinthe des Mille Portes (Pierre du Temps)', kind: 'stone', tall: [0.79, 0.3], wide: [0.76, 0.36], sign: ['Labyrinthe'], region: 'temps', open: null, mapId: 'temps', at: [20, 32], facing: 'up' },
  { id: 'soleil', boss: 'worm_defeated', label: '6 · Le Désert des Mirages (Pierre du Soleil)', kind: 'stone', tall: [0.82, 0.555], wide: [0.85, 0.66], sign: ['Désert des', 'Mirages'], region: 'soleil', open: null, mapId: 'soleil', at: [20, 22], facing: 'up' },
  { id: 'marees', boss: 'kraken_defeated', label: '7 · Les Abysses de Corail (Pierre des Marées)', kind: 'stone', tall: [0.18, 0.645], wide: [0.14, 0.72], sign: ['Abysses', 'de Corail'], region: 'marees', open: null, mapId: 'marees', at: [20, 22], facing: 'up' },
  { id: 'volcan', boss: 'morgor_defeated', label: '8 · Le Volcan Noir (château de Morgor)', kind: 'final', tall: [0.5, 0.565], wide: [0.5, 0.6], sign: ['Volcan Noir'], color: '#ff5a1a', open: ALL_STONES, closedText: 'Fermé : il faut les 6 pierres.', mapId: 'volcan', at: [20, 22], facing: 'up', openText: 'Le château de Morgor est ouvert', done: 'alia_free', doneText: 'Alia est libre ✓' },
].map((n) => ({ ...n, name: n.label.replace(/^\d · | \(.*\)$/g, '') })) // nom court, pour le journal des quêtes
  .map((n) => (n.region ? { ...n, color: STONE_COLORS[n.region][0], done: { item: `stone_${n.region}` }, openText: `${n.label.match(/\((.*)\)/)[1]} à trouver`, doneText: `${n.label.match(/\((.*)\)/)[1]} trouvée ✓`, againText: 'Monde recommencé, pierre gardée' } : n));

const foundStones = (state) => new Set(STONES.filter((k) => state.count(`stone_${k}`) > 0));

/** Nombre de pierres trouvées. */
export const stoneCount = (state) => foundStones(state).size;

/**
 * Couleurs perdues (0 = normal, 1 = tout gris) pour la carte où se trouve le héros.
 * Prébois reprend des couleurs à chaque pierre ; une région les retrouve avec sa pierre.
 */
export function colorLoss(adv) {
  const st = adv.state;
  if (st.flag('alia_free')) return 0;
  const region = adv.mapDef.region;
  if (!region || region === 'volcan' || region === 'sylve') return 0; // le volcan est sombre de lui-même, et Sylvelune n'a pas de pierre
  if (region === 'prebois') return 0.6 * (1 - stoneCount(st) / 6);
  return st.count(`stone_${region}`) > 0 ? 0 : 0.6;
}

// ------------------------------------------------------------------ Sylvelune
// Le monde magique a sa propre carte. Hors de l'histoire des pierres : on y passe depuis la carte du royaume avec
// trois pierres, n'importe lesquelles, et il n'est jamais obligatoire.
export const SYLVE_WORLD = { id: 'sylve', name: 'Sylvelune', kind: 'magic', color: '#c89aff', open: SOME_STONES, closedText: 'Le royaume des elfes. Fermé : il faut 3 pierres.', openText: 'Le royaume des elfes : une autre carte', done: { quest: 'iles' }, doneText: 'Le royaume des elfes : une autre carte' };

// maps : cartes du jeu qui font partie du lieu ; quests : quêtes qui s'y passent.
// Un lieu s'ouvre quand on a trouvé comment y aller à pied (ou à dos de phénix).
// play : le lieu est un niveau à part, lancé par ce script à la place d'une carte (mapId) ; fresh : tant que c'est vrai, « Nouveau ».
export const SYLVE_NODES = [
  { id: 'sylve', boss: 'gobelune_defeated', name: 'Le village des elfes', tall: [0.48, 0.89], wide: [0.47, 0.885], sign: ['Village des elfes'], open: null, maps: ['sylve'], quests: ['sylve', 'moon_petals'], mapId: 'sylve', at: [22, 29], facing: 'up', openText: 'La reine Elenwë t’attend', done: { quest: 'sylve' }, doneText: 'Les lanternes brillent ✓' },
  { id: 'sy_lac', name: 'Le lac de lune', tall: [0.175, 0.56], wide: [0.155, 0.6], sign: ['Lac de lune'], open: 'sy_foal', closedText: 'Un secret dort au fond de l’eau. Aide d’abord Étoile, la licorne.', maps: [], quests: ['cite'], play: enterCity, fresh: { quest: 'cite', status: 'none' }, openText: 'Une cité dort au fond de l’eau', done: 'sy_city', doneText: 'La cité est réveillée ✓' },
  { id: 'sy_ecole', name: 'La tour d’Ondin', tall: [0.54, 0.56], wide: [0.575, 0.585], sign: ['Tour d’Ondin'], open: { all: ['fill:sylve:27,18', { quest: 'sylve' }] }, closedText: 'Ondin, le sorcier, est en voyage.', maps: ['sylve_tour'], quests: ['licornes', 'livres'], mapId: 'sylve', at: [31, 12], facing: 'up', openText: 'Une leçon de magie t’attend', done: { quest: 'licornes' }, doneText: 'Tu sais préparer les potions ✓' },
  { id: 'sy_marais', boss: 'gobelune_defeated', name: 'Le marais aux chaudrons', tall: [0.82, 0.625], wide: [0.865, 0.87], sign: ['Marais aux', 'chaudrons'], open: { item: 'spell_fox' }, closedText: 'Trop de brume. Ondin connaît peut-être un sort.', maps: ['sylve_marais', 'sylve_mare'], quests: ['marais', 'crapotins'], mapId: 'sylve_marais', at: [1, 14], facing: 'right', openText: 'Une lune à retrouver', done: { quest: 'marais' }, doneText: 'Le marais est libre ✓' },
  { id: 'sy_iles', boss: 'orageon_defeated', name: 'Les îles volantes', tall: [0.25, 0.225], wide: [0.455, 0.345], sign: ['Îles volantes'], open: 'sy_zephyrin', closedText: 'Seul le phénix du lac de lune peut t’y emmener.', maps: ['sylve_iles', 'sylve_nid'], quests: ['iles', 'brouteur'], mapId: 'sylve_iles', at: [22, 28], facing: 'up', openText: 'Les dragons ont besoin de toi', done: { quest: 'iles' }, doneText: 'Le ciel est aux dragons ✓' },
  { id: 'sy_tour', boss: 'malombre_defeated', name: 'La tour de Malombre', tall: [0.76, 0.27], wide: [0.86, 0.335], sign: ['Tour de', 'Malombre'], open: 'sy_tower', closedText: 'Aucun pont n’y mène. Il faudrait des ailes de dragon...', maps: ['sylve_malombre', 'sylve_cime'], quests: ['tour', 'lueurs'], mapId: 'sylve_malombre', at: [7, 50], facing: 'up', openText: 'Azurine t’y emmène', done: { quest: 'tour' }, doneText: 'La Grande Lanterne brille ✓' },
  { id: 'sy_vol', name: 'Le grand vol', tall: [0.54, 0.385], wide: [0.635, 0.29], sign: ['Le grand vol'], open: AFTER_TOWER, closedText: 'Rends d’abord sa lumière à la tour de Malombre.', maps: [], quests: ['vol'], play: takeOff, fresh: { quest: 'vol', status: 'none' }, openText: 'Azurine te laisse la diriger', done: 'sy_flight', doneText: 'Azurine est prête à repartir ✓' },
  { id: 'sy_foret', name: 'La forêt musicale', tall: [0.81, 0.79], wide: [0.755, 0.655], sign: ['Forêt musicale'], open: 'sy_marsh', closedText: 'Plus un oiseau, plus une note... Aide d’abord Mère Roselle, dans le marais.', maps: [], quests: ['foret'], play: enterForest, fresh: { quest: 'foret', status: 'none' }, openText: 'Chaque plante joue une note', done: 'sy_music', doneText: 'La forêt chante ✓' },
  { id: 'sy_jardin', name: 'Le jardin de Luciole', tall: [0.17, 0.718], wide: [0.155, 0.85], sign: ['Jardin de', 'Luciole'], open: { quest: 'sylve' }, closedText: 'Aide d’abord la reine des elfes.', maps: [], quests: ['minuscule'], play: enterGarden, fresh: { quest: 'minuscule', status: 'none' }, openText: 'Une potion pour devenir minuscule', done: 'sy_tiny', doneText: 'La clé est retrouvée ✓' },
  { id: 'sy_plage', name: 'La plage de Perline', tall: [0.83, 0.45], wide: [0.925, 0.61], sign: ['Plage de', 'Perline'], open: 'sy_foal', closedText: 'Le chemin des dunes. Aide d’abord Étoile, la licorne.', maps: ['sylve_plage'], quests: ['dauphin', 'tresor_perline'], fresh: { quest: 'dauphin', status: 'none' }, mapId: 'sylve_plage', at: [14, 11], facing: 'up', openText: 'Un dauphin rose attend au bord de la mer', done: 'sy_treasure', doneText: 'Le trésor est retrouvé ✓' },
  { id: 'sy_arbres', name: 'Les arbres géants', tall: [0.775, 0.925], wide: [0.665, 0.895], sign: ['Arbres géants'], open: { quest: 'sylve' }, closedText: 'Aide d’abord la reine des elfes.', maps: [], quests: ['arbres'], play: enterTrees, fresh: { quest: 'arbres', status: 'none' }, openText: 'Un bébé chouette est tombé du nid', done: 'sy_owlet', doneText: 'Plumeau est dans son nid ✓' },
  { id: 'sy_livre', name: 'Le livre magique', tall: [0.2, 0.9], wide: [0.305, 0.86], sign: ['Livre', 'magique'], open: 'sy_books', closedText: 'Rapporte d’abord ses livres envolés à Luciole, dans la tour d’Ondin.', maps: [], quests: ['livre'], play: enterBook, fresh: { quest: 'livre', status: 'none' }, openText: 'Un livre géant dont les mots se sont envolés', done: 'sy_book', doneText: 'L’histoire est finie ✓' },
  { id: 'sy_geant', name: 'Le géant endormi', tall: [0.5, 0.215], wide: [0.425, 0.6], sign: ['Géant endormi'], open: 'sy_marsh', closedText: 'Une montagne qui ronfle ? Mère Roselle, au marais, sait peut-être pourquoi.', maps: [], quests: ['geant'], play: enterGiant, fresh: { quest: 'geant', status: 'none' }, openText: 'La montagne ronfle : c’est un géant !', done: 'sy_giant', doneText: 'Il dort sur ses deux oreilles ✓' },
  { id: 'sy_maison', name: 'La maison à l’envers', tall: [0.49, 0.72], wide: [0.3, 0.41], sign: ['Maison', 'à l’envers'], open: { quest: 'marais' }, closedText: 'Elle a le hoquet et saute partout. Aide d’abord Mère Roselle, au marais.', maps: [], quests: ['maison'], play: enterHouse, fresh: { quest: 'maison', status: 'none' }, openText: 'Une maison qui a le hoquet', done: 'sy_house', doneText: 'Le hoquet est guéri ✓' },
  { id: 'sy_ombres', name: 'Le théâtre des ombres', tall: [0.215, 0.4], wide: [0.128, 0.39], sign: ['Théâtre'], open: 'sy_skies', closedText: 'Le rideau est baissé, tout est noir. Aide d’abord les dragons des îles volantes.', maps: [], quests: ['ombres'], play: enterTheatre, fresh: { quest: 'ombres', status: 'none' }, openText: 'Ton ombre s’y est enfuie', done: 'sy_shadow', doneText: 'Ton ombre est revenue ✓' },
];

export const SYLVE_MAP = {
  title: 'Sylvelune',
  region: 'sylve', // la carte montrée quand le héros est dans cette région
  world: SYLVE_WORLD,
  nodes: SYLVE_NODES,
  place: placeOn,
  paint: (r, box, view) => paintSylvelune(r, box, { ...view, open: new Set(view.nodes.filter((n) => check(n.open, view.state)).map((n) => n.id)), lantern: !!view.state?.flag('sy_freed') }),
  // les trois trésors cachés du royaume des elfes sont autour du village
  treasures: (n, state) => (n.id === 'sylve' ? hiddenCount(state, 'sylve') : null),
  currentNode: ({ mapId, hero, cfg }) => {
    if (mapId !== 'sylve') return SYLVE_NODES.find((n) => n.maps.includes(mapId))?.id ?? 'sylve';
    const ts = cfg.tileSize ?? 16;
    return !hero || hero.y >= 18 * ts ? 'sylve' : 'sy_ecole'; // au sud ou au nord de la rivière
  },
};

// Recommencer un monde du royaume (gameplay/restart.js) : ce que le héros garde, et ce que la fenêtre lui dit.
const LAST = { prebois: 'Ta carte du royaume', givre: 'Ton bâton de feu et ta pierre', seve: 'Ton arc et ta pierre', aurore: 'Ton boomerang et ta pierre', temps: 'Tes bombes et ta pierre', soleil: 'Ta pelle et ta pierre', marees: 'Ton trident et ta pierre', volcan: 'Ton armure et le Cœur d’Iris' };
const BOSS = { prebois: 'le Roi Gluant', givre: 'le Yéti', seve: 'Ronce-Noire', aurore: 'le Chef des Masques', temps: 'le Minotaure', soleil: 'le Ver des Dunes', marees: 'le Kraken', volcan: 'Morgor' };
export const RESTART = {
  keep: ['diploma_1', 'diploma_2', 'diploma_3'], // l'école ne recommence pas
  also: { volcan: ['game_finished'] }, // la fête de la fin, à revoir
  gates: ['world_open'],
  lasting: ['royal_map', 'treasure_map', 'fire_staff', 'bow', 'boomerang', 'shovel', 'trident', 'diving_suit', 'iris_heart', ...STONES.map((k) => `stone_${k}`)],
  stay: ['bomb', 'iris_armor', 'iris_helmet', 'iris_plate', 'iris_shield'],
  text: (n) => ({
    back: [
      { icon: 'scroll', text: 'Les quêtes et les énigmes' },
      { icon: 'chest', text: 'Les coffres et les portes fermées' },
      { icon: 'sword', text: `Les monstres et ${BOSS[n.id]}` },
    ],
    keep: [
      { icon: 'star', text: LAST[n.id] },
      { icon: 'heart', text: 'Tes cœurs, tes euros et ton sac' },
      { icon: 'castle', text: 'Tous les autres mondes' },
    ],
    note: n.id === 'volcan' ? 'Alia sera de nouveau prisonnière.' : null,
  }),
};

/** Un monde par son nom : { name, open… } (les mondes du royaume, et Sylvelune). */
export const worldOf = (id) => (id === SYLVE_WORLD.id ? SYLVE_WORLD : WORLD_NODES.find((n) => n.id === id));

export const WORLD_MAP = {
  title: 'Royaume d’Iris',
  others: [SYLVE_MAP], // les autres cartes : un bouton y mène
  world: { id: 'iris', name: 'Royaume d’Iris', color: '#ffd35a', open: null, openText: 'La carte des huit mondes' },
  when: 'world_open',
  // Pour essayer les niveaux sans refaire l'introduction : touche F1 (ou adresse terminée par #essai).
  unlocked: (adv) => adv.game.debug.enabled || globalThis.location?.hash === '#essai',
  lockedText: 'La route du royaume... Sans la carte, tu te perdrais. Va d’abord voir l’Ancien.',
  nodes: WORLD_NODES,
  place: placeOn,
  paint: (r, box, view) => paintKingdom(r, box, { ...view, stones: foundStones(view.state), freed: view.state.flag('alia_free') }),
  // les 6 pierres, comptées en haut de l'écran
  tokens: (state) => STONES.map((k) => (state.count(`stone_${k}`) > 0 ? STONE_COLORS[k][0] : null)),
  treasures: (n, state) => hiddenCount(state, n.id),
  currentNode: (adv) => WORLD_NODES.find((n) => n.mapId === adv.mapId || n.region === adv.mapDef.region || n.id === adv.mapDef.region)?.id ?? (adv.mapDef.region ? null : 'prebois'),
};

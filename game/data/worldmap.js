// LA CARTE DU ROYAUME D'IRIS — lieux et couleurs perdues du royaume.
import { paintKingdom, placeOn } from '../art/royaume.js';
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
  // Hors de l'histoire des pierres : s'ouvre avec trois d'entre elles, n'importe lesquelles, et n'est jamais obligatoire.
  { id: 'sylve', boss: 'gobelune_defeated', label: '9 · Sylvelune, le royaume des elfes', kind: 'magic', tall: [0.6, 0.42], wide: [0.31, 0.62], sign: ['Sylvelune'], color: '#c89aff', open: SOME_STONES, closedText: 'Fermé : il faut 3 pierres.', mapId: 'sylve', at: [22, 29], facing: 'up', openText: 'Les elfes t’attendent', done: { quest: 'sylve' }, doneText: 'Les lanternes brillent ✓' },
].map((n) => ({ ...n, name: n.label.replace(/^\d · |, le royaume.*$| \(.*\)$/g, '') })) // nom court, pour le journal des quêtes
  .map((n) => (n.region ? { ...n, color: STONE_COLORS[n.region][0], done: { item: `stone_${n.region}` }, openText: `${n.label.match(/\((.*)\)/)[1]} à trouver`, doneText: `${n.label.match(/\((.*)\)/)[1]} trouvée ✓` } : n));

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

export const WORLD_MAP = {
  title: 'Royaume d’Iris',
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
  currentNode: (adv) => WORLD_NODES.find((n) => n.mapId === adv.mapId || n.region === adv.mapDef.region || n.id === adv.mapDef.region)?.id ?? 'prebois',
};

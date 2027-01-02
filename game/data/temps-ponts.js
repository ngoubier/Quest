// LES PONTS PERDUS — un lieu caché du Labyrinthe, fait pour le grappin : plus un seul pont, seulement des anneaux.
import { BEHAVIORS, careful } from '../../gameplay/index.js';

const F = 'maze_floor';
const skeleton = { type: 'enemy', kind: 'skeleton', sprite: 'skeleton', hp: 2, speed: 24, behavior: careful(BEHAVIORS.chase), sight: 70, tile: F, drops: [['heart', 0.3], ['coin', 0.5, 3]] };

export const GRAPPIN = {
  icon: 'grappin_0', name: 'grappin', max: 1, quest: true,
  description: 'Une corde et un crochet ({b:item}). Il s’accroche aux anneaux et te fait voler par-dessus le vide. Il attrape aussi les monstres et les objets.',
  tool: (adv, hero) => hero.throwHook(),
};

export const PONTS = {
  name: 'Les Ponts perdus', level: 'temps_ponts', region: 'temps', camera: 'follow',
  legend: { '#': 'maze_wall', '.': F, O: 'pit', P: { tile: F, marker: 'start' } },
  rows: [
    '####################',
    '#######......#######',
    '#######..C...#######',
    '#######......#######',
    '########.R..########',
    '########....########',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOO.ROOOO###',
    '###O.OOOOOO..OOOO###',
    '###O$OOOOOOOOOOOO###',
    '###OOORoOOOOOOOOO###',
    '###OOO..OOOOOO$OO###',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOOOOOOOO###',
    '####............####',
    '####..........h.####',
    '####............####',
    '####....R.......####',
    '####..G....G....####',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOOOOOOOO###',
    '###OOOOOOOOOOOOOO###',
    '####............####',
    '####.....P......####',
    '####............####',
    '####............####',
    '####################',
  ].map((r) => r.replace('o', '.')),
  objects: {
    R: { type: 'ring', tile: F },
    G: skeleton,
    C: { type: 'chest', item: 'heart_container', tile: F },
    $: { type: 'pickup', item: 'coin', count: 10, tile: F },
    h: { type: 'pickup', item: 'heart', tile: F },
  },
};

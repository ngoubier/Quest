// LA FILATURE — Bourg-Lanterne, la nuit : un voleur masqué rentre à sa cachette. On le suit sans se faire voir.
import { toggleBarrel } from '../../gameplay/index.js';
import { AURORE_MAPS } from './aurore.js';
import { DECOR } from './decor.js';

const { aurore } = AURORE_MAPS;
export const TONNEAU = {
  icon: 'tonneau', name: 'tonneau', max: 1, quest: true,
  description: 'Cache-toi dedans ({b:item}) ! Immobile, tu as l’air d’un vrai tonneau.',
  tool: (adv, hero) => toggleBarrel(hero),
};

/** La même ville, sans ses habitants : tout le monde dort. Les portes sont closes. */
const asleep = { P: 'floor', V: 'cobble', A: 'floor', B: 'plaza', F: 'cobble', K: 'cobble', L: 'plaza', M: 'floor', Y: 'floor', z: 'floor', S: 'floor', Q: 'cobble', E: 'floor', e: 'plaza', J: 'plaza', j: 'floor', h: 'floor', $: 'floor', 1: 'house_door', 2: 'house_door', 3: 'door_red', 4: 'house_door', 5: 'door_blue', 6: 'house_door', 7: 'house_door', 8: 'house_door', 9: 'house_door' };
const { P, V, ...legend } = aurore.legend;
export const NUIT = {
  name: 'Bourg-Lanterne, la nuit', level: 'aurore_nuit', region: 'aurore', camera: 'follow', rows: aurore.rows,
  legend: { ...legend, ...asleep, P: { tile: 'cobble', marker: 'start' } },
  objects: {}, decor: DECOR.aurore,
};

/** Sa route. `hero` : où le héros reprend si on le repère après ce tournant. */
export const ROUTE = [
  { at: [20, 17], hero: [20, 22], save: true },
  { at: [20, 13], wait: 1.1, look: 'down', say: 'Personne derrière moi ? Bon…' },
  { at: [20, 12], wait: 0.3 },
  { at: [13, 12], wait: 1.3, look: 'right', say: 'J’ai cru entendre des pas…' },
  { at: [6, 12], wait: 0.4, save: true, hero: [14, 12] },
  { at: [6, 8], wait: 1.3, look: 'down', say: 'Ce pont grince toujours !' },
  { at: [11, 8], wait: 1.5, look: 'left', save: true, hero: [6, 11] },
  { at: [20, 8], wait: 0.3 },
  { at: [20, 5], wait: 1.5, look: 'down', say: 'Hé hé… Quel beau butin !', save: true, hero: [14, 8] },
  { at: [28, 5], wait: 1.4, look: 'left' },
  { at: [35, 5], wait: 0.3, save: true, hero: [27, 5] },
  { at: [35, 8], wait: 1.3, look: 'up' },
  { at: [35, 12], wait: 1.5, look: 'up', say: 'Presque arrivé…', save: true, hero: [35, 7] },
  { at: [38, 12] },
];

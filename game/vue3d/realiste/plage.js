// La plage de Perline (Sylvelune) : la mer et les palmiers des Marées, les lampes et les cristaux des elfes.
import { buildVillage as shore } from './marees.js';
import { MAGIC_PROPS } from './sylve.js';

/** Même contrat que `buildVillage` de prebois.js. */
export const buildVillage = (view, adv, o = {}) => shore(view, adv, { ...o, extra: MAGIC_PROPS, hazy: '#e2d2ec' });

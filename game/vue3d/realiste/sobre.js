// Un décor réaliste moins chargé : quelle part des petits détails on garde. Rien de solide n'est touché : on passe toujours aux mêmes endroits.
import { hash } from './atelier.js';

const LEVELS = [
  { small: {}, wild: 1, lawn: 1 },
  { small: { flowers: 0.5, flowers_blue: 0.5, tuft: 0.5, pebbles: 0.4, shrooms: 0.4, shrooms_glow: 0.55, fern: 0.55, snow_tuft: 0.5, snow_stones: 0.45, snow_bush: 0.55, gears: 0.5, bones: 0.5, skull: 0.5, dry_grass: 0.55, sand_stones: 0.45, desert_bloom: 0.5, shells: 0.5, starfish: 0.5, ash_stones: 0.5, ember_cracks: 0.55, seagrass: 0.55, roseaux: 0.65 }, wild: 0.5, lawn: 1 },
  { small: { flowers: 0.18, flowers_blue: 0.18, tuft: 0.15, pebbles: 0.1, shrooms: 0.1, shrooms_glow: 0.25, fern: 0.22, snow_tuft: 0.2, snow_stones: 0.15, snow_bush: 0.25, gears: 0.2, bones: 0.2, skull: 0.25, dry_grass: 0.22, sand_stones: 0.12, desert_bloom: 0.2, shells: 0.2, starfish: 0.2, ash_stones: 0.15, ember_cracks: 0.2, seagrass: 0.25, roseaux: 0.35 }, wild: 0.18, lawn: 0.75 },
];
const S = LEVELS[Number(new URLSearchParams(globalThis.location?.search ?? '').get('sobre') ?? 0)];
/** Le décor de la carte, sans une partie de ses petits objets. Ceux qui restent ne changent pas de place. */
export const thin = (decor) => (decor ?? []).filter((o) => o.solid || hash(o.x, o.y, 97) < (S.small[o.kind] ?? 1));
/** Seuil d'un semis au hasard (`hash > seuil`), relevé pour semer moins. */
export const rarer = (t) => 1 - (1 - t) * S.wild;
/** Nombre d'objets semés au hasard. */
export const fewer = (n) => Math.round(n * S.wild);
/** Une pelouse déjà mélangée, un peu moins serrée. */
export const mow = (lawn) => lawn.slice(0, Math.ceil(lawn.length * S.lawn));

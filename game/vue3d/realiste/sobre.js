// Un décor réaliste peu chargé (choix de Nicolas) : quelle part des petits détails on garde.
// Rien de solide n'est touché : on passe toujours aux mêmes endroits. Le décor simple et les cartes (game/data/decor.js) ne changent pas.
import { hash } from './atelier.js';

const SMALL = { // petits objets → part gardée
  flowers: 0.18, flowers_blue: 0.18, tuft: 0.15, pebbles: 0.1, shrooms: 0.1, shrooms_glow: 0.25, fern: 0.22, roseaux: 0.35,
  snow_tuft: 0.2, snow_stones: 0.15, snow_bush: 0.25, dry_grass: 0.22, sand_stones: 0.12, desert_bloom: 0.2, shells: 0.2, starfish: 0.2, seagrass: 0.25,
  gears: 0.2, bones: 0.2, skull: 0.25, ash_stones: 0.15, ember_cracks: 0.2,
};
const WILD = 0.18; // part gardée de ce qui est semé au hasard : cailloux des rives, feuilles mortes, fleurs isolées
const LAWN = 0.75; // part gardée des brins de la pelouse

/** Le décor de la carte, sans une partie de ses petits objets. Ceux qui restent ne changent pas de place. */
export const thin = (decor) => (decor ?? []).filter((o) => o.solid || hash(o.x, o.y, 97) < (SMALL[o.kind] ?? 1));
/** Seuil d'un semis au hasard (`hash > seuil`), relevé pour semer moins. */
export const rarer = (t) => 1 - (1 - t) * WILD;
/** Nombre d'objets semés au hasard. */
export const fewer = (n) => Math.round(n * WILD);
/** Une pelouse déjà mélangée, un peu moins serrée. */
export const mow = (lawn) => lawn.slice(0, Math.ceil(lawn.length * LAWN));

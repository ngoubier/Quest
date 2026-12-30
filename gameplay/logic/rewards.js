// RÉCOMPENSES des jeux de logique. Une série = 5 énigmes d'un même jeu.
//   - trouvée du premier coup : 2 pièces (1 seule une fois l'objet gagné), au deuxième essai : 1 pièce, sinon rien ;
//   - 4 sur 5 du premier coup : une étoile ; 3 étoiles : l'objet enchanté du jeu, pour toujours.
export const SERIES = 5;
export const STARS = 3;
export const NEEDED = 4;

export const ENCHANTED = {
  // id : l'objet du sac et son image (img/moments/<id>) ; hearts : cœurs de vie donnés tout de suite ; pouvoirs : `powers` dans game/main.js
  suite: { id: 'ench_boots', name: 'Bottes du vent', icon: '👢', color: '#4aa8ff', power: 'Tu cours plus vite.' },
  grille: { id: 'ench_magnet', name: 'Aimant enchanté', icon: '🧲', color: '#ff6a7f', power: 'Le butin des monstres vient à toi.' },
  intrus: { id: 'ench_lens', name: 'Loupe enchantée', icon: '🔍', color: '#7ad8c0', power: 'Elle brille près d’un trésor caché.' },
  balance: { id: 'ench_purse', name: 'Bourse enchantée', icon: '👛', color: '#ffc53a', power: 'Les monstres laissent plus de pièces.' },
  tourne: { id: 'ench_gem', name: 'Cristal enchanté', icon: '💎', color: '#b48aff', power: 'Un cœur de vie en plus.', hearts: 1 },
};

/** Pièces d'une énigme : `tries` essais ratés avant de trouver (null : pas trouvée). */
export const coinsFor = (tries, owned) => (tries === 0 ? (owned ? 1 : 2) : tries === 1 ? 1 : 0);

/** Range une série terminée. progress : { stars: { jeu: n } } → { coins, star, object } gagnés. */
export function finishSeries(progress, kind, tries) {
  const before = progress.stars[kind] ?? 0;
  const owned = before >= STARS;
  const star = !owned && tries.filter((t) => t === 0).length >= NEEDED;
  if (star) progress.stars[kind] = before + 1;
  return { coins: tries.reduce((s, t) => s + coinsFor(t, owned), 0), star, object: star && before + 1 === STARS ? ENCHANTED[kind] : null };
}

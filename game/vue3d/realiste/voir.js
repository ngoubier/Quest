// Rien d'utile ne doit être caché par un arbre : ni un terrier, ni un objet à ramasser, ni un habitant.
// La caméra regarde du sud, d'en haut. Un arbre planté juste au sud d'une chose utile devient donc un arbuste.
// Seule la taille du dessin change : l'arbre barre toujours la route, à la même place.

const CAPS = [ // [colonnes d'écart, rangées vers le sud, taille la plus grande de l'arbre (1 = un grand arbre)]
  [0, 1, 0.2], [-1, 1, 0.34], [1, 1, 0.34],
  [0, 2, 0.5], [-1, 2, 0.58], [1, 2, 0.58],
  [0, 3, 0.85],
];

/** Ce qu'il faut voir sur une carte. Pas les monstres (ils bougent), ni ce qui est caché exprès dans un buisson. */
const matters = (e) => !e.dead && !e.sparks && !e.hidden && !['hero', 'enemy', 'companion', 'projectile'].some((t) => e.has?.(t));

/** Renvoie `(x, y, v)` : la taille `v` d'un arbre de la case (x, y), réduite s'il cacherait quelque chose. */
export function treeCaps(entities, ts = 16) {
  const cap = new Map();
  for (const e of entities) {
    if (!matters(e)) continue;
    const ex = Math.floor(e.cx / ts);
    const ey = Math.floor(e.cy / ts);
    for (const [dx, dy, v] of CAPS) {
      const k = `${ex + dx},${ey + dy}`;
      cap.set(k, Math.min(v, cap.get(k) ?? 9));
    }
  }
  return (x, y, v) => Math.min(v, cap.get(`${x},${y}`) ?? 9);
}

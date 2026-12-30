// MONSTRES QUI REVIENNENT — quand le boss d'un monde est vaincu, le joueur peut y faire revenir les monstres.
// Un monstre vaincu laisse un drapeau `killed:<carte>:<x>,<y>` : l'enlever suffit pour qu'il soit là à la prochaine visite.
// Le boss reste vaincu, ainsi que ce qui fait partie de lui (`ofBoss: true` dans la définition, ex. les tentacules du Kraken).

/** Drapeaux des monstres vaincus dans un monde (toutes les cartes qui ont la même `region`). */
export function fallenMonsters(maps, state, where) {
  const inside = Array.isArray(where) ? (id) => where.includes(id) : (id) => maps[id].region === where;
  return Object.keys(state.flags).filter((f) => {
    const m = /^killed:(.+):(\d+),(\d+)$/.exec(f);
    const def = m && Object.hasOwn(maps, m[1]) ? maps[m[1]] : null;
    if (!def || !inside(m[1])) return false;
    const o = def.objects?.[def.rows[m[3]]?.[m[2]]];
    return o?.type === 'enemy' && !o.ofBoss;
  });
}

/** Fait revenir les monstres d'un monde. Renvoie leur nombre. */
export function reviveMonsters(maps, state, where) {
  const flags = fallenMonsters(maps, state, where);
  for (const f of flags) state.setFlag(f, false);
  return flags.length;
}

// RECOMMENCER UN MONDE — remettre à neuf un seul monde de l'aventure : quêtes, coffres, portes, monstres et boss.
// Ce que le héros y a gagné pour toujours reste à lui (`state.kept`, rempli ici) :
//  - kept.items : armes, pierres, cartes. Le héros s'en sert et les portes les reconnaissent (AdventureScene : has, means),
//    mais les quêtes ne les voient plus (state.items) : sinon « trouver le bâton » serait fini avant d'avoir commencé ;
//  - kept.flags : ce qui ouvre la suite du jeu (la route du royaume) ;
//  - kept.hearts : d'où viennent les cœurs de vie déjà gagnés ici : on ne les gagne pas une deuxième fois.
// Ne changent jamais : pièces, sac, achats, trésors cachés, album, diplômes, réponses aux questions, autres mondes.

/** Parcourt des données (objets, listes) sans tourner en rond. */
function walk(v, see, seen = new Set()) {
  if (v == null || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v);
  see(v);
  for (const k of Object.keys(v)) walk(v[k], see, seen);
}

const mapsOf = (maps, region) => Object.keys(maps).filter((id) => maps[id].region === region);

/** Ce qui appartient à un monde, lu dans ses cartes et ses quêtes. `keep` : drapeaux à laisser (diplômes...) ; `also` : { monde: drapeaux levés par le code }. */
export function worldParts({ maps, quests, items }, region, { keep = [], also = {} } = {}) {
  const ids = mapsOf(maps, region);
  const own = quests.filter((q) => q.region === region);
  const flags = new Set(also[region]);
  const counters = new Set();
  const found = new Set(); // objets donnés ou trouvés ici
  const hearts = [];
  const gives = (o) => o.give === 'heart_container';
  walk([ids.map((id) => maps[id]), own], (o) => {
    if (Array.isArray(o)) {
      // un habitant donne un cœur : c'est le drapeau levé au même moment qui le prouve
      const at = o.some(gives) && o.find((a) => a?.setFlag);
      if (at && !keep.includes(at.setFlag)) hearts.push({ flag: at.setFlag });
      return;
    }
    if (typeof o.setFlag === 'string') flags.add(o.setFlag);
    if (typeof o.flag === 'string' && (o.type || o.room)) flags.add(o.flag);
    if (typeof o.counter === 'string' && o.counter.startsWith('kills_')) counters.add(o.counter); // monstres à vaincre
    if (typeof o.addCounter === 'string') counters.add(o.addCounter);
    if (typeof o.give === 'string') found.add(o.give);
    if (typeof o.item === 'string' && o.type) found.add(o.item);
  });
  for (const q of own) if ([].concat(q.rewards ?? []).some((a) => a.maxHp)) hearts.push({ quest: q.id });
  for (const id of ids) {
    maps[id].rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const o = maps[id].objects?.[ch];
      if (o?.item === 'heart_container') hearts.push({ flag: `${o.type === 'buried' ? 'dug' : 'opened'}:${id}:${x},${y}` });
    }));
  }
  for (const f of keep) flags.delete(f);
  return { maps: ids, quests: own.map((q) => q.id), flags, counters, hearts, found: [...found].filter((i) => items[i]?.quest) };
}

const won = (state, h) => (h.quest ? state.questStatus(h.quest) === 'done' : state.flag(h.flag));
const same = (a, b) => a.quest === b.quest && a.flag === b.flag;
/** Ce qui est retenu avec sa place : `opened:givre:12,4`, `statue:soleil:3,8`, `givre_temple:5,6:x`... */
const placed = (maps) => {
  const re = new RegExp(`(^|:)(${maps.join('|')}):\\d+,\\d+(:|$)`);
  return (key) => re.test(key);
};

/** Le monde a-t-il été commencé ? */
export function worldStarted(cfg, state, region, opts) {
  const p = worldParts(cfg, region, opts);
  const here = placed(p.maps);
  return p.quests.some((q) => state.questStatus(q) !== 'none') || Object.keys(state.flags).some((f) => p.flags.has(f) || here(f));
}

/**
 * Remet un monde à neuf. `opts` : { keep: drapeaux laissés tels quels, also: { monde: [drapeaux levés par le code] }, gates: drapeaux qui ouvrent la suite,
 * lasting: objets gardés pour toujours, stay: objets que les quêtes peuvent continuer à voir (bombes, armure) }.
 */
export function restartWorld(cfg, state, region, opts = {}) {
  const { gates = [], lasting = [], stay = [] } = opts;
  const p = worldParts(cfg, region, opts);
  const here = placed(p.maps);
  const old = state.kept ?? { items: [], flags: [], hearts: [] };
  const hearts = [...old.hearts];
  for (const h of p.hearts) if (won(state, h) && !hearts.some((k) => same(k, h))) hearts.push(h);
  state.kept = {
    items: [...new Set([...old.items, ...lasting.filter((i) => state.count(i) > 0)])],
    flags: [...new Set([...old.flags, ...gates.filter((f) => state.flag(f))])],
    hearts,
  };
  for (const q of p.quests) delete state.quests[q];
  for (const f of Object.keys(state.flags)) if ((p.flags.has(f) || here(f)) && !f.startsWith('bought:')) delete state.flags[f];
  for (const c of Object.keys(state.counters)) if (p.counters.has(c) || here(c)) delete state.counters[c];
  for (const i of p.found) if (!stay.includes(i)) delete state.items[i];
  if (p.quests.includes(state.lastQuest)) state.lastQuest = null;
  state._changed('restart');
}

/** Un cœur de vie gagné. S'il l'avait déjà été avant de recommencer ce monde : la vie est remplie, rien de plus. Renvoie false dans ce cas. */
export function gainHeart(state, n = 2) {
  const k = state.kept?.hearts.findIndex((h) => won(state, h)) ?? -1;
  if (k < 0) return state.setMaxHp(state.maxHp + n, true), true;
  state.kept.hearts.splice(k, 1);
  state.heal(state.maxHp);
  return false;
}

/** L'état du jeu tel que le héros peut s'en servir : ce qu'il a, et ce qu'il a gardé d'un monde recommencé. */
export function meansOf(state) {
  const { kept } = state;
  if (!kept) return state;
  return Object.create(state, {
    count: { value: (i) => state.count(i) || Number(kept.items.includes(i)) },
    flag: { value: (f) => state.flag(f) || kept.flags.includes(f) },
  });
}

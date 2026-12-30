// Toutes les données du jeu, niveau par niveau.
import { MAPS as PREBOIS_MAPS, LEGEND, ITEMS as PREBOIS_ITEMS, QUESTS as PREBOIS_QUESTS } from './prebois.js';
import { GIVRE_MAPS, GIVRE_ITEMS, GIVRE_QUESTS } from './givre.js';
import { SEVE_MAPS, SEVE_ITEMS, SEVE_QUESTS } from './seve.js';
import { SYLVE_MAPS, SYLVE_ITEMS, SYLVE_QUESTS } from './sylve.js';
import { AURORE_MAPS, AURORE_ITEMS, AURORE_QUESTS } from './aurore.js';
import { TEMPS_MAPS, TEMPS_ITEMS, TEMPS_QUESTS } from './temps.js';
import { SOLEIL_MAPS, SOLEIL_ITEMS, SOLEIL_QUESTS } from './soleil.js';
import { MAREES_MAPS, MAREES_ITEMS, MAREES_QUESTS } from './marees.js';
import { VOLCAN_MAPS, VOLCAN_ITEMS, VOLCAN_QUESTS } from './volcan.js';
import { BOSS_INTROS, stoneStory } from './scenes.js';
import { STONES } from './worldmap.js';
import { HIDDEN_ITEMS } from './treasures.js';
import { DECOR } from './decor.js';

export { LEGEND };
export const MAPS = { ...PREBOIS_MAPS, ...GIVRE_MAPS, ...SEVE_MAPS, ...AURORE_MAPS, ...TEMPS_MAPS, ...SOLEIL_MAPS, ...MAREES_MAPS, ...VOLCAN_MAPS, ...SYLVE_MAPS };
export const ITEMS = { ...PREBOIS_ITEMS, ...GIVRE_ITEMS, ...SEVE_ITEMS, ...AURORE_ITEMS, ...TEMPS_ITEMS, ...SOLEIL_ITEMS, ...MAREES_ITEMS, ...VOLCAN_ITEMS, ...SYLVE_ITEMS, ...HIDDEN_ITEMS };
// Chaque quête appartient à un monde (region) : le journal et la carte du royaume le montrent.
const BY_REGION = { prebois: PREBOIS_QUESTS, givre: GIVRE_QUESTS, seve: SEVE_QUESTS, aurore: AURORE_QUESTS, temps: TEMPS_QUESTS, soleil: SOLEIL_QUESTS, marees: MAREES_QUESTS, volcan: VOLCAN_QUESTS, sylve: SYLVE_QUESTS };
export const QUESTS = Object.entries(BY_REGION).flatMap(([region, list]) => list.map((q) => ({ ...q, region })));

for (const [id, decor] of Object.entries(DECOR)) MAPS[id].decor = decor;

// Histoire en images : chaque boss est présenté la première fois qu'on le voit,
// et chaque pierre trouvée termine son niveau par deux pages (game/data/scenes.js).
for (const map of Object.values(MAPS)) {
  for (const o of Object.values(map.objects ?? {})) if (o.type === 'boss' && BOSS_INTROS[o.sprite]) o.intro ??= BOSS_INTROS[o.sprite];
}
for (const k of STONES) ITEMS[`stone_${k}`].story ??= stoneStory(k, ITEMS[`stone_${k}`].power);

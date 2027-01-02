// Ambiance de La Quête d'Alia : le médiéval-fantastique, avec les graphismes adaptés à l'appareil
// (mobile lisible, PC en haute définition). On part du thème médiéval de l'essai n°2 et on y ajoute les images du jeu
// (carte du royaume, pierres magiques).
import { THEMES as ALL, TILE_ROLES } from '../demos/02-gameplay/themes.js';
import { P } from '../demos/01-moteur/themes.js';
import { paintContext } from '../engine/index.js';
import { GIVRE_TILES, GIVRE_OBJECT_FRAMES, paintGivreObject, GIVRE_CHARS, paintGivrePerson, paintGivrePersonHD, paintYeti, paintYetiShield } from './theme-givre.js';
import { SEVE_TILES, SEVE_OBJECT_FRAMES, paintSeveObject, SEVE_CHARS, paintSevePerson, paintSevePersonHD, paintRonce } from './theme-seve.js';
import { MAREES_TILES, MAREES_OBJECT_FRAMES, paintMareesObject, MAREES_CHARS, paintMareesPerson, paintMareesPersonHD, paintKraken } from './theme-marees.js';
import { SOLEIL_TILES, SOLEIL_OBJECT_FRAMES, paintSoleilObject, SOLEIL_CHARS, paintSoleilPerson, paintSoleilPersonHD, paintWorm } from './theme-soleil.js';
import { TEMPS_TILES, TEMPS_OBJECT_FRAMES, paintTempsObject, TEMPS_CHARS, paintTempsPerson, paintTempsPersonHD, paintMinotaure } from './theme-temps.js';
import { VOLCAN_TILES, VOLCAN_OBJECT_FRAMES, paintVolcanObject, VOLCAN_CHARS, paintVolcanPerson, paintVolcanPersonHD, paintMorgor } from './theme-volcan.js';
import { SYLVE_TILES, SYLVE_OBJECT_FRAMES, paintSylveObject, SYLVE_CHARS, paintSylvePerson, paintSylvePersonHD, SYLVE_BIG, paintSylveBig, paintSylveBigHD } from './theme-sylve.js';
import { HIDDEN_FRAMES, paintHidden } from './art/tresors.js';
import { paintBossHD } from './art/bosses.js';
import { paintHeroine, paintHeroineHD } from './art/heroine.js';
import { tallTree, villageTree, forestTree, snowPine, palmTree, deadTree } from './art/trees.js';
import { paintBoomerang } from './art/boomerang.js';
import { paintMonsterHD } from './art/monsters.js';
import { paintFolkHD } from './art/folk.js';
import { AURORE_TILES, AURORE_OBJECT_FRAMES, paintAuroreObject, AURORE_CHARS, paintAurorePerson, paintAurorePersonHD, paintMasque } from './theme-aurore.js';

// Dessins propres à chaque niveau : tuiles, objets et monstres, habitants, boss.
// paintHD : version haute définition (PC) ; sans elle, l'image est agrandie automatiquement.
const LEVELS = [
  { tiles: GIVRE_TILES, objects: GIVRE_OBJECT_FRAMES, paintObject: paintGivreObject, chars: GIVRE_CHARS, paintChar: paintGivrePerson, paintCharHD: paintGivrePersonHD, boss: ['yeti_0', 'yeti_1', 'yeti_shield'], paintBoss: (c, name) => (name === 'yeti_shield' ? paintYetiShield(c) : paintYeti(c, name === 'yeti_1' ? 1 : 0)) },
  { tiles: SEVE_TILES, objects: SEVE_OBJECT_FRAMES, paintObject: paintSeveObject, chars: SEVE_CHARS, paintChar: paintSevePerson, paintCharHD: paintSevePersonHD, boss: ['ronce_0', 'ronce_1', 'ronce_shield'], paintBoss: paintRonce },
  { tiles: AURORE_TILES, objects: AURORE_OBJECT_FRAMES, paintObject: paintAuroreObject, chars: AURORE_CHARS, paintChar: paintAurorePerson, paintCharHD: paintAurorePersonHD, boss: ['masque_0', 'masque_1', 'masque_shield'], paintBoss: paintMasque },
  { tiles: TEMPS_TILES, objects: TEMPS_OBJECT_FRAMES, paintObject: paintTempsObject, chars: TEMPS_CHARS, paintChar: paintTempsPerson, paintCharHD: paintTempsPersonHD, boss: ['minotaure_0', 'minotaure_1', 'minotaure_shield'], paintBoss: paintMinotaure },
  { tiles: SOLEIL_TILES, objects: SOLEIL_OBJECT_FRAMES, paintObject: paintSoleilObject, chars: SOLEIL_CHARS, paintChar: paintSoleilPerson, paintCharHD: paintSoleilPersonHD, boss: ['worm_0', 'worm_1', 'worm_shield', 'worm_under'], paintBoss: paintWorm },
  { tiles: MAREES_TILES, objects: MAREES_OBJECT_FRAMES, paintObject: paintMareesObject, chars: MAREES_CHARS, paintChar: paintMareesPerson, paintCharHD: paintMareesPersonHD, boss: ['kraken_0', 'kraken_1', 'kraken_shield'], paintBoss: paintKraken },
  { tiles: VOLCAN_TILES, objects: VOLCAN_OBJECT_FRAMES, paintObject: paintVolcanObject, chars: VOLCAN_CHARS, paintChar: paintVolcanPerson, paintCharHD: paintVolcanPersonHD, boss: ['morgor_0', 'morgor_1', 'morgor_shield', 'morgor_shield2'], paintBoss: paintMorgor },
  // Sylvelune : ses grands arbres et le crapaud géant sont sur la feuille des images de deux cases
  { tiles: SYLVE_TILES, objects: SYLVE_OBJECT_FRAMES, paintObject: paintSylveObject, chars: SYLVE_CHARS, paintChar: paintSylvePerson, paintCharHD: paintSylvePersonHD, boss: SYLVE_BIG, paintBoss: paintSylveBig, paintBossHD: paintSylveBigHD },
];

/** Couleurs des 6 pierres : [couleur, reflet, ombre]. */
export const STONE_COLORS = {
  givre: ['#5fe1ff', '#d8f8ff', '#2a8ab0'],
  seve: ['#4cf07a', '#c8ffd8', '#1f9a48'],
  aurore: ['#ffd23f', '#fff4b8', '#b08a10'],
  temps: ['#b36bff', '#e8d0ff', '#6a2ab0'],
  soleil: ['#ff8a1f', '#ffd0a0', '#b04a0a'],
  marees: ['#2f7bff', '#b8d4ff', '#1a3ea8'],
};

const NEW_FRAMES = [...HIDDEN_FRAMES, 'goldblob_0', 'goldblob_1', 'royal_map', ...Object.keys(STONE_COLORS).map((k) => `stone_${k}`)];

function paintNew(c, name) {
  if (HIDDEN_FRAMES.includes(name)) return paintHidden(c, name);
  if (name.startsWith('goldblob')) {
    const sq = name === 'goldblob_1' ? 1 : 0;
    P(c, 3 - sq, 7 + sq, 10 + 2 * sq, 8 - sq, '#b07a08');
    P(c, 4 - sq, 5 + sq, 8 + 2 * sq, 3, '#ffd23f');
    P(c, 3 - sq, 8 + sq, 10 + 2 * sq, 6 - sq, '#ffc21a');
    P(c, 4, 6 + sq, 3, 1, '#fff6c0');
    P(c, 5, 9, 2, 2, '#fff');
    P(c, 9, 9, 2, 2, '#fff');
    P(c, 6, 10, 1, 1, '#000');
    P(c, 10, 10, 1, 1, '#000');
    P(c, 6, 3 + sq, 1, 2, '#ffb000');
    P(c, 8, 2 + sq, 1, 3, '#ffe066');
    P(c, 10, 3 + sq, 1, 2, '#ffb000');
    return;
  }
  if (name === 'royal_map') {
    // parchemin déroulé avec un bout de carte
    P(c, 1, 3, 14, 11, '#7a5a30');
    P(c, 2, 4, 12, 9, '#f4e8c8');
    P(c, 1, 2, 2, 13, '#c8a060');
    P(c, 13, 2, 2, 13, '#c8a060');
    P(c, 4, 6, 4, 3, '#6fbf4a');
    P(c, 8, 5, 3, 4, '#3b82d6');
    P(c, 6, 9, 5, 2, '#e8c87a');
    P(c, 7, 7, 2, 2, '#3a2a2a');
    P(c, 7, 6, 2, 1, '#ff6a1a');
    return;
  }
  const [col, light, dark] = STONE_COLORS[name.slice(6)];
  const rows = ['....##....', '...####...', '..######..', '.########.', '##########', '.########.', '..######..', '...####...', '....##....'];
  rows.forEach((row, j) => [...row].forEach((ch, i) => ch === '#' && P(c, 3 + i, 3 + j, 1, 1, i + j < 7 ? light : i + j > 11 ? dark : col)));
  P(c, 6, 5, 2, 1, '#ffffff');
}

/** Porte de lumière (32 x 32) : une arche de pierre claire, pleine d'or et de blanc. Voir LightDoor. */
function paintLightDoor(c) {
  const arch = (x, y, w, h, col) => {
    P(c, x + 3, y, w - 6, 1, col);
    P(c, x + 1, y + 1, w - 2, 2, col);
    P(c, x, y + 3, w, h - 3, col);
  };
  arch(5, 2, 22, 29, '#8a6a3a');
  arch(6, 3, 20, 28, '#e8c878');
  arch(8, 5, 16, 26, '#ffb84a');
  arch(9, 6, 14, 25, '#ffe066');
  arch(11, 8, 10, 23, '#fff4b0');
  arch(13, 11, 6, 20, '#ffffff');
  P(c, 14, 3, 4, 2, '#fff4b0'); // clé de voûte
  for (const y of [12, 18, 24]) (P(c, 6, y, 2, 1, '#b08a48'), P(c, 24, y, 2, 1, '#b08a48'));
  P(c, 4, 30, 24, 2, '#b08a48');
}

// Profil « art » (essai sur mobile) : seules les créatures dessinées en lisse (game/art/) sont détaillées ;
// les humains et les objets du thème de base gardent leur image agrandie.
const fullHD = () => paintContext.profile.hd;

const base = ALL.find((t) => t.id === 'medieval');
const objects = base.sprites.objects;
const chars = base.sprites.chars;
const boss = base.sprites.boss;

const GAME_FRAMES = new Set(NEW_FRAMES);
const objectLevel = new Map(LEVELS.flatMap((l) => l.objects.map((f) => [f, l])));
const charLevel = new Map(LEVELS.flatMap((l) => l.chars.map((w) => [w, l])));
charLevel.set('heroine', { paintChar: (c, who, dir, step) => paintHeroine(c, dir, step), paintCharHD: (c, who, dir, step) => paintHeroineHD(c, dir, step) });
const bossLevel = new Map(LEVELS.flatMap((l) => l.boss.map((f) => [f, l])));
const NEW_CHARS = [...charLevel.keys()].flatMap((who) => ['down', 'up', 'side'].flatMap((d) => [0, 1].map((st) => `${who}_${d}_${st}`)));

// Rivière de la forêt : l'eau du thème, mais on peut y faire couler un rondin (fillable)
// et les flèches passent au-dessus (low).
const river = { ...base.tiles.water, props: { ...(base.tiles.water.props ?? {}), low: true, fillable: 'log_bridge' } };
// Canal de Bourg-Lanterne : l'eau du thème, le boomerang et les flèches passent au-dessus.
const canal = { ...base.tiles.water, props: { ...(base.tiles.water.props ?? {}), low: true } };
const LEVEL_TILES = Object.assign({ river, canal }, ...LEVELS.map((l) => l.tiles));

// Grands arbres sur 2 cases : la cime déborde sur la case du dessus et passe devant le héros
// (game/art/trees.js). La case de l'arbre (et donc le passage bloqué) ne change pas.
const TALL = { obstacle: ['floor', villageTree], forest_tree: ['floor', forestTree], pine: ['snow', snowPine], palm: ['sand', palmTree], dead_tree: ['ash', deadTree] };

// Transitions entre terrains (engine/world/TerrainBlend.js) : priorité de chaque terrain ;
// le plus haut déborde sur le plus bas avec un bord irrégulier (l'eau et la lave sont tout en bas : berges).
const BLEND = {
  water: 0, river: 0, lily: 0, bog: 0, sky: 0, sky_rim: 0, cloud: 0, gale: 0, night: 0, night_rim: 0, vine_walk: 0, canal: 0, sea: 0, ice_water: 0, sewer_water: 0, lava: 0, magma: 0,
  path: 1, snow_path: 1, ice: 1, sand_dug: 1, ash_soft: 1, quicksand: 1,
  sand: 2, ash: 2,
  floor: 3, floor_alt: 3, snow: 3, snow_alt: 3,
};
// Décor vivant : brins d'herbe au vent (couleur de la base, de la pointe) et reflets sur l'eau.
const GRASS = ['#2f6e24', '#8ad66a'];
const LIFE = {
  floor: { grass: GRASS },
  floor_alt: { grass: GRASS },
  water: { glint: '#ffffff' },
  river: { glint: '#ffffff' },
  canal: { glint: '#ffffff' },
  sea: { glint: '#ffffff' },
  ice_water: { glint: '#e8f8ff' },
};
const withProps = (t, props) => ({ ...t, props: { ...(t.props ?? {}), ...props } });
const RAW_TILES = { ...base.tiles, ...LEVEL_TILES };
const ALL_TILES = Object.fromEntries(Object.entries(RAW_TILES).map(([name, t]) => [name, withProps(t, { ...(name in BLEND ? { blend: BLEND[name] } : {}), ...LIFE[name] })]));
// Le buisson et les grands arbres sont posés sur un terrain : ils débordent comme lui.
ALL_TILES.bush = withProps(ALL_TILES.bush, { blend: BLEND.floor, blendAs: 'floor' });
const TALL_TILES = Object.fromEntries(
  Object.entries(TALL).map(([name, [ground, draw]]) => [name, { ...withProps(ALL_TILES[name], { blend: BLEND[ground], blendAs: ground }), variants: 2, tall: tallTree(ALL_TILES, ground, draw) }]),
);

export const ROLES = [...TILE_ROLES, ...Object.keys(LEVEL_TILES)];

export const THEME = {
  ...base,
  name: 'Royaume d’Iris',
  tiles: { ...ALL_TILES, ...TALL_TILES },
  sprites: {
    ...base.sprites,
    objects: {
      ...objects,
      frames: [...objects.frames, ...NEW_FRAMES, ...objectLevel.keys()],
      outline: (name) => (name.startsWith('hide_mound') ? null : objects.outline), // une marque à plat sur le sol n'a pas de contour
      paint: (c, name, i) => (GAME_FRAMES.has(name) ? paintNew(c, name) : objectLevel.has(name) ? objectLevel.get(name).paintObject(c, name) : objects.paint(c, name, i)),
      // PC : dessins haute définition du thème de base, et monstres des niveaux en dessins lisses (game/art/monsters.js) ;
      // les autres nouvelles images sont agrandies automatiquement.
      paintHD: (c, name, i, k) => (GAME_FRAMES.has(name) ? false : objectLevel.has(name) ? (paintBoomerang(c, name, k) || (k === 2 && paintMonsterHD(c, name))) : objects.paintHD && fullHD() ? objects.paintHD(c, name, i, k) : false),
    },
    chars: {
      ...chars,
      frames: [...chars.frames, ...NEW_CHARS],
      paint: (c, name, i) => {
        const [who, dir, step] = name.split('_');
        return charLevel.has(who) ? charLevel.get(who).paintChar(c, who, dir, Number(step)) : chars.paint(c, name, i);
      },
      paintHD: (c, name, i, k) => {
        const [who, dir, step] = name.split('_');
        // habitants non humains (chouette, sirène, Alia...) en dessins lisses ; les humains : characterHD.
        if (charLevel.has(who)) return (k === 2 && paintFolkHD(c, who, dir, Number(step))) || (fullHD() && (charLevel.get(who).paintCharHD?.(c, who, dir, Number(step)) ?? false));
        return chars.paintHD && fullHD() ? chars.paintHD(c, name, i, k) : false;
      },
    },
    boss: {
      ...boss,
      // La carapace de glace et les boucliers dessinés en détail sont translucides : pas de contour
      // (il ferait des traits noirs par-dessus le boss).
      outline: (name, hd) => (name === 'yeti_shield' || /^(lamptree|starhouse)/.test(name) || (hd && /_(shield2?|under)$/.test(name)) ? null : boss.outline),
      frames: [...boss.frames, ...bossLevel.keys(), 'lightdoor'],
      paint: (c, name) => (name === 'lightdoor' ? paintLightDoor(c) : bossLevel.has(name) ? bossLevel.get(name).paintBoss(c, name) : boss.paint(c, name)),
      // PC : les boss des niveaux en dessins lisses (game/art/bosses.js).
      paintHD: (c, name, i, k) => (name === 'lightdoor' ? false : bossLevel.has(name) ? k === 2 && (bossLevel.get(name).paintBossHD ?? paintBossHD)(c, name) : boss.paintHD && fullHD() ? boss.paintHD(c, name, i, k) : false),
    },
  },
};

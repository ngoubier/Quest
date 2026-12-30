// SYLVELUNE — tuiles, objets, monstres et habitants du royaume des elfes.
// Dessins lisses dans art/sylve.js ; ici, les petites images (mobile) et ce qui se rattache au thème.
import { P, humanoid } from '../demos/01-moteur/themes.js';
import { P as H, R, disc, tint, waterHD } from '../demos/02-gameplay/hd.js';
import { characterHD } from '../demos/02-gameplay/hd-people.js';
import { SYLVE_ART, SYLVE_FOLK, beacon, nightHole, umbra, bog, bolt, cloudTop, galeWind, nimbus, skyHole, zap, burrow, lamptree, lilypads, mud, starhouse, toadling, tongue, wisp } from './art/sylve.js';
import { BOSS_ART, paintBossHD } from './art/bosses.js';
import { unit } from './art/kit.js';
import { paintRows } from './art/tresors.js';

const WATER = { base: '#2f63c9', deep: '#2a58b8', light: '#9ac0f8' };

const twice = (c, fn) => (c.save(), c.scale(2, 2), fn(c), c.restore());
const towerStone = (c, s, rng) => {
  P(c, 0, 0, 16, 16, '#1c1734');
  for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) {
    const col = tint('#5a5284', rng ? rng.pick([0, 0.07, -0.07]) : ((x + y) % 2) * 0.06);
    P(c, x * 8 + (y % 2) * 4 + 0.5, y * 4 + 0.5, 7, 3, col);
    P(c, x * 8 + (y % 2) * 4 + 0.5, y * 4 + 0.5, 7, 0.6, tint(col, 0.22));
  }
};
const towerSlab = (c, { rng }) => {
  P(c, 0, 0, 16, 16, '#39335a');
  for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) { const col = tint('#474070', rng.pick([0, 0.05, -0.05])); P(c, x + 0.4, y + 0.4, 7.2, 7.2, col); P(c, x + 0.4, y + 0.4, 7.2, 0.5, tint(col, 0.14)); }
};
const vineWalk = (c, { rng }) => {
  for (const x of [1, 4.8, 8.6, 12.2]) (P(c, x, 0, 3, 16, '#2f6a2c'), P(c, x + 0.5, 0, 1.7, 16, '#5a9a44'));
  for (const y of [3, 11]) (P(c, 0, y, 16, 2, '#3f7a36'), P(c, 0, y, 16, 0.8, '#7ac05a'));
  for (let i = 0; i < 5; i++) P(c, rng.int(1, 13), rng.int(1, 14), 2, 1.2, '#a8e07a');
};
export const SYLVE_TILES = {
  /** Nénuphars : ils ne portent qu'un renard (ou qui a bu la potion de plume). Les tirs passent au-dessus. */
  lily: {
    frames: 2,
    fps: 1,
    props: { needs: 'fox', low: true, blendAs: 'river' },
    paint: (c, o) => (P(c, 0, 0, 16, 16, WATER.base), P(c, (3 + o.frame * 5) % 14, 15, 3, 1, WATER.light), lilypads(c, o)),
    paintHD: (c, o) => (waterHD(c, o, WATER), twice(c, (k) => lilypads(k, o))),
  },
  /** Vase : seule la potion de plume permet de passer. */
  bog: {
    frames: 2,
    fps: 1,
    props: { needs: 'feather', low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#5a4828'), bog(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#5a4828'), twice(c, (k) => bog(k, o))),
  },
  /** Le ciel entre les îles : on y tombe, et le phénix rattrape (Hero._checkPit). Les tirs et les rochers passent au-dessus. */
  sky: {
    props: { pit: true, sky: true, low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#8fc4ee'), skyHole(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#8fc4ee'), twice(c, (k) => skyHole(k, o))),
  },
  /** Le même ciel, derrière le bord tressé du nid : on ne peut pas y tomber pendant le combat. */
  sky_rim: {
    props: { needs: 'wings', sky: true, low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#8fc4ee'), skyHole(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#8fc4ee'), twice(c, (k) => skyHole(k, o))),
  },
  /** Pont de nuages : soufflé par un mouton-nuage, ou déjà là. */
  cloud: {
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#8fc4ee'), cloudTop(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#8fc4ee'), twice(c, (k) => cloudTop(k, o))),
  },
  /** Grand vent : on n'y tient qu'avec la potion de pierre. */
  gale: {
    frames: 2,
    fps: 4,
    props: { needs: 'stone', low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#8fc4ee'), cloudTop(c, o), galeWind(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#8fc4ee'), twice(c, (k) => (cloudTop(k, o), galeWind(k, o)))),
  },
  // ---- la tour de Malombre
  tower_block: { solid: true, props: { shadow: true }, paint: (c) => towerStone(c, 1), paintHD: (c, o) => twice(c, (k) => towerStone(k, 1, o.rng)) },
  tower_floor: { paint: (c, o) => towerSlab(c, o), paintHD: (c, o) => twice(c, (k) => towerSlab(k, o)) },
  tower_rug: {
    paint: (c) => (P(c, 0, 0, 16, 16, '#4a3a86'), P(c, 1, 0, 1, 16, '#c8b060'), P(c, 14, 0, 1, 16, '#c8b060'), P(c, 7, 7, 2, 2, '#8ae0d8'), P(c, 7, 0, 2, 1, '#6a5aa8'), P(c, 7, 15, 2, 1, '#6a5aa8')),
  },
  /** L'escalier de la cime, dans son arche. */
  tower_door: {
    paint: (c) => {
      towerStone(c, 1);
      P(c, 2, 2, 12, 14, '#17122c');
      for (let i = 0; i < 5; i++) P(c, 3 + i * 0.5, 13 - i * 2.4, 10 - i, 1.6, ['#8a82ac', '#756d98', '#605884', '#4c4570', '#3a345c'][i]);
    },
  },
  /** Le vide, sous la tour : on y tombe, et Azurine rattrape (`caught` de la carte). */
  night: {
    props: { pit: true, sky: true, low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#1e1a44'), nightHole(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#1e1a44'), twice(c, (k) => nightHole(k, o))),
  },
  /** Le même vide, derrière un parapet : on n'y tombe pas. */
  night_rim: {
    props: { needs: 'wings', sky: true, low: true },
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#1e1a44'), nightHole(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#1e1a44'), twice(c, (k) => nightHole(k, o))),
  },
  /** Des lianes au-dessus du vide. */
  vine_walk: {
    paint: (c, o) => (P(c, 0, 0, 16, 16, '#1e1a44'), vineWalk(c, o)),
    paintHD: (c, o) => (H(c, 0, 0, 32, 32, '#1e1a44'), twice(c, (k) => vineWalk(k, o))),
  },
  /** Le vent s'engouffre par les fenêtres : il faut la potion de pierre. */
  tower_gale: {
    frames: 2,
    fps: 4,
    props: { needs: 'stone', low: true },
    paint: (c, o) => (towerSlab(c, o), galeWind(c, o)),
    paintHD: (c, o) => twice(c, (k) => (towerSlab(k, o), galeWind(k, o))),
  },
  /** Lianes tressées au-dessus de l'eau : elles poussent avec le sort Croissance. */
  vine_bridge: {
    frames: 2,
    fps: 2,
    paint: (c, { frame }) => {
      P(c, 0, 0, 16, 16, WATER.base);
      P(c, (2 + frame * 4) % 16, 15, 5, 1, WATER.light);
      for (const x of [0, 4, 8, 12]) (P(c, x, 0, 4, 16, '#2f6a2c'), P(c, x + 1, 0, 2, 16, '#5a9a44'));
      for (const y of [3, 11]) (P(c, 0, y, 16, 2, '#3f7a36'), P(c, 0, y, 16, 1, '#7ac05a'));
      for (const [x, y] of [[2, 7], [10, 1], [13, 9], [6, 14]]) P(c, x, y, 2, 1, '#a8e07a');
    },
    paintHD: (c, o) => {
      waterHD(c, o, WATER);
      for (const x of [1, 9, 17, 25]) (R(c, x, 0, 7, 32, '#2f6a2c'), H(c, x + 1, 0, 5, 32, '#4f8f3c'), H(c, x + 2, 0, 1, 32, '#86c862'));
      for (const y of [6, 22]) (R(c, 0, y, 32, 5, '#2f6a2c'), H(c, 0, y + 1, 32, 2, '#6cb050'));
      for (let i = 0; i < 7; i++) { const x = o.rng.int(1, 27), y = o.rng.int(1, 28); disc(c, x + 2, y + 1, 2, '#9ad86c'); H(c, x + 1, y, 2, 1, '#d0f4a0'); }
    },
  },
};

export const SYLVE_OBJECT_FRAMES = [...Object.keys(SYLVE_ART), 'vine_seed', 'lamp_seed', 'soil_plot', 'rune_rock', 'magic_cauldron', 'wisp_0', 'wisp_1', 'toad_0', 'toad_1', 'mud_0', 'mud_1', 'burrow', 'burrow_shut', 'tongue', 'tongue_tip', 'nimbus_0', 'nimbus_1', 'zap_0', 'zap_1', 'bolt', 'umbra_0', 'umbra_1', 'ride_trident'];

export function paintSylveObject(c, name) {
  if (SYLVE_ART[name]) return paintRows(c, SYLVE_ART[name]);
  switch (name) {
    case 'wisp_0':
    case 'wisp_1':
      return void wisp(c, name === 'wisp_1' ? 1 : 0);
    case 'toad_0':
    case 'toad_1':
      return void toadling(c, name === 'toad_1' ? 1 : 0);
    case 'mud_0':
    case 'mud_1':
      return void mud(c, name === 'mud_1' ? 1 : 0);
    case 'nimbus_0':
    case 'nimbus_1':
      return void nimbus(c, name === 'nimbus_1' ? 1 : 0);
    case 'zap_0':
    case 'zap_1':
      return void zap(c, name === 'zap_1' ? 1 : 0);
    case 'umbra_0':
    case 'umbra_1':
      return void umbra(c, name === 'umbra_1' ? 1 : 0);
    case 'bolt':
      return void bolt(c);
    case 'burrow':
    case 'burrow_shut':
      return void burrow(c, name === 'burrow_shut');
    case 'tongue':
    case 'tongue_tip':
      return void tongue(c, name === 'tongue_tip');
    case 'vine_seed':
    case 'lamp_seed': {
      const lamp = name === 'lamp_seed';
      P(c, 3, 12, 10, 2, '#5a3a22');
      P(c, 5, 11, 6, 1, '#7a5230');
      P(c, 6, 8, 4, 4, lamp ? '#c88a3a' : '#8a6a3a');
      P(c, 6, 8, 2, 2, lamp ? '#ffd88a' : '#b08a50');
      P(c, 7, 4, 1, 4, '#4a9a34');
      P(c, 4, 5, 3, 2, '#7ad85a');
      P(c, 8, 4, 3, 2, '#7ad85a');
      P(c, 7, 2, 2, 2, lamp ? '#ffe9a0' : '#e8ffb0');
      return;
    }
    case 'ride_trident': // le trident de Perline, planté au bout du ponton, avec son ruban rose
      P(c, 7, 4, 2, 11, '#c8a040');
      P(c, 3, 3, 10, 2, '#e8c860');
      for (const x of [3, 7, 11]) (P(c, x, 0, 2, 4, '#e8c860'), P(c, x, 0, 2, 1, '#fff4c0'));
      P(c, 5, 7, 6, 2, '#f08cc0');
      P(c, 4, 9, 2, 3, '#d86aa0');
      P(c, 5, 14, 6, 1, '#8a6ab0');
      return;
    case 'soil_plot':
      P(c, 1, 5, 14, 9, '#5e3a1c');
      P(c, 2, 5, 12, 8, '#8a5a2e');
      for (const y of [6, 9, 12]) P(c, 3, y, 10, 1, '#5e3a1c');
      for (const [x, y] of [[1, 5], [14, 5], [1, 13], [14, 13], [7, 4], [7, 14]]) P(c, x - 1, y - 1, 2, 2, '#b8b0c0');
      P(c, 7, 8, 2, 1, '#ffe88a');
      P(c, 8, 7, 1, 3, '#ffe88a');
      return;
    case 'magic_cauldron':
      P(c, 3, 14, 10, 1, '#c85a1a');
      P(c, 5, 13, 6, 1, '#ffb04a');
      P(c, 2, 6, 12, 7, '#26222e');
      P(c, 3, 12, 10, 2, '#26222e');
      P(c, 3, 7, 10, 5, '#46424f');
      P(c, 4, 7, 2, 4, '#6a6676');
      P(c, 1, 4, 14, 2, '#5a5566');
      P(c, 2, 4, 12, 1, '#ff8ad8');
      for (const [x, y] of [[4, 3], [7, 2], [10, 3], [8, 0]]) P(c, x, y, 2, 2, '#ffc0ec');
      P(c, 12, 0, 1, 5, '#a87a4a');
      return;
    case 'rune_rock':
      P(c, 1, 13, 14, 2, 'rgba(0,0,0,.3)');
      P(c, 1, 5, 14, 9, '#5a5468');
      P(c, 3, 2, 10, 12, '#5a5468');
      P(c, 2, 5, 11, 7, '#8a8496');
      P(c, 4, 3, 8, 8, '#8a8496');
      P(c, 4, 2, 7, 2, '#6a9a4a');
      for (const [x, y] of [[6, 10], [7, 9], [8, 8], [9, 7], [9, 6], [8, 6], [7, 7]]) P(c, x, y, 1, 1, '#d8c4ff');
      return;
  }
}

// ------------------------------------------------------------------ habitants
const LOOKS = {
  reine: { skin: '#f6d8c0', hair: '#f2ecd8', body: '#dcd2f4', bodyDark: '#a890d8', legs: '#c8b8ec', eye: '#4a3a8a', crown: '#f4dc8a', long: true },
  elfe: { skin: '#e2b48c', hair: '#4a3020', body: '#2f7a68', bodyDark: '#1f5548', legs: '#4a3a2a', eye: '#1f4a2a', crown: '#8ad0a0' },
  elfette: { skin: '#f2c8a4', hair: '#c8643a', body: '#c06a9a', bodyDark: '#8a4270', legs: '#5a3a4a', eye: '#1f4a2a', crown: '#ff9ac8', long: true },
  elfion: { skin: '#f2c8a4', hair: '#e8c860', body: '#5a9a4a', bodyDark: '#3a6a34', legs: '#6b4423', eye: '#1f3a6a' },
  sorcier: { skin: '#e8b890', hair: '#f0f0f4', body: '#33489a', bodyDark: '#24327a', legs: '#24327a', eye: '#2a3a6a', hat: '#33489a', band: '#e8c860', beard: true },
  apprentie: { skin: '#a8704a', hair: '#2a1a18', body: '#8a4a9a', bodyDark: '#643274', legs: '#4a2a54', eye: '#1c1010', hat: '#8a4a9a', band: '#f0c0f4', long: true },
  roselle: { skin: '#9ab86a', hair: '#7a4a8a', body: '#4a5a3a', bodyDark: '#34402a', legs: '#34402a', eye: '#2a1a10', hat: '#4a3a5a', band: '#a8d060', long: true },
  zephyrin: { skin: '#e8c4a4', hair: '#e8f0f8', body: '#7ab0c8', bodyDark: '#4a7a98', legs: '#4a7a98', eye: '#2a4a6a', hat: '#e8f4fa', band: '#f0b85a', beard: true },
};
export const SYLVE_CHARS = [...Object.keys(LOOKS), ...Object.keys(SYLVE_FOLK)];

/** Le grand chapeau étoilé, et la barbe d'Ondin. Repère 16 × 16 ; k : pixels par unité. */
function wizard(c, dir, o, k) {
  c.save();
  c.scale(k, k);
  if (o.beard && dir !== 'up') {
    const x = dir === 'side' ? 8 : 6;
    P(c, x, 7, 4, 2, o.hair);
    P(c, x + 1, 9, 2, 2, o.hair);
  }
  P(c, 2, 3, 12, 1, tint(o.hat, -0.25));
  P(c, 3, 2, 10, 1, o.hat);
  P(c, 4, 1, 8, 1, o.band);
  P(c, 5, 0, 6, 1, o.hat);
  P(c, 6, -1, 5, 1, o.hat);
  P(c, 7, 0, 1, 1, '#ffe066');
  c.restore();
}

export function paintSylvePerson(c, who, dir, step) {
  if (SYLVE_FOLK[who]) return void SYLVE_FOLK[who](c, dir, step);
  const o = LOOKS[who];
  humanoid(c, dir, step, o);
  if (o.hat) return wizard(c, dir, o, 1);
  // oreilles pointues, puis couronne ou fleurs
  for (const x of dir === 'side' ? [6] : [4, 11]) (P(c, x, 4, 1, 2, o.skin), P(c, x + (dir === 'side' ? -1 : x < 8 ? -1 : 1), 3, 1, 1, o.skin));
  if (o.long && dir !== 'side') (P(c, 4, 5, 1, 4, o.hair), P(c, 11, 5, 1, 4, o.hair));
  if (o.crown) P(c, 5, 1, 6, 1, o.crown);
  if (who === 'reine') for (const x of [5, 7, 10]) P(c, x, 0, 1, 1, o.crown);
}

export function paintSylvePersonHD(c, who, dir, step) {
  if (SYLVE_FOLK[who]) return false; // dessins lisses : art/folk.js
  const o = LOOKS[who];
  characterHD(c, dir, step, o, { longHair: o.long });
  if (o.hat) return wizard(c, dir, o, 2), true;
  const dark = tint(o.skin, -0.18);
  const ears = dir === 'side' ? [[11, -1]] : [[7, -1], [24, 1]];
  for (const [x, s] of ears) for (let i = 0; i < 4; i++) (H(c, x + s * i, 9 - i, 1, 4 - i, o.skin), H(c, x + s * i, 12 - i * 2 > 9 - i ? 12 - i * 2 : 9 - i, 1, 1, dark));
  if (o.crown) {
    H(c, 9, 5, 14, 1, tint(o.crown, -0.25));
    H(c, 9, 4, 14, 1, o.crown);
    for (const x of who === 'elfe' ? [10, 14, 18, 21] : [10, 13, 15, 18, 21]) H(c, x, who === 'reine' ? 1 : 3, 2, who === 'reine' ? 3 : 2, who === 'elfette' && x % 2 ? '#ffe066' : o.crown);
    if (who === 'reine') H(c, 15, 0, 2, 4, '#bff4ff');
  }
  return true;
}

// ------------------------------------------------------------------ images de deux cases (feuille « boss »)
export const SYLVE_BIG = ['lamptree_0', 'lamptree_1', 'starhouse', 'gobelune_0', 'gobelune_1', 'gobelune_shield', 'orageon_0', 'orageon_1', 'orageon_shield', 'malombre_0', 'malombre_1', 'malombre_shield', 'beacon_0', 'beacon_1'];
export const paintSylveBig = (c, name) => {
  const [who, pose] = name.split('_');
  if (BOSS_ART[who]) return unit(c, 16, 30, 32, (k) => (pose === 'shield' ? BOSS_ART[who].shield(k, 0) : BOSS_ART[who].draw(k, Number(pose), 0)));
  if (who === 'beacon') return beacon(c, pose === '1');
  return name === 'starhouse' ? starhouse(c) : lamptree(c, name === 'lamptree_1');
};
export const paintSylveBigHD = (c, name) => paintBossHD(c, name) || (twice(c, (k) => paintSylveBig(k, name)), true);

// LA QUÊTE D'ALIA — le jeu. Ce fichier branche les données (data/) et l'ambiance (themes.js)
// sur la scène d'aventure réutilisable (gameplay/AdventureScene.js).
import { Game, TouchControls, detectDisplay, clamp, SaveStore } from '../engine/index.js';
import { AdventureScene, setButtons } from '../gameplay/index.js';
import { THEME, ROLES } from './themes.js';
import { MAPS, LEGEND, ITEMS, QUESTS } from './data/index.js';
import { WORLD_MAP, STONES, colorLoss } from './data/worldmap.js';
import { ambienceFor, TILE_LIGHTS } from './ambience.js';
import { END_STORY } from './data/story.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { FONT, TITLE_FONT, loadFonts, UI_COLORS, creamPanel } from './art/ui.js';
import { makePictures, TREASURES } from './art/pictures.js';
import { DECOR_KINDS } from './art/decor.js';
import { SONGS, musicFor } from './music.js';
import { ViewSwitch } from './vue3d/switch.js';
import { TitleScene } from './accueil.js';

const TS = 16;
// Profil d'affichage : 'mobile' (lisible) ou 'pc' (haute définition, vue large).
// Pour comparer : ?mobile, ?pc, ?classic dans l'adresse.
const display = detectDisplay();
// Bandeau posé sur le monde : agrandi sur mobile. Téléphone tenu droit : deux lignes, avec l'objectif de la quête en cours.
const hud = { height: 16, counters: ['coin', 'key', 'hint'], over: true, bottom: 0 };
const hudHeight = (portrait) => (display.id !== 'mobile' ? 16 : portrait ? 44 : 20);

// ------------------------------------------------------------------ mise en page
const style = document.createElement('style');
style.textContent = `
  html,body{margin:0;height:100%;background:#000;overflow:hidden;overscroll-behavior:none}
  #quest{position:relative;background:#2b1757;display:flex;flex-direction:column;height:100%;width:100%}
  #screen{flex:1;min-height:0;min-width:0;overflow:hidden;display:flex;align-items:center;justify-content:center}
  #screen canvas{outline:none;touch-action:none}
`;
document.head.appendChild(style);
const root = document.createElement('div');
root.id = 'quest';
const screen = document.createElement('div');
screen.id = 'screen';
root.appendChild(screen);
document.body.appendChild(root);

// Taille de l'écran de jeu (en pixels de jeu) selon l'appareil :
//  - mobile en portrait : 12 tuiles de large (image ~35 % plus grande) et toute la hauteur, les boutons posés dessus ;
//  - mobile en paysage  : 10 tuiles de haut (tout est plus gros), largeur selon l'écran ;
//  - PC : 11 tuiles de haut et jusqu'à 20 de large si la fenêtre est large (on voit plus loin).
const touch = TouchControls.isTouchDevice() || display.forced === 'mobile';
function logicalSize() {
  const rect = screen.getBoundingClientRect();
  const aspect = (rect.width || innerWidth) / (rect.height || innerHeight);
  const portrait = display.id === 'mobile' && innerHeight > innerWidth;
  hud.height = hudHeight(portrait);
  hud.tall = portrait;
  hud.tool = !touch;
  hud.bottom = 0;
  if (portrait) {
    hud.bottom = controls?.over ? Math.round((controls.cover * 12 * TS) / (rect.width || innerWidth)) : 0;
    return [12 * TS, clamp(Math.floor((12 * TS) / aspect), 11 * TS + 16, 28 * TS)];
  }
  const rows = display.id === 'mobile' ? 10 : 11;
  const h = rows * TS + hud.height;
  const maxCols = display.id === 'pc' ? 20 : 16;
  const cols = clamp(Math.floor((aspect * h) / TS), display.id === 'mobile' ? 12 : 16, maxCols);
  return [cols * TS, h];
}
const game = new Game({ width: 16 * TS, height: 11 * TS + 16, parent: screen });
game.themes.setProfile(display);
let controls = null;
let lastAction = ['strike', 'Frapper'];
const relayout = () => (game.setLogicalSize(...logicalSize()), game.resize());
setButtons(touch ? 'touch' : 'keys');
game.pictures = makePictures();
if (touch) {
  controls = new TouchControls(game.input, {
    buttons: [
      { action: 'item', label: '', color: '#3f7fd0', size: 1 }, // outil équipé (bâton de feu...) ; caché s'il n'y en a pas
      { action: 'action', label: '', color: '#36b35a', size: 1.4 }, // dit ce qu'il va faire : Parler, Ouvrir, Frapper...
    ],
    menu: [], // Sac et Menu sont dans le bandeau
    overlay: true,
    parent: root,
    screen,
    onLayout: () => queueMicrotask(relayout), // `controls` n'existe pas encore au premier appel
  });
  controls.setIcon('item', null);
  showAction('strike', 'Frapper');
  controls.show(false);
  // Dans les menus et les dialogues, tout se touche directement : les commandes laissent la place.
  // (Téléphone couché : elles restent sur les côtés, le grand bouton valide.)
  game.events.on('scene', (top) => {
    const pad = !!top?.usesPad;
    controls.show(pad);
    if (pad) showAction(...lastAction);
    else controls.setAction('action', 'OK');
  });
}
relayout();
addEventListener('resize', relayout);

/** Le grand bouton montre l'action qui va se passer. */
function showAction(id, word) {
  lastAction = [id, word];
  const icon = { talk: 'talk', open: 'chest', read: 'scroll', use: 'gear', look: 'bulb', strike: 'sword' }[id];
  controls?.setAction('action', word, game.pictures.url(`icons/${icon}`));
}

/** Le bouton de l'outil montre l'outil équipé (null : pas de bouton). */
function showTool(id, adv) {
  if (!controls) return;
  if (!id) return controls.setIcon('item', null);
  const { objects } = game.themes.current.sprites;
  const k = objects.detail;
  const i = objects.index(adv.itemIcon(id));
  const [w, h] = [objects.frameW * k, objects.frameH * k];
  const icon = document.createElement('canvas');
  // agrandi par nombre entier : les pixels restent nets
  const z = Math.ceil(64 / w);
  [icon.width, icon.height] = [w * z, h * z];
  const c = icon.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(objects.image, (i % objects.cols) * w, Math.floor(i / objects.cols) * h, w, h, 0, 0, w * z, h * z);
  controls.setIcon('item', icon);
}

// ------------------------------------------------------------------ bruitages
const sfx = {
  menu_move: { type: 'square', notes: [[660, 0.04]], vol: 0.12 },
  menu_ok: { type: 'square', notes: [[660, 0.05], [990, 0.08]], vol: 0.15 },
  menu_no: { type: 'square', notes: [[200, 0.1]], vol: 0.15 },
  door: { type: 'triangle', notes: [[330, 0.08], [247, 0.08], [196, 0.14]], vol: 0.25 },
  switch: { type: 'square', notes: [[523, 0.06], [659, 0.06], [784, 0.06], [1047, 0.12]], vol: 0.15 },
  save: { type: 'triangle', notes: [[784, 0.08], [988, 0.08], [1175, 0.16]], vol: 0.25 },
  sword: { type: 'noise', notes: [[1, 0.08]], vol: 0.12 },
  hit: { type: 'square', notes: [[220, 0.05], [160, 0.06]], vol: 0.2 },
  kill: { type: 'square', notes: [[400, 0.05], [200, 0.05], [100, 0.1]], vol: 0.2 },
  hurt: { type: 'sawtooth', notes: [[300, 0.06], [150, 0.12]], vol: 0.2 },
  cut: { type: 'noise', notes: [[1, 0.06]], vol: 0.15 },
  pickup: { type: 'square', notes: [[880, 0.05], [1320, 0.08]], vol: 0.15 },
  coin: { type: 'square', notes: [[988, 0.05], [1319, 0.1]], vol: 0.12 },
  heal: { type: 'triangle', notes: [[660, 0.06], [880, 0.06], [1100, 0.1]], vol: 0.2 },
  chest: { type: 'triangle', notes: [[392, 0.1], [494, 0.1], [587, 0.1], [784, 0.25]], vol: 0.25 },
  // « Un secret ! » : cinq notes de clochette qui montent en sautillant (mélodie du jeu)
  secret: { type: 'triangle', notes: [[587, 0.09], [880, 0.09], [740, 0.09], [1109, 0.09], [988, 0.09], [1480, 0.3]], vol: 0.24 },
  push: { type: 'noise', notes: [[1, 0.2]], vol: 0.08 },
  plate_on: { type: 'square', notes: [[200, 0.05], [300, 0.08]], vol: 0.15 },
  plate_off: { type: 'square', notes: [[300, 0.05], [200, 0.08]], vol: 0.15 },
  gate_open: { type: 'sawtooth', notes: [[110, 0.15], [165, 0.15]], vol: 0.15 },
  gate_close: { type: 'sawtooth', notes: [[165, 0.15], [110, 0.15]], vol: 0.15 },
  unlock: { type: 'triangle', notes: [[523, 0.08], [784, 0.15]], vol: 0.25 },
  lever: { type: 'square', notes: [[330, 0.04], [440, 0.06]], vol: 0.15 },
  quest: { type: 'triangle', notes: [[523, 0.1], [659, 0.1], [784, 0.2]], vol: 0.25 },
  quest_done: { type: 'triangle', notes: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.3]], vol: 0.25 },
  quiz_ok: { type: 'square', notes: [[784, 0.08], [1047, 0.16]], vol: 0.18 },
  quiz_ko: { type: 'triangle', notes: [[330, 0.12], [262, 0.2]], vol: 0.2 },
  boss_dash: { type: 'sawtooth', notes: [[90, 0.25]], vol: 0.2, slide: 60 },
  boss_shield: { type: 'triangle', notes: [[880, 0.05], [660, 0.08]], vol: 0.2 },
  boss_leap: { type: 'triangle', notes: [[180, 0.3]], vol: 0.25, slide: 260 },
  boss_smoke: { type: 'noise', notes: [[1, 0.18]], vol: 0.1 },
  boss_open: { type: 'square', notes: [[523, 0.06], [659, 0.06], [784, 0.12]], vol: 0.2 },
  fire: { type: 'sawtooth', notes: [[520, 0.04], [320, 0.08]], vol: 0.12 },
  throw: { type: 'triangle', notes: [[300, 0.05], [200, 0.06]], vol: 0.12 },
  shell_0: { type: 'triangle', notes: [[523, 0.28]], vol: 0.25, solo: 2.5 },
  shell_1: { type: 'triangle', notes: [[659, 0.28]], vol: 0.25, solo: 2.5 },
  shell_2: { type: 'triangle', notes: [[784, 0.28]], vol: 0.25, solo: 2.5 },
  shell_3: { type: 'triangle', notes: [[392, 0.28]], vol: 0.25, solo: 2.5 },
  bubble: { type: 'sine', notes: [[600, 0.05], [900, 0.08]], vol: 0.15 },
  dig: { type: 'noise', notes: [[1, 0.12]], vol: 0.12 },
  drum: { type: 'triangle', notes: [[110, 0.12], [82, 0.2]], vol: 0.35, solo: 1.5 },
  boom: { type: 'noise', notes: [[1, 0.35]], vol: 0.3 },
  chime: { type: 'triangle', notes: [[1047, 0.08], [784, 0.12]], vol: 0.15 },
  fall: { type: 'square', notes: [[600, 0.06], [400, 0.06], [250, 0.12]], vol: 0.18, slide: 120 },
  crack: { type: 'noise', notes: [[1, 0.1]], vol: 0.1 },
  arrow: { type: 'triangle', notes: [[900, 0.03], [500, 0.06]], vol: 0.14, slide: 300 },
  boss_down: { type: 'sawtooth', notes: [[150, 0.5]], vol: 0.22, slide: -110 },
  // Grands moments : une petite mélodie à plusieurs voix pour chacun.
  moment_treasure: { solo: 2, voices: [
    { type: 'triangle', notes: [[392, 0.12], [523, 0.12], [659, 0.12], [784, 0.24], [659, 0.12], [880, 0.12], [1047, 0.7]], vol: 0.3 },
    { type: 'triangle', notes: [[196, 0.36], [262, 0.24], [349, 0.24], [262, 0.7]], vol: 0.24 },
    { type: 'sine', notes: [[0, 0.84], [1319, 0.7]], vol: 0.14 },
  ] },
  moment_stone: { solo: 2.8, voices: [
    { type: 'sine', notes: [[523, 0.14], [659, 0.14], [784, 0.14], [988, 0.14], [1175, 0.14], [1319, 0.14], [1568, 1.4]], vol: 0.26 },
    { type: 'triangle', notes: [[262, 0.42], [330, 0.42], [392, 1.4]], vol: 0.2 },
    { type: 'sine', notes: [[0, 0.98], [1976, 0.12], [2349, 0.12], [1976, 0.12], [2349, 0.9]], vol: 0.09 },
  ] },
  moment_boss: { solo: 2.6, voices: [
    { type: 'square', notes: [[392, 0.13], [523, 0.13], [587, 0.13], [659, 0.36], [0, 0.04], [523, 0.13], [659, 0.13], [784, 1.1]], vol: 0.13 },
    { type: 'triangle', notes: [[330, 0.39], [392, 0.4], [440, 0.26], [523, 1.1]], vol: 0.22 },
    { type: 'triangle', notes: [[131, 0.39], [165, 0.4], [175, 0.26], [131, 1.1]], vol: 0.3 },
  ] },
  moment_quest: { solo: 1.6, voices: [
    { type: 'triangle', notes: [[523, 0.11], [659, 0.11], [784, 0.2], [698, 0.11], [880, 0.11], [1047, 0.6]], vol: 0.28 },
    { type: 'triangle', notes: [[262, 0.42], [349, 0.22], [262, 0.6]], vol: 0.2 },
  ] },
  moment_end: { solo: 6, voices: [
    { type: 'triangle', notes: [[523, 0.3], [659, 0.3], [784, 0.5], [880, 0.2], [784, 0.3], [659, 0.3], [698, 0.5], [587, 0.2], [659, 0.3], [784, 0.3], [1047, 0.5], [988, 0.2], [1047, 1.6]], vol: 0.28 },
    { type: 'sine', notes: [[330, 0.6], [392, 0.7], [330, 0.6], [349, 0.7], [392, 0.6], [440, 0.7], [523, 1.6]], vol: 0.2 },
    { type: 'triangle', notes: [[131, 0.6], [165, 0.7], [131, 0.6], [175, 0.7], [196, 0.6], [196, 0.7], [131, 1.6]], vol: 0.28 },
  ] },
  // Défaite : douce, elle ne gronde pas ; la dernière note remonte.
  gameover: { voices: [
    { type: 'triangle', notes: [[392, 0.25], [349, 0.25], [330, 0.25], [262, 0.5], [294, 0.2], [330, 0.7]], vol: 0.24 },
    { type: 'sine', notes: [[196, 0.5], [165, 0.75], [131, 0.9]], vol: 0.2 },
  ] },
};
for (const [k, v] of Object.entries(sfx)) game.audio.define(k, v);
for (const [k, v] of Object.entries(SONGS)) game.audio.music.define(k, v);

// Volume de la musique, choisi dans le menu pause et gardé sur cet appareil.
const MUSIC_LEVELS = [{ label: 'normale', volume: 0.6 }, { label: 'douce', volume: 0.3 }, { label: 'coupée', volume: 0 }];
const settings = new SaveStore('quete-alia');
let musicLevel = 0;
function setMusic(level, keep = true) {
  musicLevel = MUSIC_LEVELS[level] ? level : 0;
  game.audio.music.volume = MUSIC_LEVELS[musicLevel].volume;
  if (keep) settings.save('music', { level: musicLevel });
}
setMusic(settings.load('music')?.data?.level ?? 0, false);

// ------------------------------------------------------------------ ambiance
game.themes.configure({ roles: ROLES, tileSize: TS });
// Une seule ambiance : le royaume d'Iris. Charger une partie remet l'ambiance, donc ses couleurs : celles de l'interface vont avec.
game.themes.register({ ...THEME, ui: { ...THEME.ui, ...UI_COLORS } });
game.themes.use(THEME.id);

// ------------------------------------------------------------------ interface
// Police ronde et lisible (Nunito), titres en Fredoka, fenêtres crème aux coins ronds (game/art/ui.js).
loadFonts();
Object.assign(game.style, { font: FONT, titleFont: TITLE_FONT, panel: creamPanel });
game.pictures.preload('icons/');
game.renderer.defaultFont = FONT;

// Vue 3D : game/vue3d/. C'est la vue de départ ; la 2D la remplace si l'appareil ne suit pas, ou au choix.
const views = new ViewSwitch({
  search: location.search,
  load: async () => new (await import('./vue3d/view.js')).View3D(game, { mobile: display.id === 'mobile' }),
});

const makeAdventure = () =>
  new AdventureScene({
    maps: MAPS,
    legend: LEGEND,
    items: ITEMS,
    decor: DECOR_KINDS, // mobilier des cartes (gameplay/decor.js)
    quests: QUESTS,
    questionBank: frenchSchoolBank(),
    startMap: 'overworld',
    hud, // objet partagé : sa hauteur suit l'orientation de l'écran
    startItems: { hint: 1 },
    bagSize: 10, // places dans le sac (outils et objets de quête sont rangés à part)
    onTool: showTool, // l'outil tenu s'affiche sur son bouton
    onAction: showAction, // le grand bouton dit ce qu'il va faire
    onQuit: () => (views.hide(), game.scenes.replace(title())),
    quizCooldown: 600, // attente après un échec : 10 min (réglable dans l'Espace parents)
    daily: { count: 3, perCorrect: 2, hints: 1 }, // défi du jour
    endWhen: 'alia_free', // la fin du jeu : Alia délivrée (niveau 8)
    end: { title: 'Alia est libre !', message: 'Tu as sauvé le royaume d’Iris.', pic: 'moments/alia', story: END_STORY },
    moments: { treasures: TREASURES, stones: STONES }, // écrans de victoire (gameplay/ui/moments.js)
    // Pouvoirs des pierres (dès qu'on les a) et de l'Armure d'Iris.
    powers: {
      freeze: { item: 'stone_givre' }, // marcher contre la lave la fige
      regen: { item: 'stone_seve' }, // 1 cœur par minute
      light: { item: 'stone_aurore' }, // éclaire les salles sombres
      reveal: { item: 'stone_aurore' }, // révèle les passages secrets
      slow: { item: 'stone_temps' }, // ralentit les monstres rapides
      fireSword: { item: 'stone_soleil' }, // coups d'épée doubles
      bubble: { item: 'stone_marees' }, // une bulle bloque un coup
      armor: { item: 'iris_armor' }, // dégâts de Morgor divisés par 2
    },
    reportWhen: 'always', // bilan parents disponible à tout moment
    saveNamespace: 'quete-alia',
    worldMap: WORLD_MAP,
    // Option : le royaume perd ses couleurs tant qu'Alia est prisonnière. Désactivée par défaut.
    // Lumière et atmosphère de chaque lieu (game/ambience.js) ; ?fx=0 pour comparer sans.
    ambience: ambienceFor,
    music: (adv, boss) => musicFor(adv.mapDef, boss),
    tileLights: TILE_LIGHTS,
    colorLoss: (adv) => (adv.state.flag('opt_dim_colors') ? colorLoss(adv) : 0),
    worldView: (r, adv, saturation) => views.draw(r, adv, saturation),
    menuItems: (adv) => [
      { label: () => `Musique : ${MUSIC_LEVELS[musicLevel].label}`, onSelect: () => setMusic((musicLevel + 1) % MUSIC_LEVELS.length) },
      { label: () => views.label, onSelect: () => views.toggle() },
      {
        label: () => `Royaume terni : ${adv.state.flag('opt_dim_colors') ? 'oui' : 'non'}`,
        onSelect: () => adv.state.setFlag('opt_dim_colors', !adv.state.flag('opt_dim_colors')),
      },
    ],
  });

// ------------------------------------------------------------------ écran d'accueil (game/accueil.js)
// La vue 3D se prépare pendant l'accueil et l'histoire en images.
const title = () => new TitleScene({ makeAdventure, onEnter: () => (showTool(null), views.prepare()) });

game.scenes.push(title());
game.start();
window.quest = game;

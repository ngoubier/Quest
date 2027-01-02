// LA QUÊTE D'ALIA — le jeu. Ce fichier branche les données (data/) et l'ambiance (themes.js)
// sur la scène d'aventure réutilisable (gameplay/AdventureScene.js).
import { Game, TouchControls, detectDisplay, clamp, SaveStore } from '../engine/index.js';
import { AdventureScene, Practice, QuizModeScene, ACTION_COLORS, ON_OFF, check, setButtons } from '../gameplay/index.js';
import { THEME, ROLES } from './themes.js';
import { MAPS, LEGEND, ITEMS, QUESTS } from './data/index.js';
import { GOLDEN, HIDDEN } from './data/treasures.js';
import { RESTART, WORLD_MAP, STONES, worldOf, colorLoss } from './data/worldmap.js';
import { ambienceFor, TILE_LIGHTS } from './ambience.js';
import { END_STORY } from './data/story.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import * as QCM from '../content/quiz/qcm.js';
import { FONT, TITLE_FONT, loadFonts, UI_COLORS, creamPanel } from './art/ui.js';
import { makePictures, TREASURES } from './art/pictures.js';
import { DECOR_KINDS } from './art/decor.js';
import { NearSigns, signSprites } from './art/pancartes.js';
import { SONGS, musicFor } from './music.js';
import { SFX, cryOf, scapeFor, stepOf } from './sounds.js';
import { ViewSwitch } from './vue3d/switch.js';
import { Realism } from './vue3d/realiste/choix.js';
import { LoadingScreen } from './chargement.js';
import { TitleScene } from './accueil.js';
import { ArenaScene, arenaConfig } from './arene.js';
import { FreeScene, freeConfig } from './libre.js';
import { LearnScene } from './apprendre/apprendre.js';
import { lessonOf } from '../content/apprendre/liens.js';
import { AtelierScene } from './atelier/atelier.js';
import { DungeonStore } from './atelier/garder.js';
import { DungeonScene, dungeonConfig } from './atelier/jouer.js';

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
let loading = null; // écran de chargement (plus bas)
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
    controls.show(pad && !loading?.on, { hold: top?.holdsButton });
    if (pad) showAction(...lastAction);
    else controls.setAction('action', 'OK', null, { color: ACTION_COLORS.strike });
  });
}
relayout();
addEventListener('resize', relayout);
// Autour de l'image (téléphone couché, ordinateur) : la couleur de l'écran affiché, s'il en a une (le Quiz est bleu).
game.events.on('scene', () => {
  const shown = game.scenes.stack.findLast((s) => s.margin || !s.transparent);
  root.style.background = shown?.margin ?? '';
});

/** Le grand bouton montre l'action qui va se passer ; `changed` : elle vient de changer, le bouton le signale (sauf retour à l'épée). */
function showAction(id, word, changed = false) {
  lastAction = [id, word];
  const icon = { talk: 'talk', open: 'chest', read: 'scroll', use: 'gear', look: 'bulb', play: 'bulb', ride: 'star', dismount: 'star', enter: 'chest', human: 'star', strike: 'sword' }[id];
  controls?.setAction('action', word, game.pictures.url(`icons/${icon}`), { color: ACTION_COLORS[id], signal: changed && id !== 'strike' });
}

/** Le bouton de l'outil montre l'outil équipé (null : pas de bouton). */
function showTool(id, adv) {
  for (const k of adv?.tools() ?? []) game.pictures.get(`moments/${k}`); // les dessins de la liste des armes, prêts d'avance
  if (!controls) return;
  if (!id) return controls.setIcon('item', null);
  if (game.pictures.has(`moments/${id}`)) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = game.pictures.url(`moments/${id}`);
    return controls.setIcon('item', img);
  }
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
// Enregistrements et mélodies : game/sounds.js. Le téléphone vibre un peu sur les moments forts (réglable).
game.audio.samples.url = (name) => new URL(`./sons/${name}.mp3`, import.meta.url).href;
for (const [k, v] of Object.entries(SFX)) game.audio.define(k, v);
for (const [k, v] of Object.entries(SONGS)) game.audio.music.define(k, v);

// Volumes de la musique et des bruits (bruitages, ambiance), choisis dans les réglages et gardés sur cet appareil.
const settings = new SaveStore('quete-alia');
const VOLUMES = ['Coupé', 'Doux', 'Normal'];
function volumeChoice(slot, icon, label, volumes, apply) {
  const kept = settings.load(slot)?.data?.level; // enregistré à l'envers : 0 = normal, 2 = coupé
  let value = VOLUMES[2 - kept] ? 2 - kept : 2;
  apply(volumes[value]);
  return {
    group: 'Son', icon, label, choices: VOLUMES,
    value: () => value,
    set: (k) => {
      value = k;
      apply(volumes[k]);
      settings.save(slot, { level: 2 - k });
    },
  };
}
const musicItem = volumeChoice('music', 'note', 'Musique', [0, 0.3, 0.6], (v) => (game.audio.music.volume = v));
const effectsItem = volumeChoice('effects', 'speaker', 'Bruits', [0, 0.4, 1], (v) => game.audio.setEffects(v));

// Vibration : seulement sur les appareils qui savent le faire (Android), au choix de chacun.
const canBuzz = display.id === 'mobile' && typeof navigator.vibrate === 'function';
let buzzOn = settings.load('buzz')?.data?.on ?? true;
game.audio.onBuzz = (pattern) => { if (canBuzz && buzzOn) navigator.vibrate(pattern); };
function setBuzz(on) {
  buzzOn = on;
  settings.save('buzz', { on });
  if (on) navigator.vibrate(40);
}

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
const realism = new Realism({ search: location.search }); // décor réaliste, à l'essai (Prébois, Mont Givré, Forêt des Murmures, Bourg-Lanterne, Labyrinthe, Désert)
const views = new ViewSwitch({
  search: location.search,
  load: async () => new (await import('./vue3d/view.js')).View3D(game, { mobile: display.id === 'mobile', realism }),
});

// Écran de chargement : cache la préparation du décor réaliste ; les commandes reviennent avec le niveau.
loading = new LoadingScreen({
  progress: (adv) => views.progress(adv, realism),
  giveUp: (adv) => views.giveUp(adv),
  onChange: (on) => controls?.show(!on && !!game.scenes.top?.usesPad),
});
game.pictures.preload('heros/');

const nearSigns = new NearSigns();
const bank = frenchSchoolBank();
const makePractice = (profile, saves) => new Practice({ bank, content: { ...QCM, topics: QCM.TOPICS }, saves, profile }); // progrès du Quiz, aussi pour l'Espace parents
const config = () => ({
  maps: MAPS,
  legend: LEGEND,
  items: ITEMS,
  decor: DECOR_KINDS, // mobilier des cartes (gameplay/decor.js)
  quests: QUESTS,
  questionBank: bank,
  makePractice,
  toChoice: (q) => QCM.toChoice(q, { rng: Math.random, questions: bank.questions }), // au doigt : pas de clavier
  startMap: 'overworld',
  hud, // objet partagé : sa hauteur suit l'orientation de l'écran
  startItems: { hint: 1 },
  bagSize: 10, // places dans le sac (outils et objets de quête sont rangés à part)
  onTool: showTool, // l'outil tenu s'affiche sur son bouton
  onAction: (id, word) => showAction(id, word, true), // le grand bouton dit ce qu'il va faire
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
    // Objets enchantés des jeux de logique (gameplay/logic/rewards.js)
    swift: { item: 'ench_boots' }, // court plus vite
    magnet: { item: 'ench_magnet' }, // attire le butin
    lens: { item: 'ench_lens' }, // prévient près d'un trésor caché
    purse: { item: 'ench_purse' }, // les monstres laissent plus de pièces
  },
  hidden: { list: HIDDEN, coins: 10, placeName: (id) => worldOf(id).name, isOpen: (id, state) => id === 'prebois' || (check('world_open', state) && check(worldOf(id).open, state)) }, // trésors cachés
  golden: { def: GOLDEN, life: 18, first: 240, every: [600, 1080] }, // monstre doré (gameplay/actors/golden.js)
  reportWhen: 'always', // bilan parents disponible à tout moment
  saveNamespace: 'quete-alia',
  worldMap: WORLD_MAP,
  restart: RESTART, // recommencer un seul monde, depuis la carte du royaume
  // Option : le royaume perd ses couleurs tant qu'Alia est prisonnière. Désactivée par défaut.
  // Lumière et atmosphère de chaque lieu (game/ambience.js) ; ?fx=0 pour comparer sans.
  ambience: ambienceFor,
  music: (adv, boss) => musicFor(adv.mapDef, boss),
  scape: (adv) => scapeFor(adv.mapId, adv.cfg.maps[adv.mapId]), // vent, oiseaux, mer…
  steps: stepOf, // bruit de pas selon le sol
  cries: cryOf, // voix d'un monstre battu, d'un boss qui apparaît
  tileLights: TILE_LIGHTS,
  colorLoss: (adv) => (adv.state.flag('opt_dim_colors') ? colorLoss(adv) : 0),
  signs: { onRoofs: signSprites, near: (r, adv, at) => nearSigns.draw(r, adv, at) }, // noms des bâtiments (game/data/pancartes.js)
  worldView: (r, adv, saturation) => views.draw(r, adv, saturation),
  loading,
  muteItem: false, // pas de « Son : coupé » : la musique et les bruits ont chacun leur volume
  menuItems: (adv) => [
    musicItem,
    effectsItem,
    ...(canBuzz ? [{ group: 'Son', icon: 'buzz', label: 'Vibration', choices: ON_OFF, value: () => Number(buzzOn), set: (k) => setBuzz(!!k) }] : []),
    { group: 'Image', icon: 'cube', label: 'Vue', choices: ['2D', '3D'], value: () => Number(views.on), set: () => views.toggle() },
    { group: 'Image', icon: 'tree', label: 'Décor réaliste', choices: ON_OFF, value: () => Number(realism.on), set: () => realism.toggle(), enabled: () => views.on }, // sans effet en 2D
    {
      adventure: true, // sans objet dans l'Arène
      group: 'Image', icon: 'drop', label: 'Royaume terni', choices: ON_OFF,
      value: () => Number(!!adv.state.flag('opt_dim_colors')),
      set: (k) => adv.state.setFlag('opt_dim_colors', !!k),
    },
  ],
});
const makeAdventure = () => new AdventureScene(config());
const makeArena = () => new ArenaScene(arenaConfig(config()));
const makeFree = () => new FreeScene(freeConfig(config()));
// L'atelier des donjons : l'enfant construit, puis fait essayer (game/atelier/).
const makeWorkshop = (player, saves, profiles) =>
  new AtelierScene({
    player, profiles, store: new DungeonStore(saves),
    makeDungeon: (d) => new DungeonScene(dungeonConfig(config(), d)),
    onLeave: () => (views.hide(), game.scenes.replace(title())),
  });
// Mode Quiz : les questions du jeu, par classe et par thème (gameplay/ui/QuizModeScene.js).
const makeQuiz = (profile, saves, onPlayer) => {
  const practice = makePractice(profile, saves);
  // Après une erreur : la fiche, la carte ou la table qui donne la réponse. Mêmes progrès, pour ne rien écraser.
  const lesson = (q) => {
    const start = lessonOf(q);
    return start && (() => game.scenes.push(makeLearn(profile, saves, { start, practice })));
  };
  return new QuizModeScene({ profile, onPlayer, practice, lesson });
};
// Mode Apprendre (game/apprendre/). `more` : { start, onPlayer, practice }.
const makeLearn = (profile, saves, more) => new LearnScene({ profile, saves, practice: makePractice(profile, saves), ...more });

// ------------------------------------------------------------------ écran d'accueil (game/accueil.js)
// La vue 3D se prépare pendant l'accueil et l'histoire en images.
const title = () => new TitleScene({ makeAdventure, makeArena, makeFree, makeQuiz, makeLearn, makeWorkshop, onEnter: () => (showTool(null), views.prepare()) });

game.scenes.push(title());
game.start();
window.quest = game;

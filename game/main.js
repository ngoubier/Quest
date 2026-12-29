// LA QUÊTE D'ALIA — le jeu. Ce fichier branche les données (data/) et l'ambiance (themes.js)
// sur la scène d'aventure réutilisable (gameplay/AdventureScene.js).
import { Game, Scene, MenuScene, TouchControls, detectDisplay, clamp, drawPanel, SaveStore } from '../engine/index.js';
import { AdventureScene, openParentSpace, setButtons, PromptScene, MessageScene, StoryScene, keepData, needsBackup, openRestore } from '../gameplay/index.js';
import { THEME, ROLES } from './themes.js';
import { MAPS, LEGEND, ITEMS, QUESTS } from './data/index.js';
import { WORLD_MAP, colorLoss } from './data/worldmap.js';
import { ambienceFor, TILE_LIGHTS } from './ambience.js';
import { INTRO_STORY, END_STORY } from './data/story.js';
import { frenchSchoolBank } from '../content/quiz/index.js';
import { FONT, TITLE_FONT, loadFonts, UI_COLORS, creamPanel } from './art/ui.js';
import { makePictures } from './art/pictures.js';
import { SONGS, musicFor } from './music.js';
import { drawTitleArt } from './art/title.js';
import { ViewSwitch } from './vue3d/switch.js';
import { versionText } from './version.js';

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
  #screen canvas{outline:none}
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
  secret: { type: 'square', notes: [[784, 0.08], [740, 0.08], [622, 0.08], [440, 0.08], [415, 0.08], [659, 0.08], [831, 0.08], [1047, 0.2]], vol: 0.12 },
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
  gameover: { type: 'triangle', notes: [[392, 0.2], [330, 0.2], [262, 0.4]], vol: 0.25 },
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

// Vue 3D : game/vue3d/, chargée seulement si on la choisit dans le menu pause.
const views = new ViewSwitch({
  search: location.search,
  load: async () => new (await import('./vue3d/view.js')).View3D(game, { mobile: display.id === 'mobile' }),
});

const makeAdventure = () =>
  new AdventureScene({
    maps: MAPS,
    legend: LEGEND,
    items: ITEMS,
    quests: QUESTS,
    questionBank: frenchSchoolBank(),
    startMap: 'overworld',
    hud, // objet partagé : sa hauteur suit l'orientation de l'écran
    startItems: { hint: 1 },
    bagSize: 10, // places dans le sac (outils et objets de quête sont rangés à part)
    onTool: showTool, // l'outil tenu s'affiche sur son bouton
    onAction: showAction, // le grand bouton dit ce qu'il va faire
    onQuit: () => (views.hide(), game.scenes.replace(new TitleScene())),
    quizCooldown: 600, // attente après un échec : 10 min (réglable dans l'Espace parents)
    daily: { count: 3, perCorrect: 2, hints: 1 }, // défi du jour
    endWhen: 'alia_free', // la fin du jeu : Alia délivrée (niveau 8)
    end: { message: 'Bravo, tu as délivré Alia !', story: END_STORY },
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
      { label: () => views.label, onSelect: () => views.toggle(adv) },
      {
        label: () => `Royaume terni : ${adv.state.flag('opt_dim_colors') ? 'oui' : 'non'}`,
        onSelect: () => adv.state.setFlag('opt_dim_colors', !adv.state.flag('opt_dim_colors')),
      },
    ],
  });

// ------------------------------------------------------------------ écran titre (profils)
const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };

class TitleScene extends Scene {
  enter() {
    showTool(null);
    this.adv = makeAdventure();
    this.profiles = this.adv.profiles;
    game.audio.music.play('titre');
    this.backupDue = needsBackup(this.adv.saves, this.profiles);
    this.choice = 0;
    this.hits = []; // lignes à toucher, mises à jour par draw
  }

  /** Options recalculées à chaque image (un profil peut avoir été ajouté ou supprimé). */
  get options() {
    const list = this.profiles.list().map((p) => ({ label: `${p.name} (${p.age} ans)`, profile: p }));
    list.push({ label: '+ Nouveau joueur', action: 'new' });
    if (!this.profiles.list().length) list.push({ label: 'Retrouver une copie', action: 'restore' });
    else list.push({ label: 'Espace parents', action: 'parents' });
    if (this.backupDue) list.push({ label: 'Parents : copie à faire', action: 'backup', note: true });
    return list;
  }

  start(p, load) {
    keepData(); // demande à l'appareil de ne pas effacer les parties
    if (load) return game.scenes.fade(() => game.scenes.replace(this.adv, { load: true, slot: this.profiles.slot(p.id) }));
    this.profiles.clear(p.id); // nouvelle partie : l'ancienne est effacée
    // Nouvelle partie : l'histoire en images, puis le village.
    const begin = () => game.scenes.fade(() => game.scenes.replace(this.adv, { profile: { id: p.id, name: p.name, age: p.age } }));
    game.scenes.fade(() => game.scenes.replace(new StoryScene({ pages: INTRO_STORY, onDone: begin })));
  }

  newPlayer() {
    game.scenes.push(
      new PromptScene({
        title: 'Comment t’appelles-tu ?',
        message: touch ? 'Écris ton prénom, puis touche « Valider ».' : 'Écris ton prénom puis Entrée.',
        placeholder: 'Prénom',
        maxLength: 16,
        onOk: (name) =>
          game.scenes.push(
            new MenuScene({
              title: `Quel âge as-tu, ${name} ?`,
              width: 170,
              items: Object.entries(CLASSES).map(([age, cls]) => ({
                label: `${age} ans (${cls})`,
                onSelect: () => this.start(this.profiles.add({ name, age: Number(age) }), false),
              })),
            }),
          ),
      }),
    );
  }

  update() {
    const i = this.input;
    if (this.backupDue && (this._look = (this._look ?? 0) + 1) % 60 === 0) this.backupDue = needsBackup(this.adv.saves, this.profiles);
    const opts = this.options;
    const n = opts.length;
    this.choice = Math.min(this.choice, n - 1);
    if (i.pressed('up')) (this.choice = (this.choice - 1 + n) % n), game.audio.play('menu_move');
    if (i.pressed('down')) (this.choice = (this.choice + 1) % n), game.audio.play('menu_move');
    const hit = this.hits.find((b) => i.tappedIn(b));
    if (hit) (i.consumeTaps(), (this.choice = hit.index));
    if (!(hit || i.pressed('action') || i.pressed('start'))) return;
    i.consume('action');
    game.audio.play('menu_ok');
    const opt = opts[this.choice];
    if (opt.action === 'new') {
      if (this.profiles.isFull) return game.scenes.push(new MessageScene(`${this.profiles.max} joueurs au maximum. Un parent peut supprimer un profil dans l’Espace parents.`));
      return this.newPlayer();
    }
    if (opt.action === 'restore') return openRestore(game, { saves: this.adv.saves, profiles: this.profiles });
    if (opt.action === 'parents' || opt.action === 'backup') {
      return openParentSpace({ game, saves: this.adv.saves, profiles: this.profiles, questDefs: QUESTS, reportWhen: 'always', backup: opt.action === 'backup' });
    }
    const p = opt.profile;
    if (!this.profiles.hasGame(p.id)) return this.start(p, false);
    game.scenes.push(
      new MenuScene({
        title: p.name,
        width: 190,
        items: [
          { label: 'Continuer la partie', onSelect: () => this.start(p, true) },
          {
            label: 'Recommencer du début',
            onSelect: () =>
              game.scenes.push(
                new MenuScene({
                  title: 'Effacer la partie et recommencer ?',
                  width: 220,
                  items: [
                    { label: 'Non', onSelect: (m) => m.close() },
                    { label: 'Oui, recommencer', onSelect: () => this.start(p, false) },
                  ],
                }),
              ),
          },
          { label: 'Retour', onSelect: (m) => m.close() },
        ],
      }),
    );
  }

  draw(r) {
    const s = game.style;
    // Fenêtre « Qui joue ? » en bas, l'illustration au-dessus (game/art/title.js).
    const opts = this.options;
    const rowH = 12;
    const visible = clamp(Math.floor((r.height - 112) / rowH), 3, 5);
    const helpLines = touch
      ? ['Rond de gauche : bouger · grand bouton : agir', 'Touche ton prénom pour jouer']
      : ['Flèches/ZQSD : bouger · Espace : parler, frapper', 'E : objet · Entrée : menu · L : quêtes · I : sac'];
    const w = Math.min(212, r.width - 12);
    const h = 18 + Math.min(visible, opts.length) * rowH + 6 + helpLines.length * 8 + 6;
    const x = Math.round((r.width - w) / 2);
    const y = r.height - h - 4;
    drawTitleArt(r, game.time, { titleFont: s.titleFont, font: s.font, groundY: y });
    drawPanel(r, x, y, w, h, s);
    r.text('Qui joue ?', r.width / 2, y + 6, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });
    // Liste qui défile si elle est longue (jusqu'à 8 joueurs + 2 options).
    const first = Math.max(0, Math.min(this.choice - 2, opts.length - visible));
    const ly = y + 19;
    if (first > 0) r.text('▲', x + w - 12, ly, { color: s.dim, size: 6, font: s.font, align: 'center' });
    if (first + visible < opts.length) r.text('▼', x + w - 12, ly + (visible - 1) * rowH + 2, { color: s.dim, size: 6, font: s.font, align: 'center' });
    this.hits = opts.slice(first, first + visible).map((o, k) => ({ index: first + k, x, y: ly + k * rowH - 2, w, h: rowH }));
    opts.slice(first, first + visible).forEach((o, k) => {
      const i = first + k;
      const sel = i === this.choice;
      const ty = ly + k * rowH;
      if (sel) {
        r.withAlpha(0.18 + 0.08 * Math.sin(game.time * 5), () => r.rect(x + 8, ty - 2, w - 16, rowH, s.accent));
        r.text('▶', x + 12 + Math.round(Math.sin(game.time * 6)), ty, { color: s.accent, size: 8, font: s.font });
      }
      r.fitText(o.label, r.width / 2, ty, w - 44, { color: sel ? s.accent : o.note ? '#ffb05a' : o.action ? s.dim : s.text, size: 8, font: s.font, bold: sel, align: 'center' });
    });
    const hy = ly + Math.min(visible, opts.length) * rowH + 4;
    r.rect(x + 10, hy - 2, w - 20, 1, 'rgba(255,220,150,.18)');
    helpLines.forEach((l, i) => r.fitText(l, r.width / 2, hy + 1 + i * 8, w - 16, { color: s.dim, size: 6, font: s.font, align: 'center' }));
    r.text(versionText(), 3, 2, { color: 'rgba(255,255,255,.9)', size: 6, font: s.font });
    r.text(`Affichage : ${display.name}`, r.width - 3, 2, { color: 'rgba(255,255,255,.7)', size: 5, font: s.font, align: 'right' });
  }
}

game.scenes.push(new TitleScene());
game.start();
window.quest = game;

import { Scene, World, Camera, Tilemap, MenuScene, DialogScene, SaveStore, Speech, wrapText, Ambience, drawPanel, roundRect } from '../engine/index.js';
import { GameState } from './state/GameState.js';
import { QuestSystem } from './quests/QuestSystem.js';
import { formatText } from './script/text.js';
import { Hero } from './actors/Hero.js';
import { Companion } from './actors/Companion.js';
import { Pickup } from './objects/objects.js';
import { standardFactory } from './objects/ObjectFactory.js';
import { drawHud, drawBossBar, drawAirBar } from './ui/Hud.js';
import { applyDecor, decorSprites, nearestFree } from './decor.js';
import { isTreasure, treasureMoment, bossMoment, questMoment } from './ui/moments.js';
import { QuestLogScene, DIFFICULTY } from './ui/QuestLogScene.js';
import { GameOverScene } from './ui/GameOverScene.js';
import { ShopScene } from './ui/ShopScene.js';
import { InventoryScene } from './ui/InventoryScene.js';
import { ToolScene } from './ui/ToolScene.js';
import { QuizScene } from './quiz/QuizScene.js';
import { chooseSubject } from './quiz/adaptive.js';
import { earnCards, fillAlbum } from './quiz/album.js';
import { AlbumScene } from './ui/AlbumScene.js';
import { isBig } from './quiz/pictures.js';
import { dayKey, pickDaily } from './quiz/daily.js';
import { check } from './script/conditions.js';
import { runActions } from './script/actions.js';
import { EndScene } from './ui/EndScene.js';
import { openParentSpace } from './ui/parents.js';
import { RecapScene } from './ui/RecapScene.js';
import { ProfileStore, parentSettings, autoSlot, latestSlot, rememberDifficulty } from './profiles.js';
import { TreasureScene } from './ui/TreasureScene.js';
import { placeHidden } from './objects/Hideout.js';
import { Golden } from './actors/golden.js';
import { WorldMapScene } from './ui/WorldMapScene.js';
import { fallenMonsters, reviveMonsters } from './respawn.js';
import { meansOf, restartWorld, worldStarted } from './restart.js';
import { RestartScene } from './ui/RestartScene.js';
import { PlanScene, planMarks } from './ui/PlanScene.js';
import { LogicMenuScene } from './ui/LogicScene.js';
import { createMinigame } from './minigames/index.js';
import { StoryScene } from './ui/StoryScene.js';
import { Boss } from './actors/Boss.js';
import { dismount } from './actors/riding.js';
import { turnBack } from './actors/shape.js';
import { PauseScene } from './ui/PauseScene.js';
import { SettingsScene, ON_OFF } from './ui/SettingsScene.js';
import { btn, onTouch } from './script/buttons.js';

export const SPIN_TIP = () => `Garde ${btn('action')} appuyé, puis relâche : coup tournoyant !`;

/** Ce que dit le bouton Action (Hero.nextAction). */
export const ACTION_WORDS = { talk: 'Parler', open: 'Ouvrir', read: 'Lire', use: 'Utiliser', look: 'Regarder', ride: 'Monter', dismount: 'Descendre', enter: 'Entrer', human: 'Redevenir', play: 'Jouer', strike: 'Frapper' };
/** Sa couleur : vert pour l'épée, rose pour les gens, orange pour ce qu'on ouvre ou utilise, bleu canard pour ce qu'on regarde. */
export const ACTION_COLORS = { talk: '#d2397f', open: '#c96a00', use: '#c96a00', read: '#0c8796', look: '#0c8796', ride: '#8a4ad8', dismount: '#8a4ad8', enter: '#c96a00', human: '#8a4ad8', play: '#3f6fd8', strike: '#36b35a' };

const AUTOSAVE_EVERY = 20; // secondes de jeu entre deux sauvegardes automatiques
const RECAP_AFTER = 3 * 3600 * 1000; // absence (ms) après laquelle on rappelle où on en était
const longAgo = (time) => time > 0 && Date.now() - time >= RECAP_AFTER;

// LA SCÈNE D'AVENTURE — le "squelette" réutilisable d'un jeu type Zelda.
// Un jeu lui fournit uniquement des DONNÉES :
//
// new AdventureScene({
//   maps:   { [id]: { name, rows: [...], camera: 'follow' | 'rooms', level: 'donjon1',
//                     objects: { 'A': { type: 'npc', tile: 'floor', ...props } },
//                     roomClear: [{ room: [x, y], flag: 'salle_videe' }] } },
//   legend: { '.': 'floor', '#': 'wall', 'P': { tile: 'path', marker: 'start' } },  // commun aux cartes
//   items:  { coin: { icon: 'coin', word: 'coin', max: 999, bag: false },   // bag:false = hors du sac (compteur)
//             apple: { icon: 'apple', name: 'Pomme', use: (adv) => ... },     // utilisable depuis le sac
//             planks: { ..., quest: true },                                    // objet de quête : ne se jette pas
//             heart: { icon: 'heart', instant: (adv) => adv.state.heal(2) },
//             fire_staff: { ..., tool: (adv, hero) => hero.shoot('fire') } },  // bouton Objet (appui court ; long : choisir)
//                           role: 'Brûle, et fait fondre la glace', family: 'fight' | 'explore' | 'magic'   // sa ligne dans la liste des armes (ui/ToolScene.js)
//   onAction: (id, word) => {},                // ce que ferait le bouton Action a changé ('talk', 'Parler')
//   onQuit: (adv) => {},                       // « Quitter vers l'accueil » dans les réglages
//   hud: { over: true, bottom: 70 }            // bandeau et boutons posés sur le monde ; bottom : hauteur cachée en bas
//   onTool: (id, adv) => {},                   // l'objet équipé a changé (null : aucun)
//   bagSize: 10,                               // places dans le sac au départ
//   quests: [ ... ],
//   startMap: 'overworld',
//   hud:    { height: 16, counters: ['coin', 'key'] },
//   toChoice: (q) => question,                 // sur téléphone : une question à écrire devient un QCM (null : elle reste à écrire)
//   questionBank: frenchSchoolBank(),          // énigmes scolaires (voir content/quiz)
//   daily: { count: 3, perCorrect: 2, hints: 1 }, // défi du jour : questions, pièces par bonne réponse, indices offerts
//   endWhen: { quest: 'main', status: 'done' }, // fin du jeu (débloque le bilan parents)
//   reportWhen: 'end' | 'always',
//   saveNamespace: 'mon-jeu',
//   allowThemeSwitch: true,
//   colorLoss: (adv) => 0.5,                   // 0..1 : le monde perd ses couleurs (0 = normal)
//   signs: { onRoofs(mapId, style, ts), near(r, adv, at) },   // pancartes 2D des toits, étiquettes de près (game/art/pancartes.js)
//   worldView: (r, adv, saturation) => bool,   // autre dessin du monde (vue 3D) ; false = dessin 2D habituel
//   loading: { busy(adv), draw(r, adv) },     // écran de chargement : tant que busy, l'aventure attend (monstres compris)
//   menuItems: (adv) => [...],                 // lignes ajoutées aux réglages (format : ui/SettingsScene.js)
//   worldMap: { when: 'flag', lockedText, nodes: [...], place, paint, tokens },  // voir ui/WorldMapScene.js
//   powers: { regen: condition, ... },         // pouvoirs du héros, actifs quand leur condition est vraie :
//            regen (1 cœur par minute), light (éclaire les salles sombres), reveal (passages secrets),
//            slow (monstres rapides ralentis), fireSword (coups d'épée doubles), bubble (bloque un coup),
//            armor (dégâts de 2 et plus divisés par 2), swift (court plus vite), magnet (attire le butin),
//            lens (prévient près d'un trésor caché), purse (monstres plus généreux), freeze (marcher contre la lave la fige)
//   end: { message, story: [pages] },          // fin : histoire en images (facultative), puis félicitations
//   scape: (adv) => ambiance,  steps: (tuile, carte) => bruitage,  cries: { image: bruitage },  // sons du lieu, pas, voix
//   muteItem: false,              // réglages sans la ligne « Son » (le jeu a ses propres volumes dans menuItems)
//   music: (adv, boss) => ['nom', { transpose, tempo }],  // musique du moment (boss : celui de la salle, ou null)
//   ambience: (mapId, mapDef) => ({ tint, sky, ambient, particles, ... }),  // lumière et atmosphère d'un lieu
//   tileLights: { torch: { r: 48, color: '#ffb060', flicker: 0.06 } },     // tuiles qui éclairent
//                                              // (voir engine/graphics/Ambience.js ; ?fx=0 pour comparer)
// })
//
// Cartes : `darkRooms: [[x, y]]` (salles sombres, on n'y voit qu'autour du héros ; carte sans salles : `darkArea`) ;
// tuile avec `secret: 'tuile'` (faux mur, ouvert avec le pouvoir reveal) ;
// tuile avec `freezable: 'tuile'` (lave ou eau que le pouvoir freeze fige pour toujours).
//
// Une carte avec un objet { type: 'warp', worldMap: true, back: [tx, ty] } ouvre la carte du monde
// (back : où replacer le héros s'il la referme sans voyager).
//
// Types d'objets reconnus par défaut : warp, pickup, chest, npc, sign, block, plate,
// gate, locked, lever, tileswitch, sprout, lamptree, starplot, apparition (objects/magic.js), pet, brazier, icewall, target, boss, enemy (voir objects/ObjectFactory.js).
// Tuile avec la propriété `fillable: 'autre_tuile'` : un bloc `sink` poussé dessus la comble (rondin dans l'eau).

/** Cette quête se passe-t-elle dans ce lieu ? `quests` : liste du lieu ; sinon le lieu est toute une région. */
const placeOf = (node, quest, region) => (node.quests ? node.quests.includes(quest) : node.id === region);

export class AdventureScene extends Scene {
  constructor(config) {
    super();
    this.usesPad = true;
    this.cfg = { tileSize: 16, hud: { height: 16, counters: ['coin', 'key'] }, factory: standardFactory(), ...config };
    this.saves = new SaveStore(this.cfg.saveNamespace ?? 'quest');
    this.profiles = new ProfileStore(this.saves);
    this.slot = 1;
    this.toasts = [];
  }

  // ------------------------------------------------------------------ cycle de vie
  /**
   * @param {{ load?: boolean, profile?: {id?, name?, age}, slot?: string }} data
   *   slot : emplacement de sauvegarde (un par profil d'enfant)
   */
  enter({ load = false, profile = null, slot = null } = {}) {
    if (slot) this.slot = slot;
    else if (profile?.id) this.slot = this.profiles.slot(profile.id);
    const g = this.game;
    this.state = new GameState({ maxHp: this.cfg.startHp ?? 6 });
    if (profile) this.state.profile = { ...profile };
    this.quests = new QuestSystem(this.actionContext(), this.cfg.quests ?? []);
    this.offTheme = g.events.on('theme:change', (t) => this.world?.tilemap.setTileset(t.tileset));
    this.offDebug = g.debug.addInfo(() => this._debugLines());
    // Changement de taille d'écran (téléphone tourné) : la caméra s'adapte.
    this.offResize = g.events.on('logical-resize', () => {
      if (!this.world) return;
      const vp = this.viewport;
      this.world.viewport = vp;
      this.world.camera.width = vp.w;
      this.world.camera.height = vp.h;
      this.world.camera.insets = this.insets;
      this.world.camera.snap();
    });
    // Ambiance (lumière, ombres douces, particules) selon le profil d'affichage : complète sur PC, légère sur mobile.
    this.fx = g.themes.profile?.fx ?? false;
    this.ambience = new Ambience({ tileLights: this.cfg.tileLights, level: this.fx });
    // Onglet fermé, téléphone mis en veille : on garde la partie (pas pendant un dialogue ou une
    // énigme : la suite de l'action serait perdue ; la dernière sauvegarde automatique sert alors).
    // Jeu resté ouvert et retrouvé des heures plus tard : même rappel qu'en rechargeant la partie.
    let hiddenAt = null;
    const onHide = () => {
      if (document.visibilityState !== 'hidden') {
        if (longAgo(hiddenAt)) this._recapCheck = this._dailyCheck = true;
        hiddenAt = null;
        return;
      }
      hiddenAt = Date.now();
      if (this.manager?.top === this) this.autosave();
    };
    document.addEventListener('visibilitychange', onHide);
    this.offHide = () => document.removeEventListener('visibilitychange', onHide);
    const latest = load ? latestSlot(this.saves, this.slot) : null; // menu pause ou automatique
    this._recapCheck = false;
    if (latest) {
      const { data, savedAt } = this.saves.load(latest);
      this._recapCheck = longAgo(Date.parse(savedAt));
      this._applySave(data);
    } else {
      this.state.bagSize = this.cfg.bagSize ?? 10;
      for (const [item, n] of Object.entries(this.cfg.startItems ?? {})) this.state.give(item, n);
      this.state.daily.offered = dayKey(); // premier jour : on découvre le jeu, le défi attend dans le menu
      this.loadMap(this.cfg.startMap);
    }
    this._dailyCheck = true;
  }

  /** Un dialogue, le sac... vient de se fermer : un appui commencé avant ne compte plus. */
  resume() {
    if (this.hero) this.hero.toolHold = this.hero.windup = null;
  }

  exit() {
    this.offTheme();
    this.offDebug();
    this.offResize();
    this.offHide();
    this.quests.dispose();
  }

  /** Zones tactiles des boutons du bandeau (Quêtes, Sac, Menu). */
  get hudButtons() {
    const none = { x: 0, y: 0, w: 0, h: 0 };
    return this._hudButtons ?? { quests: none, bag: none, menu: none };
  }

  /** Bords du monde couverts par le bandeau et les boutons (hud.over). */
  get insets() {
    const { over, height, bottom = 0 } = this.cfg.hud;
    return over ? { top: height, bottom } : { top: 0, bottom: 0 };
  }

  get viewport() {
    const h = this.cfg.hud.over ? 0 : this.cfg.hud.height;
    return { x: 0, y: h, w: this.game.width, h: this.game.height - h };
  }

  // ------------------------------------------------------------------ cartes
  /** Construit les tuiles d'une carte, dans l'état où le joueur l'a laissée. Renvoie { tilemap, markers }. */
  buildTilemap(mapId) {
    const def = this.cfg.maps[mapId];
    if (!def) throw new Error(`Carte "${mapId}" inconnue`);
    const legend = { ...this.cfg.legend, ...def.legend };
    for (const [ch, o] of Object.entries(def.objects ?? {})) legend[ch] = { tile: o.tile ?? 'floor', marker: o.type, props: o };

    const { tilemap, markers } = Tilemap.fromAscii({ rows: def.rows, legend, tileset: this.game.themes.current.tileset });
    // Le décor se pose sur la carte d'origine : il ne bouge pas quand on ouvre un mur ou qu'on comble une case.
    const decor = applyDecor(def, this.cfg.decor, tilemap, [...markers, ...(def.lightDoor ? [def.lightDoor.tile] : []).concat((this.cfg.hidden?.list ?? []).filter((t) => t.map === mapId).map((t) => t.at)).map(([tx, ty]) => ({ tx, ty }))]);

    // Cases changées pour toujours : eau comblée (« fill:carte:x,y », rondin coulé) et mur fissuré
    // ouvert par une bombe (« blast:carte:x,y »).
    for (const [kind, prop] of [['fill', 'fillable'], ['blast', 'bombable'], ['frost', 'freezable']]) {
      const prefix = `${kind}:${mapId}:`;
      for (const f of Object.keys(this.state.flags)) {
        if (!f.startsWith(prefix)) continue;
        const [fx, fy] = f.slice(prefix.length).split(',').map(Number);
        const to = tilemap.propAt(fx, fy, prop);
        if (to) tilemap.set('ground', fx, fy, to);
      }
    }

    // Pouvoir « reveal » : les faux murs (propriété `secret`) s'ouvrent.
    if (this.power('reveal')) {
      for (let ty = 0; ty < tilemap.height; ty++) for (let tx = 0; tx < tilemap.width; tx++) {
        const to = tilemap.propAt(tx, ty, 'secret');
        if (to) tilemap.set('ground', tx, ty, to);
      }
    }

    return { tilemap, markers, decor };
  }

  loadMap(mapId, { tx, ty, x, y, facing = 'down' } = {}) {
    const { tilemap, markers, decor } = this.buildTilemap(mapId);
    const def = this.cfg.maps[mapId];
    const vp = this.viewport;
    // Une salle = 16 x 11 tuiles, même si l'écran est plus étroit (téléphone en portrait).
    const ts0 = this.cfg.tileSize;
    const camera = new Camera({
      width: vp.w,
      height: vp.h,
      mode: def.camera ?? 'rooms',
      roomWidth: (this.cfg.roomTiles?.[0] ?? 16) * ts0,
      roomHeight: (this.cfg.roomTiles?.[1] ?? 11) * ts0,
      bounds: { w: tilemap.pixelWidth, h: tilemap.pixelHeight },
    });
    camera.insets = this.insets;
    const world = new World({ game: this.game, tilemap, camera, viewport: vp });
    world.adv = this;
    world.decor = decor;
    world.scenery = [...decorSprites(decor, this.game.pictures, ts0), ...(this.cfg.signs?.onRoofs(mapId, this.game.style, ts0) ?? [])];
    this.world = world;
    world.softShadows = world.blend = world.life = !!this.fx;
    this.ambience.set(this.cfg.ambience?.(mapId, def, this) ?? null);
    this.mapId = mapId;
    this.mapDef = def;
    this.warps = [];

    const ts = this.cfg.tileSize;
    let start = null;
    for (const m of markers) {
      if (m.name === 'start') start = m;
      else if (m.name === 'warp') this.warps.push({ rect: { x: m.x, y: m.y, w: ts, h: m.props.edge ?? ts }, uid: `${mapId}:${m.tx},${m.ty}`, ...m.props });
      else world.add(this.cfg.factory.create({ type: m.name, x: m.x, y: m.y, tx: m.tx, ty: m.ty, uid: `${mapId}:${m.tx},${m.ty}`, props: m.props }, this));
    }

    placeHidden(this, world, mapId, ts);
    if (def.lightDoor) {
      const { tile: [dx, dy], ...props } = def.lightDoor;
      world.add(this.cfg.factory.create({ type: 'lightdoor', x: dx * ts, y: dy * ts, tx: dx, ty: dy, uid: `${mapId}:lightdoor`, props }, this));
    }

    let px;
    let py;
    if (x !== undefined) [px, py] = [x, y];
    else if (tx !== undefined) [px, py] = [tx * ts + 3, ty * ts + 6];
    else if (start) [px, py] = [start.x + 3, start.y + 6];
    else throw new Error(`Carte "${mapId}" : aucun point de départ`);
    this.hero = world.add(new (this.cfg.heroClass ?? Hero)(px, py, facing));
    if (this.state.flag('pet_joined')) this.spawnCompanion();
    camera.follow(this.hero);
    camera.onRoomChange = (room) => this.game.events.emit('room:enter', { mapId, room });
    this.entry = { mapId, x: px, y: py, facing };
    this.checkpoint = { x: px, y: py, facing }; // où reprendre après une sauvegarde automatique
    // Niveau = groupe de cartes (par défaut : la carte seule). On mémorise son point de départ.
    const level = def.level ?? mapId;
    if (level !== this.level) {
      this.level = level;
      this.levelEntry = { ...this.entry };
      this.levelKills = new Set(); // monstres vaincus depuis l'entrée : « recommencer » les fait revenir
    }
    this.golden = new Golden(this);
    this.warping = false;
    if (def.worldExit) this._dailyCheck = true; // un nouveau jour a pu commencer
    this.toasts = [];
    this.bossBar = null;
    // Sous l'eau (underwater: { air: secondes }) : la bouteille d'oxygène se vide. On la remplit en plongeant.
    if (def.underwater) {
      if (this.air == null) this.air = def.underwater.air ?? 180;
      this.airMax = def.underwater.air ?? 180;
    } else this.air = null;
    this.toast(def.name);
    this.game.events.emit('map:enter', { mapId });
    this.autosave();
  }

  warp(w) {
    if (w.worldMap) return this.openWorldMap({ from: w });
    // Sortie qui demande quelque chose (requires: condition, ex. la combinaison de plongée) : sinon on recule.
    if (w.requires && !check(w.requires, this.means)) {
      if (this._prevHero) Object.assign(this.hero, this._prevHero);
      const d = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[this.hero.facing];
      this.hero.move(d[0] * 3, d[1] * 3);
      this.game.audio.play('menu_no');
      return this.toast(w.lockedText ?? 'Tu ne peux pas passer par ici pour l’instant.');
    }
    // Porte fermée à clé (key: 'key_red') : la clé l'ouvre pour toujours, sinon on recule.
    if (w.key && !this.state.flag(`unlocked:${w.uid}`)) {
      if (!this.state.take(w.key, 1)) {
        if (this._prevHero) Object.assign(this.hero, this._prevHero);
        const d = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[this.hero.facing];
        this.hero.move(d[0] * 3, d[1] * 3);
        this.game.audio.play('menu_no');
        return this.toast(w.lockedText ?? `Fermé à clé. Il faut : ${this.itemName(w.key)}.`);
      }
      this.state.setFlag(`unlocked:${w.uid}`);
      this.game.audio.play('unlock');
      this.toast(`Tu ouvres la porte avec : ${this.itemName(w.key)}.`);
    }
    this.warping = true;
    dismount(this.hero, true);
    turnBack(this.hero, true);
    this.game.audio.play('door');
    this.game.scenes.fade(() => {
      this.loadMap(w.to, { tx: w.at[0], ty: w.at[1], facing: w.facing ?? 'down' });
      if (w.message) this.toast(w.message); // ex. « Tu tournes en rond... »
    });
  }

  // ------------------------------------------------------------------ boucle
  update(dt) {
    const input = this.input;
    if (this.cfg.loading?.busy(this)) {
      input.consumeTaps();
      return this._updateMusic();
    }
    if (input.pressed('start')) return this.openMenu();
    if (input.pressed('bag') || input.tappedIn(this.hudButtons.bag)) {
      input.consumeTaps();
      return this.openBag();
    }
    if (input.tappedIn(this.hudButtons.menu ?? { x: 0, y: 0, w: 0, h: 0 })) {
      input.consumeTaps();
      return this.openMenu();
    }
    if (input.pressed('quests') || input.tappedIn(this.hudButtons.quests)) {
      input.consumeTaps();
      return this.openQuests();
    }
    if (this.cfg.allowThemeSwitch && input.pressed('select')) {
      const t = this.game.themes.next();
      this.game.audio.play('switch');
      this.toast(`Ambiance : ${t.def.name}`);
      return;
    }

    // pendant que le héros montre son trésor, rien ne lui passe devant
    if ((!this.hero?.show && (this._playMoment(dt) || this._playStory())) || this._offerDaily() || this._offerRecap()) return;
    this.state.playTime += dt;
    if ((this._autosaveIn -= dt) <= 0) this.autosave();
    this._updateRegen(dt);
    this._updateLens();
    if (this._updateAir(dt)) return;
    // arrêt sur image d'un coup fort : le monde attend une fraction de seconde
    if (this.freeze > 0) return void (this.freeze -= dt);
    this._prevHero = this.hero ? { x: this.hero.x, y: this.hero.y } : null;
    this.world.update(dt);
    this.golden?.update(dt);
    this._checkRoomClear();
    this._checkBossIntro();
    this._updateMusic();
    if (this.cfg.endWhen && !this.state.flag('game_finished') && check(this.cfg.endWhen, this.state)) {
      this.state.setFlag('game_finished');
      this.game.audio.play('quest_done');
      const end = () => this.game.scenes.push(new EndScene(this, this.cfg.end));
      // Histoire de fin en images, puis les félicitations.
      if (this.cfg.end?.story) return this.game.scenes.push(new StoryScene({ pages: this.cfg.end.story.map((p) => ({ ...p, text: this.format(p.text) })), onDone: () => (this.game.scenes.pop(), end()) }));
      return end();
    }
    if (!this.warping && !this.world.camera.isTransitioning) {
      const h = this.hero;
      for (const w of this.warps) {
        const r = w.rect;
        if (h.cx < r.x || h.cx >= r.x + r.w || h.cy < r.y || h.cy >= r.y + r.h) continue;
        // un coup de boss ne fait pas sortir de son repaire : il faut marcher
        if ((h.knock || h.invuln > 0) && this.bossBar && this._prevHero) return void ((h.x = this._prevHero.x), (h.y = this._prevHero.y), (h.knock = null));
        return this.warp(w);
      }
    }
    if (this.toasts.length && (this.toasts[0].t -= dt) <= 0) this.toasts.shift();
  }

  /** Oxygène : renvoie true si le héros vient de manquer d'air (le niveau recommence). */
  _updateAir(dt) {
    if (!this.mapDef.underwater || this.air == null || this.warping) return false;
    const before = this.air;
    this.air = Math.max(0, this.air - dt);
    if (before > 20 && this.air <= 20) (this.toast('Attention : bientôt plus d’air ! Remonte ou trouve des bulles.'), this.game.audio.play('quiz_ko'));
    if (this.air > 0) return false;
    this.warping = true;
    this.game.audio.play('gameover');
    this.say(['Tu n’as plus d’air !', 'Tu remontes vite à la surface... On recommence la plongée.'], {
      onClose: () => {
        this.air = null;
        this.restartLevel();
      },
    });
    return true;
  }

  /** Le héros peut-il se servir de cet objet ? Le mode « Tous les mondes » en prête (game/libre.js) : ils ne comptent pas pour les quêtes. */
  has(item) {
    return meansOf(this.state).count(item) > 0;
  }

  /** Ce que le héros peut utiliser, vu comme un état : pour les pouvoirs et les passages qui demandent un objet. */
  get means() {
    return meansOf(this.state);
  }

  /** Un pouvoir du héros est-il actif ? (cfg.powers[name] : condition) */
  power(name) {
    const c = this.cfg.powers?.[name];
    return c != null && check(c, this.means);
  }

  /** Pouvoir « regen » : 1 cœur rendu chaque minute (cfg.regenEvery : autre durée, en secondes). */
  _updateRegen(dt) {
    if (!this.power('regen')) return;
    this._regen = (this._regen ?? 0) + dt;
    if (this._regen < (this.cfg.regenEvery ?? 60)) return;
    this._regen = 0;
    if (this.state.hp < this.state.maxHp && this.state.hp > 0) (this.state.heal(2), this.game.audio.play('heal'));
  }

  /** Pouvoir « lens » : prévient quand on arrive près d'un trésor pas encore trouvé (une fois par passage). */
  _updateLens() {
    if (!this.power('lens') || !this.hero) return;
    const ts = this.cfg.tileSize;
    const far = (t) => Math.hypot((t.at[0] + 0.5) * ts - this.hero.cx, (t.at[1] + 0.5) * ts - this.hero.cy);
    const near = (this.cfg.hidden?.list ?? []).find((t) => t.map === this.mapId && !this.state.count(t.item) && far(t) < (this._lens === t.item ? 9 : 6) * ts);
    if (near && this._lens !== near.item) (this.toast('Ta loupe brille : un trésor est caché tout près !'), this.game.audio.play('secret'));
    this._lens = near?.item ?? null;
  }

  /** Les jeux de logique : étoiles gardées dans la partie, pièces et objets donnés à la fin de chaque série. */
  openLogic() {
    const st = this.state;
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new LogicMenuScene({
      progress: st.logic,
      age: st.profile?.age ?? 8,
      coins: () => st.count('coin'),
      onWin: ({ coins, object }) => {
        if (coins) this.collect('coin', coins, { force: true });
        if (object) this.collect(object.id, 1, { force: true });
        if (object?.hearts) st.setMaxHp(st.maxHp + 2 * object.hearts, true);
        this.autosave();
      },
    }));
  }

  /** Gèle une case (lave, eau) : elle reste figée. */
  freezeTile(tx, ty, tile) {
    this.world.tilemap.set('ground', tx, ty, tile);
    this.state.setFlag(`frost:${this.mapId}:${tx},${ty}`);
  }

  /** Bulles d'air (objet instantané) : remplissent la bouteille. */
  addAir(seconds) {
    if (this.air == null) return;
    this.air = Math.min(this.airMax, this.air + seconds);
  }

  /**
   * Histoire en images en attente (fin de niveau, présentation d'un boss) : on la montre dès que
   * le jeu a la main (après le dialogue du coffre, par exemple). Renvoie true si elle démarre.
   */
  _playStory() {
    if (!this.pendingStory || this.warping || this.world.camera.isTransitioning) return false;
    const pages = this.pendingStory.map((p) => ({ ...p, text: this.format(p.text) }));
    this.pendingStory = null;
    this.game.scenes.push(new StoryScene({ pages, onDone: () => this.game.scenes.pop() }));
    return true;
  }

  /** Le boss réveillé et vivant de la salle affichée, ou null. */
  get bossHere() {
    const cam = this.world.camera;
    return this.world.query(cam.view, (e) => {
      if (!(e instanceof Boss) || e.dead || e.hidden) return false;
      if (cam.mode !== 'rooms') return true;
      const room = cam.roomOf(e.cx, e.cy);
      return room.x === cam.room.x && room.y === cam.room.y;
    })[0] ?? null;
  }

  /** Musique du lieu ; celle du boss quand il est là. */
  _updateMusic() {
    if (!this.cfg.music || this.world.camera.isTransitioning) return;
    if (this.cfg.scape) this.game.audio.scape?.play(this.cfg.scape(this));
    const boss = this.bossHere;
    this.game.audio.music?.play(...this.cfg.music(this, boss));
    // le boss se fait entendre quand on entre dans sa salle
    if (boss && boss !== this.heardBoss) this.game.audio.play(this.cfg.cries?.[boss.sprite]);
    this.heardBoss = boss;
  }

  /** Boss avec `intro` : la première fois qu'on le voit (dans la même salle), une page le présente. */
  _checkBossIntro() {
    if (this.world.camera.isTransitioning || this.pendingStory) return;
    const boss = this.bossHere;
    if (!boss?.intro || this.state.flag(`intro:${boss.uid}`)) return;
    this.state.setFlag(`intro:${boss.uid}`);
    this.pendingStory = boss.intro;
  }

  // ------------------------------------------------------------------ grands moments (écrans de victoire)
  /** Écran de victoire à montrer dès que le jeu a la main ; `wait` : secondes à laisser voir le monde avant. */
  queueMoment(make, wait = 0) {
    (this.moments ??= []).push({ make, wait });
  }

  _playMoment(dt) {
    const m = this.moments?.[0];
    if (!m || this.warping || this.world.camera.isTransitioning) return false;
    if ((m.wait -= dt) > 0) return false;
    this.moments.shift();
    this.game.scenes.push(m.make());
    return true;
  }

  /** Boss vaincu : son grand écran, une fois qu'on l'a vu disparaître. Renvoie false si le jeu n'en a pas. */
  bossDefeated(boss, text) {
    if (!this.cfg.moments) return false;
    this.queueMoment(() => bossMoment(this, { sprite: boss.sprite, text }), 1.1);
    return true;
  }

  /** Quête terminée : son grand écran, sauf si une histoire en images ou la fin du jeu la raconte déjà. */
  questDone({ title, reward }) {
    if (!this.cfg.moments || this.pendingStory || (this.cfg.endWhen && check(this.cfg.endWhen, this.state))) return false;
    this.queueMoment(() => questMoment(this, { title, reward }), 0.3);
    return true;
  }

  /** Salles "à vider" : quand tous leurs monstres sont vaincus, un drapeau est levé. */
  _checkRoomClear() {
    const cam = this.world.camera;
    if (cam.isTransitioning) return;
    for (const rc of this.mapDef.roomClear ?? []) {
      if (this.state.flag(rc.flag) || cam.room.x !== rc.room[0] || cam.room.y !== rc.room[1]) continue;
      const rr = cam.roomRect({ x: rc.room[0], y: rc.room[1] });
      const alive = this.world.query(rr, (e) => e.has('enemy')).length;
      if (alive === 0) this.state.setFlag(rc.flag);
    }
  }

  // ------------------------------------------------------------------ services pour les objets / scripts
  /** Contexte passé au langage d'actions (script/actions.js). */
  actionContext({ speaker, portrait } = {}) {
    const adv = this;
    // le portrait est celui du personnage à qui on parle (pas d'un autre nom donné par le script)
    const face = (opts = {}) => ({ portrait: opts.speaker === speaker ? portrait : undefined, ...opts });
    return {
      get state() {
        return adv.state;
      },
      get quests() {
        return adv.quests;
      },
      game: this.game,
      speaker,
      say: (text, opts) => this.say(text, face(opts)),
      ask: (q, opts) => this.ask(q, face(opts)),
      toast: (t) => this.toast(t),
      // Les objets donnés par les PNJ / quêtes sont toujours acceptés (jamais perdus).
      collect: (item, n) => this.collect(item, n, { force: true }),
      quizCooldown: this.parentSettings().cooldown ?? this.cfg.quizCooldown ?? 600,
      quiz: (spec, done) => this.quiz(spec, done, speaker, portrait),
      shop: (spec, done) => this.game.scenes.push(new ShopScene(this, spec, done)),
      minigame: (name, done) => this.minigame(name, done, speaker),
      announce: (item, n, next) => this.announce(item, n, next),
      questDone: (q) => this.questDone(q),
      travel: (w) => this.warp({ ...w, uid: null }),
    };
  }

  /** Texte à trous résolu ; une phrase qui commence par un mot du thème prend une majuscule. */
  format(text) {
    const t = formatText(text, { state: this.state, word: (k, p) => this.game.themes.word(k, p), questLevel: (id) => this.questLevel(id) });
    return /^\{(w|ws):/.test(String(text)) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }

  /** Difficulté d'une quête, en toutes lettres : « ★★☆ Moyenne ». */
  questLevel(id) {
    const d = this.quests.defs.get(id)?.difficulty ?? 1;
    return `${'★'.repeat(d)}${'☆'.repeat(3 - d)} ${DIFFICULTY[d].label}`;
  }

  /** Nom affiché d'un personnage (vocabulaire du thème, majuscule). */
  speakerName(speaker) {
    if (!speaker) return speaker;
    const t = this.format(speaker);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  say(text, { speaker, portrait, onClose } = {}) {
    const pages = [].concat(text).map((t) => this.format(t));
    this.game.scenes.push(new DialogScene(pages, { speaker: this.speakerName(speaker), portrait, onClose }));
  }

  ask(question, { speaker, portrait, choices }) {
    this.game.scenes.push(new DialogScene(this.format(question), { speaker: this.speakerName(speaker), portrait, choices: choices.map((c) => ({ ...c, label: this.format(c.label) })) }));
  }

  /** Message bref en haut de l'écran. File courte : les plus anciens sont abandonnés. */
  toast(text) {
    if (!text) return;
    const msg = this.format(text);
    if (this.toasts.some((t) => t.text === msg)) return;
    this.toasts.push({ text: msg, t: 2 });
    while (this.toasts.length > 3) this.toasts.shift();
  }

  itemDef(item) {
    return this.cfg.items?.[item] ?? {};
  }

  itemIcon(item) {
    return this.itemDef(item).icon ?? item;
  }

  /** Nom affiché : vocabulaire du thème si disponible, sinon `name` de l'objet. */
  itemName(item, plural = false) {
    const def = this.itemDef(item);
    const words = this.game.themes.current?.def.words ?? {};
    if (def.word && words[def.word] !== undefined) return this.game.themes.word(def.word, plural);
    return (plural ? def.plural : null) ?? def.name ?? item;
  }

  /** Questions ajoutées par les parents pour ce joueur (Espace parents). */
  customQuestions() {
    const id = this.state.profile?.id;
    return id ? (this.saves.load(`custom-${id}`)?.data ?? []) : [];
  }

  /**
   * Pose des questions scolaires. Une série mélange :
   *  1. les révisions dues (questions ratées il y a quelques jours) ;
   *  2. au plus une question des parents ;
   *  3. des questions de la banque, au niveau ajusté automatiquement (difficulté adaptative).
   */
  quiz(spec, done, speaker, portrait) {
    const bank = this.cfg.questionBank;
    const st = this.state;
    // Le jeu choisit la matière (sauf PNJ spécialisé) : variété + insistance sur les points faibles.
    // Les dictées marchent sur tous les appareils (voix, ou « dictée flash » si l'appareil ne parle pas).
    const subjects = bank ? bank.subjects(st.profile?.age ?? 8) : [];
    const subject = spec.subject ?? (bank ? chooseSubject({ subjects, stats: st.quiz.stats, last: this._lastSubject }) : null);
    this._lastSubject = subject;
    // Une dictée = un seul mot.
    const count = subject === 'dictee' ? 1 : spec.count ?? 3;
    const okType = (q) => this._canAsk(q);
    const questions = [];
    const ids = new Set();
    const add = (q) => {
      if (questions.length < count && okType(q) && !ids.has(q.id)) (questions.push(q), ids.add(q.id));
    };
    st.dueReviews(subject).slice(0, count === 1 ? 1 : count - 1).forEach(add);
    const seenOrder = new Map(st.quiz.seen.map((id, i) => [id, i]));
    const custom = this.customQuestions()
      .filter((q) => !subject || q.subject === subject)
      .sort((a, b) => (seenOrder.get(a.id) ?? -1) - (seenOrder.get(b.id) ?? -1));
    if (custom.length && Math.random() < 0.7) add(custom[0]);
    if (bank && spec.theme) {
      // Questions du lieu, tant qu'il en reste de nouvelles ; ensuite, toute la matière.
      const fresh = (q) => okType(q) && q.theme === spec.theme && !seenOrder.has(q.id);
      bank.pick({ age: st.effectiveAge(subject), subject, count, accept: fresh, fixedOnly: true }).forEach(add);
    }
    // Une série contient une question en image (carte, frise, figure...), tant qu'il en reste de nouvelles.
    if (bank && count > 1 && !questions.some((q) => isBig(q.image))) {
      bank.pick({ age: st.effectiveAge(subject), subject, count: 1, accept: (q) => okType(q) && isBig(q.image) && !seenOrder.has(q.id), fixedOnly: true }).forEach(add);
    }
    if (bank) {
      bank
        .pick({ age: st.effectiveAge(subject), subject, count: count - questions.length + 1, seen: st.quiz.seen, excludeTypes: [], accept: okType })
        .forEach(add);
    }
    if (!questions.length) return this.say('Je n’ai pas de question pour toi aujourd’hui.', { speaker, portrait, onClose: () => done({ correct: 0, total: 0, results: [] }) });
    this._askQuestions(questions, speaker, done, portrait);
  }

  /** Sans voix, une dictée n'est possible qu'avec une image de l'objet à écrire. */
  _canAsk(q) {
    return Speech.available || q.type !== 'dictation' || !!q.image || !!q.custom;
  }

  /** Ouvre l'écran de questions et enregistre les réponses. */
  _askQuestions(questions, speaker, done, portrait) {
    const st = this.state;
    // Au doigt, pas de clavier : une question à écrire devient un QCM quand on a de mauvaises réponses à proposer.
    // `source` : la question d'origine, gardée pour le bilan et les révisions (à écrire sur ordinateur).
    if (onTouch() && this.cfg.toChoice) questions = questions.map((q) => (q.type === 'choice' ? q : ((c) => (c ? { ...c, source: q } : q))(this.cfg.toChoice(q))));
    this.game.scenes.push(
      new QuizScene({
        questions,
        speaker: this.speakerName(speaker),
        portrait,
        // Indices du jeu : 1 ou 2 par question, chacun coûte 1 indice du compteur.
        hints: {
          left: () => st.count('hint'),
          spend: () => {
            if (!st.take('hint', 1)) return false;
            st.addCounter('hints_used');
            return true;
          },
        },
        onDone: (res) => {
          st.recordQuiz(res.results, { reviewDays: this.cfg.reviewDays ?? [1, 3, 7] });
          this._earnCards(res.results);
          done(res);
        },
      }),
    );
  }

  /** Nouvelles fiches « Le savais-tu ? » ; toutes les 10 fiches, un indice offert. */
  _earnCards(results) {
    const st = this.state;
    if (!this.cfg.questionBank) return;
    const before = st.album.length;
    const won = earnCards(st, this.cfg.questionBank, results);
    if (!won.length) return;
    this.toast(won.length > 1 ? `${won.length} nouvelles fiches dans ton album !` : 'Nouvelle fiche dans ton album !');
    const gifts = Math.floor(st.album.length / 10) - Math.floor(before / 10);
    if (gifts) (st.give('hint', gifts), this.toast(`${st.album.length} fiches : un indice offert !`));
  }

  openAlbum() {
    this.game.scenes.push(new AlbumScene(this));
  }

  // ------------------------------------------------------------------ défi du jour
  get dailyDone() {
    return this.state.daily.done === dayKey();
  }

  /** Propose le défi, une seule fois par jour, dès que le jeu a la main. Renvoie true s'il s'affiche. */
  _offerDaily() {
    if (!this._dailyCheck || !this.cfg.daily || this.warping) return false;
    this._dailyCheck = false;
    const today = dayKey();
    if (this.dailyDone || this.state.daily.offered === today) return false;
    this.state.daily.offered = today;
    this.openDaily();
    return true;
  }

  /** « La dernière fois… » : montré une fois, quand on revient après plusieurs heures. Renvoie true s'il s'affiche. */
  _offerRecap() {
    if (!this._recapCheck || this.warping) return false;
    this._recapCheck = false;
    this.game.scenes.push(new RecapScene(this.recap()));
    return true;
  }

  /** Ce que dit le rappel : [{ title, text, icon? | item? }] (réussite, objectif, lieu). */
  recap() {
    const { state, quests } = this;
    const journal = quests.journal();
    const lines = [];
    // réussite : la dernière quête terminée ; dans une partie d'avant ce rappel, la dernière grande quête du jeu
    const last = quests.defs.get(state.lastQuest) ?? journal.filter((q) => q.status === 'done' && q.kind === 'main').map((q) => quests.def(q.id)).at(-1);
    if (last) {
      const stone = this.cfg.worldMap?.nodes.find((n) => n.id === last.region)?.done?.item;
      lines.push({ title: 'Tu as réussi', text: this.format(last.won ?? `Tu as fini la quête « ${last.title} ».`), icon: 'star', item: last.kind === 'main' && stone && state.count(stone) ? stone : null });
    } else lines.push({ title: 'Tu as réussi', text: 'Ton aventure a commencé !', icon: 'star' });
    // maintenant : la quête principale, sinon le prochain monde, sinon une petite quête
    const active = journal.filter((q) => q.status === 'active' && q.goal);
    const main = active.find((q) => q.kind === 'main' && this.questHere(q.id)) ?? active.find((q) => q.kind === 'main');
    const next = main ? null : this.nextPlace;
    const quest = main ?? (next ? null : active[0]);
    const goal = quest ? `${this.format(quest.goal)}.` : next ? `Partir à l’aventure dans un nouveau monde${next.openText && next.kind === 'stone' ? ` : la ${next.openText.replace(/ à trouver$/, '')} t’attend !` : '.'}` : 'Parler aux habitants : ils ont peut-être une quête pour toi.';
    lines.push({ title: 'Maintenant', text: goal.replace(/([.!?])\.$/, '$1'), icon: 'scroll' });
    const place = quest ? this.questPlace(quest.id) : next && { name: next.name ?? next.label, here: this.mapDef.region === next.id };
    if (place) lines.push({ title: 'Où aller', text: place.here ? `${place.name} : tu y es déjà.` : `${place.name}${!this.hasWorldMap ? '.' : place.on ? `, sur la carte de ${place.on}.` : ', sur la carte du royaume.'}`, icon: 'map' });
    return lines;
  }

  /** Défi du jour : proposé par le jeu, ou choisi dans le menu pause. */
  openDaily() {
    const speaker = 'Défi du jour';
    if (this.dailyDone) return this.say('Tu as déjà fait le défi d’aujourd’hui. Reviens demain !', { speaker });
    const { questions, reviews } = pickDaily({
      state: this.state,
      bank: this.cfg.questionBank,
      custom: this.customQuestions(),
      count: this.cfg.daily.count ?? 3,
      accept: (q) => this._canAsk(q),
    });
    if (!questions.length) return;
    const hello = this.state.flag('pet_joined') ? 'Ouaf ! Ton chiot t’apporte' : 'Voici';
    const n = questions.length;
    const review = !reviews ? '' : reviews === n ? ', à revoir' : `, dont ${reviews} à revoir`;
    this.ask(`${hello} le défi du jour : ${n} question${n > 1 ? 's' : ''}${review}. On y va ?`, {
      speaker,
      choices: [
        { label: 'Oui', onSelect: () => this._askQuestions(questions, speaker, (res) => this._finishDaily(res, speaker)) },
        { label: 'Plus tard', onSelect: () => this.toast('Le défi du jour t’attend dans le menu.') },
      ],
    });
  }

  _finishDaily({ correct, total }, speaker) {
    const { perCorrect = 2, hints = 1 } = this.cfg.daily;
    const coins = correct * perCorrect;
    const d = this.state.daily;
    d.done = dayKey();
    d.count++;
    if (coins) this.collect('coin', coins, { force: true });
    if (hints) this.collect('hint', hints, { force: true });
    this.autosave();
    const won = [coins && `${coins} {ws:coin}`, hints && `${hints} indice${hints > 1 ? 's' : ''}`].filter(Boolean).join(' et ');
    this.say(`Défi terminé : ${correct} sur ${total} ! Tu gagnes ${won}. À demain pour un nouveau défi !`, { speaker });
  }

  // ------------------------------------------------------------------ sac
  /** L'objet se range-t-il dans le sac ? (pas l'argent, les clés, les indices...) */
  _carried(item) {
    const d = this.itemDef(item);
    return d.bag !== false && !d.instant;
  }

  /** Occupe-t-il une des places du sac ? Les outils et les objets de quête, qu'on ne peut pas jeter, n'en prennent pas. */
  inBag(item) {
    const d = this.itemDef(item);
    return this._carried(item) && !d.quest && !d.tool;
  }

  /** Outils et objets de quête : rangés à part, en nombre illimité. */
  questItems() {
    const kept = (this.state.kept?.items ?? []).filter((id) => !this.state.count(id)).map((id) => [id, 1]); // gardés d'un monde recommencé
    return [...Object.entries(this.state.items), ...kept].filter(([id, n]) => n > 0 && this._carried(id) && !this.inBag(id));
  }

  /** Les outils du héros, dans l'ordre du jeu. */
  tools() {
    return Object.keys(this.cfg.items).filter((id) => this.has(id) && this.itemDef(id).tool);
  }

  bagItems() {
    return Object.entries(this.state.items).filter(([id, n]) => n > 0 && this.inBag(id));
  }

  bagCapacity() {
    return this.state.bagSize ?? this.cfg.bagSize ?? 10;
  }

  /** Reste-t-il de la place ? Un objet déjà présent s'empile dans sa case. */
  canStore(item) {
    if (!this.inBag(item) || this.state.count(item) > 0) return true;
    return this.bagItems().length < this.bagCapacity();
  }

  /**
   * Donne un objet (ou applique son effet immédiat : cœur qui soigne...).
   * Renvoie false si le sac est plein (sauf `force`, pour les objets de quête donnés par un PNJ).
   */
  collect(item, n = 1, { feedback = false, force = false } = {}) {
    const def = this.itemDef(item);
    if (!force && !this.canStore(item)) {
      this.toast('Ton sac est plein !');
      this.game.audio.play('menu_no');
      return false;
    }
    const had = this.state.count(item) > 0;
    // Fin de niveau (la pierre) : histoire en images, qui annonce aussi le pouvoir. Avant de donner l'objet :
    // la quête qu'il termine sait ainsi que l'histoire la raconte déjà.
    if (def.story && !had) this.pendingStory = typeof def.story === 'function' ? def.story(meansOf(this.state)) : def.story;
    if (def.instant) def.instant(this, n);
    else this.state.give(item, n, def.max ?? Infinity);
    // Nouvel objet à utiliser (bâton de feu, arc...) : il s'équipe tout seul.
    if (def.tool && (!this.state.equipped || !had)) this.state.equipped = item;
    // Objet qui donne un pouvoir (pierre magique) : on le dit.
    if (def.power && !def.story && !had) this.toast(`Nouveau pouvoir : ${def.power}`);
    if (feedback) {
      this.game.audio.play(def.sound ?? 'pickup');
      if (isTreasure(this, item, n)) this.queueMoment(() => treasureMoment(this, item));
    }
    return true;
  }

  /** Équipe un objet (bouton Objet). */
  equip(item) {
    this.state.equipped = item;
    this.game.audio.play('menu_ok');
    this.toast(`En main : ${this.itemName(item)}`);
  }

  /** Objet équipé, s'il est toujours dans le sac. */
  get equipped() {
    const id = this.state.equipped;
    return id && this.has(id) && this.itemDef(id).tool ? id : null;
  }

  /** Bouton Objet : utilise l'objet équipé (items[id].tool(adv, hero)). */
  useTool() {
    const id = this.equipped;
    if (!id) return false;
    return this.itemDef(id).tool(this, this.hero) !== false;
  }

  /** Bouton Objet gardé appuyé : choisir un autre outil. */
  openTools() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new ToolScene(this));
  }

  /** Coup d'épée donné. Au bout de quelques-uns, on apprend le coup tournoyant à qui ne l'a pas trouvé tout seul. */
  swung(spin = false) {
    const st = this.state;
    if (st.flag('spun')) return;
    if (spin) return st.setFlag('spun');
    st.addCounter('swings');
    if (st.counter('swings') === 15) this.toasts.push({ text: SPIN_TIP(), t: 5 });
  }

  /** Fait apparaître le compagnon à côté du héros. */
  spawnCompanion() {
    if (this.world.entities.some((e) => e.has('companion') && !e.dead)) return;
    this.world.add(new Companion(this.hero, { hintEvery: this.cfg.companionHintEvery ?? 480 }));
  }

  /** Lance un mini-jeu contre un habitant. done(result) : 'win' | 'lose' | 'draw' | 'quit'. */
  minigame(name, done, speaker) {
    const st = this.state;
    const scene = createMinigame(name, {
      opponent: this.speakerName(speaker) ?? 'Habitant',
      age: st.profile?.age ?? 8,
      onDone: (result) => {
        st.addCounter(`game_${name}_${result}`);
        done(result);
      },
    });
    this.game.scenes.push(scene);
  }

  /** Les cartes du monde : la principale, puis les autres (`others`), chacune avec ses lieux. */
  get worldMaps() {
    const wm = this.cfg.worldMap;
    return wm ? [wm, ...(wm.others ?? [])] : [];
  }

  /** Celle du pays où se trouve le héros. */
  get worldMap() {
    return this.worldMaps.find((m) => m.region && m.region === this.mapDef?.region) ?? this.worldMaps[0];
  }

  /** La carte du monde est-elle disponible ? */
  get hasWorldMap() {
    const wm = this.cfg.worldMap;
    return !!wm && (check(wm.when, this.means) || !!wm.unlocked?.(this)); // unlocked : raccourci d'essai fourni par le jeu
  }

  /**
   * Ouvre la carte du monde. Depuis une sortie (`from`) : on peut voyager ; si on la referme,
   * le héros revient sur la case `back`. Depuis le menu : voyage seulement depuis une carte
   * marquée `worldExit: true` ou `travel: true` (un extérieur), sinon simple consultation.
   * @param {object} [o.map] une des cartes de `worldMaps` ; sans elle, celle du pays où l'on est
   */
  openWorldMap({ from = null, map = this.worldMap } = {}) {
    const wm = map;
    const other = this.worldMaps.find((m) => m !== wm); // l'autre carte, à un bouton de celle-ci
    const back = () => {
      if (from?.back) {
        const ts = this.cfg.tileSize;
        this.hero.x = from.back[0] * ts + 3;
        this.hero.y = from.back[1] * ts + 6;
      }
      this.warping = false;
    };
    this.warping = true;
    if (!this.hasWorldMap) return this.say(wm?.lockedText ?? 'Cette route ne mène nulle part pour l’instant.', { onClose: back });
    this.game.audio.play('menu_ok');
    this.game.scenes.push(
      new WorldMapScene({
        ...wm,
        state: this.state,
        means: () => this.means,
        current: wm.currentNode?.(this),
        marks: this.placeMarks(wm),
        link: other?.world && { ...other.world, mark: Object.values(this.placeMarks(other))[0]?.kind },
        onLink: () => {
          this.game.audio.play('door');
          this.game.scenes.fade(() => this.openWorldMap({ from, map: other }));
        },
        travel: !!from || !!this.mapDef.worldExit || !!this.mapDef.travel,
        hero: (cx, ground, size) => {
          const chars = this.game.themes.current.sprites.chars;
          chars.draw(this.game.renderer, this.hero.frameName('player_down_0'), cx - size / 2, ground - size, { scale: size / chars.frameW });
        },
        format: (t) => this.format(t),
        openTreasures: this.cfg.hidden ? (node) => this.openTreasures(map.region ?? node.id) : null,
        canRevive: (node) => this.canRevive(node),
        onRevive: (node) => this.reviveWorld(node, from),
        canRestart: (node) => this.canRestart(node),
        askRestart: (node, scene) => this.askRestart(node, scene, from),
        onTravel: (node) => {
          this.game.audio.play('door');
          // un niveau à part : le héros l'y attend, et le retrouve là où il était
          if (node.play) return this.game.scenes.fade(() => (back(), runActions(node.play, this.actionContext())));
          this.game.scenes.fade(() => this.loadMap(node.mapId, { tx: node.at[0], ty: node.at[1], facing: node.facing ?? 'down' }));
        },
        onClose: back,
      }),
    );
  }

  /** Boss du monde vaincu, et des monstres à faire revenir ? */
  canRevive(node) {
    return !!node.boss && this.state.flag(node.boss) && fallenMonsters(this.cfg.maps, this.state, node.maps ?? this.cfg.maps[node.mapId].region).length > 0;
  }

  /**
   * Fait revenir les monstres d'un monde ; le boss, les coffres et les quêtes ne changent pas.
   * Si le héros y est, il repart de l'entrée de la carte où il se trouve. Renvoie true dans ce cas : la carte du monde se ferme.
   */
  reviveWorld(node, from = null) {
    const { region } = this.cfg.maps[node.mapId];
    reviveMonsters(this.cfg.maps, this.state, node.maps ?? region);
    if (node.maps ? !node.maps.includes(this.mapId) : this.mapDef.region !== region) return this.autosave(), false;
    const at = from?.back ? { tx: from.back[0], ty: from.back[1], facing: 'up' } : this.entry;
    this.game.scenes.fade(() => {
      this.loadMap(this.mapId, at);
      this.toast('Les monstres sont revenus !');
    });
    return true;
  }

  /** Ce monde peut-il repartir de zéro ? Oui dès qu'on y a fait quelque chose (cfg.restart : réglages, voir restart.js). */
  canRestart(node) {
    const { restart } = this.cfg;
    return !!restart && !node.maps && !!node.mapId && worldStarted(this.cfg, this.state, this.cfg.maps[node.mapId].region, restart);
  }

  /** Montre ce qui revient et ce qu'on garde, puis demande. */
  askRestart(node, map, from = null) {
    const { text } = this.cfg.restart;
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new RestartScene({
      name: this.format(node.name),
      ...text(node, this),
      onAll: () => this.restartWorld(node, map),
      onMonsters: this.canRevive(node) ? () => map.revive(node) : null,
    }));
  }

  /** Remet un monde à neuf. Si le héros y est, il repart de l'entrée ; sinon la carte reste ouverte, et le monde l'attend. */
  restartWorld(node, map) {
    const { region } = this.cfg.maps[node.mapId];
    const inside = this.mapDef.region === region;
    restartWorld(this.cfg, this.state, region, this.cfg.restart);
    this.game.audio.play('quest');
    if (!inside) {
      this.autosave();
      map.refresh(this.placeMarks(map.cfg), node);
      map.message = { text: 'Tout est comme neuf ! Ce monde t’attend.', t: 5 };
      return;
    }
    map.close();
    this.game.scenes.fade(() => {
      this.level = null;
      this.moments = [];
      this.pendingStory = null;
      const start = node.kind === 'start' ? null : { tx: node.at[0], ty: node.at[1], facing: node.facing ?? 'down' };
      this.loadMap(node.mapId, ...(start ? [start] : []));
      this.toast('Tout est comme neuf : à toi de jouer !');
    });
  }

  // ------------------------------------------------------------------ où aller
  /** Carte extérieure du monde où se trouve le héros (celle du plan), ou undefined. */
  get outsideMap() {
    const region = this.mapDef?.region;
    if (this.mapDef?.worldExit) return this.mapId; // la carte d'un lieu à part (une plage) est son propre plan
    return region && Object.keys(this.cfg.maps).find((id) => this.cfg.maps[id].worldExit && this.cfg.maps[id].region === region);
  }

  openPlan() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new PlanScene(this, this.outsideMap));
  }

  /** Lieu d'une quête : { name, here } (here : le héros y est), ou null. */
  questPlace(id) {
    const region = this.quests.def(id).region;
    for (const map of this.worldMaps) {
      const node = map.nodes.find((n) => placeOf(n, id, region));
      if (!node) continue;
      const here = map.region ? this.mapDef.region === map.region && map.currentNode?.(this) === node.id : this.mapDef.region === region;
      return { name: map.region ? `${node.name} (${map.title})` : (node.name ?? node.label), here, ...(map.region && { on: map.title }) };
    }
    return null;
  }

  /** Cette quête se joue-t-elle dans le monde où est le héros ? (Un jeu sans mondes : toujours.) */
  questHere(id) {
    const region = this.quests.def(id).region;
    return !region || !this.mapDef?.region || region === this.mapDef.region;
  }

  /** Nom court d'un monde, comme sur la carte du royaume. */
  worldName(region) {
    const other = this.worldMaps.find((m) => m.region === region);
    if (other) return other.title;
    const node = this.worldMaps[0]?.nodes.find((n) => n.id === region);
    return node?.sign?.join(' ') ?? node?.name ?? null;
  }

  /** Quêtes en cours dans ce monde : la principale d'abord, puis celles du lieu précis où l'on est (Sylvelune). */
  get questsHere() {
    const list = this.quests.journal().filter((q) => q.status === 'active' && this.questHere(q.id));
    const rank = (q) => (q.kind === 'main' ? 0 : 2) + (list.length > 1 && this.questPlace(q.id)?.here ? 0 : 1);
    return list.map((q) => [rank(q), q]).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  }

  /** Aucune quête en cours dans ce monde : que faire ? Texte court, ou null. Recalculé deux fois par seconde au plus. */
  get hereAdvice() {
    const now = this.game.time ?? 0;
    const c = this._advice;
    if (c && c.map === this.mapId && now >= c.t && now - c.t < 0.5) return c.text;
    this._advice = { map: this.mapId, t: now, text: this._findAdvice() };
    return this._advice.text;
  }

  _findAdvice() {
    const region = this.mapDef?.region;
    const mine = this.quests.journal();
    if (!region || ![...this.quests.defs.values()].some((d) => d.region === region)) return null;
    const out = this.outsideMap;
    if (out && planMarks(this.cfg.maps, out, this.state).some((m) => m.kind === '!')) return 'Une quête t’attend ici : cherche le « ! »';
    const map = this.worldMap;
    if (map?.region && this.hasWorldMap && Object.values(this.placeMarks(map)).some((m) => m.kind === '!')) return 'Regarde la carte : un nouveau lieu t’attend !';
    if ([...this.quests.defs.values()].some((d) => d.region === region && this.quests.status(d.id) === 'none')) return 'Parle aux habitants !';
    const away = this.hasWorldMap && (this.nextPlace || mine.some((q) => q.status === 'active'));
    return away ? 'Plus de quête ici : pars vers un autre monde !' : null;
  }

  /** Prochain monde à découvrir quand aucune quête principale n'est en cours, ou null. */
  get nextPlace() {
    if (!this.hasWorldMap || this.quests.journal().some((q) => q.status === 'active' && q.kind === 'main')) return null;
    const [main, ...others] = this.worldMaps; // un autre pays compte comme un seul lieu
    return [...main.nodes, ...others.map((m) => m.world)].find((n) => n.kind !== 'start' && check(n.open, this.means) && !check(n.done, this.state)) ?? null;
  }

  /** Repères d'une carte du monde : { [id du lieu]: { kind: '!' | '?', text } }. */
  placeMarks(map = this.worldMaps[0]) {
    const marks = {};
    for (const n of map.nodes) {
      const k = this.quests.journal().filter((q) => q.status === 'active' && placeOf(n, q.id, this.quests.def(q.id).region)).length;
      if (k) marks[n.id] = { kind: '?', text: k > 1 ? `${k} quêtes en cours` : '1 quête en cours' };
      else if (n.fresh && check(n.open, this.means) && check(n.fresh, this.state)) marks[n.id] = { kind: '!', text: 'Nouveau' };
    }
    const next = this.nextPlace;
    if (next && (map.nodes.includes(next) || map.world === next)) marks[next.id] ??= { kind: '!', text: 'Ta prochaine aventure' };
    return marks;
  }

  /** Les trésors cachés, à partir du monde choisi ou de celui où l'on est. */
  openTreasures(world = this.mapDef?.region) {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new TreasureScene(this, world));
  }

  openQuests() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new QuestLogScene(this));
  }

  openBag() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new InventoryScene(this));
  }

  /** Réglages choisis par les parents (code, délai après un échec...). */
  parentSettings() {
    return parentSettings(this.saves);
  }

  announce(item, n, next) {
    if (isTreasure(this, item, n)) return void this.game.scenes.push(treasureMoment(this, item, next));
    const text = n > 1 ? `Tu obtiens ${n} ${this.itemName(item, true)} !` : `Tu obtiens : ${this.itemName(item)} !`;
    this.say(text, { onClose: next });
  }

  /** Comble une case (rondin coulé dans l'eau...) et s'en souvient : la case reste comblée. */
  fillTile(tx, ty, tile) {
    this.world.tilemap.set('ground', tx, ty, tile);
    this.state.setFlag(`fill:${this.mapId}:${tx},${ty}`);
  }

  /** Mur fissuré ouvert par une bombe : il reste ouvert. */
  blastTile(tx, ty, tile) {
    this.world.tilemap.set('ground', tx, ty, tile);
    this.state.setFlag(`blast:${this.mapId}:${tx},${ty}`);
  }

  spawnPickup(item, x, y, lifetime = 10, count = 1) {
    // butin qui saute en sortant (effets activés)
    this.world.add(new Pickup({ x, y, uid: null, props: { item, count, persist: false, lifetime, pop: !!this.fx } }));
  }

  /** Arrêt sur image (secondes) : un coup fort se sent. Seulement avec les effets. */
  hitstop(seconds) {
    if (this.fx) this.freeze = Math.max(this.freeze ?? 0, seconds);
  }

  /** Appelé quand l'épée coupe une tuile (buisson...) : petite chance de butin. */
  onTileCut(tx, ty) {
    const ts = this.cfg.tileSize;
    const roll = Math.random();
    if (roll < 0.1) this.spawnPickup('heart', tx * ts, ty * ts);
    else if (roll < 0.3) this.spawnPickup('coin', tx * ts, ty * ts);
  }

  // ------------------------------------------------------------------ défaite, sauvegarde
  gameOver() {
    if (this.game.scenes.top instanceof GameOverScene) return;
    rememberDifficulty(this.saves, this.slot, this.state);
    this.game.scenes.push(new GameOverScene(this));
  }

  /**
   * Recommencer le niveau : retour à l'entrée, vie et oxygène au maximum, monstres revenus.
   * Tout ce que l'enfant a gagné est conservé : argent, objets, coffres, quêtes, boss vaincus.
   */
  restartLevel() {
    this.game.scenes.fade(() => {
      const st = this.state;
      for (const uid of this.levelKills) st.setFlag(`killed:${uid}`, false);
      this.levelKills.clear();
      st.hp = st.maxHp;
      this.air = null;
      this.loadMap(this.levelEntry.mapId, this.levelEntry);
    });
  }

  // ------------------------------------------------------------------ indices
  openHints() {
    const g = this.game;
    const here = this.questsHere; // celles de ce monde d'abord
    const active = [...here, ...this.quests.journal().filter((q) => q.status === 'active' && !this.questHere(q.id))];
    const st = this.state;
    if (!active.length) return this.say('Aucune quête en cours.');
    g.scenes.push(
      new MenuScene({
        title: `INDICES (il t’en reste ${st.count('hint')})`,
        width: 230,
        items: [
          ...active.map((q) => ({
            label: `${q.kind === 'main' ? '★ ' : ''}${q.title}`,
            onSelect: (m) => {
              m.close();
              const seen = this.quests.revealedHints(q.id);
              if (!this.quests.hasMoreHints(q.id)) {
                return this.say(seen.length ? [...seen.map((h) => `💡 ${this.format(h)}`)] : 'Pas d’indice pour cette étape. Relis ton journal !', { speaker: 'Indice' });
              }
              if (st.count('hint') <= 0) {
                return this.say('Tu n’as plus d’indice. Gagne-en avec des quêtes faciles, ou achète-en chez le marchand.', { speaker: 'Indice' });
              }
              st.take('hint', 1);
              g.audio.play('secret');
              const h = this.quests.revealHint(q.id);
              this.say([...seen.map((x) => `💡 ${this.format(x)}`), `💡 ${this.format(h)}`], { speaker: 'Indice' });
            },
          })),
          { label: 'Retour', onSelect: (m) => m.close() },
        ],
      }),
    );
  }

  openParentSpace() {
    openParentSpace({
      game: this.game,
      saves: this.saves,
      profiles: this.profiles,
      questDefs: this.cfg.quests ?? [],
      reportWhen: this.cfg.reportWhen ?? 'end',
      defaultCooldown: this.cfg.quizCooldown ?? 600,
      live: this.state.profile?.id ? { profileId: this.state.profile.id, state: this.state } : null,
      saveLive: () => this.saveGame(),
      autosaveLive: () => this.autosave(),
      makePractice: this.cfg.makePractice,
    });
  }

  hasSave() {
    return this.saves.has(this.slot);
  }

  saveGame() {
    const h = this.hero;
    this.checkpoint = { x: h.x, y: h.y, facing: h.facing };
    if (this.state.profile?.id) this.profiles.update(this.state.profile.id, { age: this.state.profile.age });
    return this.saves.save(this.slot, this._saveData());
  }

  /**
   * Sauvegarde automatique : à chaque changement de carte, toutes les 20 s de jeu et quand l'onglet
   * se cache. Emplacement à part : la sauvegarde du menu pause n'est jamais écrasée.
   * On reprend à l'entrée de la carte (ou là où on a sauvegardé soi-même), jamais au milieu d'un piège.
   */
  autosave() {
    this._autosaveIn = AUTOSAVE_EVERY;
    if (this.cfg.autosave === false || this.state.hp <= 0) return false;
    return this.saves.save(autoSlot(this.slot), this._saveData());
  }

  _saveData() {
    return { state: this.state.toJSON(), mapId: this.mapId, ...this.checkpoint, theme: this.game.themes.current.def.id };
  }

  loadGame() {
    rememberDifficulty(this.saves, this.slot, this.state);
    const s = this.saves.load(this.slot);
    if (!s) return;
    this.game.scenes.fade(() => this._applySave(s.data));
  }

  /** Charge une partie. Si elle est illisible : on en garde une copie, et l'aventure recommence au début. */
  _applySave(d) {
    try {
      this._restore(d);
    } catch (err) {
      console.error(err);
      this.saves.save(`${this.slot}-abimee`, d);
      const p = this.profiles.get(String(this.slot).replace(/^p-/, ''));
      this.state.reset(this.cfg.startHp ?? 6);
      this.state.profile = p ? { ...p } : { age: 8 };
      this.level = null;
      this.state.bagSize = this.cfg.bagSize ?? 10;
      for (const [item, n] of Object.entries(this.cfg.startItems ?? {})) this.state.give(item, n);
      this.loadMap(this.cfg.startMap);
      this.say('Ta partie était abîmée : l’aventure recommence au début. Une copie est gardée sur cet appareil.');
    }
  }

  _restore(d) {
    if (d.theme && this.game.themes.themes.has(d.theme)) this.game.themes.use(d.theme);
    this.state.load(d.state);
    // Le personnage (fille ou garçon) se change à l'accueil : le profil fait foi, pas la sauvegarde.
    const mine = this.profiles.get(String(this.slot).replace(/^p-/, ''));
    if (mine) this.state.profile = { ...this.state.profile, sex: mine.sex };
    if (this.cfg.questionBank) fillAlbum(this.state, this.cfg.questionBank);
    this.state.album ??= [];
    this.level = null;
    // Le jeu a pu changer depuis : carte disparue, ou mur là où se trouvait le héros => retour au
    // village, avec tout ce qu'il a gagné.
    const known = Object.hasOwn(this.cfg.maps, d.mapId) && [d.x, d.y].every(Number.isFinite);
    if (known) this.loadMap(d.mapId, { x: d.x, y: d.y, facing: d.facing });
    // Un nouveau meuble là où se trouvait le héros : il se retrouve juste à côté.
    const tm = this.world?.tilemap;
    if (known && tm.rectHitsSolid(this.hero.x, this.hero.y, this.hero.w, this.hero.h) && tm.blocked?.size) {
      const spot = nearestFree(tm, this.hero.cx, this.hero.cy);
      if (spot) this.loadMap(d.mapId, { ...spot, facing: d.facing });
    }
    const h = this.hero;
    if (!known || this.world.tilemap.rectHitsSolid(h.x, h.y, h.w, h.h)) {
      this.level = null;
      this.loadMap(this.cfg.startMap);
    }
    this.moments = [];
    this.toasts = [{ text: 'Partie chargée', t: 2 }];
  }

  openMenu() {
    this.game.scenes.push(new PauseScene(this));
  }

  /** Réglages : son, vue, sauvegardes, retour à l'accueil. */
  openSettings() {
    const g = this.game;
    const items = [
      ...(this.cfg.menuItems?.(this) ?? []), // options propres au jeu
      ...(this.cfg.muteItem !== false ? [{ group: 'Son', icon: 'speaker', label: 'Son', choices: ON_OFF, value: () => (g.audio.muted ? 0 : 1), set: (k) => g.audio.setMuted(!k) }] : []),
      ...(this.cfg.allowThemeSwitch ? [{ label: () => `Ambiance : ${g.themes.current.def.name}`, onSelect: () => (g.themes.next(), g.audio.play('switch')) }] : []),
      ...this.saveItems(),
      ...(this.cfg.onQuit ? [{ label: 'Quitter vers l’accueil', onSelect: (m) => (m.close(), this.quit()) }] : []),
    ];
    g.scenes.push(new SettingsScene({ items }));
  }

  /** Lignes « sauvegarde » des réglages. */
  saveItems() {
    return [
      {
        label: 'Sauvegarder',
        kind: 'main',
        onSelect: (m) => {
          m.close();
          if (this.saveGame()) (this.game.audio.play('save'), this.toast('Partie sauvegardée'));
        },
      },
      { label: 'Revenir à ma sauvegarde', enabled: () => this.hasSave(), onSelect: (m) => (m.close(), this._confirmLoad()) },
    ];
  }

  /** Revenir en arrière efface ce qui a été fait depuis : on demande d'abord. */
  _confirmLoad() {
    this.game.scenes.push(
      new MenuScene({
        title: 'Revenir à ta sauvegarde ? Ce que tu as fait depuis sera perdu.',
        width: 190,
        items: [
          { label: 'Non, je continue', onSelect: (m) => m.close() },
          { label: 'Oui, revenir', onSelect: (m) => (m.close(), this.loadGame()) },
        ],
      }),
    );
  }

  /** Retour à l'accueil, la partie est gardée. */
  quit() {
    if (!this.autosave()) return this.toast('La partie n’a pas pu être gardée : on reste ici.');
    this.game.scenes.fade(() => this.cfg.onQuit(this));
  }

  /** Le bouton Action dit ce qu'il va faire : sur le bouton lui-même (écran tactile), ou en bas de l'écran (clavier). */
  _showAction(r) {
    const calm = this.game.scenes.top === this && !this.world.camera.isTransitioning && !this.hero.dead;
    if (calm) this.nextAction = this.hero.nextAction;
    const id = this.nextAction ?? 'strike';
    if (this._shownAction !== id) this.cfg.onAction?.((this._shownAction = id), ACTION_WORDS[id]);
    if (onTouch() || !calm || id === 'strike' || !this.cfg.hud.over) return;
    const s = this.game.style;
    const key = 'Espace';
    const kw = Math.ceil(r.measure(key, 6, s.font, true)) + 8;
    const w = kw + Math.ceil(r.measure(ACTION_WORDS[id], 8, s.font, true)) + 14;
    const x = Math.round((r.width - w) / 2);
    const y = r.height - 21;
    roundRect(r, x, y, w, 16, 8, ACTION_COLORS[id]);
    roundRect(r, x + 3, y + 3, kw, 10, 3, '#ffffff');
    r.text(key, x + 3 + kw / 2, y + 4.5, { color: '#35206b', size: 6, font: s.font, bold: true, align: 'center' });
    r.text(ACTION_WORDS[id], x + kw + 8, y + 4, { color: '#ffffff', size: 8, font: s.font, bold: true });
  }

  /** Le monde perd ses couleurs (0 = normal, 1 = tout gris) : mélange « saturation » vers le gris. */
  _drawColorLoss(r, k) {
    if (k <= 0) return;
    const c = r.ctx;
    const vp = this.viewport;
    c.save();
    c.globalCompositeOperation = 'saturation';
    c.globalAlpha = k;
    c.fillStyle = '#808080';
    c.fillRect(vp.x, vp.y, vp.w, vp.h);
    c.restore();
  }

  _debugLines() {
    const h = this.hero;
    const cam = this.world.camera;
    const flags = Object.keys(this.state.flags);
    return [
      `Carte : ${this.mapId} (${cam.mode})  salle ${cam.room.x},${cam.room.y}`,
      `Héros : ${h.x.toFixed(0)}, ${h.y.toFixed(0)}  PV ${this.state.hp}/${this.state.maxHp}`,
      `Entités : ${this.world.entities.length}`,
      `Drapeaux : ${flags.length ? flags.slice(-4).join(', ') : '-'}`,
    ];
  }

  // ------------------------------------------------------------------ dessin
  /**
   * Écran plus large que la salle (PC) : les salles voisines restent visibles mais
   * assombries, pour que l'enfant sache toujours où il joue.
   */
  _dimOtherRooms(r) {
    const cam = this.world.camera;
    const vp = this.world.viewport;
    if (cam.mode !== 'rooms' || (vp.w <= cam.roomWidth && vp.h <= cam.roomHeight)) return;
    const rr = cam.roomRect();
    const x0 = Math.round(vp.x + rr.x - cam.x);
    const y0 = Math.round(vp.y + rr.y - cam.y);
    const x1 = x0 + rr.w;
    const y1 = y0 + rr.h;
    const shade = (x, y, w, h) => w > 0 && h > 0 && r.rect(x, y, w, h, 'rgba(0,0,0,0.55)');
    shade(vp.x, vp.y, x0 - vp.x, vp.h);
    shade(x1, vp.y, vp.x + vp.w - x1, vp.h);
    shade(Math.max(vp.x, x0), vp.y, Math.min(x1, vp.x + vp.w) - Math.max(vp.x, x0), y0 - vp.y);
    shade(Math.max(vp.x, x0), y1, Math.min(x1, vp.x + vp.w) - Math.max(vp.x, x0), vp.y + vp.h - y1);
  }

  /**
   * Tempête de sable (carte avec storm: { area: [x0, y0, x1, y1] en tuiles, when?: condition }) :
   * quand le héros est dans la zone, on ne voit presque rien, sauf autour de lui et des poteaux ('beacon').
   */
  _drawStorm(r, at) {
    const st = this.mapDef.storm;
    if (!st || !check(st.when, this.state)) return;
    const ts = this.cfg.tileSize;
    const [x0, y0, x1, y1] = st.area;
    const h = this.hero;
    if (h.cx < x0 * ts || h.cx > (x1 + 1) * ts || h.cy < y0 * ts || h.cy > (y1 + 1) * ts) return;
    const vp = this.viewport;
    const cam = this.world.camera;
    const scale = r.scale ?? 1;
    const W = Math.ceil(vp.w * scale);
    const Hh = Math.ceil(vp.h * scale);
    if (!this._fog || this._fog.width !== W || this._fog.height !== Hh) {
      this._fog = document.createElement('canvas');
      this._fog.width = W;
      this._fog.height = Hh;
    }
    const f = this._fog.getContext('2d');
    f.globalCompositeOperation = 'source-over';
    f.clearRect(0, 0, W, Hh);
    const t = this.game.time;
    f.fillStyle = 'rgba(214,176,112,0.93)';
    f.fillRect(0, 0, W, Hh);
    // traînées de sable qui volent
    f.fillStyle = 'rgba(250,226,170,0.5)';
    for (let k = 0; k < 24; k++) f.fillRect(((k * 53 + t * 220) % (W + 40)) - 40, (k * 37) % Hh, 18 * scale, scale);
    f.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, size) => {
      const p = at ? at(wx, wy) : { x: wx - cam.x, y: wy - cam.y, k: 1 };
      const rad = size * p.k;
      const sx = p.x * scale;
      const sy = p.y * scale;
      const g = f.createRadialGradient(sx, sy, rad * 0.3 * scale, sx, sy, rad * scale);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = g;
      f.fillRect(sx - rad * scale, sy - rad * scale, rad * 2 * scale, rad * 2 * scale);
    };
    hole(h.cx, h.cy, 34);
    for (const b of this.world.byTag('beacon')) hole(b.cx, b.cy - 6, 20);
    r.ctx.save();
    r.ctx.setTransform(1, 0, 0, 1, 0, 0);
    r.ctx.drawImage(this._fog, vp.x * scale + (r.offsetX ?? 0), vp.y * scale + (r.offsetY ?? 0), W, Hh);
    r.ctx.restore();
  }

  /** Sous l'eau : teinte bleue (`underwater.veil`), bulles qui montent. La jauge d'air est dans le bandeau (ui/Hud.js). */
  _drawUnderwater(r) {
    if (!this.mapDef.underwater) return;
    const vp = this.viewport;
    const t = this.game.time;
    r.withAlpha(this.mapDef.underwater.veil ?? 0.2, () => r.rect(vp.x, vp.y, vp.w, vp.h, '#1a5ab8'));
    for (let k = 0; k < 12; k++) {
      const x = vp.x + ((k * 97) % vp.w) + Math.sin(t * 2 + k) * 3;
      const y = vp.y + vp.h - (((t * 18 + k * 41) % (vp.h + 10)));
      r.withAlpha(0.5, () => r.rect(Math.round(x), Math.round(y), 2, 2, '#d8f0ff'));
    }
  }

  /** Salle sombre (darkRooms, ou darkArea : [x0, y0, x1, y1] en tuiles) : on ne voit qu'autour du héros (beaucoup plus loin avec le pouvoir light). */
  _drawDark(r, at) {
    const { darkRooms: rooms, darkArea: area } = this.mapDef;
    const cam = this.world.camera;
    const h = this.hero;
    const [tx, ty] = [h.cx, h.cy].map((v) => Math.floor(v / this.cfg.tileSize));
    const inArea = !!area && tx >= area[0] && ty >= area[1] && tx <= area[2] && ty <= area[3];
    if (!inArea && !(cam.mode === 'rooms' && rooms?.some(([x, y]) => cam.room.x === x && cam.room.y === y))) return;
    const vp = this.viewport;
    const p = at ? at(h.cx, h.cy - 4) : { x: h.cx - cam.x, y: h.cy - 4 - cam.y, k: 1 };
    const rad = (this.power('light') ? 120 : 30) * p.k;
    const c = r.ctx;
    const sx = vp.x + p.x;
    const sy = vp.y + p.y;
    const g = c.createRadialGradient(sx, sy, rad * 0.35, sx, sy, rad);
    g.addColorStop(0, 'rgba(4,2,8,0)');
    g.addColorStop(1, 'rgba(4,2,8,0.96)');
    c.save();
    c.fillStyle = g;
    c.fillRect(vp.x, vp.y, vp.w, vp.h);
    c.restore();
  }

  /** Ce qui cache la vue (obscurité, eau, tempête), puis les étiquettes des lieux. `at(x, y)` : où la vue 3D montre un point du monde ({ x, y, k = agrandissement }). */
  drawVeils(r, at) {
    this._drawDark(r, at);
    this._drawUnderwater(r);
    this._drawStorm(r, at);
    const cam = this.world.camera;
    this.cfg.signs?.near(r, this, at ?? ((x, y) => ({ x: x - cam.x, y: y - cam.y, k: 1 })));
  }

  draw(r) {
    this._drawPlay(r);
    this.cfg.loading?.draw(r, this);
  }

  _drawPlay(r) {
    const loss = Math.max(0, Math.min(1, this.cfg.colorLoss?.(this) ?? 0));
    if (!this.cfg.worldView?.(r, this, 1 - loss)) {
      this.world.draw(r);
      this.ambience.draw(r, this.world, { hero: this.hero });
      this.drawVeils(r);
      this._drawColorLoss(r, loss);
      this._dimOtherRooms(r);
    }
    if (this._shownTool !== this.equipped) this.cfg.onTool?.((this._shownTool = this.equipped), this);
    this._hudButtons = drawHud(r, this, this.cfg.hud);
    this._showAction(r);
    const boss = drawBossBar(r, this, this.cfg.hud);
    const under = boss + drawAirBar(r, this, this.cfg.hud, boss);
    const t = this.toasts[0];
    if (t) {
      const s = this.game.style;
      const y = this.cfg.hud.height + 6 + under + (this._hudButtons.more ?? 0);
      const maxW = r.width - 16;
      const w = Math.min(maxW, r.measure(t.text, 8, s.font) + 14);
      const x = Math.round((r.width - w) / 2);
      const lines = wrapText(t.text, w - 10, (str) => r.measure(str, 8, s.font)).slice(0, 2);
      const h = lines.length * 11 + 4;
      drawPanel(r, x, y, w, h, s);
      lines.forEach((l, i) => r.fitText(l, r.width / 2, y + 3 + i * 11, w - 8, { color: s.text, size: 8, font: s.font, align: 'center' }));
    }
  }
}

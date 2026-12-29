import { Scene, World, Camera, Tilemap, MenuScene, DialogScene, SaveStore, Speech, wrapText, Ambience } from '../engine/index.js';
import { GameState } from './state/GameState.js';
import { QuestSystem } from './quests/QuestSystem.js';
import { formatText } from './script/text.js';
import { Hero } from './actors/Hero.js';
import { Companion } from './actors/Companion.js';
import { Pickup } from './objects/objects.js';
import { standardFactory } from './objects/ObjectFactory.js';
import { drawHud, drawTallHud } from './ui/Hud.js';
import { QuestLogScene, DIFFICULTY } from './ui/QuestLogScene.js';
import { GameOverScene } from './ui/GameOverScene.js';
import { ShopScene } from './ui/ShopScene.js';
import { OutfitScene } from './ui/OutfitScene.js';
import { PromptScene } from './ui/PromptScene.js';
import { InventoryScene } from './ui/InventoryScene.js';
import { QuizScene } from './quiz/QuizScene.js';
import { chooseSubject } from './quiz/adaptive.js';
import { earnCards, fillAlbum } from './quiz/album.js';
import { AlbumScene } from './ui/AlbumScene.js';
import { isBig } from './quiz/pictures.js';
import { dayKey, pickDaily } from './quiz/daily.js';
import { check } from './script/conditions.js';
import { EndScene } from './ui/EndScene.js';
import { openParentSpace } from './ui/parents.js';
import { ProfileStore, parentSettings, autoSlot, latestSlot, rememberDifficulty } from './profiles.js';
import { WorldMapScene } from './ui/WorldMapScene.js';
import { PlanScene } from './ui/PlanScene.js';
import { createMinigame } from './minigames/index.js';
import { StoryScene } from './ui/StoryScene.js';
import { Boss } from './actors/Boss.js';
import { drawPanel } from '../engine/index.js';

const AUTOSAVE_EVERY = 20; // secondes de jeu entre deux sauvegardes automatiques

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
//             fire_staff: { ..., tool: (adv, hero) => hero.shoot('fire') } },  // bouton Objet
//   bagSize: 10,                               // places dans le sac au départ
//   quests: [ ... ],
//   startMap: 'overworld',
//   hud:    { height: 16, counters: ['coin', 'key'] },
//   questionBank: frenchSchoolBank(),          // énigmes scolaires (voir content/quiz)
//   daily: { count: 3, perCorrect: 2, hints: 1 }, // défi du jour : questions, pièces par bonne réponse, indices offerts
//   endWhen: { quest: 'main', status: 'done' }, // fin du jeu (débloque le bilan parents)
//   reportWhen: 'end' | 'always',
//   saveNamespace: 'mon-jeu',
//   allowThemeSwitch: true,
//   colorLoss: (adv) => 0.5,                   // 0..1 : le monde perd ses couleurs (0 = normal)
//   worldView: (r, adv, saturation) => bool,   // autre dessin du monde (vue 3D) ; false = dessin 2D habituel
//   menuItems: (adv) => [{ label, onSelect }],  // lignes ajoutées au menu pause
//   worldMap: { when: 'flag', lockedText, nodes: [...], paint(r, box, state) },  // voir ui/WorldMapScene.js
//   powers: { regen: condition, ... },         // pouvoirs du héros, actifs quand leur condition est vraie :
//            regen (1 cœur par minute), light (éclaire les salles sombres), reveal (passages secrets),
//            slow (monstres rapides ralentis), fireSword (coups d'épée doubles), bubble (bloque un coup),
//            armor (dégâts de 2 et plus divisés par 2), freeze (marcher contre la lave la fige)
//   end: { message, story: [pages] },          // fin : histoire en images (facultative), puis félicitations
//   music: (adv, boss) => ['nom', { transpose, tempo }],  // musique du moment (boss : celui de la salle, ou null)
//   ambience: (mapId, mapDef) => ({ tint, sky, ambient, particles, ... }),  // lumière et atmosphère d'un lieu
//   tileLights: { torch: { r: 48, color: '#ffb060', flicker: 0.06 } },     // tuiles qui éclairent
//                                              // (voir engine/graphics/Ambience.js ; ?fx=0 pour comparer)
// })
//
// Cartes : `darkRooms: [[x, y]]` (salles sombres, on n'y voit qu'autour du héros) ;
// tuile avec `secret: 'tuile'` (faux mur, ouvert avec le pouvoir reveal) ;
// tuile avec `freezable: 'tuile'` (lave ou eau que le pouvoir freeze fige pour toujours).
//
// Une carte avec un objet { type: 'warp', worldMap: true, back: [tx, ty] } ouvre la carte du monde
// (back : où replacer le héros s'il la referme sans voyager).
//
// Types d'objets reconnus par défaut : warp, pickup, chest, npc, sign, block, plate,
// gate, locked, lever, tileswitch, pet, brazier, icewall, target, boss, enemy (voir objects/ObjectFactory.js).
// Tuile avec la propriété `fillable: 'autre_tuile'` : un bloc `sink` poussé dessus la comble (rondin dans l'eau).

export class AdventureScene extends Scene {
  constructor(config) {
    super();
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
      this.world.camera.snap();
    });
    // Ambiance (lumière, ombres douces, particules) selon le profil d'affichage : complète sur PC, légère sur mobile.
    this.fx = g.themes.profile?.fx ?? false;
    this.ambience = new Ambience({ tileLights: this.cfg.tileLights, level: this.fx });
    // Onglet fermé, téléphone mis en veille : on garde la partie (pas pendant un dialogue ou une
    // énigme : la suite de l'action serait perdue ; la dernière sauvegarde automatique sert alors).
    const onHide = () => (document.visibilityState === 'hidden' && this.manager?.top === this ? this.autosave() : null);
    document.addEventListener('visibilitychange', onHide);
    this.offHide = () => document.removeEventListener('visibilitychange', onHide);
    const latest = load ? latestSlot(this.saves, this.slot) : null; // menu pause ou automatique
    if (latest) this._applySave(this.saves.load(latest).data);
    else {
      this.state.bagSize = this.cfg.bagSize ?? 10;
      for (const [item, n] of Object.entries(this.cfg.startItems ?? {})) this.state.give(item, n);
      this.state.daily.offered = dayKey(); // premier jour : on découvre le jeu, le défi attend dans le menu
      this.loadMap(this.cfg.startMap);
    }
    this._dailyCheck = true;
  }

  exit() {
    this.offTheme();
    this.offDebug();
    this.offResize();
    this.offHide();
    this.quests.dispose();
  }

  /** Zones tactiles des boutons du bandeau (Quêtes, Sac). */
  get hudButtons() {
    const none = { x: 0, y: 0, w: 0, h: 0 };
    return this._hudButtons ?? { quests: none, bag: none };
  }

  get viewport() {
    const h = this.cfg.hud.height;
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

    return { tilemap, markers };
  }

  loadMap(mapId, { tx, ty, x, y, facing = 'down' } = {}) {
    const { tilemap, markers } = this.buildTilemap(mapId);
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
    const world = new World({ game: this.game, tilemap, camera, viewport: vp });
    world.adv = this;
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
      else if (m.name === 'warp') this.warps.push({ rect: { x: m.x, y: m.y, w: ts, h: ts }, uid: `${mapId}:${m.tx},${m.ty}`, ...m.props });
      else world.add(this.cfg.factory.create({ type: m.name, x: m.x, y: m.y, tx: m.tx, ty: m.ty, uid: `${mapId}:${m.tx},${m.ty}`, props: m.props }, this));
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
    this.warping = false;
    if (def.worldExit) this._dailyCheck = true; // un nouveau jour a pu commencer
    this.toasts = [];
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
    if (w.requires && !check(w.requires, this.state)) {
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
    this.game.audio.play('door');
    this.game.scenes.fade(() => {
      this.loadMap(w.to, { tx: w.at[0], ty: w.at[1], facing: w.facing ?? 'down' });
      if (w.message) this.toast(w.message); // ex. « Tu tournes en rond... »
    });
  }

  // ------------------------------------------------------------------ boucle
  update(dt) {
    const input = this.input;
    if (input.pressed('start')) return this.openMenu();
    if (input.pressed('bag') || input.tappedIn(this.hudButtons.bag)) {
      input.consumeTaps();
      return this.openBag();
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

    if (this._playStory() || this._offerDaily()) return;
    this.state.playTime += dt;
    if ((this._autosaveIn -= dt) <= 0) this.autosave();
    this._updateRegen(dt);
    if (this._updateAir(dt)) return;
    // arrêt sur image d'un coup fort : le monde attend une fraction de seconde
    if (this.freeze > 0) return void (this.freeze -= dt);
    this._prevHero = this.hero ? { x: this.hero.x, y: this.hero.y } : null;
    this.world.update(dt);
    this._checkRoomClear();
    this._checkBossIntro();
    this._updateMusic();
    if (this.cfg.endWhen && !this.state.flag('game_finished') && check(this.cfg.endWhen, this.state)) {
      this.state.setFlag('game_finished');
      this.game.audio.play('quest_done');
      const end = () => this.game.scenes.push(new EndScene(this, this.cfg.end));
      // Histoire de fin en images, puis les félicitations.
      if (this.cfg.end?.story) return this.game.scenes.push(new StoryScene({ pages: this.cfg.end.story, onDone: () => (this.game.scenes.pop(), end()) }));
      return end();
    }
    if (!this.warping && !this.world.camera.isTransitioning) {
      const h = this.hero;
      for (const w of this.warps) {
        const r = w.rect;
        if (h.cx >= r.x && h.cx < r.x + r.w && h.cy >= r.y && h.cy < r.y + r.h) return this.warp(w);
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

  /** Un pouvoir du héros est-il actif ? (cfg.powers[name] : condition) */
  power(name) {
    const c = this.cfg.powers?.[name];
    return c != null && check(c, this.state);
  }

  /** Pouvoir « regen » : 1 cœur rendu chaque minute. */
  _updateRegen(dt) {
    if (!this.power('regen')) return;
    this._regen = (this._regen ?? 0) + dt;
    if (this._regen < 60) return;
    this._regen = 0;
    if (this.state.hp < this.state.maxHp && this.state.hp > 0) (this.state.heal(2), this.game.audio.play('heal'));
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
    const pages = this.pendingStory;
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
    this.game.audio.music?.play(...this.cfg.music(this, this.bossHere));
  }

  /** Boss avec `intro` : la première fois qu'on le voit (dans la même salle), une page le présente. */
  _checkBossIntro() {
    if (this.world.camera.isTransitioning || this.pendingStory) return;
    const boss = this.bossHere;
    if (!boss?.intro || this.state.flag(`intro:${boss.uid}`)) return;
    this.state.setFlag(`intro:${boss.uid}`);
    this.pendingStory = boss.intro;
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
  actionContext({ speaker } = {}) {
    const adv = this;
    return {
      get state() {
        return adv.state;
      },
      get quests() {
        return adv.quests;
      },
      game: this.game,
      speaker,
      say: (text, opts) => this.say(text, opts),
      ask: (q, opts) => this.ask(q, opts),
      toast: (t) => this.toast(t),
      // Les objets donnés par les PNJ / quêtes sont toujours acceptés (jamais perdus).
      collect: (item, n) => this.collect(item, n, { force: true }),
      quizCooldown: this.parentSettings().cooldown ?? this.cfg.quizCooldown ?? 600,
      quiz: (spec, done) => this.quiz(spec, done, speaker),
      shop: (spec, done) => this.openShop(spec, done, speaker),
      minigame: (name, done) => this.minigame(name, done, speaker),
      announce: (item, n, next) => this.announce(item, n, next),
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

  say(text, { speaker, onClose } = {}) {
    const pages = [].concat(text).map((t) => this.format(t));
    this.game.scenes.push(new DialogScene(pages, { speaker: this.speakerName(speaker), onClose }));
  }

  ask(question, { speaker, choices }) {
    this.game.scenes.push(new DialogScene(this.format(question), { speaker: this.speakerName(speaker), choices: choices.map((c) => ({ ...c, label: this.format(c.label) })) }));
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
  quiz(spec, done, speaker) {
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
    if (!questions.length) return this.say('Je n’ai pas de question pour toi aujourd’hui.', { speaker, onClose: () => done({ correct: 0, total: 0, results: [] }) });
    this._askQuestions(questions, speaker, done);
  }

  /** Sans voix, une dictée n'est possible qu'avec une image de l'objet à écrire. */
  _canAsk(q) {
    return Speech.available || q.type !== 'dictation' || !!q.image || !!q.custom;
  }

  /** Ouvre l'écran de questions et enregistre les réponses. */
  _askQuestions(questions, speaker, done) {
    const st = this.state;
    this.game.scenes.push(
      new QuizScene({
        questions,
        speaker,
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
    const hello = this.state.flag('pet_joined') ? `Ouaf ! ${this.petName} t’apporte` : 'Voici';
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
  /** L'objet occupe-t-il une place dans le sac ? (pas l'argent, les clés, les indices...) */
  inBag(item) {
    const d = this.itemDef(item);
    return d.bag !== false && !d.instant;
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
    if (def.instant) def.instant(this, n);
    else this.state.give(item, n, def.max ?? Infinity);
    // Nouvel objet à utiliser (bâton de feu, arc...) : il s'équipe tout seul.
    if (def.tool && (!this.state.equipped || !had)) this.state.equipped = item;
    // Objet qui donne un pouvoir (pierre magique) : on le dit.
    // Fin de niveau (la pierre) : histoire en images, qui annonce aussi le pouvoir.
    if (def.story && !had) this.pendingStory = typeof def.story === 'function' ? def.story(this.state) : def.story;
    else if (def.power && !had) this.toast(`Nouveau pouvoir : ${def.power}`);
    if (feedback) this.game.audio.play(def.sound ?? 'pickup');
    return true;
  }

  /** Équipe un objet (bouton Objet). */
  equip(item) {
    this.state.equipped = item;
    this.game.audio.play('menu_ok');
    this.toast(`Objet équipé : ${this.itemName(item)}`);
  }

  /** Objet équipé, s'il est toujours dans le sac. */
  get equipped() {
    const id = this.state.equipped;
    return id && this.state.count(id) > 0 && this.itemDef(id).tool ? id : null;
  }

  /** Bouton Objet : utilise l'objet équipé (items[id].tool(adv, hero)). */
  useTool() {
    const id = this.equipped;
    if (!id) return false;
    return this.itemDef(id).tool(this, this.hero) !== false;
  }

  /** Fait apparaître le compagnon à côté du héros. */
  spawnCompanion() {
    if (this.world.entities.some((e) => e.has('companion') && !e.dead)) return;
    this.world.add(new Companion(this.hero, { hintEvery: this.cfg.companionHintEvery ?? 480 }));
  }

  /** Nom du compagnon ('Ton chiot' tant qu'il n'en a pas). */
  get petName() {
    return this.state.petName ?? 'Ton chiot';
  }

  /** L'enfant choisit le nom de son compagnon : une idée de la liste, ou le sien. */
  namePet() {
    const g = this.game;
    const set = (name) => {
      this.state.petName = name;
      g.audio.play('secret');
      this.toast(`${name} est content de son nom !`);
      this.autosave();
    };
    const own = () => g.scenes.push(new PromptScene({ title: 'Quel est son nom ?', message: 'Écris le nom de ton chiot puis Entrée.', placeholder: 'Nom', onOk: set }));
    const items = [...(this.cfg.petNames ?? ['Caramel', 'Biscuit', 'Filou', 'Noisette', 'Réglisse']).map((n) => ({ label: n, onSelect: (m) => (m.close(), set(n)) })), { label: 'Un autre nom…', onSelect: (m) => (m.close(), own()) }];
    g.scenes.push(new MenuScene({ title: 'Quel nom pour ton chiot ?', width: 176, items }));
  }

  /** Magasin : les articles, ou les tenues à essayer (cfg.outfits). */
  openShop(spec, done, speaker) {
    const shop = () => this.game.scenes.push(new ShopScene(this, spec, done));
    if (!this.cfg.outfits?.length) return shop();
    this.ask('Que veux-tu voir ?', { speaker, choices: [{ label: 'Les articles', onSelect: shop }, { label: 'Les tenues', onSelect: () => this.openOutfits({ shop: true, onClose: done }) }] });
  }

  openOutfits(opts) {
    this.game.scenes.push(new OutfitScene(this, opts));
  }

  ownsOutfit(id) {
    return id == null || !!this.state.flag(`outfit:${id}`);
  }

  /** Achète une tenue et la met tout de suite. Renvoie true si c'est fait. */
  buyOutfit(o) {
    if (this.ownsOutfit(o.id) || !this.state.take('coin', o.price)) return false;
    this.state.setFlag(`outfit:${o.id}`);
    this.state.outfit = o.id;
    this.autosave();
    return true;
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

  /** La carte du monde est-elle disponible ? */
  get hasWorldMap() {
    const wm = this.cfg.worldMap;
    return !!wm && (check(wm.when, this.state) || !!wm.unlocked?.(this)); // unlocked : raccourci d'essai fourni par le jeu
  }

  /**
   * Ouvre la carte du monde. Depuis une sortie (`from`) : on peut voyager ; si on la referme,
   * le héros revient sur la case `back`. Depuis le menu : voyage seulement depuis une carte
   * marquée `worldExit: true` (un extérieur), sinon simple consultation.
   */
  openWorldMap({ from = null } = {}) {
    const wm = this.cfg.worldMap;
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
        current: wm.currentNode?.(this),
        marks: this.placeMarks(),
        travel: !!from || !!this.mapDef.worldExit,
        format: (t) => this.format(t),
        onTravel: (node) => {
          this.game.audio.play('door');
          this.game.scenes.fade(() => this.loadMap(node.mapId, { tx: node.at[0], ty: node.at[1], facing: node.facing ?? 'down' }));
        },
        onClose: back,
      }),
    );
  }

  // ------------------------------------------------------------------ où aller
  /** Carte extérieure du monde où se trouve le héros (celle du plan), ou undefined. */
  get outsideMap() {
    const region = this.mapDef?.region;
    return region && Object.keys(this.cfg.maps).find((id) => this.cfg.maps[id].worldExit && this.cfg.maps[id].region === region);
  }

  openPlan() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new PlanScene(this, this.outsideMap));
  }

  /** Lieu d'une quête : { name, here } (here : le héros y est), ou null. */
  questPlace(id) {
    const region = this.quests.def(id).region;
    const node = region && this.cfg.worldMap?.nodes.find((n) => n.id === region);
    return node ? { name: node.name ?? node.label, here: this.mapDef.region === region } : null;
  }

  /** Prochain monde à découvrir quand aucune quête principale n'est en cours, ou null. */
  get nextPlace() {
    if (!this.hasWorldMap || this.quests.journal().some((q) => q.status === 'active' && q.kind === 'main')) return null;
    return this.cfg.worldMap.nodes.find((n) => n.kind !== 'start' && check(n.open, this.state) && !check(n.done, this.state)) ?? null;
  }

  /** Repères de la carte du royaume : { [id du lieu]: { kind: '!' | '?', text } }. */
  placeMarks() {
    const marks = {};
    for (const n of this.cfg.worldMap.nodes) {
      const k = this.quests.journal().filter((q) => q.status === 'active' && this.quests.def(q.id).region === n.id).length;
      if (k) marks[n.id] = { kind: '?', text: k > 1 ? `${k} quêtes en cours` : '1 quête en cours' };
    }
    const next = this.nextPlace;
    if (next) marks[next.id] ??= { kind: '!', text: 'Ta prochaine aventure' };
    return marks;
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
    this.game.audio.play('gameover');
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
    const active = this.quests.journal().filter((q) => q.status === 'active');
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
      this.state.profile = p ? { id: p.id, name: p.name, age: p.age } : { age: 8 };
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
    if (this.cfg.questionBank) fillAlbum(this.state, this.cfg.questionBank);
    this.state.album ??= [];
    this.level = null;
    // Le jeu a pu changer depuis : carte disparue, ou mur là où se trouvait le héros => retour au
    // village, avec tout ce qu'il a gagné.
    const known = Object.hasOwn(this.cfg.maps, d.mapId) && [d.x, d.y].every(Number.isFinite);
    if (known) this.loadMap(d.mapId, { x: d.x, y: d.y, facing: d.facing });
    const h = this.hero;
    if (!known || this.world.tilemap.rectHitsSolid(h.x, h.y, h.w, h.h)) {
      this.level = null;
      this.loadMap(this.cfg.startMap);
    }
    this.toasts = [{ text: 'Partie chargée', t: 2 }];
  }

  openMenu() {
    const g = this.game;
    const items = [
      { label: 'Reprendre', onSelect: (m) => m.close() },
      { label: 'Quêtes', onSelect: (m) => (m.close(), this.openQuests()) },
      ...(this.cfg.daily ? [{ label: () => `Défi du jour${this.dailyDone ? ' (fait)' : ''}`, onSelect: (m) => (m.close(), this.openDaily()) }] : []),
      ...(this.cfg.questionBank ? [{ label: () => `Album (${this.state.album.length} fiche${this.state.album.length > 1 ? 's' : ''})`, onSelect: (m) => (m.close(), this.openAlbum()) }] : []),
      ...(this.outsideMap ? [{ label: 'Plan', onSelect: (m) => (m.close(), this.openPlan()) }] : []),
      { label: () => `Utiliser un indice (${this.state.count('hint')})`, onSelect: (m) => (m.close(), this.openHints()) },
      { label: () => `Sac (${this.bagItems().length}/${this.bagCapacity()})`, onSelect: (m) => (m.close(), this.openBag()) },
      ...(this.cfg.outfits?.some((o) => this.ownsOutfit(o.id)) ? [{ label: 'Tenues', onSelect: (m) => (m.close(), this.openOutfits()) }] : []),
      ...(this.state.flag('pet_joined') ? [{ label: () => (this.state.petName ? `Chiot : ${this.state.petName}` : 'Nommer ton chiot'), onSelect: (m) => (m.close(), this.namePet()) }] : []),
      ...(this.hasWorldMap ? [{ label: 'Carte du royaume', onSelect: (m) => (m.close(), this.openWorldMap()) }] : []),
      {
        label: 'Sauvegarder',
        onSelect: (m) => {
          m.close();
          if (this.saveGame()) (g.audio.play('save'), this.toast('Partie sauvegardée'));
        },
      },
      { label: 'Charger', enabled: () => this.hasSave(), onSelect: (m) => (m.close(), this.loadGame()) },
    ];
    items.push(...(this.cfg.menuItems?.(this) ?? [])); // options propres au jeu
    items.push({ label: 'Espace parents', onSelect: (m) => (m.close(), this.openParentSpace()) });
    if (this.cfg.allowThemeSwitch) items.push({ label: () => `Ambiance : ${g.themes.current.def.name}`, onSelect: () => (g.themes.next(), g.audio.play('switch')) });
    items.push({ label: () => `Son : ${g.audio.muted ? 'coupé' : 'activé'}`, onSelect: () => g.audio.setMuted(!g.audio.muted) });
    g.scenes.push(new MenuScene({ title: 'PAUSE', width: 180, items }));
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
  _drawStorm(r) {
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
    const hole = (wx, wy, rad) => {
      const sx = (wx - cam.x) * scale;
      const sy = (wy - cam.y) * scale;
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

  /** Sous l'eau : teinte bleue, bulles qui montent, jauge d'oxygène. */
  _drawUnderwater(r) {
    if (!this.mapDef.underwater) return;
    const vp = this.viewport;
    const t = this.game.time;
    r.withAlpha(0.2, () => r.rect(vp.x, vp.y, vp.w, vp.h, '#1a5ab8'));
    for (let k = 0; k < 12; k++) {
      const x = vp.x + ((k * 97) % vp.w) + Math.sin(t * 2 + k) * 3;
      const y = vp.y + vp.h - (((t * 18 + k * 41) % (vp.h + 10)));
      r.withAlpha(0.5, () => r.rect(Math.round(x), Math.round(y), 2, 2, '#d8f0ff'));
    }
    if (this.air == null) return;
    const s = this.game.style;
    const w = 70;
    const x = Math.round(vp.x + vp.w - w - 6);
    const y = vp.y + vp.h - 12; // en bas : les messages s'affichent en haut
    const k = this.air / this.airMax;
    const low = this.air <= 20;
    r.rect(x - 1, y - 1, w + 2, 9, '#000');
    r.rect(x, y, Math.round(w * k), 7, low && Math.floor(t * 4) % 2 ? '#ff4a4a' : '#5ac8ff');
    r.text(`Air ${Math.ceil(this.air)} s`, x + w / 2, y, { color: '#fff', size: 6, font: s.font, align: 'center' });
  }

  /** Salle sombre (darkRooms) : on ne voit qu'autour du héros (beaucoup plus loin avec le pouvoir light). */
  _drawDark(r) {
    const rooms = this.mapDef.darkRooms;
    const cam = this.world.camera;
    if (!rooms || cam.mode !== 'rooms') return;
    if (!rooms.some(([x, y]) => cam.room.x === x && cam.room.y === y)) return;
    const vp = this.viewport;
    const h = this.hero;
    const rad = this.power('light') ? 120 : 30;
    const c = r.ctx;
    const sx = vp.x + h.cx - cam.x;
    const sy = vp.y + h.cy - 4 - cam.y;
    const g = c.createRadialGradient(sx, sy, rad * 0.35, sx, sy, rad);
    g.addColorStop(0, 'rgba(4,2,8,0)');
    g.addColorStop(1, 'rgba(4,2,8,0.96)');
    c.save();
    c.fillStyle = g;
    c.fillRect(vp.x, vp.y, vp.w, vp.h);
    c.restore();
  }

  draw(r) {
    const loss = Math.max(0, Math.min(1, this.cfg.colorLoss?.(this) ?? 0));
    if (!this.cfg.worldView?.(r, this, 1 - loss)) {
      this.world.draw(r);
      this.ambience.draw(r, this.world, { hero: this.hero });
      this._drawDark(r);
      this._drawUnderwater(r);
      this._drawStorm(r);
      this._drawColorLoss(r, loss);
      this._dimOtherRooms(r);
    }
    this._hudButtons = (this.cfg.hud.tall ? drawTallHud : drawHud)(r, this, this.cfg.hud);
    const t = this.toasts[0];
    if (t) {
      const s = this.game.style;
      const y = this.cfg.hud.height + 6;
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

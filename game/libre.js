// TOUS LES MONDES — choisir n'importe quel monde sur la carte et y jouer tout de suite, même s'il est fermé dans l'aventure.
// C'est l'aventure habituelle (AdventureScene), avec une partie à part pour chaque lieu : on y arrive équipé
// comme si les mondes d'avant étaient finis (data/libre.js), et on le retrouve là où on l'a laissé.
// Ouvert depuis l'Espace parents. Ces parties sont gardées sous `libre` : celles des enfants ne sont jamais lues ni changées.
// Super-pouvoirs, au choix (menu Pause) : vie infinie, tous les objets, questions passées, coups très forts, passe-muraille.
import { MenuScene, clamp } from '../engine/index.js';
import { AdventureScene, GameState, Hero, ON_OFF, SettingsScene, WorldMapScene, runActions } from '../gameplay/index.js';
import { ALL_ITEMS, equip, startsAt } from './data/libre.js';

const VERSION = 2; // parties gardées : celles d'avant, aux quêtes abîmées par les objets donnés pour de vrai, repartent de zéro
export const POWERS_ON = { life: true, items: true, quiz: true, strong: false, walls: false }; // au départ

const LIT = { count: () => 1, flag: (f) => f !== 'alia_free', counter: () => 0, questStatus: () => 'done' }; // cartes en couleurs, rien de fermé

/** Réglages de l'aventure pour ce mode. */
export const freeConfig = (cfg) => ({
  ...cfg, heroClass: GodHero, daily: null, colorLoss: null, menuItems: (adv) => cfg.menuItems(adv).filter((it) => !it.adventure),
  items: { ...cfg.items, bomb: { ...cfg.items.bomb, tool: (adv, hero) => adv.lendBomb(() => cfg.items.bomb.tool(adv, hero)) } }, // sans limite
});

/** Le héros et ses super-pouvoirs. */
export class GodHero extends Hero {
  hurt(...a) {
    return this.adv.god.life ? false : super.hurt(...a);
  }

  get swordDamage() {
    return super.swordDamage * (this.adv.god.strong ? 20 : 1);
  }

  move(dx, dy, opts) {
    if (!this.adv.god.walls) return super.move(dx, dy, opts);
    const tm = this.world.tilemap;
    this.x = clamp(this.x + dx, 0, tm.pixelWidth - this.w);
    this.y = clamp(this.y + dy, 0, tm.pixelHeight - this.h);
    return { hitX: false, hitY: false };
  }

  _checkPit(dt) {
    return this.adv.god.walls ? false : super._checkPit(dt);
  }
}

export class FreeScene extends AdventureScene {
  enter({ profile: { id, ...profile } }) { // sans identifiant : aucun profil d'enfant n'est mis à jour
    this.place = null; // lieu choisi ; null : pas encore
    this.freeSlot = 'libre';
    const old = this.saves.load(this.freeSlot)?.data;
    this.kept = old?.v === VERSION ? old : { v: VERSION, last: old?.last ?? null, places: {}, god: old?.god };
    this.god = { ...POWERS_ON, ...this.kept.god };
    super.enter({ profile, slot: this.freeSlot });
    this.openWorldMap();
  }

  // ---------------------------------------------------------------- une partie par lieu
  /** Garde la partie du lieu où l'on est. Rien ne touche à celle de l'aventure. */
  autosave() {
    this._autosaveIn = 20;
    if (!this.place || this.state.hp <= 0) return true;
    this.kept.places[this.place] = this._saveData();
    this.kept.last = this.place;
    this.kept.god = this.god;
    return this.saves.save(this.freeSlot, this.kept);
  }
  saveGame() { return this.autosave(); }
  hasSave() { return false; }
  saveItems() { return []; }
  _offerRecap() { return false; }
  get hasWorldMap() { return true; }
  placeMarks() { return {}; }

  /** Va dans un lieu : là où on l'avait laissé, ou depuis le début. */
  goTo(node, { fresh = false } = {}) {
    this.autosave();
    const { profile } = this.state;
    const kept = fresh ? null : this.kept.places[node.id];
    this.place = null; // rien n'est gardé pendant le changement
    this.level = null;
    this.moments = [];
    this.pendingStory = null;
    const at = { tx: node.at?.[0] ?? 22, ty: node.at?.[1] ?? 29, facing: node.facing ?? 'up' };
    const map = node.mapId ?? 'sylve'; // un niveau à part : le héros l'attend au village des elfes
    if (kept) {
      this.state.load(kept.state);
      this.state.profile = { ...profile };
      this.loadMap(kept.mapId, { x: kept.x, y: kept.y, facing: kept.facing });
    } else {
      const st = new GameState({ maxHp: 6 });
      st.profile = { ...profile };
      equip(st, node.id);
      this.state.load(st.toJSON());
      this.state.album ??= [];
      this.loadMap(map, at);
    }
    this.place = node.id;
    this.node = node;
    this._checkTool();
    this.quests.evaluate(); // une quête a pu changer depuis la partie gardée
    if (!kept) runActions(startsAt(node.id).map((startQuest) => ({ startQuest })), this.actionContext());
    this.autosave();
    if (node.play) runActions(node.play, this.actionContext());
  }

  // ---------------------------------------------------------------- super-pouvoirs
  /** Un boss touché comme il faut baisse son bouclier, sans question. */
  get noQuestions() { return this.god.quiz; }

  quiz(spec, done, ...who) {
    if (!this.god.quiz) return super.quiz(spec, done, ...who);
    const n = spec.count ?? 3;
    const { stats } = this.state.quiz; // comptées justes, pour les diplômes de la maîtresse
    const s = (stats[spec.subject ?? 'maths'] ??= { ok: 0, total: 0 });
    s.ok += n;
    s.total += n;
    done({ correct: n, total: n, results: [] });
  }

  _updateAir(dt) {
    if (this.god.life && this.air != null) this.air = this.airMax;
    return super._updateAir(dt);
  }

  // Les objets sont prêtés, jamais donnés : le sac et les quêtes ne connaissent que ceux qu'on a trouvés.
  // Sinon « trouver l'arc » serait fini avant d'avoir commencé, et les habitants raconteraient la suite.
  lent(item) {
    return this.god.items && item !== `stone_${this.place}` && ALL_ITEMS.includes(item); // la pierre d'ici reste à trouver
  }

  has(item) { return super.has(item) || this.lent(item); }

  get means() {
    return Object.create(this.state, { count: { value: (item) => this.state.count(item) || Number(this.lent(item)) } });
  }

  /** Une bombe prêtée : posée, elle ne coûte rien, et les quêtes ne la voient pas. */
  lendBomb(place) {
    const { items } = this.state;
    if (!this.god.items) return place();
    items.bomb = this.state.count('bomb') + 1;
    const ok = place();
    if (ok === false && !--items.bomb) delete items.bomb;
    return ok;
  }

  /** L'outil tenu a pu disparaître. */
  _checkTool() {
    this.state.equipped = this.equipped ?? this.tools()[0] ?? null;
  }

  setPower(id, on) {
    this.god[id] = on;
    if (id === 'items') this._checkTool();
    if (id === 'life' && on) this.state.heal(this.state.maxHp);
    if (id === 'walls' && !on) this._outOfWall();
    this.autosave();
  }

  /** Passe-muraille éteint dans un mur : retour à l'entrée. */
  _outOfWall() {
    const h = this.hero;
    if (this.world.tilemap.rectHitsSolid(h.x, h.y, h.w, h.h)) Object.assign(h, { x: this.entry.x, y: this.entry.y });
  }

  openPowers() {
    const row = (id, icon, label) => ({ group: 'Allumer ou éteindre', icon, label, choices: ON_OFF, value: () => Number(this.god[id]), set: (k) => this.setPower(id, !!k) });
    this.game.scenes.push(new SettingsScene({
      title: 'Super-pouvoirs',
      items: [row('life', 'heart', 'Vie infinie'), row('items', 'bag', 'Tous les objets'), row('quiz', 'bulb', 'Passer les questions'), row('strong', 'sword', 'Coups très forts'), row('walls', 'ghost', 'Passe-muraille')],
    }));
  }

  // ---------------------------------------------------------------- la carte : tout est ouvert
  openWorldMap({ from = null, map = null } = {}) {
    const maps = this.worldMaps;
    const last = this.place ?? this.kept.last;
    const wm = map ?? maps.find((m) => m.nodes.some((n) => n.id === last)) ?? maps[0];
    const other = maps.find((m) => m !== wm);
    const back = () => {
      if (!this.place) return this.quit(); // rien de choisi : retour à l'accueil
      if (from?.back) {
        const ts = this.cfg.tileSize;
        this.hero.x = from.back[0] * ts + 3;
        this.hero.y = from.back[1] * ts + 6;
      }
      this.warping = false;
    };
    this.warping = true;
    this.game.audio.play('menu_ok');
    const open = (n) => ({ ...n, open: null, done: null, fresh: null, openText: this.kept.places[n.id] ? 'Déjà commencé : tu reprends où tu étais' : 'Depuis le début, avec l’équipement qu’il faut' });
    const nodes = wm.nodes.map(open);
    const scene = new WorldMapScene({
      ...wm,
      title: wm.region ? wm.title : 'Tous les mondes',
      nodes,
      state: LIT,
      tokens: null,
      treasures: null,
      current: this.place,
      link: other?.world && { ...other.world, open: null, done: null, openText: 'Une autre carte, toute ouverte aussi' },
      onLink: () => {
        this.game.audio.play('door');
        this.game.scenes.fade(() => this.openWorldMap({ from, map: other }));
      },
      travel: true,
      hero: (cx, ground, size) => {
        const { chars } = this.game.themes.current.sprites;
        chars.draw(this.game.renderer, this.hero.frameName('player_down_0'), cx - size / 2, ground - size, { scale: size / chars.frameW });
      },
      format: (t) => this.format(t),
      onTravel: (node) => {
        this.game.audio.play('door');
        this.game.scenes.fade(() => this.goTo(node));
      },
      onClose: back,
    });
    scene.index = Math.max(0, nodes.findIndex((n) => n.id === last));
    this.game.scenes.push(scene);
  }

  // ---------------------------------------------------------------- menus
  pauseItems(leave) {
    return [
      { label: 'Reprendre', wide: 'go', onSelect: (m) => m.close() },
      { label: 'Changer de monde', icon: 'castle', onSelect: leave(() => this.openWorldMap()) },
      { label: 'Super-pouvoirs', icon: 'sword', onSelect: leave(() => this.openPowers()) },
      { label: 'Recommencer', icon: 'star', note: 'ce monde', onSelect: leave(() => this.askRestart()) },
      { label: 'Quêtes', icon: 'scroll', onSelect: leave(() => this.openQuests()) },
      { label: 'Sac', icon: 'bag', onSelect: leave(() => this.openBag()) },
      ...(this.outsideMap ? [{ label: 'Plan', icon: 'map', onSelect: leave(() => this.openPlan()) }] : []),
      { label: 'Réglages', icon: 'gear', onSelect: leave(() => this.openSettings()) },
      { label: 'Retour à l’accueil', wide: 'plain', icon: 'parents', onSelect: leave(() => this.quit()) },
    ];
  }

  askRestart() {
    this.game.scenes.push(
      new MenuScene({
        title: 'Recommencer ce monde depuis le début ?',
        width: 190,
        items: [
          { label: 'Non', onSelect: (m) => m.close() },
          { label: 'Oui, recommencer', onSelect: (m) => (m.close(), this.game.scenes.fade(() => this.goTo(this.node, { fresh: true }))) },
        ],
      }),
    );
  }

  openParentSpace() {
    this.say('L’Espace parents s’ouvre depuis l’accueil du jeu.');
  }
}

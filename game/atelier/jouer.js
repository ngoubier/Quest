// JOUER UN DONJON — l'aventure habituelle (AdventureScene) sur une seule carte, celle que l'enfant a dessinée.
// Rien ne touche à sa partie. Tout le monde joue avec les mêmes cœurs et les mêmes monstres : on peut comparer les temps.
import { AdventureScene, Boss, Chest, Gate, MomentScene, WorldObject, standardFactory } from '../../gameplay/index.js';
import { placed, toMap } from './plan.js';

const TS = 16;
const HEARTS = 5;
export const clock = (s) => (s < 60 ? `${Math.floor(s)} s` : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`);

/** Le but du donjon : un coffre qui brille. */
class Treasure extends Chest {
  get light() {
    return this.visible ? { r: 44, color: '#ffe27a' } : null;
  }

  talk() {
    this.state.setFlag(`opened:${this.uid}`);
    this.world.game.audio.play('chest');
    this.adv.win();
  }
}

/** Grille qui dit comment l'ouvrir quand on s'y cogne. */
class TalkingGate extends Gate {
  onBump() {
    this.adv.toast(this.props.hint);
  }
}

/** Gardien : une bonne réponse, et il laisse passer pour toujours. */
class Guard extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x, y, w: 16, h: 16, uid, props, solid: true, tags: ['guard'] });
    this.wait = 0;
  }

  added() {
    if (this.state.flag(`guard:${this.uid}`)) this.kill();
  }

  update(dt) {
    this.wait -= dt;
  }

  get verb() {
    return 'talk';
  }

  onBump() {
    this.talk();
  }

  talk() {
    if (this.wait > 0) return;
    this.wait = 1.5;
    this.adv.say('« Halte ! Réponds juste, et je te laisse passer. »', {
      speaker: 'Le Gardien',
      onClose: () => this.adv.quiz({ count: 1, cooldown: 0 }, ({ correct }) => {
        this.wait = 1.5;
        if (!correct) return this.adv.toast('Le Gardien ne bouge pas. Essaie une autre question !');
        this.state.setFlag(`guard:${this.uid}`);
        this.world.game.audio.play('gate_open');
        this.adv.toast('« Bien répondu. Passe ! »');
        this.kill();
      }, 'Le Gardien'),
    });
  }

  draw(r) {
    this.world.game.themes.current.sprites.objects.draw(r, 'seal', this.x, this.y);
  }
}

/** Réglages de l'aventure pour ce donjon. */
export function dungeonConfig(cfg, d) {
  const { bomb } = cfg.items;
  return {
    ...cfg,
    maps: { donjon: toMap(d) },
    startMap: 'donjon',
    quests: [],
    // les bombes trouvées ne s'épuisent pas : on ne peut pas rester coincé
    items: { ...cfg.items, bomb: { ...bomb, showCount: false, tool: (adv, hero) => (adv.state.give('bomb', 2, 2), bomb.tool(adv, hero)) } },
    startItems: {},
    startHp: HEARTS * 2,
    hud: Object.create(cfg.hud, { counters: { value: ['coin', 'key'], enumerable: true } }), // sa hauteur suit toujours l'écran
    factory: standardFactory().register('dungeon_treasure', (s) => new Treasure(s)).register('dungeon_gate', (s) => new TalkingGate(s)).register('dungeon_guard', (s) => new Guard(s)),
    noGoal: placed(d).some((p) => p.thing.boss) ? 'Bats le boss, prends le trésor !' : 'Trouve le trésor !',
    menuItems: (adv) => cfg.menuItems(adv).filter((it) => !it.adventure),
    daily: null, endWhen: null, end: null, moments: null, worldMap: null, colorLoss: null, hidden: null, golden: null, onQuit: null,
  };
}

export class DungeonScene extends AdventureScene {
  noQuestions = true; // le bouclier d'un boss tombe sans question : celles du donjon sont chez les Gardiens

  /** @param {{ profile: object, onEnd: (result: { won: boolean, time: number, falls: number[][] }) => void }} o */
  enter({ profile, onEnd }) {
    this.onEnd = onEnd;
    this.falls = []; // cases du plan où le héros est tombé
    super.enter({ profile: { name: profile.name, age: profile.age, sex: profile.sex } }); // sans identifiant : aucun profil n'est touché
    this.state.recordCombat = () => {}; // pareil pour tous
    const boss = this.world.entities.find((e) => e instanceof Boss);
    this.toasts = [{ text: boss ? 'Bats le boss : le trésor apparaîtra !' : 'Trouve le coffre au trésor !', t: 4 }];
  }

  loadMap(...at) {
    super.loadMap(...at);
    const [px, py] = [10 * TS, 8 * TS]; // une salle, murs compris d'un seul côté
    for (const e of this.world.entities) if (e instanceof Boss) e.home = { x: Math.floor(e.cx / px) * px, y: Math.floor(e.cy / py) * py, w: px + TS, h: py + TS };
    if (this.hero) this.hero.invuln = 2;
  }

  // ---------------------------------------------------------------- rien ne touche à la partie
  autosave() { return true; }
  saveGame() { return false; }
  hasSave() { return false; }
  saveItems() { return []; }
  _offerRecap() { return false; }
  _earnCards() {}

  openQuests() {
    this.say('Trouve le coffre au trésor. Si tu ne peux plus avancer, ouvre le menu et choisis « Revenir au départ » : les blocs et les dalles se remettent en place.', { speaker: 'Ton but' });
  }

  // ---------------------------------------------------------------- à terre, coincé, gagné
  /** Case du plan de l'atelier où se trouve le héros. */
  get spot() {
    const [ox, oy] = this.mapDef.origin;
    return [Math.floor(this.hero.cx / TS) + ox, Math.floor(this.hero.cy / TS) + oy];
  }

  gameOver() {
    if (this.over) return;
    this.over = true;
    this.falls.push(this.spot);
    this.game.scenes.push(new MomentScene(this, {
      title: 'Tu es à terre…', tone: 'night', hero: 'ko', confetti: false, music: 0, sound: 'gameover', name: 'Courage !',
      text: 'Tu repars du départ. Les monstres battus et les portes ouvertes le restent.',
      buttons: [{ label: 'Réessayer', kind: 'go', onSelect: (m) => (m.close(), this.backToStart()) }, { label: 'Arrêter', onSelect: (m) => (m.close(), this.quit()) }],
    }));
  }

  backToStart() {
    this.game.scenes.fade(() => {
      this.state.hp = this.state.maxHp;
      this.over = false;
      this.loadMap('donjon');
    });
  }

  /** Tout comme au début ; le temps et les chutes continuent de compter. */
  startOver() {
    this.game.scenes.fade(() => {
      const st = this.state;
      st.flags = {};
      st.items = {};
      st.equipped = null;
      st.hp = st.maxHp;
      this.loadMap('donjon');
    });
  }

  win() {
    const time = this.state.playTime;
    const n = this.falls.length;
    this.over = true;
    this.game.scenes.push(new MomentScene(this, {
      title: 'Trésor trouvé !', tone: 'gold', icon: 'chest_open', loot: 'icons/coin', name: `Bravo, ${this.state.profile.name} !`, text: this.mapDef.name,
      stats: [{ icon: 'icons/star', value: clock(time), label: 'temps' }, { icon: 'icons/heart', value: String(n), label: n > 1 ? 'chutes' : 'chute' }],
      sound: 'moment_treasure', buttons: [{ label: 'Continuer', kind: 'go', onSelect: () => this._leave(true) }],
    }));
  }

  quit() {
    this._leave(false);
  }

  _leave(won) {
    if (this.left) return;
    this.left = true;
    const result = { won, time: Math.round(this.state.playTime), falls: this.falls };
    this.game.scenes.fade(() => this.onEnd(result));
  }

  pauseItems(leave) {
    return [
      { label: 'Reprendre', wide: 'go', onSelect: (m) => m.close() },
      { label: 'Mon but', icon: 'bulb', onSelect: leave(() => this.openQuests()) },
      { label: 'Revenir au départ', icon: 'map', onSelect: leave(() => this.backToStart()) },
      { label: 'Tout recommencer', icon: 'star', onSelect: leave(() => this.startOver()) },
      { label: 'Réglages', icon: 'gear', onSelect: leave(() => this.openSettings()) },
      { label: 'Arrêter', wide: 'plain', icon: 'castle', onSelect: leave(() => this.quit()) },
    ];
  }
}

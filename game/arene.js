// L'ARÈNE — essayer toutes les armes, tous les pouvoirs et tous les adversaires, sans risque pour la partie.
// C'est l'aventure habituelle (AdventureScene), sur une seule carte (data/arene.js), avec tous les objets :
// rien n'est sauvegardé, un héros à terre se relève aussitôt, les boss baissent leur bouclier sans question.
// Ajouter une arme ou un pouvoir : une ligne dans TOOLS ou POWERS (data/arene.js).
import { Scene, clamp, drawButton, drawClose, drawNight, drawPic, isTall, roundRect, wrapText } from '../engine/index.js';
import { SPIN_TIP } from '../gameplay/AdventureScene.js';
import { AdventureScene, Boss, Buried, Effect, Enemy } from '../gameplay/index.js';
import { ARENA_MAP, BOSSES, BURIED, MONSTERS, POWERS, TOOLS } from './data/arene.js';

const TS = 16;
export const CROWD = 8; // monstres en même temps, au plus

/** Réglages de l'aventure, adaptés à l'Arène. */
export function arenaConfig(cfg) {
  const { bomb } = cfg.items;
  return {
    ...cfg,
    maps: { arene: ARENA_MAP },
    startMap: 'arene',
    quests: [],
    items: { ...cfg.items, bomb: { ...bomb, showCount: false, tool: (adv, hero) => (adv.state.give('bomb', 2, 2), bomb.tool(adv, hero)) } }, // sans limite
    startItems: { bomb: 1, ...Object.fromEntries([...Object.keys(TOOLS), ...Object.keys(POWERS)].map((id) => [id, 1])), potion: 3, cake: 3 },
    startHp: 12,
    regenEvery: 10, // on voit l'effet de la Pierre de Sève sans attendre une minute
    noGoal: 'Choisir mes armes',
    music: (adv, boss) => (boss ? cfg.music(adv, boss) : ['soleil', { tempo: 1.1 }]),
    menuItems: (adv) => cfg.menuItems(adv).filter((it) => !it.adventure),
    // ce qui appartient à l'aventure
    questionBank: null, daily: null, endWhen: null, end: null, moments: null, worldMap: null, colorLoss: null,
  };
}

export class ArenaScene extends AdventureScene {
  noQuestions = true; // un boss touché comme il faut baisse son bouclier

  enter(o = {}) {
    super.enter({ profile: o.profile });
    this.state.recordCombat = () => {}; // la difficulté reste la même tout le long
    this.state.equipped = 'fire_staff';
    this._welcome();
  }

  loadMap(...at) {
    super.loadMap(...at);
    const tm = this.world.tilemap;
    this.secrets = [];
    // relevés sur la carte d'origine : enlever la Pierre d'Aurore referme les passages
    ARENA_MAP.rows.forEach((row, ty) => [...row].forEach((c, tx) => c === 'z' && this.secrets.push({ tx, ty, shut: 'secret_wall' })));
    for (const s of this.secrets) s.open = tm.tileset.def(tm.tileset.id(s.shut)).props.secret;
    BURIED.forEach(({ at: [tx, ty], ...props }) => this.world.add(new Buried({ x: tx * TS, y: ty * TS, uid: `arene:${tx},${ty}`, props })));
  }

  _welcome() {
    this.toasts = [{ text: 'Bienvenue dans l’Arène ! Ici, tu as tout : essaie !', t: 4 }, { text: SPIN_TIP(), t: 5 }];
    for (let k = 0; k < 2; k++) this.addMonster(MONSTERS[0]);
  }

  // ---------------------------------------------------------------- rien ne touche à la partie
  autosave() { return true; }
  saveGame() { return false; }
  hasSave() { return false; }
  saveItems() { return []; }
  _offerRecap() { return false; }

  /** À terre : la vie revient, on continue. */
  gameOver() {
    this.state.heal(this.state.maxHp);
    this.hero.invuln = 2;
    this.game.audio.play('heal');
    this.toast('À terre ! Dans l’Arène, ta vie revient tout de suite.');
  }

  // ---------------------------------------------------------------- menus
  openQuests() {
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new ArenaPanel(this));
  }

  pauseItems(leave) {
    return [
      { label: 'Reprendre', wide: 'go', onSelect: (m) => m.close() },
      { label: 'Choisir', icon: 'sword', onSelect: leave(() => this.openQuests()) },
      { label: 'Tout remettre', icon: 'star', onSelect: leave(() => this.renew()) },
      { label: 'Sac', icon: 'bag', onSelect: leave(() => this.openBag()) },
      { label: 'Réglages', icon: 'gear', onSelect: leave(() => this.openSettings()) },
      { label: 'Quitter l’Arène', wide: 'plain', icon: 'castle', onSelect: leave(() => this.quit()) },
    ];
  }

  // ---------------------------------------------------------------- pouvoirs
  hasPower(id) {
    return this.state.count(id) > 0;
  }

  togglePower(id) {
    if (this.hasPower(id)) this.state.take(id, 1);
    else this.state.give(id, 1);
    if (id === 'stone_marees') this.hero.bubbleWait = 0;
    const open = this.power('reveal');
    const tm = this.world.tilemap;
    for (const s of this.secrets) {
      const box = { x: s.tx * TS, y: s.ty * TS, w: TS, h: TS };
      if (!open && this.world.query(box, (e) => e === this.hero || e.has('enemy')).length) continue; // on ne referme pas un mur sur quelqu'un
      tm.set('ground', s.tx, s.ty, open ? s.open : s.shut);
    }
  }

  // ---------------------------------------------------------------- adversaires
  /** Adversaires debout, sauf les sbires et les doubles d'un boss. */
  get foes() {
    return this.world.entities.filter((e) => e.arena && !e.dead);
  }

  count(kind) {
    return this.foes.filter((e) => e.kind === kind && !(e instanceof Boss)).length;
  }

  /** Une case libre du ring, ni sur le héros ni sur un autre adversaire. */
  _spot() {
    const [x0, y0, x1, y1] = ARENA_MAP.ring;
    const h = this.hero;
    const free = [];
    for (let ty = y0 + 1; ty < y1; ty++) for (let tx = x0 + 1; tx < x1; tx++) {
      const [x, y] = [tx * TS + 8, ty * TS + 8];
      const gap = Math.min(...this.foes.map((e) => Math.hypot(e.cx - x, e.cy - y)), 40);
      free.push({ x: tx * TS, y: ty * TS, far: Math.hypot(h.cx - x, h.cy - y), gap });
    }
    // assez loin pour se préparer, assez près pour être à l'écran
    return free.map((s) => ({ ...s, cost: Math.abs(s.far - 72) + (40 - s.gap) * 2 + Math.random() * 14 })).sort((a, b) => a.cost - b.cost)[0];
  }

  _arrive(e) {
    e.arena = true;
    this.world.add(e);
    this.world.add(new Effect(e.cx, e.cy, { duration: 0.4 }));
    return e;
  }

  /** Renvoie false si le ring est plein. */
  addMonster({ def }) {
    if (this.foes.length >= CROWD) return false;
    const { x, y } = this._spot();
    this._arrive(new Enemy({ x, y, seed: Math.floor(Math.random() * 1e6), ...def }));
    return true;
  }

  /** Un seul boss à la fois, au milieu du ring. */
  addBoss({ def }) {
    this.clearFoes();
    const [x0, y0, x1, y1] = ARENA_MAP.ring;
    const h = this.hero;
    const low = h.cy < ((y0 + y1 + 1) / 2) * TS; // de l'autre côté du héros
    const boss = new Boss({ x: ((x0 + x1) / 2) * TS, y: (low ? y1 - 4 : y0 + 3) * TS, seed: Math.floor(Math.random() * 1e6), ...def });
    boss.home = { x: x0 * TS, y: y0 * TS, w: (x1 - x0 + 1) * TS, h: (y1 - y0 + 1) * TS };
    this._arrive(boss);
  }

  clearFoes() {
    for (const e of this.world.entities) if (e.has('enemy') || e.hostile) e.kill();
  }

  /** Tout comme au début : ateliers, vie, sac, pouvoirs. */
  renew() {
    const st = this.state;
    this.game.scenes.fade(() => {
      const { equipped } = st;
      st.flags = {};
      st.items = { ...this.cfg.startItems };
      st.equipped = equipped;
      st.heal(st.maxHp);
      this.loadMap('arene');
      this._welcome();
      this.toasts = [{ text: 'L’Arène est comme neuve !', t: 2 }];
    });
  }
}

// ------------------------------------------------------------------ choisir ses objets, ses pouvoirs, ses adversaires
const TABS = [
  { id: 'tools', label: 'Objets', help: 'Touche un objet pour le prendre en main.' },
  { id: 'powers', label: 'Pouvoirs', help: 'Allume ou éteins un pouvoir pour voir la différence.' },
  { id: 'monsters', label: 'Monstres', help: `Touche un monstre pour l’ajouter (${CROWD} au plus).` },
  { id: 'bosses', label: 'Boss', help: 'Un seul à la fois. Ici, pas de question.' },
];
let lastTab = 0; // on rouvre là où on était

/** Gauche/Droite, Haut/Bas : se déplacer (tout en haut : les onglets). Action ou toucher : choisir. Annuler : fermer. */
export class ArenaPanel extends Scene {
  constructor(adv) {
    super();
    this.adv = adv;
    this.tab = lastTab;
    this.sel = 0;
    this.onTabs = false;
    this.msg = null;
    this.age = 0;
    this.hits = [];
    this.cols = 1;
  }

  get cards() {
    const { adv } = this;
    const cap = (id) => { const n = adv.itemName(id); return n.charAt(0).toUpperCase() + n.slice(1); };
    switch (TABS[this.tab].id) {
      case 'tools':
        return Object.entries(TOOLS).map(([id, text]) => ({ icon: adv.itemIcon(id), name: cap(id), text, on: adv.equipped === id, go: () => (this.close(), adv.equip(id)) }));
      case 'powers':
        return Object.entries(POWERS).map(([id, text]) => ({ icon: adv.itemIcon(id), name: cap(id), text, power: true, on: adv.hasPower(id), go: () => adv.togglePower(id) }));
      case 'monsters':
        return [
          { pic: 'icons/star', name: 'Vider', small: true, go: () => (adv.clearFoes(), (this.msg = 'Le ring est vide.')) },
          ...MONSTERS.map((m) => ({ icon: `${m.def.sprite}_0`, name: m.name, small: true, n: adv.count(m.kind), go: () => this._add(m) })),
        ];
      default:
        return BOSSES.map((b) => {
          const name = adv.speakerName(b.def.name);
          return { pic: `portraits/${b.sprite}`, name: name.charAt(0).toUpperCase() + name.slice(1), text: b.tip, go: () => (this.close(), adv.addBoss(b)) };
        });
    }
  }

  _add(m) {
    const ok = this.adv.addMonster(m);
    this.msg = ok ? `${m.name} : dans le ring !${m.fast ? ' (monstre rapide)' : ''}` : `Le ring est plein : ${CROWD} adversaires au plus.`;
    if (!ok) this.game.audio.play('menu_no');
  }

  _tab(k) {
    this.tab = lastTab = (k + TABS.length) % TABS.length;
    this.sel = 0;
    this.msg = null;
    this.game.audio.play('menu_move');
  }

  update(dt = 0) {
    const i = this.input;
    if ((this.age += dt) < 0.25) i.consumeTaps(); // double toucher involontaire
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit?.close || i.cancelled() || i.pressed('quests')) {
      i.consume('start');
      i.consume('secondary');
      i.consume('quests');
      return this.close();
    }
    if (hit?.tab !== undefined) return this._tab(hit.tab);
    const cards = this.cards;
    const dx = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    const dy = (i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0);
    if (this.onTabs) {
      if (dx) this._tab(this.tab + dx);
      if (dy > 0) this.onTabs = false;
    } else if (dx) this._move(clamp(this.sel + dx, 0, cards.length - 1));
    else if (dy < 0 && this.sel < this.cols) this.onTabs = true;
    else if (dy) this._move(clamp(this.sel + dy * this.cols, 0, cards.length - 1));
    if (hit) (this.sel = hit.card), (this.onTabs = false);
    if (!hit && !i.validated()) return;
    i.consume('action');
    if (this.onTabs) return void (this.onTabs = false);
    this.game.audio.play('menu_ok');
    cards[this.sel].go();
  }

  _move(k) {
    if (k === this.sel) return;
    this.sel = k;
    this.game.audio.play('menu_move');
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    const m = 5;
    const w = Math.min(r.width - 2 * m, 330);
    const x = (r.width - w) / 2;
    drawNight(r);
    this.hits = [];
    r.text('L’Arène', x + 3, tall ? 9 : 4, { color: '#ffffff', size: tall ? 15 : 11, font: s.titleFont ?? s.font, bold: true });
    const cy = tall ? 17 : 10;
    drawClose(r, x + w - 10, cy, tall ? 9 : 7);
    this.hits.push({ close: true, x: x + w - 24, y: 0, w: 28, h: cy + 13 });
    // onglets
    let y = tall ? 32 : 20;
    const th = tall ? 22 : 15;
    const tw = (w - 3 * 3) / 4;
    TABS.forEach((t, k) => {
      const b = { x: x + k * (tw + 3), y, w: tw, h: th };
      this.hits.push({ tab: k, ...b });
      drawButton(r, b, t.label, { kind: k === this.tab ? 'gold' : 'plain', size: tall ? 8.5 : 8, font: s.font, focus: this.onTabs && k === this.tab, pad: 2 });
    });
    y += th + 5;
    const foot = tall ? 18 : 12;
    const cards = this.cards;
    const small = !!cards[0].small;
    this.cols = small ? (tall ? 5 : Math.max(7, Math.floor(w / 32))) : tall ? 1 : 2;
    const rows = Math.ceil(cards.length / this.cols);
    const gap = small ? 3 : 4;
    const h = Math.min(small ? 40 : 32, (r.height - y - foot - gap * (rows - 1)) / rows);
    const cw = (w - gap * (this.cols - 1)) / this.cols;
    cards.forEach((c, k) => {
      const b = { x: x + (k % this.cols) * (cw + gap), y: y + Math.floor(k / this.cols) * (h + gap), w: cw, h };
      this.hits.push({ card: k, ...b });
      this._card(r, c, b, !this.onTabs && k === this.sel);
    });
    r.fitText(this.msg ?? TABS[this.tab].help, r.width / 2, r.height - foot + (tall ? 4 : 2), w, { color: '#ffffff', size: tall ? 8 : 7, font: s.font, bold: true, align: 'center' });
  }

  _card(r, c, b, focus) {
    const s = this.game.style;
    const { objects } = this.game.themes.current.sprites;
    if (focus) roundRect(r, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, 8, '#ffc53a');
    roundRect(r, b.x, b.y, b.w, b.h, 7, c.on ? '#1f8541' : '#d9b777');
    roundRect(r, b.x, b.y, b.w, b.h - 1.5, 7, c.on ? '#e2f7dc' : c.power ? '#e3dbea' : '#fff7e4');
    const picture = (x, y, size) => (c.pic ? drawPic(r, this.game.pictures?.get(c.pic), x, y, size) : objects.draw(r, c.icon, x, y, { scale: size / 16 }));
    const ink = { color: '#35206b', font: s.font, bold: true };
    if (c.small) {
      const q = Math.min(b.w - 6, b.h - 11);
      picture(b.x + (b.w - q) / 2, b.y + 1.5, q);
      r.fitText(c.name, b.x + b.w / 2, b.y + b.h - 9.5, b.w - 3, { ...ink, size: 6.5, minSize: 4.5, align: 'center' });
      if (!c.n) return;
      roundRect(r, b.x + b.w - 11, b.y - 1, 12, 9, 4.5, '#ef3f5b');
      return r.text(String(c.n), b.x + b.w - 5, b.y + 0.5, { color: '#ffffff', size: 6.5, font: s.font, bold: true, align: 'center' });
    }
    const q = Math.min(22, b.h - 4);
    picture(b.x + 5, b.y + (b.h - 1.5 - q) / 2, q);
    const tx = b.x + q + 10;
    const mark = c.power ? 24 : c.on ? 30 : 0;
    const room = b.x + b.w - 5 - tx - mark;
    const mid = b.y + (b.h - 1.5) / 2;
    // écran couché : une explication longue passe sur deux lignes
    const long = r.measure(c.text, 6, s.font) > room;
    const lines = long ? wrapText(c.text, room, (t) => r.measure(t, 6, s.font)).slice(0, 2) : [c.text];
    r.fitText(c.name, tx, mid - (long ? 13 : 9), room, { ...ink, size: long ? 7.5 : 8.5 });
    lines.forEach((l, k) => r.fitText(l, tx, mid + (long ? -3 + k * 7 : 1), room, { color: '#5e4c7c', size: long ? 6 : 7, minSize: 5, font: s.font }));
    if (!mark) return;
    const mx = b.x + b.w - 5 - mark;
    if (!c.power) return r.text('En main', mx + mark, mid, { color: '#1f8541', size: 6.5, font: s.font, bold: true, align: 'right', baseline: 'middle' });
    // interrupteur
    roundRect(r, mx + 3, mid - 6, 21, 12, 6, c.on ? '#36b35a' : '#a79cb8');
    roundRect(r, mx + (c.on ? 13.5 : 4.5), mid - 4.5, 9, 9, 4.5, '#ffffff');
  }
}

import { Entity } from '../../engine/index.js';
import { check } from '../script/conditions.js';
import { runActions } from '../script/actions.js';
import { Effect } from '../actors/Effect.js';
import { WorldObject } from './objects.js';

// LA MAGIE — les sorts du héros et ce qu'ils réveillent.
// Un sort cherche devant le héros l'objet le plus proche qui a une méthode `onSpell(sort)` ; elle renvoie true si le sort lui va.
// Sorts : 'grow' (Croissance), 'lift' (Lévitation, levitation.js), 'echo' (Écho : les animaux parlent, `echo` d'un Npc, et echo.js). Pour en ajouter un : une couleur dans SPARKS, un texte dans MISS, un objet qui a `tool`.

/** Couleurs des étincelles. */
export const SPARKS = { grow: ['#9aff5a', '#f0ffa8'], star: ['#ffe08a', '#a8f0ff'], shadow: ['#8a5ad8', '#5affd0'], lift: ['#c8a0ff', '#f4e4ff'], potion: ['#ff9ae0', '#ffe0f8'], fox: ['#ffb04a', '#fff0c0'], echo: ['#7ae8ff', '#fff4b8'], stone: ['#b8a890', '#e8dcc4'] };
const MISS = { grow: 'Le sort Croissance ne réveille que les plantes magiques.', lift: 'Le sort Lévitation soulève les rochers gravés d’une plume et les livres envolés.', echo: 'Le sort Écho fait parler les animaux. Ici, personne ne répond.' };
const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const REACH = 46; // portée d'un sort (pixels)

/**
 * Une gerbe d'étincelles : elle ne touche à rien et disparaît toute seule. Dessinée ici en 2D ;
 * la vue 3D lit `dots` (vue3d/etincelles.js). `from` : point de départ (elles volent du héros vers la cible).
 */
export class Sparks extends Entity {
  constructor(x, y, kind, { n = 34, r = 8, h = 14, life = 1, from = null } = {}) {
    super({ x: x - 1, y: y - 1, w: 2, h: 2 });
    this.z = 90;
    this.sparks = true;
    this.t = 0;
    this.life = life;
    this.dots = Array.from({ length: n }, () => {
      const a = Math.random() * 6.28;
      const d = Math.sqrt(Math.random()) * r;
      return { a, tx: x + Math.cos(a) * d, ty: y + Math.sin(a) * d * 0.7, from, h: h * (0.4 + Math.random() * 0.8), wait: Math.random() * life * 0.35, life: life * (0.4 + Math.random() * 0.25), color: SPARKS[kind][Math.floor(Math.random() * 2)], size: 0.6 + Math.random() * 0.8 };
    });
  }

  update(dt) {
    this.t += dt;
    if (this.t >= this.life) this.kill();
  }

  /** Étincelles visibles : appelle put(x, y au sol, hauteur, couleur, force de 0 à 1, taille). */
  each(put) {
    for (const o of this.dots) {
      const q = (this.t - o.wait) / o.life;
      if (q <= 0 || q >= 1) continue;
      const go = o.from ? Math.min(1, q * 1.8) : 1;
      const [x0, y0] = o.from ?? [o.tx, o.ty];
      const sway = Math.sin(q * Math.PI) * 2.5;
      put(x0 + (o.tx - x0) * go + Math.cos(o.a + q * 5) * sway, y0 + (o.ty - y0) * go + Math.sin(o.a + q * 5) * sway * 0.6, (o.from ? 8 : 2) + o.h * (1 - (1 - q) ** 2), o.color, Math.sin(q * Math.PI), o.size);
    }
  }

  draw(r) {
    this.each((x, y, z, color, force, size) => r.withAlpha(Math.min(1, force * 1.4), () => {
      const s = size > 1 ? 2 : 1;
      r.rect(Math.round(x), Math.round(y - z), s, s, color);
    }));
  }
}

/** Lance un sort. Renvoie false si le héros doit encore attendre. */
export const castSpell = (adv, hero, spell) => cast(adv, hero, [spell]);
/** Le bâton des étoiles : il essaie chaque sort sur ce qui est devant, et garde celui qui lui va (jamais sur une plante déjà réveillée). */
export const castAny = (adv, hero) => cast(adv, hero, ['grow', 'lift', 'echo']);

function cast(adv, hero, spells) {
  if (hero.toolCooldown > 0) return false;
  hero.toolCooldown = 0.6;
  const any = spells.length > 1;
  const [dx, dy] = WAYS[hero.facing];
  const at = (e) => {
    const [x, y] = [e.cx - hero.cx, e.cy - hero.cy];
    return { e, far: Math.hypot(x, y), front: x * dx + y * dy };
  };
  const list = adv.world.entities.filter((e) => e.onSpell && !e.dead && !e.asleep && !(any && e.spent)).map(at).filter((o) => o.far < REACH && o.front > -4).sort((a, b) => a.far - b.far);
  // le plus proche à qui un sort va ; sinon, le plus proche tout court
  let spell = null;
  const hit = list.find((o) => (spell = spells.find((s) => o.e.onSpell(s, hero))));
  const near = hit ?? list[0];
  const [x, y] = near ? [near.e.cx, near.e.cy] : [hero.cx + dx * 26, hero.cy + dy * 26];
  adv.world.add(new Sparks(x, y, spell ?? (any ? 'star' : spells[0]), { from: [hero.cx + dx * 6, hero.cy + dy * 6], h: 10, life: 0.9 }));
  adv.game.audio.play('spell');
  if (near && !hit) adv.toast(any ? 'Le bâton hésite... Aucun sort ne va ici.' : MISS[spells[0]]);
  return true;
}

const objects = (e) => e.world.game.themes.current.sprites.objects;
const tall = (e) => e.world.game.themes.current.sprites.boss; // images de 2 cases sur 2
const burst = (e, kind, opts) => e.world.add(new Sparks(e.cx, e.cy, kind, opts));

/** props : { tiles: [[tx, ty]...], to: 'vine_bridge' } — graine de liane : elle change ces cases en passage, pour toujours. */
export class Sprout extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 2, y: y + 4, w: 12, h: 10, uid, props, tags: ['sprout'] });
    this.z = -1;
  }

  get grown() {
    const [x, y] = this.props.tiles[0];
    return this.state.flag(`fill:${this.adv.mapId}:${x},${y}`);
  }

  /** Rien de plus à en tirer (le bâton des étoiles passe au suivant). */
  get spent() {
    return this.grown;
  }

  onSpell(spell) {
    if (this.grown || this.t != null) return true;
    if (spell !== 'grow') return false;
    this.t = 0;
    this.world.game.audio.play('grow');
    return true;
  }

  /** Partie quittée pendant que la liane poussait : elle est entière au retour. */
  added() {
    if (this.grown) for (const [x, y] of this.props.tiles) this.adv.fillTile(x, y, this.props.to);
  }

  /** La liane avance d'une rangée à la fois. Fini : toutes les cases sont mémorisées (AdventureScene.fillTile). */
  update(dt) {
    if (this.t == null) return;
    this.t += dt;
    const { tiles, to } = this.props;
    while (this.t > 0.45 + (this.n ?? 0) * 0.09 && (this.n ?? 0) < tiles.length) {
      const [x, y] = tiles[(this.n = (this.n ?? 0) + 1) - 1];
      this.adv.fillTile(x, y, to);
      this.world.add(new Sparks(x * 16 + 8, y * 16 + 8, 'grow', { n: 14, r: 9, h: 12, life: 1.1 }));
    }
    if (this.n >= tiles.length) this.t = null;
  }

  draw(r) {
    if (!this.grown) objects(this).draw(r, 'vine_seed', this.x - 2, this.y - 4);
  }
}

/**
 * Arbre-lanterne endormi : le sort Croissance le réveille, et il éclaire autour de lui.
 * props : { flag, counter?, of?, seed? } — counter : combien sont réveillés (sur `of`) ; seed : pas encore poussé, sa graine est sous un buisson.
 */
export class LampTree extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 2, y: y + 5, w: 12, h: 10, uid, props, solid: !props.seed, tags: ['lamptree'] });
    this.shadow = 8;
  }

  added() {
    if (!this.lit) return;
    this.solid = true;
    this.world.tilemap.set('ground', Math.floor(this.cx / 16), Math.floor(this.cy / 16), 'floor'); // plus de buisson sur un arbre qui a poussé
  }

  get lit() {
    return this.state.flag(this.props.flag);
  }

  get spent() {
    return this.lit;
  }

  /** Graine encore sous son buisson : on ne la voit pas, et aucun sort ne la trouve. */
  get asleep() {
    if (!this.props.seed || this.lit) return false;
    const { tilemap: tm } = this.world;
    return !!tm.propAt(Math.floor(this.cx / 16), Math.floor(this.cy / 16), 'cuttable');
  }

  get light() {
    return this.lit ? { r: 66, color: '#ffe0a0', dy: -16 } : null;
  }

  canTalk() {
    return !this.lit && !this.asleep;
  }

  get verb() {
    return 'look';
  }

  talk() {
    this.adv.say(this.props.seed ? 'Une graine d’arbre-lanterne. Avec le sort Croissance, elle pousserait en un instant !' : 'Un arbre-lanterne endormi. Le sort Croissance peut le réveiller !');
  }

  onSpell(spell) {
    if (this.lit) return true;
    if (spell !== 'grow') return false;
    const { flag, counter, of } = this.props;
    this.state.setFlag(flag);
    if (counter) this.state.addCounter(counter);
    this.solid = true;
    this.world.game.audio.play('grow');
    burst(this, 'grow', { n: 40, r: 10, h: 26, life: 1.4 });
    burst(this, 'star', { n: 50, r: 16, h: 40, life: 2.2 });
    if (of) this.adv.toast(`L’arbre-lanterne se réveille ! ${this.state.counter(counter)} sur ${of}`);
    this.push();
    return true;
  }

  /** Il vient de grandir : si le héros est dessus, on le pousse juste devant. */
  push() {
    const { hero } = this.adv;
    if (!hero || hero.x >= this.x + this.w || hero.x + hero.w <= this.x || hero.y >= this.y + this.h || hero.y + hero.h <= this.y) return;
    hero.y = this.y + this.h + 1;
  }

  draw(r) {
    if (this.asleep) return;
    if (this.props.seed && !this.lit) return objects(this).draw(r, 'lamp_seed', this.x - 2, this.y - 5);
    tall(this).draw(r, this.lit ? 'lamptree_1' : 'lamptree_0', this.x - 10, this.y + this.h - 31);
  }
}

/** props : { seed: 'objet', flag } — carré de bonne terre : on y plante la graine, un arbre-maison pousse. On s'y repose ensuite. */
export class StarPlot extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 1, y: y + 3, w: 14, h: 12, uid, props, solid: true, tags: ['starplot'] });
  }

  added() {
    if (this.home) this.settle();
  }

  get home() {
    return this.state.flag(this.props.flag);
  }

  get light() {
    return this.home ? { r: 44, color: '#ffd890', dy: -8 } : null;
  }

  /** La maison prend plus de place que la graine. */
  settle() {
    this.x -= 8;
    this.w = 30;
    this.shadow = 14;
  }

  get verb() {
    return this.home || this.state.count(this.props.seed) ? 'use' : 'look';
  }

  talk() {
    const { adv, state } = this;
    if (this.home) {
      const tired = state.hp < state.maxHp;
      if (tired) (state.heal(state.maxHp), adv.game.audio.play('heal'));
      return adv.say(tired ? 'Ta maison sent bon la mousse et le miel. Tu te reposes un peu... Te voilà en pleine forme !' : 'Ta maison dans l’arbre. Il y a un petit lit, une lampe ronde et une pile de livres.');
    }
    if (!state.count(this.props.seed)) return adv.say('Un carré de très bonne terre. Que pourrait-on y planter ?');
    if (this.t == null) this.plant();
  }

  plant() {
    this.t = 0;
    this.state.take(this.props.seed, 1);
    this.world.game.audio.play('grow');
    burst(this, 'grow', { n: 50, r: 12, h: 24, life: 1.6 });
  }

  update(dt) {
    if (this.t == null) return;
    this.t += dt;
    if (this.t < 0.8) return;
    this.t = null;
    this.state.setFlag(this.props.flag);
    this.settle();
    LampTree.prototype.push.call(this);
    burst(this, 'star', { n: 80, r: 26, h: 44, life: 2.4 });
    this.world.game.audio.play('secret');
  }

  draw(r) {
    if (this.home) tall(this).draw(r, 'starhouse', this.x - 1, this.y + this.h - 31);
    else objects(this).draw(r, this.t == null ? 'soil_plot' : 'vine_seed', this.x - 1, this.y - 3);
  }
}

/**
 * Quelqu'un apparaît au loin, parle, puis disparaît dans la fumée. Une seule fois.
 * props : { sprite, name, say, flag, when?, near? } — near : distance du héros (pixels) à laquelle il se montre.
 */
export class Apparition extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 3, y: y + 8, w: 10, h: 8, uid, props, tags: ['apparition'] });
    this.shadow = 7;
    this.visible = false;
  }

  smoke() {
    this.world.game.audio.play('boss_smoke');
    this.world.add(new Effect(this.cx, this.cy - 4));
    burst(this, 'shadow', { n: 60, r: 12, h: 30, life: 1.5 });
  }

  update(dt) {
    const { adv, props, state } = this;
    const { hero } = adv;
    if (state.flag(props.flag)) return void (this.visible = false);
    if (this.t == null) {
      if (!hero || hero.show || adv.warping || !check(props.when, state) || Math.hypot(hero.cx - this.cx, hero.cy - this.cy) > (props.near ?? 112)) return;
      this.t = 0;
      this.smoke();
    }
    this.t += dt;
    this.visible = this.t > 0.15;
    if (this.t < 0.9 || this.talking) return;
    this.talking = true;
    runActions([{ say: props.say }], adv.actionContext({ speaker: props.name, portrait: props.sprite }), () => {
      this.smoke();
      this.visible = false;
      state.setFlag(props.flag);
    });
  }

  draw(r) {
    this.world.game.themes.current.sprites.chars.draw(r, `${this.props.sprite}_down_0`, this.x - 3, this.y - 8);
  }
}

/** La Grande Lanterne, à la cime de la tour. props : { flag } — éteinte ; elle s'allume, dans une gerbe d'étoiles, quand le drapeau se lève. */
export class Beacon extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x - 4, y: y + 2, w: 24, h: 13, uid, props, solid: true, tags: ['beacon'] });
    this.shadow = 12;
  }

  get lit() {
    return this.state.flag(this.props.flag);
  }

  get light() {
    return this.lit ? { r: 110, color: '#ffe6a0', dy: -20 } : null;
  }

  get verb() {
    return 'look';
  }

  talk() {
    this.adv.say(this.lit ? 'La Grande Lanterne. On doit la voir de tout Sylvelune !' : 'Une immense lanterne, froide et éteinte. Autrefois, elle devait éclairer toute la forêt.');
  }

  added() {
    this.was = this.lit;
  }

  update() {
    if (this.was || !this.lit) return;
    this.was = true;
    for (const [n, r, h, life] of [[60, 14, 40, 1.6], [90, 40, 60, 2.6], [90, 80, 50, 3.2]]) burst(this, 'star', { n, r, h, life });
    this.world.camera?.shake(2, 0.4);
  }

  draw(r) {
    tall(this).draw(r, this.lit ? 'beacon_1' : 'beacon_0', this.x - 4, this.y + this.h - 31);
  }
}

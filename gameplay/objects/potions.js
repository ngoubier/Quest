import { runActions } from '../script/actions.js';
import { check } from '../script/conditions.js';
import { Chest, WorldObject } from './objects.js';
import { Sparks } from './magic.js';
import { BrewScene } from '../ui/BrewScene.js';
import { Hideout, uncovered } from './Hideout.js';

// LES POTIONS — le chaudron, où l'on mesure soi-même, et l'effet de la potion de lynx.
// Les recettes sont des données (cfg.items n'en sait rien) : voir data/sylve.js.

/**
 * Chaudron. props : { recipes: [{ id, name, icon, color, when?, needs: { objet: nombre }, parts, tables, gives, count?, max?, after? }], idle, empty }
 *   when : la recette n'est proposée que si la condition est vraie ; needs : ce qu'il faut avoir cueilli (pris seulement si c'est réussi) ;
 *   parts, tables : voir ui/brew.js ; gives, count : la potion obtenue ; after : actions qui suivent.
 */
export class Cauldron extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 1, y: y + 3, w: 14, h: 12, uid, props, solid: true, tags: ['cauldron'] });
    this.shadow = 9;
    this.wait = 0;
  }

  get light() {
    return { r: 46, color: '#ff9ad0', dy: -4 };
  }

  get verb() {
    return 'use';
  }

  talk() {
    const { adv, state, props } = this;
    const known = props.recipes.filter((r) => check(r.when, state));
    if (!known.length) return adv.say(props.idle);
    if (known.length === 1) return this.brew(known[0]);
    runActions([{ ask: 'Quelle potion veux-tu préparer ?', choices: [...known.map((r) => ({ label: r.name, do: [{ call: () => this.brew(r) }] })), { label: 'Rien pour l’instant', do: [] }] }], adv.actionContext({ speaker: 'Le grimoire' }));
    return state;
  }

  brew(recipe) {
    const { adv, state } = this;
    if (recipe.max && state.count(recipe.gives) >= recipe.max) return adv.say(`Tu en as déjà ${recipe.max}. Range-les bien, et reviens quand tu en auras bu une !`);
    const miss = Object.entries(recipe.needs).filter(([item, n]) => state.count(item) < n);
    if (miss.length) return adv.say(`Le chaudron est prêt, mais il te manque : ${miss.map(([item, n]) => `${n - state.count(item)} ${adv.itemName(item, n - state.count(item) > 1)}`).join(' et ')}.`);
    adv.game.scenes.push(new BrewScene({ recipe, age: state.profile?.age ?? 8, turn: state.counter(`brew:${recipe.id}`), onDone: (ok) => ok && this.done(recipe) }));
  }

  done(recipe) {
    const { adv, state } = this;
    for (const [item, n] of Object.entries(recipe.needs)) state.take(item, n);
    state.addCounter(`brew:${recipe.id}`);
    this.world.add(new Sparks(this.cx, this.cy, 'potion', { n: 70, r: 9, h: 40, life: 2 }));
    runActions([{ give: recipe.gives, count: recipe.count ?? 1, announce: true }, ...(recipe.after ?? [])], adv.actionContext());
  }

  update(dt) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.7;
    this.world.add(new Sparks(this.cx, this.cy - 2, 'potion', { n: 3, r: 5, h: 16, life: 1.3 }));
  }

  draw(r) {
    this.world.game.themes.current.sprites.objects.draw(r, 'magic_cauldron', this.x - 1, this.y - 3);
  }
}

const LYNX = 90; // secondes

/** Yeux de lynx : pendant un moment, des étincelles mènent au trésor caché le plus proche, et tous ceux de la carte brillent. */
export class LynxEyes extends WorldObject {
  constructor() {
    super({ x: 0, y: 0, w: 1, h: 1, tags: ['lynx'] });
    this.visible = false;
    this.left = LYNX;
    this.wait = 0;
  }

  /** Les trésors qu'on n'a pas encore trouvés ici : leur cachette, ou leur coffre. */
  static targets(world) {
    const { state } = world.adv;
    return world.entities.filter((e) => !e.dead && ((e instanceof Hideout && !state.flag(uncovered(e.props.item))) || (e instanceof Chest && /^tresor:/.test(e.uid) && !e.opened && !world.entities.some((h) => h instanceof Hideout && !h.dead && h.props.item === e.props.item))));
  }

  update(dt) {
    if ((this.left -= dt) <= 0) return this.kill();
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.9;
    const { hero } = this.adv;
    const far = (e) => Math.hypot(e.cx - hero.cx, e.cy - hero.cy);
    const list = LynxEyes.targets(this.world).sort((a, b) => far(a) - far(b));
    if (!list.length) return this.kill();
    for (const e of list) this.world.add(new Sparks(e.cx, e.cy, 'star', { n: 16, r: 9, h: 26, life: 1.4 }));
    const [e] = list;
    const d = far(e);
    for (let k = 1; k <= 5 && k * 15 < d - 8; k++) this.world.add(new Sparks(hero.cx + ((e.cx - hero.cx) / d) * k * 15, hero.cy + ((e.cy - hero.cy) / d) * k * 15, 'star', { n: 3, r: 2, h: 5, life: 0.7 + k * 0.12 }));
  }
}

/** Boire la potion de lynx (objet du sac : `use`). Rien n'est bu s'il n'y a rien à trouver. */
export function drinkLynx(adv) {
  const n = LynxEyes.targets(adv.world).length;
  if (!n) return (adv.toast('Tes moustaches ne sentent rien : aucun trésor caché ici.'), false);
  for (const e of adv.world.entities) if (e instanceof LynxEyes) e.kill();
  adv.world.add(new LynxEyes());
  adv.game.audio.play('heal');
  return `Tu vois comme un lynx ! ${n > 1 ? `${n} trésors cachés brillent` : 'Un trésor caché brille'} par ici. Suis les étincelles.`;
}

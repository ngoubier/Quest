import { WorldObject } from '../objects/objects.js';
import { Sparks } from '../objects/magic.js';
import { Effect } from './Effect.js';
import { DIRS } from '../../engine/index.js';

// CHANGER DE FORME — le sort Métamorphose (petit renard) et la potion de plume.
// Certaines cases ne portent que les plus légers : propriété de tuile `needs` ('fox' : nénuphar ; 'feather' : vase).
// Elles arrêtent tout le monde, sauf qui les a dans `treads` (World.isBlocked). La plume passe aussi sur les nénuphars.
//   renard : il marche sur les nénuphars, entre dans les terriers, et les monstres le remarquent à peine ; pas d'épée.
//   vent : la potion de pierre rend si lourd que les bourrasques (case `needs: 'stone'`) ne poussent plus.
//   plume : on flotte un moment au-dessus de la vase ; à la fin, on se retrouve sur la dernière terre ferme.

export const FOX_SPEED = 90;
export const FEATHER = 16; // secondes
export const STONE = 16; // secondes
const SOON = 5; // on prévient quand il reste ce temps-là
const DIVE = 0.95; // secondes sous terre

/** Ce que le héros peut fouler en ce moment. */
export const treadsOf = (hero, fox = hero.fox) => ({ fox: !!fox || hero.feather > 0, feather: hero.feather > 0, stone: hero.stone > 0 });
const holds = (hero, treads) => !hero.world.tilemap.rectNeeds?.(hero.x, hero.y, hero.w, hero.h, treads);
const puff = (hero, kind = 'fox') => {
  hero.world.add(new Effect(hero.cx, hero.cy - 4));
  hero.world.add(new Sparks(hero.cx, hero.cy, kind, { n: 46, r: 10, h: 24, life: 1.2 }));
};

/** Le sort : en renard, puis de nouveau soi. Renvoie false s'il faut attendre. */
export function changeShape(adv, hero) {
  if (hero.toolCooldown > 0 || hero.dive) return false;
  hero.toolCooldown = 0.5;
  if (hero.fox) return turnBack(hero), true;
  if (hero.ride) return adv.toast('Un renard sur une licorne ? Descends d’abord !'), true;
  if (adv.mapDef?.underwater) return adv.toast('Un renard sous l’eau ? Mauvaise idée !'), true;
  hero.fox = true;
  hero.attack = hero.windup = null;
  adv.game.audio.play('morph');
  puff(hero);
  if (!adv.state.flag('foxed')) {
    adv.state.setFlag('foxed');
    adv.toast('Te voilà en renard ! Appuie sur Action, sans rien devant toi, pour redevenir toi.');
  }
  return true;
}

/** Redevient soi. `force` : sans rien vérifier ni montrer (changement de lieu). Renvoie false si l'endroit ne le porterait pas. */
export function turnBack(hero, force = false) {
  if (!hero.fox) return true;
  if (!force && !holds(hero, treadsOf(hero, false))) {
    hero.adv.toast('Pas ici : sans tes pattes de renard, tu tomberais à l’eau !');
    return false;
  }
  hero.fox = false;
  if (force) return true;
  hero.adv.game.audio.play('morph');
  puff(hero);
  return true;
}

/** Potion de plume (objet du sac : `use`). */
export function drinkFeather(adv) {
  const { hero } = adv;
  if (adv.mapDef?.underwater) return adv.toast('Sous l’eau, tu flottes déjà !'), false;
  hero.feather = FEATHER;
  adv.game.audio.play('lift');
  puff(hero, 'lift');
  return 'Tu es aussi {g:léger|légère} qu’une plume ! Même la vase te porte... mais pas longtemps. File !';
}

/** Potion de pierre (objet du sac : `use`). */
export function drinkStone(adv) {
  const { hero } = adv;
  hero.stone = STONE;
  adv.game.audio.play('push');
  puff(hero, 'stone');
  return 'Tu te sens lourd comme un rocher ! Le vent ne te pousse plus... mais pas longtemps. En avant !';
}

/** Ce que font les deux potions en s'usant : étincelles, puis ce qu'on dit à la fin (surpris au mauvais endroit, ou non). */
const DRUNK = {
  feather: { sparks: 'lift', soon: 'légèreté', off: 'La potion ne fait plus effet... Plouf ! Te revoilà sur la terre ferme.', over: 'La potion de plume ne fait plus effet.' },
  stone: { sparks: 'stone', soon: 'force', off: 'La potion ne fait plus effet... Le vent te ramène d’où tu viens !', over: 'La potion de pierre ne fait plus effet.' },
};

/** À chaque instant : les potions s'usent, et on retient la dernière terre ferme. */
export function shapeTick(hero, dt) {
  const { adv, world } = hero;
  if (!hero.landed) {
    // partie reprise sur un nénuphar ou au milieu de la vase
    hero.landed = true;
    if (!holds(hero, treadsOf(hero))) {
      if (holds(hero, { fox: true }) && adv.has('spell_fox')) hero.fox = true;
      else ashore(hero);
    }
  }
  for (const [id, d] of Object.entries(DRUNK)) {
    if (!(hero[id] > 0)) continue;
    const before = hero[id];
    hero[id] -= dt;
    hero.puff = (hero.puff ?? 0) - dt;
    if (hero.puff <= 0) {
      hero.puff = hero[id] < SOON ? 0.18 : 0.4;
      world.add(new Sparks(hero.cx, hero.cy + 2, d.sparks, { n: 4, r: 6, h: 8, life: 0.8 }));
    }
    if (before > SOON && hero[id] <= SOON) adv.toast(`Plus que ${SOON} secondes de ${d.soon} !`);
    if (hero[id] < SOON && Math.ceil(before) !== Math.ceil(hero[id])) adv.game.audio.play('menu_move');
    if (hero[id] > 0) continue;
    hero[id] = 0;
    if (!holds(hero, treadsOf(hero))) {
      adv.toast(d.off);
      ashore(hero);
    } else adv.toast(d.over);
  }
  if (holds(hero, {})) hero.dry = { x: hero.x, y: hero.y };
}

/** Hauteur du flottement (pixels). */
export const floating = (hero) => (hero.feather > 0 ? 3 + Math.sin(hero.world.game.time * 4) * 1.2 : 0);

/** Retour à la dernière terre ferme, sinon à la plus proche. */
function ashore(hero) {
  const { world, adv } = hero;
  world.add(new Effect(hero.cx, hero.cy));
  adv.game.audio.play('fall');
  let to = hero.dry;
  if (!to) {
    const ts = world.tilemap.tileSize;
    const [tx, ty] = [Math.floor(hero.cx / ts), Math.floor(hero.cy / ts)];
    let best = Infinity;
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
      const [px, py] = [(tx + x) * ts + 3, (ty + y) * ts + 6];
      const d = x * x + y * y;
      if (d >= best || !world.tilemap.inBounds(tx + x, ty + y) || world.tilemap.propAt(tx + x, ty + y, 'pit') || world.isBlocked(px, py, hero.w, hero.h, { treads: {} })) continue;
      best = d;
      to = { x: px, y: py };
    }
  }
  if (to) Object.assign(hero, to);
  hero.slide = hero.glide = null;
}

/**
 * Terrier : un renard y entre et ressort par celui qui a le même `link`.
 * props : { link, out: 'up' | 'down' | 'left' | 'right' (côté où l'on sort), shutBy?: 'drapeau' }
 * shutBy : bouché tant que le drapeau est baissé. Le premier passage depuis l'autre bout le lève : un raccourci.
 */
export class Burrow extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 1, y: y + 2, w: 14, h: 13, uid, props, solid: true, tags: ['burrow'] });
  }

  get shut() {
    return !!this.props.shutBy && !this.state.flag(this.props.shutBy);
  }

  get other() {
    return this.world.entities.find((e) => e !== this && e instanceof Burrow && e.props.link === this.props.link);
  }

  get verb() {
    return this.adv.hero?.fox && !this.shut ? 'enter' : 'look';
  }

  talk(hero) {
    if (this.shut) return this.adv.say('Un terrier. Il est bouché par des pierres, de l’intérieur. Quelqu’un pourrait l’ouvrir... depuis l’autre bout.');
    if (!hero.fox) return this.adv.say(this.adv.has('spell_fox') ? 'Un terrier tout rond, juste à la taille d’un renard. Lance le sort Métamorphose !' : 'Un terrier tout rond. Tu es bien trop {g:grand|grande} pour y entrer...');
    this.enter(hero);
  }

  /** Poussé du museau : le renard entre sans appuyer. */
  onBump(hero) {
    if (hero.fox && !this.shut) this.enter(hero);
  }

  enter(hero) {
    const { other } = this;
    if (!other || hero.dive) return;
    hero.dive = { t: 0, from: this, to: other };
    hero.attack = hero.slide = hero.glide = null;
    this.adv.game.audio.play('dig');
    this.world.add(new Effect(this.cx, this.cy + 4));
  }

  /** Là où l'on se retrouve en sortant. */
  get exit() {
    const d = DIRS[this.props.out ?? 'down'];
    return { x: this.cx - 5 + d.x * 14, y: this.cy - 4 + d.y * 13 };
  }

  draw(r) {
    this.world.game.themes.current.sprites.objects.draw(r, this.shut ? 'burrow_shut' : 'burrow', this.x - 1, this.y - 2);
  }
}

/** Sous terre : on ne voit plus le renard, il glisse vers l'autre bout. Renvoie true tant qu'il y est. */
export function diveTick(hero, dt) {
  const { dive } = hero;
  if (!dive) return false;
  const k = Math.min(1, (dive.t += dt) / DIVE);
  const s = k * k * (3 - 2 * k);
  const a = dive.from;
  const b = dive.to.exit;
  hero.x = a.x + (b.x - a.x) * s;
  hero.y = a.y + (b.y - a.y) * s;
  if (k < 1) return true;
  hero.dive = null;
  hero.facing = dive.to.props.out ?? 'down';
  const { shutBy } = dive.to.props;
  if (shutBy && !hero.adv.state.flag(shutBy)) {
    hero.adv.state.setFlag(shutBy);
    hero.adv.toast('Tu pousses les pierres du museau : le terrier est ouvert dans les deux sens !');
  }
  hero.adv.game.audio.play('dig');
  hero.world.add(new Effect(hero.cx, hero.cy));
  return true;
}


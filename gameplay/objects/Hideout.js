import { rectsOverlap } from '../../engine/index.js';
import { WorldObject, Chest } from './objects.js';
import { Effect } from '../actors/Effect.js';

// CACHETTES — ce qui recouvre un trésor. Le bon outil l'ouvre (une fois pour toutes), et un coffre apparaît.
//   leaves : buisson à baies dorées, un coup d'épée (ou n'importe quoi de plus fort)
//   ice    : bloc de glace, le bâton de feu
//   rock   : rocher fissuré, une bombe
//   mound  : terre remuée, la pelle (on marche dessus)
// L'épée ne suffit pas : on dit quel outil il faudrait.
// Images : hide_<cachette>, ou hide_<cachette>_<look> selon le lieu.

const NEED = {
  ice: 'Quelque chose brille dans la glace... Il faudrait du feu !',
  rock: 'Ce rocher est fissuré. Il faudrait une bombe !',
  mound: 'La terre a été remuée ici. Il faudrait une pelle !',
};

export const uncovered = (item) => `found:${item}`;

export class Hideout extends WorldObject {
  /** props : { item, cover, look? } */
  constructor({ x, y, props }) {
    const flat = props.cover === 'mound';
    super({ x: x + 1, y: y + (flat ? 2 : 4), w: 14, h: flat ? 13 : 11, uid: `hide:${props.item}`, props, tags: ['hideout'] });
    if (flat) this.z = -800;
    else this.shadow = 7;
    this.hint = 0;
    this.t = (x + y) % 4;
  }

  added() {
    if (this.state.flag(uncovered(this.props.item))) this.kill();
  }

  update(dt) {
    this.t += dt;
    this.hint -= dt;
    // Partie sauvegardée juste ici : la cachette attend que le héros soit parti pour lui barrer la route.
    if (!this.solid && this.props.cover !== 'mound') this.solid = !(this.adv.hero && rectsOverlap(this, this.adv.hero));
  }

  _open(sound) {
    if (this.dead) return;
    this.state.setFlag(uncovered(this.props.item));
    this.world.add(new Effect(this.cx, this.cy, { duration: 0.35 }));
    this.world.game.audio.play(sound);
    this.kill();
  }

  _need() {
    if (this.hint > 0) return;
    this.hint = 2.5;
    this.world.game.audio.play('boss_shield');
    this.adv.toast(NEED[this.props.cover]);
  }

  onSwordHit() {
    if (this.props.cover === 'leaves') this._open('hit');
    else this._need();
  }

  onProjectile(p) {
    const { cover } = this.props;
    if (cover === 'mound') return false;
    if (p.hostile) return true;
    if (cover === 'leaves' || (cover === 'ice' && p.kind === 'fire')) this._open('gate_open');
    else this._need();
    return true;
  }

  onBomb() {
    if (this.props.cover === 'rock' || this.props.cover === 'leaves') this._open('gate_open');
  }

  onDig() {
    if (this.props.cover === 'mound') this._open('dig');
  }

  draw(r) {
    const { objects } = this.world.game.themes.current.sprites;
    const { cover, look } = this.props;
    const y = this.y - (cover === 'mound' ? 2 : 4);
    objects.draw(r, `hide_${cover}${look ? `_${look}` : ''}`, this.x - 1, y);
  }
}

/** Pose les trésors d'une carte (cfg.hidden) : la cachette, et le coffre qu'elle recouvre. */
export function placeHidden(adv, world, mapId, tileSize) {
  for (const t of adv.cfg.hidden?.list ?? []) {
    if (t.map !== mapId) continue;
    const [x, y] = [t.at[0] * tileSize, t.at[1] * tileSize];
    if (!t.wall) world.add(new Hideout({ x, y, props: t }));
    world.add(new Chest({ x, y, uid: `tresor:${t.item}`, props: { item: t.item, appearWhen: t.wall ? `blast:${mapId}:${t.wall}` : uncovered(t.item), after: () => rewards(adv, t) } }));
  }
}

/** Ce qui suit la découverte : des pièces, combien il en reste ici, et un cœur de vie pour le dernier du monde. */
function rewards(adv, t) {
  const { list, coins, placeName } = adv.cfg.hidden;
  const left = list.filter((o) => o.world === t.world && !adv.state.count(o.item)).length;
  const place = placeName(t.world);
  const got = `Un trésor caché ! Il y avait aussi ${coins} {ws:coin}.`;
  if (left) return [{ give: 'coin', count: coins }, { say: `${got} ${left > 1 ? `Il reste ${left} trésors cachés` : 'Il reste un trésor caché'} ici : ${place}.` }];
  return [{ give: 'coin', count: coins }, { say: `${got} Tu as trouvé les 3 trésors cachés de ce monde : ${place} !` }, { give: 'heart_container', announce: true }];
}

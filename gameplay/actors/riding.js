import { Npc, npcAnims } from '../objects/objects.js';
import { Sparks } from '../objects/magic.js';

// MONTURE — un animal que l'on apprivoise, puis que l'on monte.
//   parler à l'animal apprivoisé : monter ; Action sans rien devant : descendre ; un outil peut l'appeler (callMount).
//   À dos de monture : on va plus vite, rien ne blesse, et un monstre touché s'envole ; pas de coup d'épée.
// Le héros garde sa place et sa taille : l'animal quitte le monde le temps de la promenade, puis revient là où l'on descend.

export const RIDE_SPEED = 112;

/** Personnage que l'on peut monter. props : ceux d'un Npc, et { tame: 'drapeau', tameSprite, tameName? } */
export class Mount extends Npc {
  constructor(o) {
    super(o);
    this.tags.add('mount');
    this.wild = this.props;
  }

  get tamed() {
    return this.state.flag(this.props.tame);
  }

  get spot() {
    return ['x', 'y'].map((k) => `${this.uid}:${k}`);
  }

  added() {
    if (!this.tamed) return;
    this.wear();
    const [x, y] = this.spot.map((k) => this.state.counter(k));
    if (!x || this.world.tilemap.rectHitsSolid?.(x, y, this.w, this.h)) return;
    this.x = x;
    this.y = y;
  }

  wear() {
    this.props = { ...this.wild, sprite: this.wild.tameSprite, name: this.wild.tameName ?? this.wild.name };
    this.anim = npcAnims(this.props.sprite);
  }

  update(dt) {
    if (this.tamed && this.props === this.wild) {
      this.wear();
      this.world.game.audio.play('switch');
      this.world.add(new Sparks(this.cx, this.cy, 'star', { n: 90, r: 14, h: 44, life: 2.4 }));
    }
    if (this.tamed && !this.placed) this.makeRoom();
    super.update(dt);
  }

  /** Partie reprise alors que l'on était en selle : l'animal se décale, pour ne pas coincer le héros. */
  makeRoom() {
    this.placed = true;
    const { hero } = this.world.adv;
    const over = (x, y) => hero && Math.abs(hero.x - x) < 12 && Math.abs(hero.y - y) < 12;
    if (!over(this.x, this.y)) return;
    const side = [[16, 0], [-16, 0], [0, -16], [0, 16]].find(([dx, dy]) => !over(hero.x + dx, hero.y + dy) && !this.world.isBlocked(hero.x + dx, hero.y + dy, this.w, this.h, this));
    if (side) (this.x = hero.x + side[0]), (this.y = hero.y + side[1]);
  }

  get verb() {
    return this.tamed ? 'ride' : 'talk';
  }

  talk(hero) {
    if (!this.tamed || hero.ride) return super.talk(hero);
    mountUp(hero, this);
  }

  /** Retient l'endroit où il attend : il y sera au retour. Jamais devant une porte. */
  rest(x, y) {
    if (this.world.adv.warps?.some(({ rect: r }) => Math.abs(r.x - x) < 40 && Math.abs(r.y - y) < 40)) return;
    this.spot.forEach((k, i) => this.state.setCounter(k, [x, y][i]));
  }
}

export function mountUp(hero, mount) {
  const { world, adv } = hero;
  hero.ride = mount;
  hero.rideT = 0;
  hero.windup = null;
  world.remove(mount);
  world.game.audio.play('grow');
  world.add(new Sparks(hero.cx, hero.cy, 'star', { n: 40, r: 12, h: 30, life: 1.4 }));
  if (!adv.state.flag('rode')) {
    adv.state.setFlag('rode');
    adv.toast('Au galop ! Pour descendre, appuie sur Action quand il n’y a rien devant toi.');
  }
}

/** Descend : la monture reste là, le héros passe à côté. `force` : même s'il n'y a pas la place (changement de lieu). */
export function dismount(hero, force = false) {
  const { world, ride } = hero;
  if (!ride) return false;
  const side = [[0, 13], [14, 0], [-14, 0], [0, -13]].find(([dx, dy]) => !world.isBlocked(hero.x + dx, hero.y + dy, hero.w, hero.h, hero));
  if (!side && !force) return void world.adv.toast('Il n’y a pas la place de descendre ici.');
  hero.ride = null;
  Object.assign(ride, { x: hero.x, y: hero.y, facing: hero.facing });
  ride.home = { x: ride.x - 32, y: ride.y - 32, w: 80, h: 80 };
  if (side) (hero.x += side[0]), (hero.y += side[1]);
  world.add(ride);
  ride.x = hero.x - (side?.[0] ?? 0);
  ride.y = hero.y - (side?.[1] ?? 0);
  ride.rest(ride.x, ride.y);
  return true;
}

/** Pendant la promenade : traînée d'étincelles, et la monture retient où elle est. */
export function rideTick(hero, dt, moving) {
  if ((hero.rideT -= dt) > 0) return;
  hero.rideT = moving ? 0.14 : 0.6;
  if (moving) hero.world.add(new Sparks(hero.cx, hero.cy + 2, 'star', { n: 4, r: 6, h: 9, life: 0.9 }));
  if (!hero.world.isBlocked(hero.x, hero.y, hero.w, hero.h, hero)) hero.ride.rest(hero.x, hero.y);
}

/** Appelle la monture (flûte) : elle accourt et on monte. `far` : ce qu'on dit si elle n'est pas dans ce lieu. */
export function callMount(adv, hero, { sound = 'flute', far }) {
  if (hero.toolCooldown > 0) return false;
  hero.toolCooldown = 1;
  adv.game.audio.play(sound);
  adv.world.add(new Sparks(hero.cx, hero.cy, 'star', { n: 16, r: 6, h: 26, life: 1.2 }));
  if (hero.ride) return true;
  const [mount] = adv.world.byTag('mount').filter((m) => m.tamed);
  if (!mount) return adv.toast(far), true;
  adv.world.add(new Sparks(mount.cx, mount.cy, 'star', { n: 40, r: 12, h: 30, life: 1.2 }));
  mountUp(hero, mount);
  return true;
}

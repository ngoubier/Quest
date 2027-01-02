import { Pickup, Chest, LightDoor, Npc, Sign, PuzzleTable, PushBlock, PressurePlate, Gate, LockedDoor, Lever, TileSwitch, StrayPet, Brazier, IceWall, Target, CrystalSwitch, Spikes, ArrowTrap, Crumble, Buried, Statue, Drum, Post, Geyser } from './objects.js';
import { Sprout, LampTree, StarPlot, Apparition, Beacon } from './magic.js';
import { Boulder, FlyingBook } from './levitation.js';
import { CloudSheep } from './echo.js';
import { Cauldron } from './potions.js';
import { Mount } from '../actors/riding.js';
import { Burrow } from '../actors/shape.js';
import { Ring } from '../actors/Hook.js';
import { Boss } from '../actors/Boss.js';
import { Enemy } from '../actors/Enemy.js';

// Fabrique d'objets : associe un TYPE (nom de marqueur sur la carte) à un constructeur.
// C'est le pont entre les données des cartes (ASCII aujourd'hui, éditeur Tiled demain)
// et les entités du jeu. Un jeu peut enregistrer ses propres types.

export class ObjectFactory {
  constructor() {
    this.types = new Map();
  }

  register(type, create) {
    this.types.set(type, create);
    return this;
  }

  has(type) {
    return this.types.has(type);
  }

  /** @param spec { type, x, y, tx, ty, uid, props } */
  create(spec, adv) {
    const make = this.types.get(spec.type);
    if (!make) throw new Error(`Type d'objet inconnu : "${spec.type}"`);
    return make(spec, adv);
  }
}

/** Fabrique avec tous les objets standard du gameplay. */
export function standardFactory() {
  const f = new ObjectFactory();
  f.register('pickup', (s) => new Pickup(s));
  f.register('chest', (s) => new Chest(s));
  f.register('lightdoor', (s) => new LightDoor(s));
  f.register('npc', (s) => new Npc(s));
  f.register('sign', (s) => new Sign(s));
  f.register('puzzletable', (s) => new PuzzleTable(s));
  f.register('block', (s) => new PushBlock(s));
  f.register('plate', (s) => new PressurePlate(s));
  f.register('gate', (s) => new Gate(s));
  f.register('locked', (s) => new LockedDoor(s));
  f.register('lever', (s) => new Lever(s));
  f.register('tileswitch', (s) => new TileSwitch(s));
  f.register('pet', (s) => new StrayPet(s));
  f.register('brazier', (s) => new Brazier(s));
  f.register('icewall', (s) => new IceWall(s));
  f.register('target', (s) => new Target(s));
  f.register('crystal', (s) => new CrystalSwitch(s));
  f.register('spikes', (s) => new Spikes(s));
  f.register('arrowtrap', (s) => new ArrowTrap(s));
  f.register('crumble', (s) => new Crumble(s));
  f.register('buried', (s) => new Buried(s));
  f.register('statue', (s) => new Statue(s));
  f.register('drum', (s) => new Drum(s));
  f.register('ring', (s) => new Ring(s));
  f.register('post', (s) => new Post(s));
  f.register('geyser', (s) => new Geyser(s));
  f.register('sprout', (s) => new Sprout(s));
  f.register('lamptree', (s) => new LampTree(s));
  f.register('starplot', (s) => new StarPlot(s));
  f.register('apparition', (s) => new Apparition(s));
  f.register('beacon', (s) => new Beacon(s));
  f.register('boulder', (s) => new Boulder(s));
  f.register('flybook', (s) => new FlyingBook(s));
  f.register('cloudsheep', (s) => new CloudSheep(s));
  f.register('cauldron', (s) => new Cauldron(s));
  f.register('burrow', (s) => new Burrow(s));
  f.register('mount', (s) => new Mount(s));
  f.register('boss', (s) => new Boss({ x: s.x, y: s.y, uid: s.uid, seed: s.tx * 31 + s.ty, ...s.props }));
  f.register('enemy', (s) => new Enemy({ x: s.x, y: s.y, uid: s.uid, seed: s.tx * 31 + s.ty, ...s.props }));
  return f;
}

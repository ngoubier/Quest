import { Sprout, Sparks } from './magic.js';
import { runActions } from '../script/actions.js';

// ÉCHO — le sort qui fait comprendre les animaux.
// Un personnage qui a `echo` (des règles comme `dialogue`) répond quand on lui lance le sort : voir Npc (objects.js).
// Ici : le mouton-nuage, qui, une fois compris, souffle un pont de nuages.

/**
 * props : { tiles: [[tx, ty]...], to: 'cloud', rest: [tx, ty], name, say: [textes], done: 'texte' }
 * rest : la case où il s'installe quand le pont est fait. Les cases sont mémorisées, comme pour une liane.
 */
export class CloudSheep extends Sprout {
  constructor(spec) {
    super(spec);
    this.solid = true;
    this.shadow = 7;
    this.z = 0;
    this.up = 0;
  }

  added() {
    super.added();
    if (this.grown) this.settle();
  }

  settle() {
    const [x, y] = this.props.rest;
    this.x = x * 16 + 2;
    this.y = y * 16 + 4;
    this.up = 0;
    this.solid = true;
  }

  get verb() {
    return 'talk';
  }

  /** Un mouton a toujours quelque chose à dire. */
  get spent() {
    return false;
  }

  canTalk() {
    return this.t == null && !this.chatting;
  }

  talk() {
    const { adv, props } = this;
    if (this.grown) return adv.say(props.done, { speaker: props.name, portrait: 'mouton' });
    adv.say(this.state.count('spell_echo') ? 'Bêêê ? Il regarde les nuages, puis il te regarde. Avec le sort Écho, tu saurais ce qu’il raconte !' : 'Bêêê ? On dirait qu’il veut te dire quelque chose. Mais quoi ?', { speaker: 'Un mouton-nuage', portrait: 'mouton' });
  }

  onSpell(spell) {
    if (this.t != null || this.chatting) return true;
    if (spell !== 'echo') return false;
    if (this.grown) return this.talk(), true;
    this.chatting = true;
    runActions([{ say: this.props.say }], this.adv.actionContext({ speaker: this.props.name, portrait: 'mouton' }), () => {
      this.chatting = false;
      this.t = 0;
      this.solid = false;
      this.world.game.audio.play('lift');
    });
    return true;
  }

  /** Il vole au-dessus du pont qu'il souffle, puis il se pose de l'autre côté. */
  update(dt) {
    if (this.t == null) return;
    super.update(dt);
    const { tiles, rest } = this.props;
    const [x, y] = this.t == null ? rest : tiles[Math.min(tiles.length, Math.max(1, this.n ?? 1)) - 1];
    this.up += (12 - this.up) * Math.min(1, dt * 6);
    this.x += (x * 16 + 2 - this.x) * Math.min(1, dt * 7);
    this.y += (y * 16 + 4 - this.y) * Math.min(1, dt * 7);
    if (this.t != null) return;
    this.world.add(new Sparks(rest[0] * 16 + 8, rest[1] * 16 + 8, 'echo', { n: 40, r: 12, h: 22, life: 1.4 }));
    this.settle();
    const { hero } = this.adv;
    if (hero && hero.x < this.x + this.w && hero.x + hero.w > this.x && hero.y < this.y + this.h && hero.y + hero.h > this.y) hero.y = this.y + this.h + 1;
  }

  draw(r) {
    this.world.game.themes.current.sprites.chars.draw(r, 'mouton_down_0', this.x - 2, this.y - 6 - Math.round(this.up));
  }
}

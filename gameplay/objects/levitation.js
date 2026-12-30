import { WorldObject, Pickup } from './objects.js';
import { check } from '../script/conditions.js';
import { Sparks } from './magic.js';

// LÉVITATION — le sort qui soulève : les rochers gravés, et les livres envolés.
// Un rocher s'envole tout droit devant le héros, de `far` cases au plus, et se pose sur la plus lointaine où il y a la place.
// Il passe au-dessus de l'eau, des trous et des buissons, jamais au-dessus des murs et des arbres.

const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const FLY = 1.5; // secondes de vol
const HIGH = 22; // hauteur du vol (pixels)
const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const objects = (e) => e.world.game.themes.current.sprites.objects;

/**
 * Rocher gravé d'une plume. Son poids enfonce une dalle (étiquette « heavy »).
 * props : { far?: 3, keep?: bool, hides?: 'objet' } — keep : il reste où on l'a posé (sinon il revient à sa place quand on
 * revient sur la carte : une énigme ne peut pas se bloquer) ; hides : ce qui pousse dessous, à nouveau à chaque visite.
 */
export class Boulder extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x, y, w: 16, h: 16, uid, props, solid: true, tags: ['boulder', 'heavy'] });
    this.home = [x, y];
    this.shadow = 9;
    this.up = 0; // hauteur au-dessus du sol (pixels)
  }

  added() {
    const { state, uid } = this;
    if (!this.props.keep || !state.flag(`moved:${uid}`)) return;
    this.x = state.counter(`${uid}:x`);
    this.y = state.counter(`${uid}:y`);
  }

  get verb() {
    return 'look';
  }

  canTalk() {
    return this.t == null;
  }

  talk() {
    this.adv.say(this.state.count('spell_lift')
      ? 'Un rocher magique, bien trop lourd à pousser. Lance le sort Lévitation : il s’envolera tout droit devant toi.'
      : 'Un énorme rocher. Une plume est gravée dessus, et elle brille. Il faudrait un sort pour le soulever...');
  }

  /** Case (en pixels) où le rocher se poserait s'il partait dans cette direction, ou null. */
  landing([dx, dy]) {
    const { world, adv } = this;
    const tm = world.tilemap;
    const ts = tm.tileSize;
    let best = null;
    for (let i = 1; i <= (this.props.far ?? 3); i++) {
      const [x, y] = [this.x + dx * ts * i, this.y + dy * ts * i];
      const [tx, ty] = [Math.round(x / ts), Math.round(y / ts)];
      if (!tm.inBounds(tx, ty)) break;
      const low = ['low', 'pit', 'cuttable'].some((p) => tm.propAt(tx, ty, p));
      if (low) continue;
      if (tm.isSolidTile(tx, ty)) break;
      const area = { x: x + 1, y: y + 1, w: ts - 2, h: ts - 2 };
      const busy = world.query(area, (e) => e !== this && (e.solid || ['hero', 'npc', 'pickup', 'enemy', 'chest', 'hideout'].some((t) => e.has(t)))).length;
      const door = adv.warps?.some(({ rect: r }) => x < r.x + r.w && x + ts > r.x && y < r.y + r.h && y + ts > r.y);
      if (!busy && !door) best = [x, y];
    }
    return best;
  }

  onSpell(spell, hero) {
    if (this.t != null) return true;
    if (spell !== 'lift') return false;
    this.t = 0;
    this.from = [this.x, this.y];
    this.to = this.landing(WAYS[hero?.facing ?? 'up']);
    this.solid = false;
    this.tags.delete('heavy');
    this.world.game.audio.play('lift');
    return true;
  }

  update(dt) {
    if (this.t == null) return;
    const { from, to } = this;
    const k = (this.t += dt) / FLY;
    this.up = HIGH * (ease(k / 0.3) - ease((k - 0.75) / 0.25)) * (to ? 1 : 0.5);
    if (to) {
      const go = ease((k - 0.25) / 0.5);
      this.x = from[0] + (to[0] - from[0]) * go;
      this.y = from[1] + (to[1] - from[1]) * go;
    }
    if ((this.wait = (this.wait ?? 0) - dt) <= 0) {
      this.wait = 0.12;
      this.world.add(new Sparks(this.cx, this.cy, 'lift', { n: 7, r: 9, h: 10, life: 0.8 }));
    }
    if (k >= 1) this.land();
  }

  /** Posé. Si quelqu'un est passé dessous pendant le vol, on le pousse juste devant. */
  land() {
    const { world, adv, state, uid } = this;
    this.t = null;
    this.up = 0;
    [this.x, this.y] = this.to ?? this.from;
    this.solid = true;
    this.tags.add('heavy');
    const { hero } = adv;
    if (hero && hero.x < this.x + this.w && hero.x + hero.w > this.x && hero.y < this.y + this.h && hero.y + hero.h > this.y) hero.y = this.y + this.h + 1;
    world.game.audio.play('push');
    world.camera?.shake(2, 0.2);
    if (!this.to) return void adv.toast('Il n’y a pas la place de le poser par là. Essaie d’un autre côté !');
    if (this.props.keep) {
      state.setCounter(`${uid}:x`, this.x);
      state.setCounter(`${uid}:y`, this.y);
      state.setFlag(`moved:${uid}`);
    }
    if (this.props.hides && !this.shown) {
      this.shown = true;
      world.add(new Pickup({ x: this.home[0], y: this.home[1], uid: null, props: { item: this.props.hides, persist: false } }));
      world.game.audio.play('secret');
    }
  }

  draw(r) {
    objects(this).draw(r, 'rune_rock', this.x, this.y - this.up);
  }
}

/**
 * Livre envolé : il plane trop haut pour l'attraper, le sort Lévitation le fait redescendre dans les mains du héros.
 * props : { item, when } — when : condition pour qu'il soit là (la quête est commencée).
 */
export class FlyingBook extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 3, y: y + 5, w: 10, h: 10, uid, props, tags: ['flybook'] });
    this.shadow = 5;
    this.up = HIGH;
    this.phase = (x * 3 + y) % 7;
  }

  added() {
    if (this.state.flag(`taken:${this.uid}`)) this.kill();
    else this.visible = this.here;
  }

  get here() {
    return check(this.props.when, this.state);
  }

  get asleep() {
    return !this.here;
  }

  get verb() {
    return 'look';
  }

  canTalk() {
    return this.here && this.t == null;
  }

  talk() {
    this.adv.toast('Un livre plane, trop haut pour l’attraper. Le sort Lévitation saura le faire descendre !');
  }

  onSpell(spell) {
    if (this.t != null) return true;
    if (spell !== 'lift') return false;
    this.t = 0;
    this.world.game.audio.play('lift');
    this.world.add(new Sparks(this.cx, this.cy, 'lift', { n: 24, r: 8, h: 26, life: 1.1 }));
    return true;
  }

  update(dt) {
    this.visible = this.here;
    if (this.t == null) return void (this.up = HIGH + Math.sin(this.world.game.time * 1.6 + this.phase) * 1.5);
    const { hero } = this.adv;
    const k = ease((this.t += dt) / 0.9);
    this.up = HIGH * (1 - k * 0.7);
    this.x += (hero.cx - 5 - this.x) * Math.min(1, dt * 6 * k);
    this.y += (hero.cy - 5 - this.y) * Math.min(1, dt * 6 * k);
    if (this.t < 1) return;
    this.adv.collect(this.props.item, 1, { feedback: true, force: true });
    this.state.setFlag(`taken:${this.uid}`);
    this.kill();
  }

  draw(r) {
    const { objects: o } = this.world.game.themes.current.sprites;
    o.draw(r, 'fly_book', this.x - 3, this.y - 5 - Math.round(this.up));
  }
}

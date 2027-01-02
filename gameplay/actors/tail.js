import { Entity } from '../../engine/index.js';
import { clearPath } from './Hook.js';

// FILATURE : suivre quelqu'un sans se faire voir, et le tonneau pour se cacher.
//  - Suspect : il suit sa route, s'arrête, se retourne. Son regard est un éventail dessiné au sol, coupé par les murs.
//  - Le héros dans l'éventail remplit la jauge de méfiance ; dans un tonneau ET immobile, il passe inaperçu.
//  - Repéré, ou distancé trop longtemps : on reprend au dernier tournant (jamais depuis le début).

export const SIGHT = 92; // portée du regard (pixels)
const HALF = 0.5; // demi-angle (radians)
const FILL = 0.75; // secondes dans le regard avant d'être repéré
const LOST = 190; // plus loin que cela, on perd sa trace
const PATIENCE = 8; // secondes
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Entre dans le tonneau, ou en sort. */
export function toggleBarrel(hero) {
  hero.barrel = !hero.barrel;
  hero.game.audio.play(hero.barrel ? 'barrel_in' : 'barrel_out');
  if (hero.barrel) hero.adv.state.setFlag('barrel_used');
  return true;
}

export class Suspect extends Entity {
  /** props : { route: [{ at: [x, y], wait?, look?: 'down' | …, say?, save? }], sprite, onSeen(), onLost(), onDone(), onTurn(i) } */
  constructor({ tile = 16, ...props }) {
    const [tx, ty] = props.route[0].at;
    super({ x: tx * tile + 3, y: ty * tile + 5, w: 10, h: 8, tags: ['suspect'] });
    Object.assign(this, { props, tile, next: 1, back: 0, wait: 1.2, alarm: 0, far: 0, angle: 0, goal: 0, t: 0, thought: null });
    this.shadow = 6;
    this.face(props.route[1].at);
    this.angle = this.goal;
  }

  face([tx, ty]) {
    this.goal = Math.atan2(ty * this.tile + 9 - this.cy, tx * this.tile + 8 - this.cx);
  }

  /** Direction pour la vue 3D. */
  get aim() {
    return { x: Math.cos(this.angle), y: Math.sin(this.angle) };
  }

  /** L'éventail du regard : des rayons arrêtés par les murs. Un rayon tous les 4 degrés. */
  get fan() {
    if (this.done) return null;
    const n = 15;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = this.angle - HALF + (2 * HALF * i) / (n - 1);
      let d = 8;
      while (d < SIGHT && clearPath(this.world, { x: this.cx + Math.cos(a) * (d - 6), y: this.cy + Math.sin(a) * (d - 6) }, { x: this.cx + Math.cos(a) * (d + 6), y: this.cy + Math.sin(a) * (d + 6) })) d += 6;
      pts.push([this.cx + Math.cos(a) * d, this.cy + Math.sin(a) * d]);
    }
    return { x: this.cx, y: this.cy, pts, heat: this.alarm };
  }

  sees(hero) {
    const [dx, dy] = [hero.cx - this.cx, hero.cy - this.cy];
    const d = Math.hypot(dx, dy);
    if (d > SIGHT) return false;
    if (d > 14 && Math.abs(wrap(Math.atan2(dy, dx) - this.angle)) > HALF) return false;
    return clearPath(this.world, { x: this.cx, y: this.cy }, { x: hero.cx, y: hero.cy });
  }

  update(dt) {
    this.t += dt;
    const { hero } = this.world.adv;
    const { route } = this.props;
    if (this.done || this.frozen) return;
    this.angle += wrap(this.goal - this.angle) * Math.min(1, dt * 5);
    const moving = Math.hypot(hero.x - (this.hx ?? hero.x), hero.y - (this.hy ?? hero.y)) > 0.05;
    this.hx = hero.x; this.hy = hero.y;
    this.stillFor = moving ? 0 : (this.stillFor ?? 0) + dt;
    const inView = this.sees(hero);
    const hidden = hero.barrel && this.stillFor > 0.12;
    if (inView && !hidden) this.alarm += dt / FILL;
    else this.alarm = Math.max(0, this.alarm - dt * 0.7);
    if (inView && hidden) {
      if (!this.puzzled) this.props.onPuzzled?.();
      this.puzzled = 1.6;
    } else if (this.puzzled) this.puzzled = Math.max(0, this.puzzled - dt);
    this.thought = this.alarm > 0.05 ? '!' : this.puzzled ? '?' : null;
    if (this.alarm >= 1) return this._caught('onSeen');
    this.far = Math.hypot(hero.cx - this.cx, hero.cy - this.cy) > LOST ? this.far + dt : 0;
    if (this.far > 2 && !this.warned) this.props.onFar?.();
    this.warned = this.far > 2;
    if (this.far > PATIENCE) return this._caught('onLost');
    if (this.alarm > 0.05) return void (this.goal = Math.atan2(hero.cy - this.cy, hero.cx - this.cx)); // un bruit ? il s'arrête et regarde
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) this.face(route[this.next].at);
      return;
    }
    const to = route[this.next];
    const [gx, gy] = [to.at[0] * this.tile + 3, to.at[1] * this.tile + 5];
    const [dx, dy] = [gx - this.x, gy - this.y];
    const d = Math.hypot(dx, dy);
    const step = (this.props.speed ?? 34) * dt;
    this.face(to.at);
    if (d > step) return void ((this.x += (dx / d) * step), (this.y += (dy / d) * step));
    this.x = gx; this.y = gy;
    if (to.save) this.back = this.next;
    if (to.say) this.props.onSay?.(to.say);
    this.props.onTurn?.(this.next);
    if (++this.next >= route.length) {
      this.done = true;
      return this.props.onDone?.();
    }
    this.wait = to.wait ?? 0;
    if (to.look != null) this.goal = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[to.look];
    else this.face(route[this.next].at);
  }

  _caught(how) {
    this.frozen = true;
    this.props[how]?.();
  }

  /** Reprend au dernier tournant gardé ; renvoie où mettre le héros. */
  rewind() {
    const { route } = this.props;
    const at = route[this.back];
    Object.assign(this, { x: at.at[0] * this.tile + 3, y: at.at[1] * this.tile + 5, next: this.back + 1, wait: 2, alarm: 0, far: 0, frozen: false, puzzled: 0 });
    this.face(route[this.next].at);
    this.angle = this.goal;
    return at.hero;
  }

  draw(r) {
    const { chars, objects } = this.world.game.themes.current.sprites;
    void chars;
    objects.draw(r, `${this.props.sprite}_${Math.floor(this.t * 5) % 2}`, this.x - 3, this.y - 8);
    if (this.fan && !r.noGround) {
      const c = r.ctx;
      const f = this.fan;
      c.save();
      c.fillStyle = f.heat > 0.05 ? 'rgba(255,90,60,.35)' : 'rgba(255,226,120,.28)';
      c.beginPath();
      c.moveTo(f.x, f.y);
      for (const [x, y] of f.pts) c.lineTo(x, y);
      c.fill();
      c.restore();
    }
    if (!this.thought) return;
    // une pastille au-dessus de sa tête : « ? » intrigué, « ! » méfiant (elle grossit)
    const c = r.ctx;
    const [x, y, big] = [this.cx, this.y - 17, 5.5 + Math.min(1, this.alarm) * 2.5];
    c.save();
    c.beginPath();
    c.arc(x, y, big, 0, 7);
    c.fillStyle = this.thought === '!' ? '#e8432e' : '#fff6e4';
    c.fill();
    c.restore();
    r.text(this.thought, x, y - big * 0.72, { color: this.thought === '!' ? '#ffffff' : '#2b1757', size: big * 1.5, bold: true, align: 'center', font: this.world.game.style.titleFont });
  }
}

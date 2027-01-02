import { DIRS } from '../../engine/index.js';
import { Projectile } from './Projectile.js';
import { Effect } from './Effect.js';
import { WorldObject } from '../objects/objects.js';

// GRAPPIN : un crochet au bout d'une corde.
//  - sur un anneau (objet 'ring', tag 'anchor') : il tire le héros par-dessus le vide ;
//  - sur un monstre : il le ramène, étourdi ; au-dessus d'un trou, le monstre tombe ;
//  - sur un objet à ramasser : il le rapporte.
// Le tir vise tout seul l'anneau ou le monstre le plus proche de l'axe (AIM_HELP) : au doigt, viser juste est difficile.
// La corde : `rope` ({ from, to } en pixels, h = hauteur), dessinée ici en 2D et par vue3d/corde.js en 3D.

export const HOOK_RANGE = 116;
const AIM_HELP = 0.62; // radians de chaque côté de l'axe
const PULL = 190; // pixels par seconde, quand il tire le héros
const HAND = 9; // hauteur de la main et de l'anneau
const RING = 15;

const tileAt = (w, x, y) => [Math.floor(x / w.tilemap.tileSize), Math.floor(y / w.tilemap.tileSize)];
const overPit = (w, x, y) => !!w.tilemap.propAt(...tileAt(w, x, y), 'pit');

/** Rien de plein entre deux points (les tuiles basses, comme le vide, laissent passer). */
export function clearPath(world, a, b) {
  const tm = world.tilemap;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5);
  for (let i = 1; i < n; i++) {
    const t = tileAt(world, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n);
    if (tm.isSolidTile(...t) && !tm.propAt(...t, 'low')) return false;
  }
  return true;
}

/** Ce que le crochet attraperait maintenant, ou null. */
export function hookTarget(hero) {
  const d = hero.aim ?? DIRS[hero.facing];
  const axis = Math.atan2(d.y, d.x);
  let best = null;
  for (const e of hero.world.entities) {
    if (e.dead || !(e.has('anchor') || (e.has('enemy') && e.kind !== 'boss' && e.sink == null))) continue;
    const far = Math.hypot(e.cx - hero.cx, e.cy - hero.cy);
    if (far < 20 || far > HOOK_RANGE) continue;
    const a = Math.atan2(e.cy - hero.cy, e.cx - hero.cx) - axis;
    const off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (off > AIM_HELP || !clearPath(hero.world, { x: hero.cx, y: hero.cy }, { x: e.cx, y: e.cy })) continue;
    const cost = off * 90 + far * 0.35;
    if (!best || cost < best.cost) best = { e, cost };
  }
  return best?.e ?? null;
}

export class Hook extends Projectile {
  constructor({ hero, target }) {
    const d = target ? { x: target.cx - hero.cx, y: target.cy - hero.cy } : hero.aim;
    super({ x: hero.cx, y: hero.cy, dir: d, kind: 'grappin', speed: 290, range: HOOK_RANGE + 6, owner: hero });
    this.mode = 'out'; // 'out', puis 'pull' (il tire le héros) ou 'back' (il revient, avec ce qu'il tient)
    this.held = null;
    this.hero = hero;
    this.target = target;
  }

  get rope() {
    const h = this.hero;
    return { from: { x: h.cx, y: h.cy, h: HAND + (h.up || 0) }, to: { x: this.cx, y: this.cy, h: this.mode === 'pull' ? RING : HAND } };
  }

  update(dt) {
    this.t += dt;
    const { hero } = this;
    if (!hero || hero.dead || hero.world !== this.world) return this.kill();
    if (this.mode === 'pull') return void (hero.reel || this.kill());
    if (this.mode === 'back') return this._back(dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.left -= Math.hypot(this.vx, this.vy) * dt;
    for (const e of this.world.query({ x: this.x - 3, y: this.y - 3, w: 12, h: 12 }, (o) => o !== this && o !== hero && !o.has('projectile'))) {
      if (e.has('anchor')) {
        if (e === this.target) return this._pull(e);
        continue; // un anneau qu'il ne vise pas : la corde passe à côté
      }
      if (e.has('pickup') && !e.hidden && !e.carrier) return this._hold(e);
      if (e.has('enemy')) return e.kind === 'boss' ? this._clang() : this._hold(e);
      if (e.solid) return this._clang();
    }
    if (this._hitsWall()) return this._clang();
    if (this.left <= 0) this.mode = 'back';
  }

  _clang() {
    this.world.game.audio.play('hook_miss');
    this.world.add(new Effect(this.cx, this.cy, { duration: 0.18 }));
    this.mode = 'back';
  }

  _pull(ring) {
    const spot = ring.landing(this.hero);
    if (!spot) return this._clang();
    this.mode = 'pull';
    this.x = ring.cx - this.w / 2;
    this.y = ring.cy - this.h / 2;
    ring.ring = 0.5;
    this.world.game.audio.play('hook_grab');
    this.hero.startReel(spot, PULL);
  }

  _hold(e) {
    this.held = e;
    this.mode = 'back';
    if (e.has('pickup')) e.carrier = this;
    else {
      e.stun(9);
      e.hooked = true;
      this.world.game.audio.play('hit');
    }
  }

  _back(dt) {
    const { hero, held } = this;
    const [dx, dy] = [hero.cx - this.cx, hero.cy - this.cy];
    const d = Math.hypot(dx, dy);
    const foe = held && !held.has('pickup') && !held.dead ? held : null;
    if (d < (foe ? 19 : 9)) return this.kill();
    const v = foe ? 150 : 260;
    this.x += (dx / d) * v * dt;
    this.y += (dy / d) * v * dt;
    if (!foe) return;
    foe.x = this.cx - foe.w / 2;
    foe.y = this.cy - foe.h / 2;
    if (overPit(this.world, foe.cx, foe.y + foe.h)) {
      // plus de sol sous lui
      this.held = null;
      foe.hooked = false;
      foe.sink = 0;
      this.world.game.audio.play('fall');
      hero.adv.toast('Et hop, dans le vide !');
    }
  }

  kill() {
    const { held } = this;
    if (held?.has('pickup')) held.carrier = null;
    else if (held && !held.dead) {
      held.hooked = false;
      held.stunned = 1.4; // le temps de donner un coup d'épée
    }
    super.kill();
  }

  draw(r) {
    const { objects } = this.world.game.themes.current.sprites;
    if (!r.noGround) {
      const { from, to } = this.rope;
      for (let i = 0; i <= 14; i++) r.rect(Math.round(from.x + ((to.x - from.x) * i) / 14), Math.round(from.y - 6 + ((to.y - from.y) * i) / 14), 1, 1, '#d8b070');
    }
    objects.draw(r, 'grappin_0', this.x - 5, this.y - 5);
  }
}

/** L'anneau sur son poteau. Il brille quand le grappin peut l'atteindre. */
export class Ring extends WorldObject {
  constructor({ x, y, uid, props }) {
    super({ x: x + 4, y: y + 7, w: 8, h: 8, uid, props, solid: true, tags: ['anchor'] });
    this.shadow = 4;
    this.ring = 0;
  }

  /** Où le héros se pose : contre le poteau, du côté d'où il vient ; jamais au-dessus du vide. */
  landing(hero) {
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    const [tx, ty] = tileAt(this.world, this.cx, this.cy);
    const free = (x, y) => x >= 0 && y >= 0 && x < tm.width && y < tm.height && !tm.isSolidTile(x, y) && !tm.propAt(x, y, 'pit');
    const spots = [[0, 1], [1, 0], [-1, 0], [0, -1]]
      .filter(([a, b]) => free(tx + a, ty + b))
      .map(([a, b]) => ({ x: (tx + a) * ts + 3, y: (ty + b) * ts + (b < 0 ? 4 : 5) }))
      .sort((p, q) => Math.hypot(p.x - hero.x, p.y - hero.y) - Math.hypot(q.x - hero.x, q.y - hero.y));
    return spots[0] ?? null;
  }

  update(dt) {
    this.ring = Math.max(0, this.ring - dt);
    const { adv } = this;
    this.lit = adv.equipped === 'grappin' && !adv.hero.reel && hookTarget(adv.hero) === this;
  }

  draw(r) {
    this.world.game.themes.current.sprites.objects.draw(r, this.lit ? 'anneau_lit' : 'anneau', this.x - 4, this.y - 8);
  }
}

/** Comportement d'un monstre qui ne s'avance pas au-dessus du vide. */
export const careful = (behavior) => (e, dt) => {
  const { x, y } = e;
  behavior(e, dt);
  if (overPit(e.world, e.cx, e.y + e.h) || overPit(e.world, e.x, e.y + e.h) || overPit(e.world, e.x + e.w, e.y + e.h)) (e.x = x), (e.y = y);
};

// GESTES du héros et des monstres : pencher, se tasser, s'étirer. Seulement en réponse à une action, jamais au repos.
// poseOf(e) donne la pose du moment ; withPose la dessine en 2D, la vue 3D (game/vue3d/actors.js) l'applique au modèle.
// Le dessin seul change : les zones de collision et les dégâts restent les mêmes. Coupé sans les effets (?fx=0).
import { Entity, SpriteSheet } from '../../engine/index.js';
import { juiceOn, defeatFx } from './juice.js';
import { Effect } from './Effect.js';

const { PI, sin, cos, min, max, exp, abs, hypot } = Math;
const part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const bump = (t, a, b) => sin(PI * part(t, a, b));
const out = (k) => 1 - (1 - k) ** 3;

/** Durée (s) : coup d'épée qui s'avance, choc du héros, choc d'un monstre, fin d'une course. */
export const LUNGE = 0.3;
export const REEL = 0.45;
export const JOLT = 0.5;
export const HALT = 0.25;
/** Glissade sur la glace : temps pour prendre la pose, temps pour se redresser à l'arrêt. */
const GLIDE_IN = 0.14;
const GLIDE_OUT = 0.26;
/** Temps que prend un monstre pour se tasser avant de foncer : l'enfant le voit venir. */
export const BRACE = 0.3;
/** Le héros lève son trésor ce temps-là avant que le message s'affiche, puis baisse les bras. */
export const SHOW = 0.8;
export const SHOW_END = 1;

/** Fait avancer les gestes en cours (appelé par Actor.updateStatus). */
export function tickPose(e, dt) {
  if (e.lunge && (e.lunge.t += dt) >= LUNGE) e.lunge = null;
  if (e.react && (e.react.t += dt) >= (e.has('hero') ? REEL : JOLT)) e.react = null;
  if (e.halt > 0) e.halt -= dt;
  const g = e.glide;
  if (g) {
    g.t += dt;
    if (g.stop != null && (g.stop += dt) >= GLIDE_OUT) e.glide = null;
  }
}

/** À quel point le héros est en pose de glissade (0 : debout, 1 : il glisse). */
export const gliding = (e) => (e.glide ? out(part(e.glide.t, 0, GLIDE_IN)) * (1 - part(e.glide.stop ?? 0, 0, GLIDE_OUT)) : 0);


/** Bras levés du héros (0 à 1) pendant qu'il montre un trésor. */
export const raised = (e) => (e.show ? out(part(e.show.t, 0.05, 0.3)) * (1 - part(e.show.t, SHOW, SHOW_END)) : 0);

/**
 * Pose du moment, ou null au repos : décalage au sol (x, y) et en hauteur (z) en pixels, étirements (sx, sy),
 * et (tx, ty) = de combien il penche vers la droite et vers le bas de l'écran (radians).
 */
export function poseOf(e) {
  if (e.fall) return e.fall();
  if (!e.lunge && !e.react && !e.show && !e.brace && !e.charge && !(e.tense > 0) && !(e.halt > 0) && !e.glide) return null;
  if (!juiceOn(e.world)) return null;
  const p = { x: 0, y: 0, z: 0, sx: 1, sy: 1, tx: 0, ty: 0 };
  const lean = (d, k) => ((p.tx += d.x * k), (p.ty += d.y * k));
  if (e.lunge) {
    const k = bump(e.lunge.t, 0, LUNGE);
    p.x += e.lunge.x * k * 5;
    p.y += e.lunge.y * k * 5;
    lean(e.lunge, k * 0.2);
  }
  if (e.react) {
    const { t } = e.react;
    if (e.has('hero')) {
      const low = bump(t, 0.22, REEL);
      lean(e.react, 0.6 * bump(t, 0, 0.4) ** 0.8);
      p.z += 4 * bump(t, 0, 0.22);
      p.sy -= 0.18 * low;
      p.sx += 0.14 * low;
    } else {
      const big = e.has('boss') || e.bigHit ? 0.35 : 1; // un boss est lourd
      const w = exp(-8 * t) * cos(26 * t) * big;
      p.sx -= 0.32 * w;
      p.sy += 0.34 * w;
      lean(e.react, 0.3 * big * bump(t, 0, 0.29));
    }
  }
  if (e.glide) {
    const { t, stop, bump: hit } = e.glide;
    lean(e.glide, -0.16 * bump(t, 0, 0.3)); // la glace part sous ses pieds : le corps reste un peu en arrière
    if (stop != null) lean(e.glide, (hit ? 0.34 : 0.14) * bump(stop, 0, GLIDE_OUT)); // puis l'élan l'emporte
    if (hit) p.sy -= 0.12 * bump(stop, 0, GLIDE_OUT);
  }
  if (e.show) p.sy += 0.12 * bump(e.show.t, 0.05, 0.4);
  // il se tasse (brace : avant de foncer ; tense : avant de sauter ou de lancer)
  const crouch = e.brace ? sin((PI / 2) * part(BRACE - e.brace.t, 0, 0.22)) : e.tense > 0 ? e.tense : 0;
  p.sy -= 0.26 * crouch;
  p.sx += 0.2 * crouch;
  if (e.brace) lean(e.brace, -0.14 * crouch);
  if (e.charge) lean(e.charge, 0.34 * min(1, (e.charge.full - e.charge.t) * 10));
  if (e.halt > 0) {
    const k = bump(e.halt, 0, HALT);
    p.sy -= 0.16 * k;
    p.sx += 0.14 * k;
  }
  return p;
}

/** Dessine `draw()` en 2D dans la pose de `e`, autour de ses pieds. En 3D, c'est le modèle qui prend la pose. */
export function withPose(r, e, draw) {
  const p = SpriteSheet.spy ? null : poseOf(e);
  if (!p) return draw();
  const c = r.ctx;
  const x = e.cx;
  const y = e.y + e.h;
  c.save();
  c.translate(x + p.x, y + p.y - p.z);
  c.rotate(p.turn ?? p.tx);
  c.scale(p.sx, p.sy * (1 - abs(p.ty) * 0.25));
  c.translate(-x, -y);
  draw();
  c.restore();
}

/** Angle de l'épée pendant le coup : elle balaie devant le héros. En 3D, toujours dans le même sens. */
export function swingAngle(aim, k) {
  const spy = !!SpriteSheet.spy;
  const side = !spy && aim.x < 0 ? -1 : 1;
  return Math.atan2(aim.y, aim.x) + side * (-1.5 + (spy ? 2.6 : 2.3) * out(min(1, k * 1.5)));
}

/** Trace blanche laissée par la lame. En 3D : posée à plat à la hauteur de la main (`high`). */
export class Slash extends Entity {
  constructor(hero) {
    super({ x: hero.cx - 1, y: hero.cy - 1, w: 2, h: 2 });
    this.z = -1;
    this.high = 8;
    this.hero = hero;
    this.aim = { ...hero.aim };
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
    if (this.t >= 0.36 || this.hero.react || this.hero.dead) return this.kill();
    this.x = this.hero.cx - 1;
    this.y = this.hero.cy - 1;
  }

  draw(r) {
    const c = r.ctx;
    const n = 14;
    const from = swingAngle(this.aim, 0);
    const span = swingAngle(this.aim, this.t / 0.24) - from;
    const y = this.cy - (SpriteSheet.spy ? 0 : 3);
    const at = (i, rad) => [this.cx + cos(from + (span * i) / n) * rad, y + sin(from + (span * i) / n) * rad];
    c.save();
    c.globalAlpha = 0.75 * (1 - part(this.t, 0.14, 0.36));
    c.fillStyle = '#ffffff';
    c.beginPath();
    for (let i = 0; i <= n; i++) c.lineTo(...at(i, 19));
    for (let i = n; i >= 0; i--) c.lineTo(...at(i, 19 - (6 * i) / n));
    c.closePath();
    c.fill();
    c.strokeStyle = '#6aa4e0'; // un bord bleu : on la voit aussi sur la neige
    c.lineWidth = 0.8;
    c.stroke();
    c.restore();
  }
}

/** Coup tournoyant : la trace de la lame fait le tour du héros. */
export class Whirl extends Entity {
  constructor(hero, time, reach) {
    super({ x: hero.cx - 1, y: hero.cy - 1, w: 2, h: 2 });
    this.z = -1;
    this.high = 8;
    Object.assign(this, { hero, time, reach, t: 0, from: Math.atan2(hero.aim.y, hero.aim.x) });
  }

  update(dt) {
    this.t += dt;
    if (this.t >= this.time + 0.14 || this.hero.dead) return this.kill();
    this.x = this.hero.cx - 1;
    this.y = this.hero.cy - 1;
  }

  draw(r) {
    const c = r.ctx;
    const n = 28;
    const y = this.cy - (SpriteSheet.spy ? 0 : 3);
    const head = this.from + 2 * PI * min(1, this.t / this.time);
    const len = min(4.6, 2 * PI * (this.t / this.time)) * (1 - part(this.t, this.time, this.time + 0.14));
    const at = (i, rad) => [this.cx + cos(head - len * (1 - i / n)) * rad, y + sin(head - len * (1 - i / n)) * rad];
    const R = this.reach - 3;
    c.save();
    c.globalAlpha = 0.85;
    for (const [col, wide] of [['#ffd23f', 9], ['#ffffff', 6]]) {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i <= n; i++) c.lineTo(...at(i, R));
      for (let i = n; i >= 0; i--) c.lineTo(...at(i, R - (wide * i) / n));
      c.closePath();
      c.fill();
    }
    c.restore();
  }
}

/** Épée qui se charge : un cercle se referme au sol, puis devient doré quand on peut relâcher. */
export class ChargeGlow extends Entity {
  constructor(hero) {
    super({ x: hero.cx - 1, y: hero.cy - 1, w: 2, h: 2 });
    this.z = -900;
    this.high = 0.5;
    this.hero = hero;
  }

  update() {
    if (!(this.hero.windup > 0) || this.hero.dead) return this.kill();
    this.x = this.hero.cx - 1;
    this.y = this.hero.cy + 1;
  }

  draw(r) {
    const c = r.ctx;
    const k = min(1, (this.hero.windup ?? 0) / 0.7);
    c.save();
    c.lineCap = 'round';
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(40,24,80,.35)';
    c.beginPath();
    c.arc(this.cx, this.cy, 12, 0, 2 * PI);
    c.stroke();
    c.strokeStyle = k >= 1 ? '#ffd23f' : '#ffffff';
    c.lineWidth = k >= 1 ? 3 : 2;
    c.beginPath();
    c.arc(this.cx, this.cy, 12, -PI / 2, -PI / 2 + 2 * PI * k);
    c.stroke();
    c.restore();
  }
}

/** Traces laissées sur la glace par ses deux pieds : deux traits blancs qui s'effacent. */
export class IceMark extends Entity {
  constructor(x, y, dir, len) {
    super({ x: x - 1, y: y - 1, w: 2, h: 2 });
    this.z = -900;
    this.high = 0.3;
    Object.assign(this, { dir, len, t: 0 });
  }

  update(dt) {
    if ((this.t += dt) >= 1.3) this.kill();
  }

  draw(r) {
    const c = r.ctx;
    const { x, y } = this.dir;
    c.save();
    c.globalAlpha = 0.8 * (1 - part(this.t, 0.3, 1.3));
    c.fillStyle = '#ffffff';
    for (const s of [-2.4, 1.6]) c.fillRect(this.cx + (x ? min(0, -x * this.len) : s), this.cy + (x ? s : min(0, -y * this.len)), x ? this.len : 0.9, x ? 0.9 : this.len);
    c.restore();
  }
}

/** Monstre vaincu : il bascule, s'aplatit, puis disparaît dans les étincelles. Il ne blesse plus et ne bloque rien. */
export class Fallen extends Entity {
  constructor(foe, dir) {
    super({ x: foe.x, y: foe.y, w: foe.w, h: foe.h });
    this.shadow = foe.shadow;
    this.frame = foe.anim.frame;
    const d = hypot(dir.x, dir.y) || 1;
    this.dir = { x: dir.x / d, y: dir.y / d };
    this.t = 0;
  }

  update(dt) {
    if ((this.t += dt) < 0.5) return;
    this.kill();
    const { x, y } = this.fall();
    this.x += x;
    this.y += y;
    this.world.add(new Effect(this.cx, this.cy - 2));
    defeatFx(this);
  }

  fall() {
    const { t, dir } = this;
    const push = 9 * out(part(t, 0, 0.3));
    const turn = 1.45 * part(t, 0, 0.34) ** 1.5;
    const flat = part(t, 0.34, 0.5);
    return { x: dir.x * push, y: dir.y * push, z: 6 * bump(t, 0, 0.34), sx: 1 - 0.5 * flat, sy: 1 + 0.1 * flat, tx: dir.x * turn, ty: dir.y * turn, turn: (dir.x < 0 ? -1 : 1) * turn };
  }

  draw(r) {
    withPose(r, this, () => this.world.game.themes.current.sprites.objects.draw(r, this.frame, this.x - 2, this.y - 6));
  }
}

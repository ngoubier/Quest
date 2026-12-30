import { Entity, rectsOverlap } from '../../engine/index.js';
import { Actor } from './Actor.js';
import { Effect } from './Effect.js';
import { Projectile } from './Projectile.js';

// LES COUPS DES BOSS : chaque boss a les siens (option `moves` : une liste, jouée dans l'ordre).
// Règle d'or : tout coup se voit venir (il s'arrête et tremble, ou une ombre grandit au sol), et s'esquive.
//
//   dash      ruée vers le héros
//   leap      grand bond : son ombre glisse vers le héros, il retombe en faisant trembler le sol (Roi Gluant)
//   volley    trois projectiles en éventail (Yéti, Morgor)
//   avalanche des blocs tombent du ciel (Yéti)
//   ring      des projectiles tout autour de lui (Ronce-Noire, Ver des Dunes)
//   roots     des ronces sortent du sol sous les pieds du héros, trois fois (Ronce-Noire)
//   decoys    il change de place dans la fumée, avec deux faux boss ; le vrai a les yeux rouges (Chef des Masques)
//   sweep     un jet qui balaie la salle (Kraken, Morgor)
//   tongue    une langue file tout droit vers le héros, puis revient (Gobe-Lune)
//   thunder   la foudre tombe en ligne, trois fois : couchée, debout, en croix (Orageon)
//   whirl     un tourbillon attire le héros (Kraken)
//
// Un coup : { wind: secondes d'annonce, go(boss), run(boss, dt) → true tant qu'il dure }.

const angleTo = (b, h) => Math.atan2(h.cy - b.cy, h.cx - b.cx);

function shoot(b, angle, { speed = 78, range = 150 } = {}) {
  b.world.add(new Projectile({ x: b.cx, y: b.cy, dir: { x: Math.cos(angle), y: Math.sin(angle) }, kind: b.shots, speed: speed * b.pace, hostile: true, range, owner: b }));
}

/** Place libre pour le boss autour de (cx, cy), dans la salle affichée ; sinon null. */
function spot(b, cx, cy) {
  const v = b.world.camera.view;
  const x = Math.max(v.x + 18, Math.min(v.x + v.w - 18 - b.w, cx - b.w / 2));
  const y = Math.max(v.y + 30, Math.min(v.y + v.h - 20 - b.h, cy - b.h / 2));
  return b.world.tilemap.rectHitsSolid(x, y, b.w, b.h) ? null : { x, y };
}

export const BOSS_MOVES = {
  dash: {
    wind: 0.45,
    go(b) {
      const a = angleTo(b, b.adv.hero);
      b.dash = { vx: Math.cos(a) * b.dashSpeed, vy: Math.sin(a) * b.dashSpeed, t: 0.55 };
      b.game.audio.play('boss_dash');
    },
    run: (b) => !!b.dash, // la ruée elle-même : Boss.update
  },

  leap: {
    wind: 0.5,
    go(b) {
      const h = b.adv.hero;
      const to = spot(b, h.cx, h.cy) ?? { x: b.x, y: b.y };
      b.air = { t: 0, dur: 0.95 / b.pace, from: { x: b.x, y: b.y }, to };
      b.game.audio.play('boss_leap');
    },
    run(b, dt) {
      const a = b.air;
      if (!a) return false;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      b.x = a.from.x + (a.to.x - a.from.x) * k;
      b.y = a.from.y + (a.to.y - a.from.y) * k;
      b.lift = Math.sin(k * Math.PI) * 46;
      if (k < 1) return true;
      b.air = null;
      b.lift = 0;
      b.world.camera.shake(3, 0.3);
      b.game.audio.play('boom');
      b.world.add(new Shockwave(b.cx, b.cy + 6, { reach: 26, damage: b.damage }));
      return false;
    },
  },

  volley: {
    wind: 0.4,
    go(b) {
      const a = angleTo(b, b.adv.hero);
      for (const d of [-0.42, 0, 0.42]) shoot(b, a + d);
      b.game.audio.play('throw');
    },
  },

  avalanche: {
    wind: 0.6,
    go(b) {
      b.world.camera.shake(3, 0.5);
      b.game.audio.play('boom');
      rain(b, 4, b.debris ?? 'ice_block');
    },
  },

  ring: {
    wind: 0.5,
    go(b) {
      const n = 8;
      const a = b.rng() * Math.PI;
      for (let i = 0; i < n; i++) shoot(b, a + (i / n) * Math.PI * 2, { speed: 62, range: 130 });
      b.game.audio.play('throw');
    },
  },

  roots: {
    wind: 0.3,
    go(b) {
      b.series = { n: 3, t: 0 };
    },
    run(b, dt) {
      const s = b.series;
      if ((s.t -= dt) > 0) return true;
      const h = b.adv.hero;
      b.world.add(new Spikes(h.cx, h.cy, { delay: 0.85 / b.pace, frame: b.debris ?? 'bramble' }));
      s.t = 0.6;
      return --s.n > 0;
    },
  },

  decoys: {
    wind: 0.35,
    go(b) {
      const v = b.world.camera.view;
      for (const d of b.decoys ?? []) d.vanish();
      const places = [];
      for (let tries = 0; places.length < 3 && tries < 40; tries++) {
        const p = spot(b, v.x + v.w * (0.15 + b.rng() * 0.7), v.y + v.h * (0.2 + b.rng() * 0.6));
        const far = (q, d) => Math.hypot(q.x - p.x, q.y - p.y) > d;
        if (p && far({ x: b.adv.hero.x - 6, y: b.adv.hero.y - 6 }, 40) && places.every((q) => far(q, 36))) places.push(p);
      }
      b.world.add(new Effect(b.cx, b.cy));
      const [mine, ...others] = places;
      if (mine) Object.assign(b, mine);
      b.world.add(new Effect(b.cx, b.cy));
      b.decoys = others.map((p) => b.world.add(new Decoy(b, p)));
      b.game.audio.play('boss_smoke');
      if (!b.toldDecoys) (b.toldDecoys = true), b.adv.toast('Un seul est le vrai : il a les yeux rouges !');
    },
  },

  sweep: {
    wind: 0.5,
    go(b) {
      const side = b.rng() < 0.5 ? -1 : 1;
      b.series = { n: 7, t: 0, a: angleTo(b, b.adv.hero) - side * 0.75, d: side * 0.25 };
    },
    run(b, dt) {
      const s = b.series;
      if ((s.t -= dt) > 0) return true;
      shoot(b, s.a);
      b.game.audio.play('throw');
      s.a += s.d;
      s.t = 0.17 / b.pace;
      return --s.n > 0;
    },
  },

  tongue: {
    wind: 0.3,
    go(b) {
      const a = angleTo(b, b.adv.hero);
      b.tongue = Array.from({ length: 9 }, (_, i) => b.world.add(new TongueBit(b, a, i)));
      b.game.audio.play('boss_dash');
    },
    run: (b) => b.tongue.some((e) => !e.dead),
  },

  thunder: {
    wind: 0.4,
    go(b) {
      b.series = { n: 0, t: 0 };
    },
    run(b, dt) {
      const s = b.series;
      if ((s.t -= dt) > 0) return true;
      const h = b.adv.hero;
      const lines = [[[1, 0]], [[0, 1]], [[0.8, 0.6], [0.8, -0.6]]][s.n];
      const at = new Set();
      for (const [x, y] of lines) for (let i = -4; i <= 4; i++) at.add([Math.round(h.cx + x * i * 20), Math.round(h.cy + y * i * 20)].join());
      for (const [i, p] of [...at].entries()) {
        const [x, y] = p.split(',').map(Number);
        b.world.add(new Spikes(x, y, { delay: 0.95 / b.pace, stay: 0.3, frame: 'bolt', sound: i ? null : 'thunder', color: '#3a2a6a' }));
      }
      s.t = 1.15 / b.pace;
      return ++s.n < 3;
    },
  },

  whirl: {
    wind: 0.5,
    go(b) {
      b.whirl = 2.4;
      b.game.audio.play('bubble');
      if (!b.toldWhirl) (b.toldWhirl = true), b.adv.toast('Un tourbillon t’aspire : nage dans l’autre sens !');
    },
    run(b, dt) {
      b.whirl -= dt;
      const h = b.adv.hero;
      const a = angleTo(b, h);
      if (Math.hypot(h.cx - b.cx, h.cy - b.cy) > 14) h.move(-Math.cos(a) * 30 * b.pace * dt, -Math.sin(a) * 30 * b.pace * dt);
      return b.whirl > 0;
    },
  },
};

/** Des blocs tombent autour du héros, l'un après l'autre (le premier droit sur lui). */
export function rain(b, count, kind) {
  const h = b.adv.hero;
  const slow = b.adv.power('slow') ? 1.5 : 1;
  for (let i = 0; i < count; i++) {
    const a = b.rng() * Math.PI * 2;
    const d = i ? 20 + b.rng() * 30 : 0;
    b.world.add(new FallingBlock(h.cx + Math.cos(a) * d, h.cy + Math.sin(a) * d * 0.7, { kind, delay: ((0.95 + i * 0.25) * slow) / b.pace, damage: 1 }));
  }
}

/** Fait avancer les coups d'un boss. Il s'arrête d'attaquer quand son bouclier est baissé. */
export function runMoves(b, dt) {
  if (b.move_) {
    const m = BOSS_MOVES[b.move_.id];
    if (b.move_.wind > 0) {
      if (!b.shield) return void (b.move_ = null);
      if ((b.move_.wind -= dt * b.pace) > 0) return;
      m.go(b);
      if (!m.run) return endMove(b);
      return;
    }
    if (!m.run(b, dt)) endMove(b);
    return;
  }
  if (!b.shield || (b.moveTimer -= dt * b.pace) > 0) return;
  // le tourbillon attend que les tentacules soient coupées ; les autres coups s'enchaînent dans l'ordre
  const list = b.moves.filter((id) => id !== 'whirl' || !b.guarded);
  const id = list[b.moveIndex++ % list.length];
  b.move_ = { id, wind: BOSS_MOVES[id].wind };
}

function endMove(b) {
  b.move_ = null;
  b.whirl = 0;
  b.moveTimer = b.rest + b.rng() * 0.6;
}

/** Interrompt le coup en cours (bouclier tombé, boss vaincu, plongée). Un bond se termine toujours. */
export function stopMoves(b) {
  if (b.air) return;
  b.move_ = null;
  b.whirl = 0;
  for (const d of b.decoys ?? []) d.vanish();
}

/** Ovale au sol, pour annoncer un danger. */
function mark(r, x, y, rx, color, alpha) {
  const c = r.ctx;
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, rx * 0.6), 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Dessins au sol du boss : cible d'un bond, tourbillon. */
export function drawMoves(r, b) {
  if (b.air) mark(r, b.air.to.x + b.w / 2, b.air.to.y + b.h / 2 + 6, 10 + 12 * (b.air.t / b.air.dur), '#1a0a20', 0.4);
  if (b.whirl > 0) {
    const c = r.ctx;
    c.save();
    c.strokeStyle = '#d8f4ff';
    c.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const rad = 22 + k * 16;
      const a = -b.game.time * 4 + k * 2;
      c.globalAlpha = 0.6 - k * 0.14;
      c.beginPath();
      c.ellipse(b.cx, b.cy, rad, rad * 0.65, 0, a, a + 4);
      c.stroke();
    }
    c.restore();
  }
}

/** Onde d'un atterrissage : elle blesse tout de suite ce qui est tout près, puis s'efface. */
class Shockwave extends Actor {
  constructor(cx, cy, { reach, damage }) {
    super({ x: cx - reach, y: cy - reach * 0.6, w: reach * 2, h: reach * 1.2, tags: ['hazard'] });
    this.reach = reach;
    this.damage = damage;
    this.foe = true; // compte comme un coup d'adversaire
    this.t = 0;
    this.z = -1;
  }

  added() {
    const h = this.world.adv.hero;
    if (h && !h.dead && Math.hypot(h.cx - this.cx, (h.cy - this.cy) / 0.6) < this.reach) h.hurt(this.damage, this);
  }

  update(dt) {
    if ((this.t += dt) > 0.35) this.kill();
  }

  draw(r) {
    const k = this.t / 0.35;
    const c = r.ctx;
    c.save();
    c.globalAlpha = 0.7 * (1 - k);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(this.cx, this.cy, this.reach * (0.5 + 0.5 * k), this.reach * 0.6 * (0.5 + 0.5 * k), 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
}

/** Ronces qui sortent du sol : la terre s'assombrit, puis elles piquent un court instant. */
export class Spikes extends Actor {
  constructor(cx, cy, { delay = 0.85, stay = 0.6, damage = 1, frame = 'bramble', sound = 'cut', color = '#2a0a20' } = {}) {
    super({ x: cx - 7, y: cy - 6, w: 14, h: 12, tags: ['hazard'] });
    Object.assign(this, { delay, stay, damage, frame, sound, color, t: 0, foe: true, z: -1 });
  }

  update(dt) {
    const before = this.t;
    this.t += dt;
    if (this.t < this.delay) return;
    if (before < this.delay) {
      this.z = 0;
      if (this.sound) this.world.game.audio.play(this.sound);
    }
    const h = this.world.adv.hero;
    if (h && !h.dead && rectsOverlap({ x: this.x + 1, y: this.y + 1, w: 12, h: 10 }, h)) h.hurt(this.damage, this);
    if (this.t > this.delay + this.stay) this.kill();
  }

  draw(r) {
    if (this.t < this.delay) return mark(r, this.cx, this.cy, 4 + 6 * (this.t / this.delay), this.color, 0.55);
    this.world.game.themes.current.sprites.objects.draw(r, this.frame, this.cx - 8, this.cy - 9);
  }
}

/** Bloc qui tombe du ciel (glace, pierre, boule de feu) : son ombre grandit, puis il s'écrase. */
/** Un morceau de langue : une trace au sol prévient, elle jaillit, reste un instant et revient. */
export class TongueBit extends Actor {
  constructor(boss, angle, i) {
    super({ x: boss.cx - 4, y: boss.cy - 3, w: 8, h: 7, tags: [] });
    Object.assign(this, { boss, i, t: 0, wait: 0.5 / boss.pace, dir: [Math.cos(angle), Math.sin(angle)], from: [boss.cx, boss.cy + 2] });
    this.visible = false;
  }

  update(dt) {
    this.t += dt;
    const k = this.t - this.wait;
    if (this.boss.dead || !this.boss.shield || k > 0.55) return this.kill();
    this.visible = true;
    this.out = k < 0 ? 0 : k < 0.16 ? k / 0.16 : k < 0.3 ? 1 : Math.max(0, 1 - (k - 0.3) / 0.25);
    const d = (10 + this.i * 10) * (this.out || 1);
    this.x = this.from[0] + this.dir[0] * d - 4;
    this.y = this.from[1] + this.dir[1] * d - 3;
    const { hero } = this.adv;
    if (this.out > 0.2 && hero && !hero.dead && rectsOverlap(this, hero)) hero.hurt(this.boss.damage, this.boss);
  }

  draw(r) {
    if (!this.out) return mark(r, this.cx, this.cy, 5, '#8a1a4a', 0.38);
    this.world.game.themes.current.sprites.objects.draw(r, this.i === 8 ? 'tongue_tip' : 'tongue', this.x - 4, this.y - 8);
  }
}

export class FallingBlock extends Actor {
  constructor(cx, cy, { delay = 1.05, damage = 2, kind = 'fireball' } = {}) {
    super({ x: cx - 8, y: cy - 6, w: 16, h: 12, tags: ['hazard'] });
    this.delay = delay;
    this.kind = kind;
    this.t = 0;
    this.damage = damage;
    this.foe = true; // compte comme un coup d'adversaire
    this.z = -1;
  }

  update(dt) {
    this.t += dt;
    if (this.t < this.delay) return;
    const h = this.world.adv.hero;
    if (h && !h.dead && rectsOverlap({ x: this.x + 2, y: this.y + 1, w: this.w - 4, h: this.h - 2 }, h)) h.hurt(this.damage, this);
    this.world.add(new Effect(this.cx, this.cy, { duration: 0.35 }));
    this.world.game.audio.play('boom');
    this.kill();
  }

  draw(r) {
    const k = Math.min(1, this.t / this.delay);
    r.withAlpha(0.25 + 0.35 * k, () => r.rect(Math.round(this.cx - 3 - 5 * k), Math.round(this.cy - 1 - 2 * k), Math.round(6 + 10 * k), Math.round(2 + 4 * k), '#000'));
    const y = this.cy - 6 - (1 - k) * 90;
    const sheet = this.world.game.themes.current.sprites.objects;
    sheet.draw(r, sheet.has(this.kind) ? this.kind : `${this.kind}_${Math.floor(this.t * 10) % 2}`, this.cx - 8, y - 8);
  }
}

/** Faux boss : la même image, sans les yeux rouges. Touché, il part en fumée. */
class Decoy extends Entity {
  constructor(boss, { x, y }) {
    super({ x, y, w: boss.w, h: boss.h, tags: ['decoy'] });
    this.boss = boss;
  }

  vanish() {
    if (this.dead) return;
    this.world.add(new Effect(this.cx, this.cy));
    this.kill();
  }

  _touched() {
    this.vanish();
    this.world.game.audio.play('boss_smoke');
    this.world.adv.toast('C’était un faux !');
    return true;
  }

  onSwordHit() {
    this._touched();
  }

  onProjectile(p) {
    return !p.hostile && this._touched();
  }

  update() {
    if (this.boss.dead) this.vanish();
  }

  draw(r) {
    this.boss.drawBody(r, this.x, this.y);
  }
}

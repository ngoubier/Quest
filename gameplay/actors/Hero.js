import { Animator, DIRS, SpriteSheet, rectsOverlap } from '../../engine/index.js';
import { Actor } from './Actor.js';
import { Effect } from './Effect.js';
import { Burst, juiceOn } from './juice.js';
import { SHOW, SHOW_END, Slash, raised, swingAngle, withPose, Whirl, ChargeGlow, IceMark } from './pose.js';
import { cutTile } from './cut.js';
import { Projectile } from './Projectile.js';
import { Boomerang } from './Boomerang.js';
import { Bomb } from './Bomb.js';
import { Hook, hookTarget } from './Hook.js';
import { RIDE_SPEED, dismount, rideTick } from './riding.js';
import { FOX_SPEED, diveTick, floating, shapeTick, treadsOf, turnBack } from './shape.js';
import { isFoe, combatSettings, COMBAT_GAUGE } from '../difficulty.js';

// LE HÉROS, réutilisable d'un jeu à l'autre.
//  - déplacement 8 directions, aide aux coins ; `facing` = une des 4 directions (images, parler, pousser, creuser),
//    `aim` = une des 8 (épée, projectiles, boomerang, vue 3D)
//  - Action : parler / ouvrir si quelque chose est devant, sinon parler au personnage tout proche (même un
//    peu à côté), sinon coup d'épée
//  - pousser : marcher contre un objet "poussable" pendant un court instant
//  - se cogner à une porte verrouillée : l'ouvre si on a la clé
//  - la vie est stockée dans GameState (sauvegardée), pas dans l'entité
//  - bouton Objet : utilise l'objet équipé (bâton de feu...) ; gardé appuyé : choisir un autre outil
//  - glace (propriété de tuile `slippery`) : on glisse tout droit jusqu'au prochain obstacle
//  - trou (propriété de tuile `pit`) : on tombe, on perd un demi-cœur et on revient au dernier endroit sûr
//  - sables mouvants (propriété `quicksand`) : on avance lentement et on s'enfonce ; trop longtemps → comme un trou
//  - courant (propriété `current: [dx, dy]`) : il entraîne le héros ; sous l'eau, on nage un peu moins vite
//  - pelle : creuse la case devant (propriété `diggable` : tuile après le trou) ; objets enterrés (onDig)
//  - pouvoirs (adv.power) : bulle qui bloque un coup (rechargée en 20 s), armure (dégâts de 2 et plus
//    divisés par 2), épée de feu (coups doubles), gel (marcher contre la lave la fige : propriété
//    de tuile `freezable: 'tuile'`)
//
// Sprites attendus (planche 'chars') : player_{down|up|side}_{0|1}
// et (planche 'objects') : sword_{down|up|side}

const animDir = (f) => (f === 'left' || f === 'right' ? 'side' : f);

/** Coup tournoyant : secondes d'appui pour le préparer, durée du tour, portée (pixels). */
export const CHARGE = 0.7;
const SPIN_TIME = 0.42;
const SPIN_REACH = 26;
const TOOL_HOLD = 0.28; // secondes d'appui avant d'ouvrir le choix des outils

export class Hero extends Actor {
  constructor(x, y, facing = 'down') {
    super({ x, y, w: 10, h: 8, tags: ['hero', 'player'], solid: true, facing, invulnTime: 1 });
    this.yields = true;
    this.shadow = 6;
    this.speed = 72;
    this.attack = null;
    this.attackTime = 0.24;
    this.pushTimer = 0;
    this.slide = null; // direction de glissade sur la glace
    this.toolCooldown = 0;
    const anims = {};
    for (const d of ['down', 'up', 'side']) {
      anims[`walk_${d}`] = { frames: [`player_${d}_0`, `player_${d}_1`], fps: 7 };
      anims[`idle_${d}`] = { frames: [`player_${d}_0`], fps: 1 };
    }
    this.anim = new Animator(anims);
    this.anim.play(`idle_${animDir(facing)}`);
  }

  /** Lève un trésor au-dessus de sa tête, puis appelle `then` (le message). Rien ne peut le blesser pendant ce temps. */
  showItem(item, then) {
    dismount(this);
    this.show = { t: 0, item, then };
    this.attack = this.lunge = this.slide = this.glide = null;
  }

  /** Cases légères (nénuphar, vase) qui le portent en ce moment : voir shape.js. */
  get treads() {
    return treadsOf(this);
  }

  /** Hauteur au-dessus du sol (pixels), lue aussi par la vue 3D : la potion de plume le fait flotter. */
  get up() {
    if (this.reel) return Math.sin(Math.PI * Math.min(1, this.reel.t / this.reel.time)) * 12;
    return floating(this);
  }

  /** Les monstres le remarquent à peine. */
  get sly() {
    return !!this.fox;
  }

  /** Touché : il bascule d'abord, puis il clignote. */
  get flashing() {
    return super.flashing && !(this.react && juiceOn(this.world));
  }

  applyDamage(amount) {
    // Armure : les gros coups (Morgor, pluie de feu) font moitié moins mal.
    const a = amount >= 2 && this.adv.power('armor') ? Math.ceil(amount / 2) : amount;
    const st = this.adv.state;
    const before = st.hp;
    st.damage(a);
    this.lost = before - st.hp;
    return st.hp;
  }

  /** Dégâts d'un coup d'épée (épée de feu : double). */
  get swordDamage() {
    return (this.attack?.spin ? 2 : 1) * (this.adv.power('fireSword') ? 2 : 1);
  }

  /** Bulle des Marées : elle bloque un coup (pas une chute), puis se recharge. */
  hurt(amount, from, opts) {
    if (this.show || this.dive || this.reel) return false;
    if (this.ride) {
      // à dos de monture : rien ne le touche, et un monstre bousculé s'envole
      if (from?.has?.('enemy') && !(from.invuln > 0)) from.hurt?.(1, this);
      return false;
    }
    if (from && this.invuln <= 0 && !this.dead && (this.bubbleWait ?? 0) <= 0 && this.adv.power('bubble')) {
      this.bubbleWait = 20;
      this.invuln = this.invulnTime;
      this.game.audio.play('bubble');
      this.adv.toast('La bulle des Marées te protège !');
      return false;
    }
    return super.hurt(amount, from, opts);
  }

  onHurt(amount, from) {
    // Difficulté des combats : chaque coup reçu compte (à terre : voir die).
    const st = this.adv.state;
    if (isFoe(from) && st.hp > 0) st.recordCombat((COMBAT_GAUGE.life * this.lost) / st.maxHp);
    this.game.audio.play('hurt');
    this.world.camera.shake(2, 0.2);
    this.attack = null;
    this.lunge = null;
    this.slide = this.glide = null;
  }

  die(from) {
    if (isFoe(from)) this.adv.state.recordDefeat();
    // Une potion dans le sac sauve automatiquement le héros.
    const st = this.adv.state;
    if (st.take('potion', 1)) {
      st.heal(st.maxHp);
      this.game.audio.play('heal');
      this.adv.toast('La potion te sauve !');
      return;
    }
    this.adv.gameOver();
  }

  /**
   * Bouton Objet. Avec plusieurs outils, on attend de savoir : relâché vite, l'outil sert ;
   * gardé appuyé, le choix s'ouvre. Avec un seul outil, il sert tout de suite.
   */
  _toolButton(input, dt) {
    if (input.pressed('item')) {
      input.consume('item');
      this.toolHold = 0;
    } else if (this.toolHold == null) return false;
    else this.toolHold += dt;
    const others = this.adv.tools().filter((id) => id !== this.adv.equipped).length;
    if (input.down('item') && others) {
      if (this.toolHold < TOOL_HOLD) return false;
      this.toolHold = null;
      this.adv.openTools();
      return true;
    }
    this.toolHold = null;
    // un renard ne tient ni arc ni baguette : il redevient soi d'abord
    if (this.fox && !this.adv.itemDef(this.adv.equipped)?.shape && !turnBack(this)) return true;
    return this.adv.useTool();
  }

  update(dt) {
    const input = this.game.input;
    if (this.bubbleWait > 0) this.bubbleWait -= dt;
    if (this.updateStatus(dt)) return this.anim.update(dt);
    if (this.show) {
      const s = this.show;
      s.t += dt;
      if (s.then && s.t >= SHOW) {
        const { then } = s;
        s.then = null;
        then();
      } else if (s.t >= SHOW_END) this.show = null;
      return;
    }

    if (this._reelTick(dt)) return;
    if (diveTick(this, dt)) return;
    shapeTick(this, dt);

    if (this.attack) {
      this.attack.t += dt;
      if (this.attack.spin) this._spinHits();
      else this._swordHits();
      if (this.attack.t >= (this.attack.spin ? SPIN_TIME : this.attackTime)) this.attack = null;
      return;
    }

    if (this._charge(input, dt)) return;
    if (this.adv.equipped === 'grappin') this._edge(this.solid_ ?? this);
    if (this._checkPit(dt)) return;
    this._current(dt);
    this.toolCooldown -= dt;
    if (this._toolButton(input, dt)) return;

    const { x, y } = input.axis();
    // Glace : on glisse tout droit jusqu'à un obstacle ou jusqu'au bord de la glace.
    const onIce = this.onSlippery();
    if (this.slide && !onIce) this._endSlide(false);
    if (!this.slide && onIce && (x || y)) {
      this.slide = Math.abs(x) >= Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
      this.diagonal = null;
      this.facing = this.slide.x < 0 ? 'left' : this.slide.x > 0 ? 'right' : this.slide.y < 0 ? 'up' : 'down';
    }
    if (this.slide) {
      const res = this.move(this.slide.x * 120 * dt, this.slide.y * 120 * dt);
      if (res.hitX || res.hitY) this._endSlide(true);
      else {
        // la pose (pose.js) ; `slide` reste la règle du jeu. Rien si la voie est bouchée dès le départ
        if (!this.glide || this.glide.stop != null) this.glide = { ...this.slide, t: 0, stop: null, run: 0 };
        this._iceMark(120 * dt);
      }
      this.anim.play(`idle_${animDir(this.facing)}`);
      this.anim.update(dt);
      return;
    }
    this._turn(x, y, dt);
    if (x || y) {
      const keep = (this.facing === 'left' && x < 0) || (this.facing === 'right' && x > 0) || (this.facing === 'up' && y < 0) || (this.facing === 'down' && y > 0);
      if (!keep) this.facing = x < 0 ? 'left' : x > 0 ? 'right' : y < 0 ? 'up' : 'down';
      const len = Math.hypot(x, y);
      const sp = (this.ride ? RIDE_SPEED : this.fox ? FOX_SPEED : this.speed * (this.adv.power('swift') ? 1.2 : 1)) * (this.sinking > 0 ? 0.35 : 1) * (this.adv.mapDef.underwater ? 0.85 : 1) * (this.windup > 0.15 ? 0.6 : 1) * (this.barrel ? 0.62 : 1);
      const res = this.move((x / len) * sp * dt, (y / len) * sp * dt, { cornerAssist: 6 });
      this.anim.play(`walk_${animDir(this.facing)}`);
      this._footstep(sp * dt, res);
      // Contre quelque chose : pousser un bloc ? ouvrir une porte verrouillée ?
      const straight = !x || !y;
      if (straight && (res.hitX || res.hitY) && !res.nudged) {
        this._tryFreeze(dt);
        const front = this.frontEntity(3);
        if (front?.onBump) front.onBump(this);
        if (front?.tryPush) {
          this.pushTimer += dt;
          if (this.pushTimer > 0.3) {
            front.tryPush(this.facing, this);
            this.pushTimer = 0;
          }
        } else this.pushTimer = 0;
      } else this.pushTimer = 0;
    } else {
      this._stepAside(dt);
      this.anim.play(`idle_${animDir(this.facing)}`);
      this.pushTimer = 0;
    }
    this.anim.update(dt);
    if (this.ride) rideTick(this, dt, !!(x || y));

    if (input.pressed('action')) {
      input.consume('action');
      if (this.interact()) return;
      if (this.ride) dismount(this);
      else if (this.fox) turnBack(this);
      else this.startAttack();
    }
  }

  /** Fin de glissade : contre un obstacle (`bump`) il bute et quelques éclats sautent ; sinon il se redresse. */
  _endSlide(bump) {
    const { slide: d, glide: g } = this;
    this.slide = null;
    if (!g || g.stop != null) return;
    Object.assign(g, { stop: 0, bump: bump && g.t > 0.1 });
    if (g.bump && juiceOn(this.world)) this.world.add(new Burst(this.cx + d.x * 5, this.cy + 3 + d.y * 3, { count: 7, colors: ['#ffffff', '#cfeeff'], speed: [25, 60], life: [0.18, 0.36], size: [1, 1.8], gravity: 90, rise: 22, angle: Math.atan2(-d.y, -d.x), spread: 2.6 }));
  }

  /** Une trace sur la glace tous les 8 pixels. */
  _iceMark(d) {
    const g = this.glide;
    if (!juiceOn(this.world) || (g.run += d) < 8) return;
    this.world.add(new IceMark(this.cx + g.x * 4, this.y + this.h - 1 + g.y * 4, { x: g.x, y: g.y }, g.run + 0.5));
    g.run = 0;
  }

  /** Un bruit de pas à chaque foulée, selon le sol ; rien quand on marche contre un mur. */
  _footstep(d, res) {
    if (res.hitX && res.hitY) return;
    this.stride = (this.stride ?? 0) + d;
    if (this.stride < 21) return;
    this.stride = 0;
    const tm = this.world.tilemap;
    const sound = this.adv.cfg?.steps?.(tm.nameAt?.(Math.floor(this.cx / tm.tileSize), Math.floor((this.y + this.h - 1) / tm.tileSize)), this.adv.cfg.maps?.[this.adv.mapId] ?? {});
    if (sound) this.game.audio.play(sound);
  }

  /** Retient la diagonale. Les deux touches ne se lâchent jamais ensemble : on la garde un court instant. */
  _turn(x, y, dt) {
    if (x && y) (this.diagonal = { x, y }), (this.diagonalHold = 0.08);
    else if ((x || y) && this.diagonal && (this.diagonalHold -= dt) <= 0) this.diagonal = null;
  }

  /** Où vise le héros : une des 8 directions, chaque composante valant -1, 0 ou 1. */
  get aim() {
    const f = DIRS[this.facing];
    const d = this.diagonal;
    // la diagonale ne compte que si elle va avec `facing` (une porte ou la glace a pu tourner le héros)
    return d && (d.x === f.x || d.y === f.y) ? d : f;
  }

  /** Trous : mémorise le dernier endroit sûr ; tombe si le centre du héros est au-dessus d'un trou. */
  _checkPit(dt = 0) {
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    const tx = Math.floor(this.cx / ts);
    const ty = Math.floor(this.cy / ts);
    // sables mouvants : on s'enfonce peu à peu
    if (tm.propAt(tx, ty, 'quicksand')) this.sinking = (this.sinking ?? 0) + dt;
    else this.sinking = 0;
    const sunk = this.sinking > 1.6;
    const sky = tm.propAt(tx, ty, 'sky');
    if (sky && this.feather > 0) return false; // léger comme une plume, on flotte au-dessus des nuages
    if (tm.propAt(tx, ty, 'pit') || sunk) {
      this.sinking = 0;
      this.game.audio.play('fall');
      const back = this.safe ?? this.adv.entry; // dernier endroit sûr, sinon l'entrée de la carte
      if (back) (this.x = back.x), (this.y = back.y);
      this.slide = this.glide = null;
      this.invuln = 0;
      if (!sky) this.hurt(1, null, { knockback: 0 });
      else (this.invuln = 1), this.world.add(new Effect(this.cx, this.cy));
      this.adv.toast(sky ? this.adv.mapDef.caught ?? 'Hop ! Le phénix te rattrape au vol et te repose sur l’île.' : sunk ? 'Les sables mouvants t’ont {g:avalé|avalée} ! Ne reste pas dedans.' : 'Tu es {g:tombé|tombée} dans un trou !');
      return true;
    }
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (tm.propAt(tx + dx, ty + dy, 'pit') || tm.propAt(tx + dx, ty + dy, 'quicksand')) near = true;
    if (!near) this.safe = { x: this.x, y: this.y };
    return false;
  }

  /** Pouvoir « freeze » : contre de la lave (ou de l'eau gelable), on la fige en un instant. */
  _tryFreeze(dt) {
    if (!this.adv.power('freeze')) return;
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    const d = DIRS[this.facing];
    const tx = Math.floor((this.cx + d.x * 10) / ts);
    const ty = Math.floor((this.cy + d.y * 10) / ts);
    const to = tm.propAt(tx, ty, 'freezable');
    if (!to) return (this.freezeTimer = 0);
    this.freezeTimer = (this.freezeTimer ?? 0) + dt;
    if (this.freezeTimer < 0.25) return;
    this.freezeTimer = 0;
    this.adv.freezeTile(tx, ty, to);
    this.game.audio.play('crack');
    this.world.add(new Effect(tx * ts + 8, ty * ts + 8, { duration: 0.3 }));
  }

  /** Un objet est apparu sur le héros : sans rien faire, il glisse juste à côté (en marchant, il en sort librement). */
  _stepAside(dt) {
    const [over] = this.world.solidsOver(this);
    const spot = over && this.world.spotBeside(this, over);
    if (!spot) return;
    const [dx, dy] = [spot.x - this.x, spot.y - this.y];
    const k = Math.min(1, (this.speed * dt) / (Math.abs(dx) + Math.abs(dy)));
    if (k === 1) Object.assign(this, spot);
    else this.move(dx * k, dy * k);
  }

  /** Courants marins : la tuile pousse le héros dans sa direction. */
  _current(dt) {
    const tm = this.world.tilemap;
    const cur = tm.propAt(Math.floor(this.cx / tm.tileSize), Math.floor(this.cy / tm.tileSize), 'current');
    if (cur) this.move(cur[0] * 70 * dt, cur[1] * 70 * dt); // plus fort que la nage : on ne remonte pas un courant
  }

  /** Pelle : creuse la case devant le héros. */
  dig() {
    if (this.toolCooldown > 0) return false;
    this.toolCooldown = 0.35;
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    const d = DIRS[this.facing];
    const tx = Math.floor((this.cx + d.x * 12) / ts);
    const ty = Math.floor((this.cy + d.y * 12) / ts);
    const to = tm.propAt(tx, ty, 'diggable');
    const found = this.world.query({ x: tx * ts + 2, y: ty * ts + 2, w: ts - 4, h: ts - 4 }, (e) => typeof e.onDig === 'function');
    if (!to && !found.length) {
      this.game.audio.play('menu_no');
      this.adv.toast('Le sol est trop dur ici. On creuse dans le sable !');
      return true;
    }
    if (to) tm.set('ground', tx, ty, to);
    this.game.audio.play('dig');
    this.world.add(new Effect(tx * ts + 8, ty * ts + 8, { duration: 0.25 }));
    if (found.length) found.forEach((e) => e.onDig(this));
    else if (Math.random() < 0.12) this.adv.spawnPickup('coin', tx * ts, ty * ts);
    return true;
  }

  /** Pose une bombe devant soi (une seule à la fois). Renvoie false s'il n'y en a plus. */
  placeBomb() {
    if (this.world.entities.some((e) => e instanceof Bomb && !e.dead)) return false;
    if (!this.adv.state.take('bomb', 1)) return (this.adv.toast('Tu n’as plus de bombes !'), false);
    const d = DIRS[this.facing];
    this.world.add(new Bomb(this.cx + d.x * 12, this.cy + d.y * 12));
    this.game.audio.play('push');
    return true;
  }

  /** Le héros est-il sur une tuile glissante ? */
  onSlippery() {
    const tm = this.world.tilemap;
    return !!tm.propAt(Math.floor(this.cx / tm.tileSize), Math.floor(this.cy / tm.tileSize), 'slippery');
  }

  /** Lance un projectile devant soi (bâton de feu, arc...). Renvoie false si l'objet recharge. */
  shoot(kind = 'fire', { cooldown = 0.45, speed = 150, range = 150, sound = 'fire', cuts = false, breaks = false, damage = 1 } = {}) {
    if (this.toolCooldown > 0) return false;
    this.toolCooldown = cooldown;
    const d = this.aim;
    const k = d.x && d.y ? 6.5 : 9;
    this.world.add(new Projectile({ x: this.cx + d.x * k, y: this.cy - 3 + d.y * k, dir: d, kind, speed, range, owner: this, cuts, breaks, damage }));
    this.game.audio.play(sound);
    return true;
  }

  /** Grappin en main, il s'arrête au bord du vide : on peut se tourner vers un anneau sans tomber. Un coup ne l'y pousse pas non plus. */
  _edge(from) {
    const tm = this.world.tilemap;
    const over = (x, y) => tm.propAt(Math.floor((x + this.w / 2) / tm.tileSize), Math.floor((y + this.h / 2) / tm.tileSize), 'pit');
    if (!over(this.x, this.y)) return void (this.solid_ = { x: this.x, y: this.y });
    if (over(from.x, from.y)) return;
    if (!over(this.x, from.y)) this.y = from.y;
    else if (!over(from.x, this.y)) this.x = from.x;
    else [this.x, this.y] = [from.x, from.y];
  }

  /** Lance le grappin (un seul à la fois). */
  throwHook() {
    if (this.reel || this.world.entities.some((e) => e instanceof Hook && !e.dead)) return false;
    this.world.add(new Hook({ hero: this, target: hookTarget(this) }));
    this.game.audio.play('throw');
    return true;
  }

  /** Le grappin le tire jusqu'à `to`, par-dessus le vide. */
  startReel(to, speed) {
    const from = { x: this.x, y: this.y };
    this.attack = this.lunge = this.slide = this.glide = this.windup = this.knock = null;
    this.reel = { from, to, t: 0, time: Math.max(0.18, Math.hypot(to.x - from.x, to.y - from.y) / speed) };
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    this.diagonal = null;
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }

  _reelTick(dt) {
    const k = this.reel;
    if (!k) return false;
    k.t += dt;
    const p = Math.min(1, k.t / k.time);
    const e = p * p * (3 - 2 * p) * 0.5 + p * 0.5;
    this.x = k.from.x + (k.to.x - k.from.x) * e;
    this.y = k.from.y + (k.to.y - k.from.y) * e;
    if (p < 1) return true;
    this.reel = null;
    this.safe = { x: this.x, y: this.y };
    this.invuln = Math.max(this.invuln, 0.5);
    this.game.audio.play('hook_land');
    this.world.add(new Effect(this.cx, this.cy + 3, { duration: 0.25 }));
    return true;
  }

  /** Lance le boomerang (un seul à la fois). */
  throwBoomerang() {
    if (this.world.entities.some((e) => e instanceof Boomerang && !e.dead)) return false;
    const d = this.aim;
    const k = d.x && d.y ? 5.5 : 8;
    this.world.add(new Boomerang({ x: this.cx + d.x * k, y: this.cy - 3 + d.y * k, dir: d, owner: this }));
    this.game.audio.play('throw');
    return true;
  }

  /** Première entité juste devant le héros (à `reach` pixels). */
  frontEntity(reach = 10, filter = null) {
    const d = DIRS[this.facing];
    const probe = { x: this.cx - 4 + d.x * (this.w / 2 + reach - 2), y: this.cy - 4 + d.y * (this.h / 2 + reach - 2), w: 8, h: 8 };
    return this.world.query(probe, (e) => e !== this && (!filter || filter(e)))[0] ?? null;
  }

  /** Ce qu'il y a devant (ou à côté) du héros et qui répond au bouton Action : { target, facing? }, ou null. */
  _reachable() {
    const talkable = (e) => typeof e.talk === 'function' && (e.canTalk?.() ?? true);
    let target = this.frontEntity(10, talkable);
    let counter = false;
    // Comptoir (propriété de tuile `counter`) : on parle au marchand par-dessus.
    if (!target) {
      const d = DIRS[this.facing];
      const tm = this.world.tilemap;
      const fx = Math.floor((this.cx + d.x * 12) / tm.tileSize);
      const fy = Math.floor((this.cy + d.y * 12) / tm.tileSize);
      counter = !!tm.propAt(fx, fy, 'counter');
      if (counter) target = this.frontEntity(26, talkable);
    }
    return target ? { target } : this._besideNpc(counter ? 26 : 10);
  }

  interact() {
    const found = this._reachable();
    if (!found) return false;
    if (found.facing) (this.diagonal = null), (this.facing = found.facing);
    found.target.talk(this);
    return true;
  }

  /** Ce que ferait le bouton Action maintenant, sans rien faire : 'talk', 'open', 'read', 'use', 'look', 'ride', 'dismount', 'enter', 'human' ou 'strike'. */
  get nextAction() {
    const found = this._reachable();
    return found ? (found.target.verb ?? 'look') : this.ride ? 'dismount' : this.fox ? 'human' : 'strike';
  }

  /**
   * Personnage à moins de `reach` pixels, devant ou sur le côté (pas dans le dos) : le héros se tourne
   * vers lui. L'épée garde la priorité près d'un monstre, ou si elle a quelque chose à frapper devant.
   */
  _besideNpc(reach) {
    const around = (m) => ({ x: this.x - m, y: this.y - m, w: this.w + 2 * m, h: this.h + 2 * m });
    const f = DIRS[this.facing];
    const to = (e) => ({ x: e.x + e.w / 2 - this.cx, y: e.y + e.h / 2 - this.cy });
    const far = (e) => Math.hypot(to(e).x, to(e).y);
    const npc = this.world
      .query(around(reach), (e) => e.has('npc') && (e.canTalk?.() ?? true) && to(e).x * f.x + to(e).y * f.y > -5)
      .sort((a, b) => far(a) - far(b))[0];
    if (!npc || this.world.query(around(32), (e) => e.has('enemy')).length) return null;
    const sword = this.swordRect();
    const tm = this.world.tilemap;
    const front = [this.cx + f.x * 12, this.cy + f.y * 12].map((v) => Math.floor(v / tm.tileSize));
    if (tm.propAt(...front, 'cuttable') || this.world.query(sword, (e) => e !== this && typeof e.onSwordHit === 'function').length) return null;
    const { x, y } = to(npc);
    return { target: npc, facing: Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down' };
  }

  /** Bouton d'action gardé appuyé après un coup : l'épée se charge ; relâché quand elle brille, le héros tourne. */
  _charge(input, dt) {
    if (this.windup == null) return false;
    if (input.down('action') && !this.react) {
      const before = this.windup;
      this.windup += dt;
      if (before < 0.15 && this.windup >= 0.15) this.world.add(new ChargeGlow(this));
      if (before < CHARGE && this.windup >= CHARGE) this.game.audio.play('chime');
      return false;
    }
    const ready = this.windup >= CHARGE && !this.react;
    this.windup = null;
    if (!ready) return false;
    this.attack = { t: 0, hit: new Set(), spin: true };
    this.adv.swung?.(true);
    this.slide = null;
    this.world.add(new Whirl(this, SPIN_TIME, SPIN_REACH));
    this.game.audio.play('sword');
    return true;
  }

  /** Tour complet : 0 à 1. */
  get spinning() {
    return this.attack?.spin ? Math.min(1, this.attack.t / SPIN_TIME) : 0;
  }

  _spinHits() {
    const R = SPIN_REACH;
    for (const e of this.world.query({ x: this.cx - R, y: this.cy - R, w: 2 * R, h: 2 * R }, (e) => e !== this && typeof e.onSwordHit === 'function')) {
      if (this.attack.hit.has(e) || Math.hypot(e.cx - this.cx, e.cy - this.cy) > R + 4) continue;
      this.attack.hit.add(e);
      e.onSwordHit(this);
    }
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    for (let ty = Math.floor((this.cy - 20) / ts); ty <= Math.floor((this.cy + 20) / ts); ty++) {
      for (let tx = Math.floor((this.cx - 20) / ts); tx <= Math.floor((this.cx + 20) / ts); tx++) this._cut(tx, ty);
    }
  }

  _cut(tx, ty) {
    cutTile(this.world, tx, ty);
  }

  startAttack() {
    this.adv.swung?.();
    this.attack = { t: 0, hit: new Set() };
    this.windup = 0;
    const { x, y } = this.aim;
    const d = Math.hypot(x, y);
    this.lunge = { t: 0, x: x / d, y: y / d };
    if (juiceOn(this.world)) this.world.add(new Slash(this));
    this.game.audio.play('sword');
  }

  /** Zone touchée par l'épée tout droit, selon `facing`. */
  swordRect() {
    const { x, y, w, h } = this;
    switch (this.facing) {
      case 'up':
        return { x: x + 1, y: y - 16, w: 6, h: 16 };
      case 'down':
        return { x: x + 3, y: y + h, w: 6, h: 13 };
      case 'left':
        return { x: x - 13, y: y - 2, w: 13, h: 7 };
      default:
        return { x: x + w, y: y - 2, w: 13, h: 7 };
    }
  }

  /** Coup en diagonale : la case de coin (null si le coup est droit). */
  swordCorner() {
    const { x, y } = this.aim;
    if (!x || !y) return null;
    return { x: x > 0 ? this.cx + 2 : this.cx - 15, y: y > 0 ? this.cy + 2 : this.cy - 15, w: 13, h: 13 };
  }

  /** En diagonale, la lame balaie le coin et aussi ce qui est juste devant. */
  _swordHits() {
    this._swordHit(this.swordRect());
    const corner = this.swordCorner();
    if (corner) this._swordHit(corner);
  }

  _swordHit(r) {
    // Combats faciles : un monstre est touché même si l'épée passe un peu à côté.
    // Les leviers, pots et autres objets gardent la zone exacte.
    const m = combatSettings(this.adv.state.difficulty.combat).reach;
    const wide = { x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m };
    for (const e of this.world.query(wide, (e) => e !== this && typeof e.onSwordHit === 'function' && (e.has('enemy') || rectsOverlap(r, e)))) {
      if (this.attack.hit.has(e)) continue;
      this.attack.hit.add(e);
      e.onSwordHit(this);
    }
    // Tuiles "coupables" (buissons...) : propriété de tuile { cuttable: true, cutTo: 'floor' }
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    for (let ty = Math.floor(r.y / ts); ty <= Math.floor((r.y + r.h - 1) / ts); ty++) {
      for (let tx = Math.floor(r.x / ts); tx <= Math.floor((r.x + r.w - 1) / ts); tx++) {
        if (rectsOverlap(r, { x: tx * ts + 3, y: ty * ts + 3, w: ts - 6, h: ts - 6 })) this._cut(tx, ty);
      }
    }
  }

  updateDuringScroll(dt, camera) {
    const tr = camera.transition;
    const push = 16 / camera.scrollDuration;
    this.x += tr.dir.x * push * dt;
    this.y += tr.dir.y * push * dt;
    this.anim.update(dt);
  }

  /** Image du héros : héroïne (heroine_*) si l'enfant l'a choisie ; en scaphandre sous l'eau (diver_*). */
  frameName(name) {
    const chars = this.game.themes.current.sprites.chars;
    const who = this.adv.mapDef?.underwater && chars.has?.('diver_down_0') ? 'diver_' : this.adv.state?.profile?.sex === 'f' && chars.has?.('heroine_down_0') ? 'heroine_' : 'player_';
    return name.replace('player_', who);
  }

  draw(r) {
    if (this.flashing || this.dive) return;
    withPose(r, this, () => this._drawBody(r));
    if (!(this.sinking > 0) || this.attack) this._drawBubble(r);
  }

  /** Bras levés, le trésor au-dessus de la tête. */
  _drawShow(r) {
    const th = this.game.themes.current.sprites;
    const k = raised(this);
    const sx = this.x - 3;
    const sy = this.y - 8;
    th.chars.draw(r, this.frameName('player_down_0'), sx, sy);
    if (k > 0.3 && !SpriteSheet.spy && !this.adv.mapDef?.underwater) {
      for (const x of [sx + 0.5, sx + 12.5]) {
        r.rect(x, sy + 1, 3, 8, '#1d4a25');
        r.rect(x + 0.5, sy + 1.5, 2, 7, '#3fa34d');
        r.rect(x + 0.5, sy - 0.5, 2, 2.5, '#f2c49b');
      }
    }
    if (k > 0.05 && th.objects.has(this.show.item)) th.objects.draw(r, this.show.item, sx, sy - 14 * k);
  }

  /** Il tourne sur lui-même, l'épée tendue. En 3D, c'est le modèle qui tourne. */
  _drawSpin(r, sx, sy) {
    const th = this.game.themes.current.sprites;
    const a = Math.atan2(DIRS[this.facing].y, DIRS[this.facing].x) + this.spinning * Math.PI * 2;
    const side = Math.abs(Math.cos(a)) > 0.7;
    const dir = side ? 'side' : Math.sin(a) < 0 ? 'up' : 'down';
    const body = () => th.chars.draw(r, this.frameName(`player_${dir}_1`), sx, sy, { flipX: side && Math.cos(a) < 0 });
    const sword = () => th.objects.draw(r, 'sword_side', this.cx - 8 + Math.cos(a) * 12, this.cy - 11 + Math.sin(a) * 12, { angle: a });
    if (Math.sin(a) < 0) (sword(), body());
    else (body(), sword());
  }

  /** À dos de monture. En 3D, un seul modèle porte les deux (monturem, monturef). */
  _drawRide(r, dir, sx, sy, flipX) {
    const { chars } = this.game.themes.current.sprites;
    if (SpriteSheet.spy) return chars.draw(r, `${this.frameName('player_').startsWith('heroine') ? 'monturef' : 'monturem'}_${dir}_0`, sx, sy);
    const horse = () => chars.draw(r, `${this.ride.props.sprite}_${dir}_${this.anim.frame.endsWith('1') ? 1 : 0}`, sx, sy, { flipX });
    const rider = () => chars.draw(r, this.frameName(`player_${dir}_0`), sx + (dir === 'side' ? (flipX ? 2 : -2) : 0), sy - (dir === 'side' ? 6 : 7), { flipX });
    if (dir === 'up') (horse(), rider());
    else (rider(), horse());
  }

  _drawBody(r) {
    if (this.show) return this._drawShow(r);
    const th = this.game.themes.current.sprites;
    const flipX = this.facing === 'left';
    const dir = animDir(this.facing);
    const sx = this.x - 3;
    const sy = this.y - 8 - (this.reel ? this.up : SpriteSheet.spy ? 0 : floating(this));
    if (this.barrel) return th.objects.draw(r, 'tonneau', sx, sy + (this.anim.frame.endsWith('1') ? -1 : 0));
    if (this.fox && !this.ride) return th.chars.draw(r, `renardmoi_${dir}_${this.anim.frame.endsWith('1') ? 1 : 0}`, sx, sy, { flipX });
    if (this.ride) return this._drawRide(r, dir, sx, sy, flipX);
    if (this.attack?.spin) return this._drawSpin(r, sx, sy);
    if (this.attack) {
      // Épée derrière le héros quand il regarde vers le haut.
      const sw = this.swordRect();
      const swordFrame = `sword_${dir}`;
      const aim = this.aim;
      const slant = aim.x && aim.y;
      const behind = slant ? aim.y < 0 : dir === 'up';
      const swing = juiceOn(this.world) && !SpriteSheet.spy; // la lame balaie (en 3D, c'est le modèle)
      const angle = swing ? swingAngle(aim, this.attack.t / this.attackTime) : Math.atan2(aim.y, aim.x);
      const drawSword = () => {
        if (swing) return th.objects.draw(r, 'sword_side', this.cx - 8 + Math.cos(angle) * 11, this.cy - 11 + Math.sin(angle) * 11, { angle });
        if (slant) th.objects.draw(r, 'sword_side', this.cx - 8 + aim.x * 8, this.cy - 10 + aim.y * 8, { angle: Math.atan2(aim.y, aim.x) });
        else if (dir === 'side') th.objects.draw(r, swordFrame, flipX ? sw.x - 3 : sw.x - 3, sw.y - 5, { flipX });
        else if (dir === 'up') th.objects.draw(r, swordFrame, sw.x - 5, sw.y);
        else th.objects.draw(r, swordFrame, sw.x - 5, sw.y - 3);
      };
      if (behind) drawSword();
      th.chars.draw(r, this.frameName(`player_${dir}_1`), sx, sy, { flipX });
      if (!behind) drawSword();
      if (this.adv.power('fireSword')) {
        // épée de feu : des flammèches le long de la lame
        const t = this.game.time * 20;
        for (let k = 0; k < 4; k++) {
          const color = k % 2 ? '#ffb03a' : '#ff5a1a';
          const far = 5 + ((k * 3 + t * 0.7) % 9);
          if (swing) r.rect(Math.round(this.cx - 1 + Math.cos(angle) * (far + 4)), Math.round(this.cy - 4 + Math.sin(angle) * (far + 4)), 2, 2, color);
          else if (slant) r.rect(Math.round(this.cx - 1 + aim.x * far), Math.round(this.cy - 3 + aim.y * far), 2, 2, color);
          else r.rect(Math.round(sw.x + ((k * 5 + t) % Math.max(1, sw.w))), Math.round(sw.y + ((k * 3 + t * 0.7) % Math.max(1, sw.h))), 2, 2, color);
        }
      }
      return;
    }
    if (this.sinking > 0) {
      // s'enfonce dans le sable : le bas du corps disparaît
      const k = Math.min(7, Math.round(this.sinking * 3.5));
      th.chars.draw(r, this.frameName(this.anim.frame), sx, sy + k, { flipX });
      if (SpriteSheet.spy) return; // en 3D, le modèle s'enfonce pour de vrai
      r.rect(sx + 1, this.y + 5, 14, 4, '#c8a050');
      r.rect(sx + 3, this.y + 4, 10, 1, '#e0c070');
      return;
    }
    th.chars.draw(r, this.frameName(this.anim.frame), sx, sy, { flipX });
  }

  /** Bulle des Marées prête : un cercle léger autour du héros. */
  _drawBubble(r) {
    if ((this.bubbleWait ?? 0) > 0 || !this.adv.power('bubble')) return;
    const c = r.ctx;
    c.save();
    c.globalAlpha = 0.45 + 0.1 * Math.sin(this.game.time * 3);
    c.strokeStyle = '#a8e0ff';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(this.cx, this.cy - 4, 10, 11, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
}

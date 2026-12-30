import { Animator, rectsOverlap } from '../../engine/index.js';
import { Enemy } from './Enemy.js';
import { Effect } from './Effect.js';
import { flashOver } from './juice.js';
import { withPose } from './pose.js';
import { Projectile } from './Projectile.js';
import { runMoves, stopMoves, drawMoves, rain, FallingBlock } from './bossMoves.js';
import { check } from '../script/conditions.js';
import { COMBAT_GAUGE } from '../difficulty.js';

// BOSS de fin de donjon : combat + questions.
// Il est protégé par un BOUCLIER. Le frapper déclenche une question :
//  - bonne réponse → le bouclier tombe quelques secondes : on peut le frapper (2 coups max) ;
//  - mauvaise réponse → le héros est blessé.
// Vaincu, il lève un drapeau (props.flag) qui peut ouvrir une porte, faire apparaître un coffre...
//
// Options : meltWith: 'fire' — le bouclier ne réagit qu'à ce projectile (carapace de glace du Yéti,
//                                yeux de Ronce-Noire avec 'arrow') ;
//           shots: 'snowball' — il lance ce projectile de temps en temps ;
//           moves: ['leap', ...] — ses coups à lui, joués dans l'ordre (voir bossMoves.js) ; ils remplacent la ruée et
//                                les tirs simples. `rest` : secondes entre deux coups ; `debris` : image des blocs qui tombent ;
//           meltWith: 'lift'  — seul le sort Lévitation le retourne : il flotte, sans défense (Gobe-Lune) ;
//           meltWith: 'echo'  — le sort Écho lui renvoie son propre tonnerre (Orageon) ;
//           still: true       — il ne bouge pas (arbre enraciné) ;
//           shieldText / resistText — ce qu'il dit quand le bouclier est touché / quand l'épée ne sert à rien ;
//           defeatedText — message quand il est vaincu (« Ronce-Noire est vaincue ! ») ;
//           meltWith: 'wall'  — il fonce jusqu'au mur ; sonné, il devient vulnérable (Minotaure) ;
//                                avec `debris`, blessé, ses chocs font tomber des pierres ;
//           dashSpeed : vitesse de ses ruées ;
//           hiddenUntil : condition — absent tant qu'elle est fausse (le Ver sort quand les 3 tambours ont sonné) ;
//           guardedBy : condition — tant qu'elle est fausse, on ne peut pas l'atteindre (guardText) ;
//           burrow: true      — il passe sous le sable (intouchable, une simple bosse qui suit le héros),
//                               puis ressort quelques secondes.
//           damage : dégâts au contact (1 par défaut) ;
//           intro : pages d'histoire en images qui le présentent la première fois qu'on entre dans sa salle ;
//           phases: [{ above: 8, meltWith, shots, moves, rain, minions, shieldSprite, text }, ...] — le combat change
//                               quand ses points de vie passent sous `above` (Morgor) :
//                               rain: true = pluie de feu sur le héros ; minions: { count, enemy: {...} } =
//                               il appelle des sbires, et reste protégé tant qu'ils sont là.
// Sprites attendus (planche 'boss', 32x32) : {sprite}_0, {sprite}_1, et {sprite}_shield ou boss_shield

export class Boss extends Enemy {
  constructor({ x, y, uid, name = 'Boss', hp = 6, flag = null, sprite = 'boss', seed = 1, meltWith = null, shots = null, still = false, shieldText = null, resistText = null, defeatedText = null, moves = null, rest = 1.9, debris = null, dashSpeed = 95, hiddenUntil = null, burrow = false, guardedBy = null, guardText = null, damage = 1, phases = null, intro = null }) {
    super({ x, y, uid, kind: 'boss', sprite, hp, speed: 18, damage, behavior: 'wander', drops: [], seed });
    this.bigHit = true; // coups forts : plus d'étincelles et un arrêt sur image plus long
    this.phases = phases;
    this.intro = intro; // pages d'histoire qui le présentent, la première fois qu'on le voit
    this.phase = -1;
    this.minions = [];
    this.rainTimer = 1.5;
    this.shieldSprite = null;
    this.x = x - 4;
    this.y = y + 4;
    this.w = 24;
    this.h = 18;
    this._name = name;
    this.flag = flag;
    this.meltWith = meltWith;
    this.shots = shots;
    this.still = still;
    this.shieldText = shieldText;
    this.resistText = resistText;
    this.defeatedText = defeatedText;
    this.moves = moves;
    this.moveIndex = 0;
    this.moveTimer = 1.6;
    this.move_ = null; // coup en cours : { id, wind }
    this.rest = rest;
    this.debris = debris;
    this.lift = 0; // hauteur pendant un bond
    this.dashSpeed = dashSpeed;
    this.dizzy = 0;
    this.hiddenUntil = hiddenUntil;
    this.burrow = burrow;
    this.guardedBy = guardedBy;
    this.guardText = guardText;
    this.under = burrow ? 2 : 0; // secondes restantes sous le sable
    this.surfaceTime = 0;
    this.wasHidden = null;
    this.shotTimer = 3;
    this.hintCooldown = 0;
    this.invulnTime = 0.6;
    this.shield = true;
    this.openTime = 0;
    this.openMax = 6; // secondes sans bouclier après une bonne réponse
    this.hitsThisWindow = 0;
    this.asking = false;
    this.dashCooldown = 2.5;
    this.dash = null;
    this.sprite = sprite;
    this.anim = new Animator({ idle: { frames: [`${sprite}_0`, `${sprite}_1`], fps: 3 } });
    this.anim.play('idle');
  }

  /** Nom affiché (peut venir du vocabulaire du thème : '{w:boss}'). */
  get portrait() {
    return this.sprite;
  }

  get displayName() {
    const t = this.adv.format(this._name);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /** Difficulté : vitesse, cadence, dégâts et durée sans bouclier. Ses points de vie ne changent pas (phases). */
  _tuneHp(c) {
    this.dashSpeed *= c.pace;
    this.openMax = c.open;
  }

  /** Protégé (par ses tentacules, par ses sbires...) ? */
  get guarded() {
    if (this.minions.some((m) => !m.dead)) return true;
    return this.shield && !!this.guardedBy && !check(this.guardedBy, this.adv.state);
  }

  /** Combat en plusieurs phases : on passe à la suivante quand les points de vie baissent. */
  _updatePhase() {
    if (!this.phases) return;
    const i = Math.max(0, this.phases.findIndex((p) => this.hp > (p.above ?? 0)));
    if (i === this.phase) return;
    const first = this.phase < 0;
    this.phase = i;
    const p = this.phases[i];
    this.meltWith = p.meltWith ?? null;
    this.shots = p.shots ?? null;
    this.moves = p.moves ?? null;
    this.move_ = null;
    this.rain = !!p.rain;
    this.shieldSprite = p.shieldSprite ?? null;
    if (p.resistText) this.resistText = p.resistText;
    if (p.shieldText) this.shieldText = p.shieldText;
    if (p.guardText) this.guardText = p.guardText;
    this._raiseShield();
    if (p.minions) {
      const n = p.minions.count ?? 3;
      const ts = this.world.tilemap.tileSize;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + 0.5;
        const m = new Enemy({ x: this.cx + Math.cos(a) * 40 - 8, y: this.cy + Math.sin(a) * 30 - 8, seed: k + 7, ...p.minions.enemy });
        if (this.world.tilemap.isSolidTile(Math.floor(m.cx / ts), Math.floor(m.cy / ts))) (m.x = this.cx - 6), (m.y = this.cy + 20);
        this.minions.push(this.world.add(m));
        this.world.add(new Effect(m.cx, m.cy, { duration: 0.4 }));
      }
    }
    if (!first) {
      this.world.camera.shake(4, 0.6);
      this.game.audio.play('boom');
      if (p.text) this.adv.say(p.text, { speaker: this.displayName, portrait: this.portrait });
    }
  }

  /** Pluie de feu : des boules tombent du ciel près du héros (leur ombre prévient). */
  _updateRain(dt) {
    if (!this.rain || this.asking) return;
    if ((this.rainTimer -= dt * this.pace) > 0) return;
    this.rainTimer = 1.1 + this.rng() * 0.5;
    const h = this.adv.hero;
    if (!h) return;
    const slow = this.adv.power('slow');
    this.world.add(new FallingBlock(h.cx + (this.rng() - 0.5) * 28, h.cy + (this.rng() - 0.5) * 20, { delay: (slow ? 1.7 : 1.05) / this.pace }));
  }

  _guardHint() {
    this.game.audio.play('boss_shield');
    if (this.hintCooldown <= 0) (this.hintCooldown = 2.5), this.adv.toast(this.guardText ?? 'Il est protégé !');
  }

  /** Absent (pas encore réveillé) ? */
  get hidden() {
    return !!this.hiddenUntil && !check(this.hiddenUntil, this.adv.state);
  }

  /** Sous le sable : il ne peut pas être touché. */
  /** Ombre au sol : grande, sauf quand il est sous le sable. */
  get shadow() {
    return this.buried ? 0 : this.lift ? 9 : 13;
  }

  set shadow(v) {}

  get buried() {
    return this.burrow && this.under > 0;
  }

  update(dt) {
    this.home ??= this._homeRoom();
    this._fight(dt);
    this._stayHome();
  }

  _homeRoom() {
    const cam = this.world.camera;
    return cam.mode === 'rooms' ? cam.roomRect(cam.roomOf(this.cx, this.cy)) : null;
  }

  /** Un boss ne quitte jamais sa salle, même par une grille ouverte : on le retrouve toujours là où est son trésor. */
  _stayHome() {
    if (!this.home || !this.world) return;
    const { x, y, w, h } = this.home;
    const ts = this.world.tilemap.tileSize;
    this.x = Math.min(Math.max(this.x, x + ts), x + w - ts - this.w);
    this.y = Math.min(Math.max(this.y, y + ts), y + h - ts - this.h);
  }

  _fight(dt) {
    if (!this.active) return;
    if (!this.tuned) this._tune();
    const hidden = this.hidden;
    if (this.wasHidden && !hidden) {
      // il se réveille !
      this.world.camera.shake(5, 0.8);
      this.game.audio.play('boom');
      this.adv.toast(`${this.displayName} sort du sable !`);
    }
    this.wasHidden = hidden;
    this.visible = !hidden;
    if (hidden) return;
    this.anim.update(dt);
    if (this.burrow && !this.asking) {
      if (this.under > 0) {
        this.under -= dt;
        const h = this.adv.hero;
        if (h) {
          const dx = h.cx - this.cx;
          const dy = h.cy - this.cy;
          const d = Math.hypot(dx, dy) || 1;
          this.move((dx / d) * 34 * this.pace * dt, (dy / d) * 34 * this.pace * dt);
        }
        if (this.under <= 0) {
          this.surfaceTime = 4.5;
          this.game.audio.play('boom');
          this.world.camera.shake(3, 0.3);
          this.world.add(new Effect(this.cx, this.cy));
          this.moveTimer = 0.1; // il recrache ses pierres en sortant
        }
        return;
      }
      // à la surface : il replonge quand le temps est écoulé (sauf si son bouclier est baissé)
      if (this.shield && (this.surfaceTime -= dt) <= 0) {
        this.under = 3;
        stopMoves(this);
        this.world.add(new Effect(this.cx, this.cy));
        return;
      }
    }
    this._updatePhase();
    this._updateRain(dt);
    if (!this.air && this.updateStatus(dt)) return;
    // Fenêtre de vulnérabilité
    if (!this.shield) {
      this.openTime -= dt;
      if (this.openTime <= 0 || this.hitsThisWindow >= 2) this._raiseShield();
    }
    // Soulevé par un sort : il gigote en l'air tant que son bouclier est baissé, puis il retombe
    if (this.floaty && !this.air) {
      const high = this.shield ? 0 : 11 + Math.sin(this.game.time * 5) * 2;
      this.lift += (high - this.lift) * Math.min(1, dt * 7);
      if (this.shield && this.lift < 0.5) {
        this.lift = 0;
        this.floaty = false;
        this.world.camera.shake(3, 0.3);
        this.game.audio.play('boom');
      }
    }
    // Ruée vers le héros de temps en temps
    const hero = this.adv.hero;
    this.hintCooldown -= dt;
    if (this.moves && hero && !hero.dead) runMoves(this, dt);
    if (this.shots && !this.moves && hero && !this.asking && (this.shotTimer -= dt * this.pace) <= 0) {
      this.shotTimer = 2.6 + this.rng() * 1.2;
      this.world.add(new Projectile({ x: this.cx, y: this.cy, dir: { x: hero.cx - this.cx, y: hero.cy - this.cy }, kind: this.shots, speed: 80, hostile: true, range: 170, owner: this }));
      this.game.audio.play('throw');
    }
    const wall = this.meltWith === 'wall';
    if (this.air) {
      // en plein bond : il passe au-dessus de tout
    } else if (this.floaty) {
      // en l'air : il ne touche plus le sol
    } else if (this.dizzy > 0) {
      // sonné contre un mur : il ne bouge plus
      this.dizzy -= dt;
    } else if (this.still) {
      // enraciné : ne bouge pas
    } else if (this.dash) {
      this.dash.t -= dt;
      const res = this.move(this.dash.vx * dt, this.dash.vy * dt);
      if (res.hitX || res.hitY) {
        this.dash = null;
        if (wall && this.shield) {
          this.dizzy = 3;
          this.world.camera.shake(4, 0.4);
          this.game.audio.play('boom');
          if (this.debris && this.hp <= this.maxHp / 2 && hero) rain(this, 3, this.debris);
          if (this.hintCooldown <= 0) (this.hintCooldown = 3), this.adv.toast('Il est sonné ! Frappe-le vite !');
        }
      } else if (this.dash.t <= 0) this.dash = null;
    } else if (this.moves) {
      if (!this.move_) this.behavior(this, dt);
    } else {
      this.dashCooldown -= dt * this.pace;
      if (this.dashCooldown <= 0 && hero) {
        const dx = hero.cx - this.cx;
        const dy = hero.cy - this.cy;
        const d = Math.hypot(dx, dy) || 1;
        // Le Minotaure fonce tout droit jusqu'au mur (sur l'axe principal).
        const sp = this.dashSpeed;
        this.dash = wall ? (Math.abs(dx) > Math.abs(dy) ? { vx: Math.sign(dx) * sp, vy: 0, t: 4 } : { vx: 0, vy: Math.sign(dy) * sp, t: 4 }) : { vx: (dx / d) * sp, vy: (dy / d) * sp, t: 0.55 };
        this.dashCooldown = 2 + this.rng() * 1.5;
        this.game.audio.play('boss_dash');
      } else this.behavior(this, dt);
    }
    if (hero && !hero.dead && !this.air && !this.floaty && rectsOverlap(this, hero)) hero.hurt(this.damage, this);
  }

  _raiseShield() {
    if (this.shield) return;
    this.shield = true;
    this.game.audio.play('boss_shield');
  }

  onSwordHit(hero) {
    if (this.hidden || this.air) return;
    if (this.buried) {
      if (this.hintCooldown <= 0) (this.hintCooldown = 2.5), this.adv.toast('Il est sous le sable ! Attends qu’il sorte.');
      return;
    }
    if (this.guarded) return this._guardHint();
    if (!this.shield) {
      if (this.hurt(hero.swordDamage ?? 1, hero, { knockback: 60 })) {
        this.hitsThisWindow++;
        this.game.audio.play('hit');
        this.world.camera.shake(2, 0.2);
      }
      return;
    }
    if (this.meltWith === 'wall' && this.dizzy > 0) return this._challenge(hero);
    if (this.meltWith) {
      if (this.hintCooldown <= 0) (this.hintCooldown = 2.5), this.adv.toast(this.resistText ?? 'Sa carapace de glace résiste à l’épée : il faut du feu !');
      this.game.audio.play('boss_shield');
      return;
    }
    this._challenge(hero);
  }

  /** Sort du héros : celui que demande `meltWith` ('lift') le soulève. Renvoie false si le sort ne lui fait rien. */
  onSpell(spell, hero) {
    if (this.hidden || this.buried || this.air || this.asking) return true;
    if (this.meltWith !== spell) return false;
    if (this.guarded) return this._guardHint(), true;
    if (this.shield) this._challenge(hero);
    return true;
  }

  /** Projectile du héros : blesse le boss sans bouclier ; fait fondre la carapace si c'est le bon. */
  onProjectile(p) {
    if (p.hostile) return false;
    if (this.hidden || this.buried || this.air) return false;
    if (this.guarded) return (this._guardHint(), true);
    const hero = this.adv.hero;
    if (!this.shield) {
      if (this.hurt(1, p, { knockback: 60 })) (this.hitsThisWindow++, this.game.audio.play('hit'));
    } else if (!this.meltWith || p.kind === this.meltWith) this._challenge(hero);
    else this.game.audio.play('boss_shield');
    return true;
  }

  /** Le bouclier tombe pour quelques secondes. */
  _openShield() {
    this.shield = false;
    this.floaty = this.meltWith === 'lift';
    if (this.floaty) this.game.audio.play('lift');
    stopMoves(this);
    this.openTime = this.openMax;
    this.hitsThisWindow = 0;
    this.game.audio.play('boss_open');
    this.adv.toast('Le bouclier tombe : frappe vite !');
  }

  /** Bouclier touché : une question. Juste → le bouclier tombe ; faux → le héros est blessé. */
  _challenge(hero) {
    if (this.asking) return;
    if (this.adv.noQuestions) return this._openShield(); // l'Arène
    this.asking = true;
    this.game.audio.play('boss_shield');
    hero.knock = { vx: Math.sign(hero.cx - this.cx) * 120, vy: Math.sign(hero.cy - this.cy) * 120, t: 0.12 };
    const text = this.shieldText ?? (this.meltWith ? '« Grrr ! Ma carapace fond... mais elle ne tombera que si tu réponds juste ! »' : '« Mon bouclier ne tombera que si tu réponds juste ! »');
    this.adv.say(text, {
      speaker: this.displayName,
      portrait: this.portrait,
      onClose: () =>
        this.adv.quiz(
          { count: 1, cooldown: 0 },
          (res) => {
            this.asking = false;
            if (res.correct > 0) this._openShield();
            else {
              hero.invuln = 0;
              hero.hurt(1, this);
              this.adv.toast('Raté ! Le bouclier tient bon.');
            }
          },
          this.displayName,
          this.portrait,
        ),
    });
  }

  die() {
    this.kill();
    this.adv.state.recordCombat(COMBAT_GAUGE.boss);
    this.rain = false;
    stopMoves(this);
    for (const m of this.minions) if (!m.dead) m.kill();
    if (this.uid) this.adv.state.setFlag(`killed:${this.uid}`);
    if (this.flag) this.adv.state.setFlag(this.flag);
    const text = this.defeatedText ?? `${this.displayName} est vaincu !`;
    const shown = this.adv.bossDefeated?.(this, text);
    this.game.audio.play(shown ? 'boss_down' : 'quest_done');
    for (let i = 0; i < 4; i++) this.world.add(new Effect(this.cx + (i % 2 ? 8 : -8), this.cy + (i < 2 ? -6 : 6), { duration: 0.5 }));
    this.world.camera.shake(4, 0.5);
    if (!shown) this.adv.toast(text);
  }

  /** Caché parmi ses doubles (Chef des Masques) ? */
  get hiding() {
    return !!this.decoys?.some((d) => !d.dead);
  }

  /** Lueur rouge de ses yeux, quand il se cache. */
  get light() {
    return this.hiding ? { r: 20, color: '#ff5040', dy: -8 } : null;
  }

  /** Image du boss et de son bouclier (aussi pour les faux Chefs des Masques). */
  drawBody(r, x, y) {
    const sheet = this.game.themes.current.sprites.boss;
    const body = () => sheet.draw(r, this.anim.frame, x - 4, y - 14);
    withPose(r, this, () => {
      body();
      flashOver(r, this, body);
    });
    // Bouclier : image propre au boss ({sprite}_shield) si elle existe.
    const shield = this.shieldSprite && sheet.has(this.shieldSprite) ? this.shieldSprite : sheet.has(`${this.sprite}_shield`) ? `${this.sprite}_shield` : 'boss_shield';
    if (this.shield && Math.floor(this.game.time * 6) % 3 !== 0) sheet.draw(r, shield, x - 4, y - 14);
  }

  /** Dessins au sol (cible d'un bond, tourbillon). La vue 3D les pose à plat elle-même : r.noGround. */
  drawGround(r) {
    drawMoves(r, this);
  }

  /** Centre du dessin au sol en cours, ou null. */
  get groundMark() {
    if (this.air) return { x: this.air.to.x + this.w / 2, y: this.air.to.y + this.h / 2 + 6 };
    return this.whirl > 0 ? { x: this.cx, y: this.cy } : null;
  }

  draw(r) {
    if ((this.flashing && !(this.hitFlash > 0)) || this.hidden) return; // clignote, sauf pendant l'éclair du coup
    const sheet = this.game.themes.current.sprites.boss;
    if (this.buried) return sheet.draw(r, sheet.has(`${this.sprite}_under`) ? `${this.sprite}_under` : this.anim.frame, this.x - 4, this.y - 14);
    if (!r.noGround) this.drawGround(r);
    if (this.dizzy > 0) {
      const t = this.game.time * 6;
      for (let k = 0; k < 4; k++) r.rect(Math.round(this.cx - 1 + Math.cos(t + k * 1.6) * 10), Math.round(this.y - 18 + Math.sin(t + k * 1.6) * 3), 2, 2, '#ffe066');
    }
    // Il prépare un coup : il tremble sur place.
    const shiver = this.move_?.wind > 0 ? Math.round(Math.sin(this.game.time * 45)) : 0;
    const x = this.x + shiver;
    const y = this.y - this.lift;
    this.drawBody(r, x, y);
    if (this.hiding) {
      // parmi ses doubles : ses yeux rouges le trahissent
      for (const dx of [-4, 2]) r.rect(Math.round(this.cx + dx), Math.round(y - 6), 3, 2, '#ff2a2a');
      return;
    }
    if (!this.shield) {
      // Jauge de la fenêtre de vulnérabilité
      const k = Math.max(0, this.openTime / this.openMax);
      r.rect(this.x, y - 18, Math.round(24 * k), 2, '#ffd35a');
    }
  }
}

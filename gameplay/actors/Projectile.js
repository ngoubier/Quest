import { Entity } from '../../engine/index.js';
import { Effect } from './Effect.js';
import { cutTile } from './cut.js';

// PROJECTILE : flammèche du bâton de feu, boule de neige d'un monstre, flèche...
//  - vole en ligne droite, disparaît contre un mur ou au bout de sa portée ;
//  - passe au-dessus des tuiles basses (propriété de tuile `low` : eau, trou) ;
//  - un objet peut réagir avec onProjectile(p) (brasero, mur de glace, boss) : renvoie true s'il l'arrête ;
//  - `hostile` : lancé par un monstre, il blesse le héros (un coup d'épée le détruit).
//
// Images (planche 'objects') : {kind}_0, {kind}_1 — ou, pour un projectile orienté (flèche),
// {kind}_side (vers la droite, tournée pour une diagonale), {kind}_up, {kind}_down

export class Projectile extends Entity {
  constructor({ x, y, dir, kind = 'fire', speed = 150, hostile = false, damage = 1, range = 150, owner = null, cuts = false, breaks = false }) {
    super({ x: x - 3, y: y - 3, w: 6, h: 6, tags: ['projectile'] });
    this.shadow = 3;
    this.shadowY = 6; // l'objet vole : son ombre est au sol, plus bas
    const len = Math.hypot(dir.x, dir.y) || 1;
    this.vx = (dir.x / len) * speed;
    this.vy = (dir.y / len) * speed;
    this.slant = Math.abs(Math.abs(this.vx) - Math.abs(this.vy)) < 0.01; // pile en diagonale
    this.kind = kind;
    this.hostile = hostile;
    this.damage = damage;
    this.left = range;
    this.owner = owner;
    this.cuts = cuts; // coupe les tuiles « coupables » qu'il traverse (trident dans les algues)
    this.breaks = breaks; // casse la première tuile « coupable » qu'il touche, et s'y arrête (flèche du héros)
    this.t = 0;
    this.z = 50;
  }

  get adv() {
    return this.world.adv;
  }

  stop() {
    if (this.dead) return;
    this.world.add(new Effect(this.cx, this.cy, { duration: 0.18 }));
    this.kill();
  }

  /** Mur ? Les tuiles basses (eau...) laissent passer. */
  _hitsWall() {
    const tm = this.world.tilemap;
    const ts = tm.tileSize;
    const tx = Math.floor(this.cx / ts);
    const ty = Math.floor(this.cy / ts);
    if (tx < 0 || ty < 0 || tx >= tm.width || ty >= tm.height) return true;
    return tm.isSolidTile(tx, ty) && !tm.propAt(tx, ty, 'low');
  }

  update(dt) {
    this.t += dt;
    const step = Math.hypot(this.vx, this.vy) * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.left -= step;
    if (this.cuts) {
      const tm = this.world.tilemap;
      const tx = Math.floor(this.cx / tm.tileSize);
      const ty = Math.floor(this.cy / tm.tileSize);
      if (tm.propAt(tx, ty, 'cuttable')) {
        tm.set('ground', tx, ty, tm.propAt(tx, ty, 'cutTo') || 'floor');
        this.world.add(new Effect(tx * tm.tileSize + 8, ty * tm.tileSize + 8));
        this.world.game.audio.play('cut');
      }
    }
    if (this.breaks && this.left > 0) {
      const ts = this.world.tilemap.tileSize;
      if (cutTile(this.world, Math.floor(this.cx / ts), Math.floor(this.cy / ts))) return this.stop();
    }
    if (this.left <= 0 || this._hitsWall()) return this.stop();
    for (const e of this.world.query(this, (o) => o !== this && o !== this.owner && !o.has('projectile'))) {
      if (typeof e.onProjectile === 'function') {
        if (e.onProjectile(this)) return this.stop();
        continue;
      }
      if (this.hostile) {
        if (e.has('hero')) {
          e.hurt(this.damage, this);
          return this.stop();
        }
        if (e.solid && !e.has('enemy')) return this.stop();
      } else if (e.has('enemy')) {
        if (e.hurt(this.damage, this, { knockback: 120 })) this.world.game.audio.play('hit');
        return this.stop();
      } else if (e.solid && !e.has('hero')) return this.stop();
    }
  }

  /** Flammèche : elle éclaire en volant (ambiance). */
  get light() {
    return this.kind === 'fire' ? { r: 34, color: '#ff9a3a', flicker: 0.1 } : null;
  }

  /** Un coup d'épée détruit un projectile ennemi. */
  onSwordHit() {
    if (this.hostile) this.stop();
  }

  draw(r) {
    const sheet = this.world.game.themes.current.sprites.objects;
    // Projectile orienté (flèche) : images {kind}_side (vers la droite), {kind}_up, {kind}_down.
    if (sheet.has(`${this.kind}_side`)) {
      if (this.slant) return sheet.draw(r, `${this.kind}_side`, this.x - 5, this.y - 5, { angle: Math.atan2(this.vy, this.vx) });
      const side = Math.abs(this.vx) >= Math.abs(this.vy);
      const frame = side ? `${this.kind}_side` : this.vy < 0 ? `${this.kind}_up` : `${this.kind}_down`;
      return sheet.draw(r, frame, this.x - 5, this.y - 5, { flipX: side && this.vx < 0 });
    }
    sheet.draw(r, `${this.kind}_${Math.floor(this.t * 10) % 2}`, this.x - 5, this.y - 5);
  }
}

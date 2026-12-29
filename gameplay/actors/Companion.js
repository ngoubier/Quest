import { Entity } from '../../engine/index.js';

// COMPAGNON : un petit animal qui suit le héros (sans le gêner), va chercher les pièces
// tombées pas loin et trouve de temps en temps un indice. Sprites (planche 'objects') : pet_0, pet_1.

const SEE = 80; // distance (px) où il repère une pièce, depuis le héros
const SPEED = 120;

export class Companion extends Entity {
  constructor(hero, { hintEvery = 480 } = {}) {
    super({ x: hero.x, y: hero.y + 10, w: 10, h: 8, tags: ['companion'] });
    this.shadow = 5;
    this.hero = hero;
    this.trail = [];
    this.hintEvery = hintEvery; // secondes de jeu entre deux indices
    this.t = 0;
    this.flip = false;
    this.moving = false;
    this.jump = 0;
    this.fetch = null; // pièce qu'il va chercher ({ item: Pickup, got })
    this.look = 0;
  }

  get adv() {
    return this.world.adv;
  }

  _follow(dt) {
    const h = this.hero;
    const last = this.trail[this.trail.length - 1];
    if (!last || last.x !== h.x || last.y !== h.y + 2) this.trail.push({ x: h.x, y: h.y + 2 });
    // Il reste à environ 14 px derrière le héros (sans se coller à lui).
    const near = this.trail.length && Math.hypot(this.trail[0].x - h.x, this.trail[0].y - h.y - 2) < 14;
    if (this.trail.length > 4 && !near) {
      const p = this.trail.shift();
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      this.moving = Math.abs(dx) + Math.abs(dy) > 0.3;
      if (Math.abs(dx) > 0.3) this.flip = dx < 0;
      this.x = p.x;
      this.y = p.y;
    } else this.moving = false;
    if (Math.hypot(h.x - this.x, h.y - this.y) > 90) {
      this.x = h.x;
      this.y = h.y + 10;
      this.trail = [];
    }
  }

  /** Peut-il aller tout droit jusqu'à (x, y) ? Ni mur, ni trou, ni bloc ou grille sur le chemin. */
  _clearTo(x, y) {
    const w = this.world;
    const tm = w.tilemap;
    const solids = w.entities.filter((e) => e.solid && !e.dead && !e.has('enemy'));
    const n = Math.max(1, Math.ceil(Math.hypot(x - this.cx, y - this.cy) / 5));
    for (let k = 1; k <= n; k++) {
      const px = this.cx + ((x - this.cx) * k) / n;
      const py = this.cy + ((y - this.cy) * k) / n;
      if (tm.isSolidAt(px, py) || tm.propAt(Math.floor(px / tm.tileSize), Math.floor(py / tm.tileSize), 'pit')) return false;
      if (solids.some((e) => px > e.x && px < e.x + e.w && py > e.y && py < e.y + e.h)) return false;
    }
    return true;
  }

  /** La pièce la plus proche à rapporter : pas trop près du héros, et dans la partie visible. */
  _spot() {
    const h = this.hero;
    const v = this.world.camera.view;
    let best = null;
    for (const e of this.world.entities) {
      if (!e.has('pickup') || e.dead || e.hidden || e.carrier || e.props.item !== 'coin' || e.t < 0.7) continue;
      if (e.cx < v.x || e.cx > v.x + v.w || e.cy < v.y || e.cy > v.y + v.h) continue;
      const d = Math.hypot(e.cx - h.cx, e.cy - h.cy);
      if (d < 20 || d > SEE || (best && d >= best.d) || !this._clearTo(e.cx, e.cy)) continue;
      best = { d, e };
    }
    return best?.e ?? null;
  }

  /** Va chercher une pièce et la rapporte. Renvoie true tant qu'il est occupé. */
  _fetch(dt) {
    if (!this.fetch) {
      if ((this.look -= dt) > 0) return false;
      this.look = 0.25;
      const item = this._spot();
      if (!item) return false;
      this.fetch = { item, got: false };
    }
    const f = this.fetch;
    const target = f.got ? this.hero : f.item;
    const dx = target.cx - this.cx;
    const dy = target.cy - this.cy;
    const d = Math.hypot(dx, dy);
    // ramassée (par lui ou par le héros), disparue, ou le héros est parti loin
    if (f.item.dead || (!f.got && f.item.carrier) || (!f.got && Math.hypot(this.hero.x - this.x, this.hero.y - this.y) > 110)) return this._stopFetch();
    if (!f.got && d < 6) (f.got = true), (f.item.carrier = this);
    const k = Math.min(1, (SPEED * dt) / (d || 1));
    this.x += dx * k;
    this.y += dy * k;
    this.moving = true;
    if (Math.abs(dx) > 1) this.flip = dx < 0;
    return true;
  }

  _stopFetch() {
    if (this.fetch?.item.carrier === this) this.fetch.item.carrier = null;
    this.fetch = null;
    this.trail = [{ x: this.x, y: this.y }]; // il revient derrière le héros
    return false;
  }

  update(dt) {
    this.t += dt;
    if (!this._fetch(dt)) this._follow(dt);
    if (this.jump > 0) this.jump -= dt;
    // Indice gratuit de temps en temps.
    const st = this.adv.state;
    st.petTime = (st.petTime ?? 0) + dt;
    if (st.petTime >= this.hintEvery) {
      st.petTime = 0;
      st.give('hint', 1, 99);
      this.jump = 0.6;
      this.world.game.audio.play('secret');
      this.adv.toast(`${this.adv.petName} a trouvé un indice !`);
    }
  }

  updateDuringScroll(dt) {
    if (this.fetch && !this.fetch.got) this._stopFetch();
    this._follow(dt);
  }

  draw(r) {
    const frame = this.moving && Math.floor(this.t * 8) % 2 ? 'pet_1' : 'pet_0';
    const hop = this.jump > 0 ? -Math.round(Math.sin((this.jump / 0.6) * Math.PI) * 6) : 0;
    this.world.game.themes.current.sprites.objects.draw(r, frame, this.x - 3, this.y - 8 + hop, { flipX: this.flip });
  }
}

import { rectsOverlap } from '../core/math.js';
import { moveAndSlide } from '../physics/collision.js';

// Le monde : une carte + des entités + une caméra.
// Il met à jour les entités, gère leurs collisions et les dessine triées en profondeur.

export class World {
  /**
   * @param {object} o
   * @param {import('../core/Game.js').Game} o.game
   * @param {import('./Tilemap.js').Tilemap} o.tilemap
   * @param {import('./Camera.js').Camera} o.camera
   * @param {{x:number,y:number,w:number,h:number}} [o.viewport] zone de l'écran où le monde est affiché
   */
  constructor({ game, tilemap, camera, viewport }) {
    this.game = game;
    this.tilemap = tilemap;
    this.camera = camera;
    this.viewport = viewport || { x: 0, y: 0, w: camera.width, h: camera.height };
    this.entities = [];
    this.scenery = []; // mobilier immobile : { sortY, draw(r), box } ; dessiné à sa place parmi les entités
    this.time = 0;
    this.softShadows = false; // ombres douces : sous les entités (getter `shadow`) et au pied des murs
    this.blend = false; // transitions arrondies entre terrains (herbe, chemin, sable, eau...)
    this.life = false; // décor vivant : herbe et arbres au vent, reflets sur l'eau
  }

  add(entity) {
    entity.world = this;
    entity.dead = false;
    this.entities.push(entity);
    entity.added(this);
    return entity;
  }

  remove(entity) {
    entity.dead = true;
  }

  /** Une zone est bloquée par la carte ou par une entité solide (autre que `self` et que celles de `except`). */
  isBlocked(x, y, w, h, self = null, except = null) {
    if (this.tilemap.rectHitsSolid(x, y, w, h) || this.tilemap.rectNeeds(x, y, w, h, self?.treads)) return true;
    const r = { x, y, w, h };
    for (const e of this.entities) {
      if (e !== self && e.solid && !e.dead && rectsOverlap(r, e) && !except?.includes(e)) return true;
    }
    return false;
  }

  /** Solides apparus sur `entity` (coffre, tambour déterré...). Le héros n'en fait pas partie : lui s'écartera (`yields`). */
  solidsOver(entity) {
    return this.entities.filter((e) => e !== entity && e.solid && !e.yields && !e.dead && rectsOverlap(entity, e));
  }

  /** Un solide déjà posé sur l'entité ne la retient pas : elle peut toujours en sortir. */
  moveEntity(entity, dx, dy, opts) {
    const over = this.solidsOver(entity);
    return moveAndSlide(entity, dx, dy, (x, y, w, h) => this.isBlocked(x, y, w, h, entity, over), opts);
  }

  /** La place libre la plus proche juste à côté de `solid`, pour `entity` : { x, y }, ou null s'il n'y en a pas. */
  spotBeside(entity, solid) {
    const { x, y, w, h } = entity;
    const spots = [{ x, y: solid.y + solid.h }, { x, y: solid.y - h }, { x: solid.x - w, y }, { x: solid.x + solid.w, y }];
    const far = (s) => Math.abs(s.x - x) + Math.abs(s.y - y);
    return spots.filter((s) => !this.isBlocked(s.x, s.y, w, h, entity)).sort((a, b) => far(a) - far(b))[0] ?? null;
  }

  /** Entités qui chevauchent `rect`, filtrées optionnellement. */
  query(rect, filter = null) {
    return this.entities.filter((e) => !e.dead && rectsOverlap(rect, e) && (!filter || filter(e)));
  }

  byTag(tag) {
    return this.entities.filter((e) => !e.dead && e.has(tag));
  }

  update(dt) {
    this.time += dt;
    const scrolling = this.camera.isTransitioning;
    for (const e of [...this.entities]) {
      if (e.dead) continue;
      if (scrolling) e.updateDuringScroll(dt, this.camera);
      else e.update(dt);
    }
    if (this.entities.some((e) => e.dead)) {
      this.entities = this.entities.filter((e) => {
        if (e.dead) e.removed(this);
        return !e.dead;
      });
    }
    this.camera.update(dt);
  }

  draw(r) {
    const cam = this.camera;
    const view = cam.view;
    r.pushWorld(cam, this.viewport);
    this.tilemap.draw(r, view, this.time, { soft: this.softShadows, blend: this.blend, life: this.life });
    const near = this.scenery.filter(({ box: b }) => b.x < view.x + view.w && b.x + b.w > view.x && b.y < view.y + view.h && b.y + b.h > view.y);
    const visible = [...near, ...this.entities.filter((e) => e.visible && !e.dead)].sort((a, b) => a.sortY - b.sortY);
    if (this.softShadows) for (const e of visible) this._drawShadow(r, e);
    for (const e of visible) e.draw(r);
    // Cimes des arbres : transparentes devant les personnages et objets (ceux qui ont une ombre).
    const reveal = visible.filter((e) => e.shadow).map((e) => ({ x: e.x, y: e.y - 12, w: e.w, h: e.h + 12 }));
    this.tilemap.draw(r, view, this.time, { above: true, reveal, life: this.life });
    if (this.game?.debug?.enabled) this._drawDebug(r, view);
    r.popWorld();
  }

  /**
   * Ombre douce au sol, un peu décalée vers la droite (soleil en haut à gauche).
   * L'entité choisit sa taille : `shadow` (demi-largeur en pixels, 0 = pas d'ombre) ;
   * `shadowY` : décalage vers le bas (créature qui vole : l'ombre est plus loin).
   */
  _drawShadow(r, e) {
    const rx = e.shadow;
    if (!rx) return;
    const c = r.ctx;
    const x = e.cx + 1;
    const y = e.y + e.h - 1 + (e.shadowY ?? 0);
    const g = c.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(16,14,40,0.38)');
    g.addColorStop(0.55, 'rgba(16,14,40,0.24)');
    g.addColorStop(1, 'rgba(16,14,40,0)');
    c.save();
    c.fillStyle = g;
    c.translate(x, y);
    c.scale(1, 0.42);
    c.translate(-x, -y);
    c.fillRect(x - rx, y - rx, rx * 2, rx * 2);
    c.restore();
  }

  _drawDebug(r, view) {
    const ts = this.tilemap.tileSize;
    const tm = this.tilemap;
    const x0 = Math.floor(view.x / ts);
    const y0 = Math.floor(view.y / ts);
    for (let ty = y0; ty <= y0 + Math.ceil(view.h / ts); ty++) {
      for (let tx = x0; tx <= x0 + Math.ceil(view.w / ts); tx++) {
        if (tm.inBounds(tx, ty) && tm.isSolidTile(tx, ty)) r.rect(tx * ts, ty * ts, ts, ts, 'rgba(255,40,40,0.28)');
      }
    }
    for (const e of this.entities) {
      if (e.dead) continue;
      r.strokeRect(Math.round(e.x), Math.round(e.y), e.w, e.h, e.solid ? '#ff0' : '#0f0');
    }
  }
}

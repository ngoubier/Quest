// Pile de scènes + transitions (fondu au noir).
// Une scène `closable` a une croix rouge dans le coin de sa fenêtre.
import { drawBack, drawClose } from '../ui/shapes.js';

export class SceneManager {
  constructor(game) {
    this.game = game;
    this.stack = [];
    this.transition = null;
    this.cross = null; // croix affichée : { scene, x, y }
  }

  /** Prévient quand la scène du dessus change (événement 'scene'). */
  _changed() {
    this.cross = null;
    this.game.events?.emit('scene', this.top);
  }

  get top() {
    return this.stack[this.stack.length - 1] || null;
  }

  push(scene, data) {
    scene.game = this.game;
    scene.manager = this;
    this.stack.push(scene);
    this._changed();
    scene.enter(data);
    return scene;
  }

  pop(result) {
    const s = this.stack.pop();
    s?.exit();
    this._changed();
    this.top?.resume(result);
    return s;
  }

  /** Vide la pile et la remplace par `scene`. */
  replace(scene, data) {
    while (this.stack.length) this.stack.pop().exit();
    return this.push(scene, data);
  }

  /**
   * Fondu : l'écran s'assombrit, `midpoint()` est exécuté (changer de carte, de scène...),
   * puis l'écran se rallume. Les scènes sont figées pendant la transition.
   */
  fade(midpoint, { duration = 0.35, color = '#000' } = {}) {
    if (this.transition) return;
    this.transition = { t: 0, duration, color, phase: 'out', midpoint };
  }

  get isTransitioning() {
    return !!this.transition;
  }

  update(dt) {
    const tr = this.transition;
    if (tr) {
      tr.t += dt;
      if (tr.t >= tr.duration) {
        if (tr.phase === 'out') {
          tr.midpoint?.();
          tr.phase = 'in';
          tr.t = 0;
        } else this.transition = null;
      }
      return;
    }
    this._tapCross();
    this.top?.update(dt);
  }

  /** Toucher la croix : comme le bouton Annuler, sauf si la scène a son propre `onCross`. */
  _tapCross() {
    const x = this.cross;
    if (!x || x.scene !== this.top) return;
    const input = this.game.input;
    if (input.takeTap({ x: x.x - 14, y: x.y - 14, w: 28, h: 28 })) x.scene.onCross ? x.scene.onCross() : input.justPressed.add('secondary');
  }

  draw(r) {
    let start = this.stack.length - 1;
    while (start > 0 && this.stack[start].transparent) start--;
    for (let i = Math.max(0, start); i < this.stack.length; i++) {
      r.biggest = null;
      this.stack[i].draw(r);
    }
    this._drawCross(r);

    const tr = this.transition;
    if (tr) {
      const k = Math.min(1, tr.t / tr.duration);
      const alpha = tr.phase === 'out' ? k : 1 - k;
      r.withAlpha(alpha, () => r.rect(0, 0, r.width, r.height, tr.color));
    }
  }

  _drawCross(r) {
    const scene = this.top;
    this.cross = null;
    if (!scene?.closable) return;
    if (scene.back) {
      const [x, y, rad] = r.height > r.width ? [16, 16, 10] : [15, 11, 8]; // plus petite quand l'écran est bas
      this.cross = { scene, x, y };
      return drawBack(r, x, y, rad);
    }
    const p = (scene.closable !== 'screen' && r.biggest) || { x: 0, y: 0, w: r.width };
    const x = Math.min(r.width - 11, p.x + p.w - 3);
    const y = Math.max(11, p.y + 3);
    this.cross = { scene, x, y };
    drawClose(r, x, y);
  }
}

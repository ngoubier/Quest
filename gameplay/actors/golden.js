import { Enemy } from './Enemy.js';
import { Effect } from './Effect.js';

// LE MONSTRE DORÉ — une surprise, dehors : il apparaît tout près, s'enfuit quand on approche, s'essouffle, puis disparaît.
// Il ne blesse jamais. Rattrapé, il lâche ses pièces tout autour. S'il s'échappe, on ne perd rien.
//   cfg.golden = { def, life: 18, first: 240, every: [600, 1080] }   secondes de jeu avant le premier, puis entre deux
// L'heure du prochain est gardée dans la partie (compteur `golden_at`) : entrer et sortir n'en fait pas venir plus.

export class Golden {
  constructor(adv) {
    this.adv = adv;
    this.foe = null;
  }

  update(dt) {
    const { adv, foe } = this;
    if (foe) return this._follow(foe, dt);
    const g = adv.cfg.golden;
    if (!g || !adv.mapDef.worldExit || adv.warping || adv.bossHere) return;
    const st = adv.state;
    const at = st.counter('golden_at');
    if (!at) return st.setCounter('golden_at', Math.round(st.playTime + g.first));
    if (st.playTime < at) return;
    const spot = spotNear(adv);
    if (!spot) return;
    const [a, b] = g.every;
    st.setCounter('golden_at', Math.round(st.playTime + a + Math.random() * (b - a)));
    this.foe = adv.world.add(new Enemy({ ...g.def, x: spot.x, y: spot.y, seed: Math.floor(Math.random() * 1e6) }));
    this.left = g.life;
    adv.world.add(new Effect(this.foe.cx, this.foe.cy, { duration: 0.4 }));
    adv.game.audio.play('chime');
    adv.toast('Un monstre doré ! Vite, attrape-le !');
  }

  _follow(foe, dt) {
    if (foe.dead || foe.world !== this.adv.world) return void (this.foe = null);
    if ((this.left -= dt) > 0) return;
    this.adv.world.add(new Effect(foe.cx, foe.cy, { duration: 0.35 }));
    foe.kill();
    this.adv.toast('Le monstre doré s’est échappé... Il reviendra !');
    this.foe = null;
  }
}

/** Une case libre que le héros peut atteindre à pied, à 3 ou 4 pas de lui et visible à l'écran. */
export function spotNear(adv, random = Math.random) {
  const { hero, world } = adv;
  const tm = world.tilemap;
  const ts = tm.tileSize;
  const v = world.camera.view;
  const start = [Math.floor(hero.cx / ts), Math.floor(hero.cy / ts)];
  const free = (x, y) => tm.inBounds(x, y) && !tm.isSolidTile(x, y) && !['pit', 'quicksand', 'current'].some((p) => tm.propAt(x, y, p))
    && !world.query({ x: x * ts + 1, y: y * ts + 1, w: ts - 2, h: ts - 2 }, (e) => e !== hero && (e.solid || e.has('enemy'))).length;
  const seen = new Set([String(start)]);
  const good = [];
  let edge = [start];
  for (let step = 1; step <= 5 && edge.length; step++) {
    const next = [];
    for (const [x, y] of edge) {
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = [x + a, y + b];
        if (seen.has(String(c)) || !free(...c)) continue;
        seen.add(String(c));
        next.push(c);
        const [px, py] = [c[0] * ts, c[1] * ts];
        if (step >= 3 && px > v.x + 8 && px < v.x + v.w - 24 && py > v.y + 24 && py < v.y + v.h - 24) good.push({ x: px, y: py });
      }
    }
    edge = next;
  }
  // dans un couloir ou un coin, il n'aurait nulle part où fuir
  return good.length >= 6 ? good[Math.floor(random() * good.length)] : null;
}

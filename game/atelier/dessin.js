// Dessins de l'atelier : une chose posée, une salle, le plan entier.
import { drawPic, drawStar, roundRect } from '../../engine/index.js';
import { COLS, DOORS, LOOKS, ROWS, THINGS } from '../data/donjons.js';
import { doorAt, placed } from './plan.js';

/** Une tuile du jeu, étirée dans la case. */
export function drawTile(r, game, name, x, y, w, h = w) {
  const set = game.themes.current.tileset;
  const s = set.tileSize * set.detail;
  r.image(set.image, 0, set.id(name) * s, s, s, x, y, w, h);
}

/** Une chose (signe de THINGS) dans une case de côté q. `sex` : le héros ou l'héroïne au départ. */
export function drawThing(r, game, ch, look, x, y, q, sex = 'f') {
  const t = THINGS[ch];
  const { objects, chars } = game.themes.current.sprites;
  const sprite = (sheet, frame, px, py, size) => sheet.draw(r, frame, px, py, { scale: size / 16 });
  if (t.wall) return drawTile(r, game, look.wall, x, y, q);
  if (t.tile) return drawTile(r, game, t.tile, x, y, q);
  if (t.decor) return void drawPic(r, game.pictures?.get(`decor/${t.decor}`), x - q * 0.12, y - q * 0.2, q * 1.24);
  if (t.pic) return void drawPic(r, game.pictures?.get(t.pic), x - q * 0.1, y - q * 0.14, q * 1.2);
  if (t.hero) return sprite(chars, sex === 'f' && chars.has('heroine_down_0') ? 'heroine_down_0' : 'player_down_0', x, y - q * 0.06, q);
  if (t.chest) {
    sprite(objects, 'chest', x, y + q * 0.12, q * 0.86);
    return sprite(objects, t.item === 'boomerang' ? 'boomerang_0' : t.item === 'bomb' ? 'bomb_0' : t.item, x + q * 0.34, y - q * 0.1, q * 0.7);
  }
  sprite(objects, t.icon, x, y, q);
  const dir = t.object?.type === 'arrowtrap' && t.object.dir;
  if (dir) { // une flèche rouge : de quel côté il tire
    const [a, b] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const tip = (k, side) => [x + q / 2 + (a * k + b * side) * q, y + q / 2 + (b * k - a * side) * q];
    const tri = (e, color) => { const c = r.ctx; c.beginPath(); c.moveTo(...tip(0.5 + e, 0)); c.lineTo(...tip(0.08 - e, 0.27 + e)); c.lineTo(...tip(0.08 - e, -0.27 - e)); c.closePath(); c.fillStyle = color; c.fill(); };
    tri(0.07, '#ffffff');
    tri(0, '#e0203c');
  }
  if (t.star) drawStar(r, x + q * 0.78, y + q * 0.22, q * 0.26, '#ffd23f', '#a06a00');
}

/** L'image d'une porte dans une boîte. */
export function drawDoor(r, game, kind, look, x, y, w, h = w) {
  const door = DOORS[kind];
  if (kind === 'wall') return drawTile(r, game, look.wall, x, y, w, h);
  if (door.cracked) return drawTile(r, game, look.cracked, x, y, w, h);
  drawTile(r, game, look.floor, x, y, w, h);
  const q = Math.min(w, h) * 1.05;
  if (door.icon) game.themes.current.sprites.objects.draw(r, door.icon, x + (w - q) / 2, y + (h - q) / 2, { scale: q / 16 });
}

/** Le plan entier, dans une boîte ; `marks` : cases où des joueurs sont tombés. */
export function drawPlan(r, game, d, box, { marks = [], sex } = {}) {
  const look = LOOKS[d.look] ?? LOOKS.labyrinthe;
  const ids = Object.keys(d.rooms).map((s) => s.split(',').map(Number));
  const span = (k, n) => { const v = ids.map((i) => i[k]); return [Math.min(...v) * n, (Math.max(...v) + 1) * n + 1]; };
  const [[x0, x1], [y0, y1]] = [span(0, COLS + 1), span(1, ROWS + 1)];
  const q = Math.min(box.w / (x1 - x0), box.h / (y1 - y0));
  const [ox, oy] = [box.x + (box.w - q * (x1 - x0)) / 2, box.y + (box.h - q * (y1 - y0)) / 2];
  const at = (x, y) => [ox + (x - x0) * q, oy + (y - y0) * q];
  for (const [rx, ry] of ids) {
    const [x, y] = at(rx * (COLS + 1), ry * (ROWS + 1));
    roundRect(r, x, y, q * (COLS + 2), q * (ROWS + 2), q * 0.6, '#4a3c6e');
  }
  for (const [rx, ry] of ids) for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) drawTile(r, game, look.floor, ...at(rx * (COLS + 1) + 1 + cx, ry * (ROWS + 1) + 1 + cy), q + 0.2);
  for (const [key, kind] of Object.entries(d.doors)) {
    const o = doorAt(key);
    if (kind !== 'wall' && o.rooms.every((id) => d.rooms[id])) drawDoor(r, game, kind, look, ...at(o.x, o.y), q);
  }
  for (const p of placed(d)) drawThing(r, game, p.ch, look, ...at(p.x, p.y), q, sex);
  // chutes : une croix rouge là où l'on est tombé
  const c = r.ctx;
  for (const [mx, my] of marks) {
    const [x, y] = at(mx + 0.5, my + 0.5);
    const k = Math.max(2, q * 0.45);
    for (const [color, w] of [['#ffffff', 2.4], ['#e0203c', 1.4]]) {
      c.beginPath();
      c.moveTo(x - k, y - k); c.lineTo(x + k, y + k); c.moveTo(x + k, y - k); c.lineTo(x - k, y + k);
      c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
    }
  }
}

// CONSTRUIRE UN DONJON — une salle à la fois, en grand. On choisit une chose en bas, on touche une case.
//   toucher : poser ; toucher encore : enlever (le lance-flèches tourne) ; glisser : dessiner des murs, des trous, gommer
//   toucher le milieu d'un mur : choisir la porte ; toucher le petit plan : changer de salle, ou en ajouter une (+)
// Clavier : flèches, Espace (poser), E (chose suivante), Tab (onglet suivant), L (essayer), Échap (finir).
import { MenuScene, Scene, clamp, drawButton, drawClose, drawNight, isTall, roundRect, roundStroke, wrapText } from '../../engine/index.js';
import { MessageScene, PromptScene, help, onTouch } from '../../gameplay/index.js';
import { COLS, CROWD, DOORS, EMPTY, GRID, LOOKS, ROWS, TABS, THINGS, blankRoom, randomName, thingsOf } from '../data/donjons.js';
import { doorsOf, roomId, setSign, signAt, verify } from './plan.js';
import { drawDoor, drawThing, drawTile } from './dessin.js';

const UNDO = 60;
const INK = '#35206b';
const ERASE = 'gomme';
/** Où sont les portes autour d'une salle, en cases. */
const DOOR_SPOTS = { right: [COLS, (ROWS - 1) / 2], left: [-1, (ROWS - 1) / 2], down: [(COLS - 1) / 2, ROWS], up: [(COLS - 1) / 2, -1] };

export class EditorScene extends Scene {
  /** @param {{ dungeon: object, sex: string, onSave: (d) => void, onTest: (d) => void, onDone: (d) => void }} o */
  constructor(o) {
    super();
    Object.assign(this, o);
    this.d = o.dungeon;
    const start = Object.entries(this.d.rooms).find(([, rows]) => rows.some((l) => l.includes('S')));
    this.room = start?.[0] ?? Object.keys(this.d.rooms)[0];
    this.tab = 0;
    this.brush = '#';
    this.cursor = [4, 3];
    this.keys = false;
    this.undo = [];
    this.hits = [];
    this.trail = []; // cases passées sous le doigt depuis la dernière image
    this.age = 0;
    this.check = verify(this.d);
    this.msg = 'Choisis une chose, puis touche une case.';
  }

  enter() {
    this.game.audio.music.play('titre');
    this.game.pictures.preload('decor/');
    // Le doigt qui glisse dessine : murs, trous, lave, gomme.
    const canvas = this.game.canvas;
    let down = null;
    const at = (e) => { const b = canvas.getBoundingClientRect(); return { x: ((e.clientX - b.left) * this.game.width) / b.width, y: ((e.clientY - b.top) * this.game.height) / b.height }; };
    const on = {
      pointerdown: (e) => { if (this.manager.top === this && down === null) (down = e.pointerId), (this.painted = null); },
      pointermove: (e) => { if (e.pointerId === down && this.manager.top === this) for (const p of e.getCoalescedEvents?.() ?? [e]) this.trail.push(at(p)); },
      pointerup: (e) => { if (e.pointerId === down) down = null; },
      pointercancel: (e) => { if (e.pointerId === down) down = null; },
    };
    for (const [k, f] of Object.entries(on)) canvas.addEventListener?.(k, f);
    this.off = () => { for (const [k, f] of Object.entries(on)) canvas.removeEventListener?.(k, f); };
  }

  exit() {
    this.off?.();
  }

  resume() {
    this.age = 0;
    this.trail = [];
  }

  // ---------------------------------------------------------------- changer le donjon
  /** Fait un changement qu'on peut annuler. */
  change(fn, drag = false) {
    const before = JSON.stringify([this.d.rooms, this.d.doors, this.d.look]);
    fn();
    if (JSON.stringify([this.d.rooms, this.d.doors, this.d.look]) === before) return;
    if (!drag) this.undo.push([before, this.room]); // un geste entier s'annule d'un coup
    if (this.undo.length > UNDO) this.undo.shift();
    this._changed();
  }

  _changed() {
    this.d.proven = false; // il faut le gagner de nouveau avant de le proposer
    this.check = verify(this.d);
    this.onSave(this.d);
  }

  back() {
    const last = this.undo.pop();
    if (!last) return this.say('Rien à annuler.', false);
    [this.d.rooms, this.d.doors, this.d.look] = JSON.parse(last[0]);
    this.room = this.d.rooms[last[1]] ? last[1] : Object.keys(this.d.rooms)[0];
    this._changed();
    this.say('Annulé.');
  }

  say(text, ok = true) {
    this.msg = text;
    this.game.audio.play(ok ? 'menu_move' : 'menu_no');
  }

  /** Pose la chose choisie. `drag` : le doigt glisse, on ne fait que poser. */
  put(cx, cy, drag = false) {
    const { d, room, brush } = this;
    const now = signAt(d, room, cx, cy);
    if (brush === ERASE) {
      if (now === EMPTY) return;
      this.change(() => setSign(d, room, cx, cy, EMPTY), drag && this.drawn);
      if (drag) this.drawn = true;
      return void this.game.audio.play('menu_move');
    }
    const thing = THINGS[brush];
    if (drag && (!thing.paint || now === brush || (now !== EMPTY && !THINGS[now].paint))) return; // en glissant, on n'écrase rien de posé
    const same = now === brush || THINGS[now]?.like === brush;
    if (same && thing.once) return;
    if (same) {
      const next = THINGS[now].turn ?? EMPTY;
      this.change(() => setSign(d, room, cx, cy, next));
      return this.say(next === EMPTY ? 'Enlevé.' : 'Tourné. La gomme l’enlève.');
    }
    const foes = d.rooms[room].join('').split('').filter((c) => THINGS[c]?.monster).length;
    if (thing.monster && !THINGS[now]?.monster && foes >= CROWD) return this.say(`${CROWD} monstres par salle, au plus.`, false);
    this.change(() => {
      if (thing.once) { // un seul dans tout le donjon : il change de place
        for (const [id, rows] of Object.entries(d.rooms)) d.rooms[id] = rows.map((l) => [...l].map((c) => (c === brush || (thing.boss && THINGS[c]?.boss) ? EMPTY : c)).join(''));
      }
      setSign(d, room, cx, cy, brush);
    }, drag && this.drawn);
    if (drag) this.drawn = true;
    if (!drag) this.say(`${thing.name} : ${thing.text}.`);
  }

  openDoor(dir) {
    const door = doorsOf(this.room).find((o) => o.dir === dir);
    if (!door) return this.say('C’est le bord du donjon.', false);
    if (!this.d.rooms[door.to]) return this.addRoom(door.to, door.key);
    this.game.audio.play('menu_ok');
    this.game.scenes.push(new DoorScene({ look: LOOKS[this.d.look], now: this.d.doors[door.key] ?? 'wall', onPick: (kind) => {
      this.change(() => (this.d.doors[door.key] = kind));
      this.say(`${DOORS[kind].name} : ${DOORS[kind].text.toLowerCase()}.`);
    } }));
  }

  /** Une salle de plus, reliée par un passage à la salle montrée si elles se touchent. */
  addRoom(id, key = doorsOf(this.room).find((o) => o.to === id)?.key) {
    this.change(() => {
      this.d.rooms[id] = blankRoom();
      if (key) this.d.doors[key] = 'open';
    });
    this.room = id;
    this.say('Une nouvelle salle ! Remplis-la.');
  }

  removeRoom() {
    if (Object.keys(this.d.rooms).length < 2) return this.say('Il faut au moins une salle.', false);
    this.change(() => {
      for (const { key } of doorsOf(this.room)) delete this.d.doors[key];
      delete this.d.rooms[this.room];
    });
    this.room = Object.keys(this.d.rooms)[0];
    this.say('Salle enlevée.');
  }

  // ---------------------------------------------------------------- essayer, finir, menu
  test() {
    const { problem, warning } = this.check;
    const go = () => (this.off(), this.onTest(this.d));
    const about = problem ?? warning;
    if (!about) return go();
    const show = about.at || about.door;
    const start = Object.values(this.d.rooms).some((rows) => rows.some((l) => l.includes('S')));
    this.game.scenes.push(new MenuScene({
      title: about.text, width: 184,
      items: [
        ...(show ? [{ label: 'Me montrer où', onSelect: (m) => (m.close(), this.show(about)) }] : []),
        ...(start ? [{ label: 'Essayer quand même', onSelect: (m) => (m.close(), go()) }] : []),
        { label: 'Continuer à construire', onSelect: (m) => m.close() },
      ],
    }));
  }

  /** Montre l'endroit du problème : la salle s'affiche, la case clignote. */
  show({ at, door }) {
    if (at) this.room = at.room;
    else {
      const [x, y] = door.slice(2).split(',').map(Number);
      this.room = roomId(x, y);
    }
    this.flash = { t: 4, at, dir: door ? (door[0] === 'r' ? 'right' : 'down') : null };
  }

  finish() {
    this.game.audio.play('menu_ok');
    this.onDone(this.d);
  }

  more() {
    const push = (s) => this.game.scenes.push(s);
    const close = (fn) => (m) => (m.close(), fn());
    this.game.audio.play('menu_ok');
    push(new MenuScene({
      title: this.d.name, width: 184,
      items: [
        { label: 'Changer le nom', onSelect: close(() => this.rename()) },
        { label: `Décor : ${LOOKS[this.d.look].name}`, onSelect: close(() => push(new MenuScene({ title: 'Quel décor ?', width: 170, items: Object.entries(LOOKS).map(([id, l]) => ({ label: l.name, onSelect: close(() => this.change(() => (this.d.look = id))) })) }))) },
        { label: 'Vider cette salle', onSelect: close(() => (this.change(() => (this.d.rooms[this.room] = blankRoom())), this.say('Salle vidée. « Annuler » la remet.'))) },
        { label: 'Enlever cette salle', onSelect: close(() => this.removeRoom()) },
        { label: 'Comment faire ?', onSelect: close(() => push(new MessageScene(`${help('Choisis une chose en bas, touche une case. Touche-la encore pour l’enlever.', 'Choisis une chose, clique sur une case. Clique encore pour l’enlever.')} Touche le milieu d’un mur pour y mettre une porte. Dans le petit plan, « + » ajoute une salle.`))) },
        { label: 'Retour', onSelect: (m) => m.close() },
      ],
    }));
  }

  rename() {
    const push = (s) => this.game.scenes.push(s);
    const set = (name) => ((this.d.name = name), this.onSave(this.d));
    const ideas = [...new Set(Array.from({ length: 12 }, () => randomName()))].slice(0, 5);
    push(new MenuScene({
      title: 'Quel nom ?', width: 184,
      items: [
        ...ideas.map((label) => ({ label, onSelect: (m) => (m.close(), set(label)) })),
        { label: 'D’autres idées', onSelect: (m) => (m.close(), this.rename()) },
        { label: 'L’écrire moi-même', onSelect: (m) => (m.close(), push(new PromptScene({ title: 'Le nom de ton donjon', placeholder: 'Le donjon…', maxLength: 28, onOk: set }))) },
      ],
    }));
  }

  // ---------------------------------------------------------------- boucle
  pick(ch) {
    this.brush = ch;
    this.say(ch === ERASE ? 'Gomme : touche ce que tu veux enlever.' : `${THINGS[ch].name} : ${THINGS[ch].text}.`);
  }

  setTab(k) {
    this.tab = (k + TABS.length) % TABS.length;
    this.pick(thingsOf(TABS[this.tab].id)[0]);
  }

  update(dt = 0) {
    const i = this.input;
    this.age += dt;
    if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
    if (this.age < 0.2) i.consumeTaps();
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    const trail = this.trail;
    this.trail = [];
    if (hit) {
      this.keys = false;
      if (hit.cell) (this.cursor = [...hit.cell]), (this.painted = hit.cell.join());
      const n = this.undo.length;
      hit.go();
      this.drawn = Boolean(hit.cell) && this.undo.length > n; // la suite du geste s'ajoute à ce premier changement
      return;
    }
    for (const p of trail) {
      const over = this.hits.find((b) => b.cell && p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h);
      if (!over || !this.painted || over.cell.join() === this.painted) continue; // le geste doit partir d'une case
      this.painted = over.cell.join();
      this.put(...over.cell, true);
    }
    this._keyboard(i);
  }

  _keyboard(i) {
    if (i.cancelled()) return i.consume('start'), i.consume('secondary'), this.finish();
    if (i.pressed('quests')) return i.consume('quests'), this.test();
    if (i.pressed('select')) return this.setTab(this.tab + 1);
    if (i.pressed('item')) {
      const list = thingsOf(TABS[this.tab].id);
      return this.pick(list[(list.indexOf(this.brush) + 1) % list.length]);
    }
    const dx = (i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0);
    const dy = (i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0);
    if (dx || dy) (this.keys = true), this._step(dx, dy);
    if (!i.validated()) return;
    i.consume('action');
    i.consume('start');
    this.keys = true;
    const dir = Object.keys(DOOR_SPOTS).find((k) => DOOR_SPOTS[k].join() === this.cursor.join());
    if (dir) this.openDoor(dir);
    else this.put(...this.cursor);
  }

  /** Curseur du clavier : il passe d'une salle à l'autre par les portes. */
  _step(dx, dy) {
    const [x, y] = [this.cursor[0] + dx, this.cursor[1] + dy];
    if (x >= 0 && y >= 0 && x < COLS && y < ROWS) return void (this.cursor = [x, y]);
    const dir = Object.keys(DOOR_SPOTS).find((k) => DOOR_SPOTS[k].join() === `${x},${y}`);
    if (dir) return void (this.cursor = [x, y]);
    const from = Object.keys(DOOR_SPOTS).find((k) => DOOR_SPOTS[k].join() === this.cursor.join());
    const to = from && doorsOf(this.room).find((o) => o.dir === from)?.to;
    if (!to || !this.d.rooms[to]) return;
    this.room = to;
    this.cursor = [(x + COLS) % COLS, (y + ROWS) % ROWS].map((v, k) => (k ? (dy ? (dy > 0 ? 0 : ROWS - 1) : this.cursor[1]) : dx ? (dx > 0 ? 0 : COLS - 1) : this.cursor[0]));
  }

  // ---------------------------------------------------------------- dessin
  draw(r) {
    drawNight(r);
    this.hits = [];
    const tall = isTall(r);
    const head = tall ? 23 : 17;
    const wall = tall ? 10 : 8;
    const q = Math.floor(tall ? Math.min((r.width - 2 * wall - 1) / COLS, (r.height - 190) / ROWS) : Math.min((r.width * 0.62 - 2 * wall) / COLS, (r.height - head - 40 - 2 * wall) / ROWS));
    const gw = q * COLS + 2 * wall;
    const gh = q * ROWS + 2 * wall;
    this._head(r, tall, head);
    if (tall) {
      const strip = { x: 5, y: head + 1, w: r.width - 10, h: 45 };
      this._strip(r, strip, true);
      const gy = strip.y + strip.h + 5;
      this._grid(r, (r.width - gw) / 2, gy, q, wall);
      this._palette(r, { x: 4, y: gy + gh + 3, w: r.width - 8, h: r.height - gy - gh - 6 }, true);
    } else {
      this._grid(r, 3, head + 1, q, wall);
      this._strip(r, { x: 3, y: head + gh + 4, w: gw, h: r.height - head - gh - 6 }, false);
      this._palette(r, { x: gw + 7, y: head + 1, w: r.width - gw - 10, h: r.height - head - 3 }, false);
    }
  }

  button(r, box, label, go, o = {}) {
    this.hits.push({ ...box, go });
    drawButton(r, box, label, { size: 8, font: this.game.style.font, pad: 2, ...o });
  }

  _head(r, tall, h) {
    const s = this.game.style;
    const x = r.width - (tall ? 13 : 10);
    r.fitText(this.d.name, 6, tall ? 6 : 3.5, r.width - 34, { color: '#ffffff', size: tall ? 11 : 9.5, minSize: 7, font: s.titleFont ?? s.font, bold: true });
    drawClose(r, x, tall ? 12 : 9, tall ? 9 : 7);
    this.hits.push({ x: x - 14, y: 0, w: 28, h, go: () => this.finish() });
  }

  /** Le petit plan des salles, et les boutons. */
  _strip(r, b, tall) {
    const gap = 2;
    const mw = tall ? 84 : Math.min(66, b.w * 0.44);
    const cw = (mw - gap * (GRID - 1)) / GRID;
    const ch = (b.h - gap * (GRID - 1)) / GRID;
    const near = new Set(Object.keys(this.d.rooms).flatMap((id) => doorsOf(id).map((o) => o.to)));
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const id = roomId(x, y);
      const c = { x: b.x + x * (cw + gap), y: b.y + y * (ch + gap), w: cw, h: ch };
      const rows = this.d.rooms[id];
      if (!rows && !near.has(id)) { roundRect(r, c.x, c.y, cw, ch, 3, 'rgba(20,8,50,.25)'); continue; }
      const on = id === this.room;
      roundRect(r, c.x, c.y, cw, ch, 3, on ? '#ffc53a' : rows ? '#fff7e4' : 'rgba(255,255,255,.22)');
      const all = rows?.join('') ?? '';
      const label = !rows ? '+' : null;
      if (label) r.text(label, c.x + cw / 2, c.y + ch / 2 + 0.5, { color: '#ffffff', size: 9, font: this.game.style.font, bold: true, align: 'center', baseline: 'middle' });
      // ce qu'il y a d'important dans la salle
      const signs = [...'STUVWXYZ'].filter((k) => all.includes(k)).slice(0, 2);
      const z = Math.min(ch, 13);
      signs.forEach((k, n) => drawThing(r, this.game, k, LOOKS[this.d.look], c.x + cw / 2 + (n - signs.length / 2) * z, c.y + (ch - z) / 2, z, this.sex));
      this.hits.push({ ...c, go: () => (rows ? ((this.room = id), this.game.audio.play('menu_move')) : this.addRoom(id)) });
    }
    const x = b.x + mw + 5;
    const w = b.x + b.w - x;
    const top = Math.round(b.h * 0.52);
    const { problem } = this.check;
    this.button(r, { x, y: b.y, w, h: top }, 'Essayer', () => this.test(), { kind: problem ? 'gold' : 'go', size: tall ? 12 : 9, font: this.game.style.titleFont });
    const bw = (w - 4) / 3;
    const small = { y: b.y + top + 2, w: bw, h: b.h - top - 2 };
    this.button(r, { x, ...small }, 'Gomme', () => this.pick(ERASE), { kind: this.brush === ERASE ? 'gold' : 'plain', size: 7.5 });
    this.button(r, { x: x + bw + 2, ...small }, 'Annuler', () => this.back(), { kind: this.undo.length ? 'plain' : 'off', size: 7.5 });
    this.button(r, { x: x + 2 * bw + 4, ...small }, 'Menu', () => this.more(), { size: 7.5 });
  }

  _grid(r, x, y, q, wall) {
    const { d, game } = this;
    const look = LOOKS[d.look];
    const [iw, ih] = [q * COLS, q * ROWS];
    const c = r.ctx;
    c.save();
    c.beginPath();
    c.rect(x, y, iw + 2 * wall, ih + 2 * wall);
    c.clip();
    for (let a = 0; a < iw + 2 * wall; a += q) (drawTile(r, game, look.wall, x + a, y + wall - q, q), drawTile(r, game, look.wall, x + a, y + wall + ih, q));
    for (let b = 0; b < ih; b += q) (drawTile(r, game, look.wall, x + wall - q, y + wall + b, q), drawTile(r, game, look.wall, x + wall + iw, y + wall + b, q));
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) drawTile(r, game, look.floor, x + wall + cx * q, y + wall + cy * q, q);
    c.restore();
    r.withAlpha(0.16, () => {
      for (let k = 1; k < COLS; k++) r.rect(x + wall + k * q, y + wall, 0.5, ih, '#1a0c38');
      for (let k = 1; k < ROWS; k++) r.rect(x + wall, y + wall + k * q, iw, 0.5, '#1a0c38');
    });
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
      const box = { x: x + wall + cx * q, y: y + wall + cy * q, w: q, h: q };
      const ch = signAt(d, this.room, cx, cy);
      if (THINGS[ch]) drawThing(r, game, ch, look, box.x, box.y, q, this.sex);
      this.hits.push({ ...box, cell: [cx, cy], go: () => this.put(cx, cy) });
    }
    // portes : au milieu de chaque mur, avec une zone à toucher plus large que le mur
    const doors = doorsOf(this.room);
    for (const [dir, [cx, cy]] of Object.entries(DOOR_SPOTS)) {
      const door = doors.find((o) => o.dir === dir);
      if (!door) continue;
      const side = dir === 'left' || dir === 'right';
      const [w, h] = side ? [wall, q * 1.5] : [q * 1.5, wall];
      const mx = side ? (dir === 'left' ? x : x + wall + iw) : x + wall + (cx + 0.5) * q - w / 2;
      const my = side ? y + wall + (cy + 0.5) * q - h / 2 : dir === 'up' ? y : y + wall + ih;
      const kind = d.rooms[door.to] ? d.doors[door.key] ?? 'wall' : null;
      roundRect(r, mx - 0.5, my - 0.5, w + 1, h + 1, 3, kind && kind !== 'wall' ? '#ffc53a' : 'rgba(255,247,228,.8)');
      if (kind && kind !== 'wall') {
        const k = side ? q : q; // l'image dépasse un peu du mur
        const [ix, iy] = [mx + w / 2 - k / 2, my + h / 2 - k / 2];
        if (kind === 'open') r.rect(mx + 1, my + 1, w - 2, h - 2, '#4a3c6e');
        else drawDoor(r, game, kind, look, clamp(ix, x, x + iw + 2 * wall - k), clamp(iy, y, y + ih + 2 * wall - k), k);
      } else r.text('+', mx + w / 2, my + h / 2 + 0.5, { color: INK, size: 9, font: game.style.font, bold: true, align: 'center', baseline: 'middle' });
      const pad = 4;
      this.hits.unshift({ x: mx - (dir === 'right' ? pad : 0) - (side ? 0 : 0), y: my - (dir === 'down' ? pad : 0), w: w + (side ? pad : 0), h: h + (side ? 0 : pad), go: () => this.openDoor(dir) });
    }
    const spot = (cx, cy, color, t = 1.6) => {
      const w = cx < 0 || cx >= COLS ? wall : q;
      const h = cy < 0 || cy >= ROWS ? wall : q;
      roundStroke(r, cx < 0 ? x : x + wall + cx * q, cy < 0 ? y : y + wall + cy * q, w, h, 3, color, t);
    };
    if (this.keys) spot(...this.cursor, '#ffc53a');
    if (this.flash && Math.floor(this.flash.t * 4) % 2) spot(...(this.flash.at ? [this.flash.at.cx, this.flash.at.cy] : DOOR_SPOTS[this.flash.dir]), '#ff2a4a', 2.4);
  }

  _palette(r, b, tall) {
    const { game } = this;
    const s = game.style;
    const look = LOOKS[this.d.look];
    // le message : ce qu'on vient de choisir, ou ce qui manque
    const lineH = tall ? 11 : 17;
    const words = this.msg;
    if (tall) r.fitText(words, r.width / 2, b.y + 1.5, b.w, { color: '#ffffff', size: 7.5, minSize: 5.5, font: s.font, bold: true, align: 'center' });
    else r.textBlock(words, b.x + b.w / 2, b.y + b.h - lineH + 1, b.w, { color: '#ffffff', size: 6, font: s.font, align: 'center', lineHeight: 7.5, maxLines: 2 });
    const th = tall ? 19 : 16;
    let y = b.y + (tall ? lineH : 0);
    const tw = (b.w - 2 * (TABS.length - 1)) / TABS.length;
    TABS.forEach((t, k) => {
      const box = { x: b.x + k * (tw + 2), y, w: tw, h: th };
      const on = k === this.tab;
      if (tall) return this.button(r, box, t.label, () => this.setTab(k), { kind: on ? 'gold' : 'plain', size: 7.5 });
      this.button(r, box, '', () => this.setTab(k), { kind: on ? 'gold' : 'plain' });
      const z = Math.min(12, tw - 2);
      drawThing(r, game, t.icon, look, box.x + (tw - z) / 2, y + 1.2, z, this.sex);
    });
    y += th + 3;
    const list = thingsOf(TABS[this.tab].id);
    const room = b.y + b.h - y - (tall ? 0 : lineH);
    const cols = tall ? (list.length > 10 ? 6 : 5) : b.w > 104 ? 4 : 3;
    const rows = Math.ceil(list.length / cols);
    const gap = 2.5;
    const cw = (b.w - gap * (cols - 1)) / cols;
    const h = Math.min(tall ? 46 : 34, (room - gap * (rows - 1)) / rows);
    const named = h > 24;
    list.forEach((ch, k) => {
      const c = { x: b.x + (k % cols) * (cw + gap), y: y + Math.floor(k / cols) * (h + gap), w: cw, h };
      const on = this.brush === ch;
      if (on) roundRect(r, c.x - 1.5, c.y - 1.5, cw + 3, h + 3, 7, '#ffc53a');
      roundRect(r, c.x, c.y, cw, h, 6, '#d9b777');
      roundRect(r, c.x, c.y, cw, h - 1.5, 6, on ? '#fff0c0' : '#fff7e4');
      const z = Math.min(cw - 8, h - (named ? 12.5 : 5), 26);
      drawThing(r, game, ch, look, c.x + (cw - z) / 2, c.y + 2, z, this.sex);
      if (named) r.fitText(THINGS[ch].short ?? THINGS[ch].name, c.x + cw / 2, c.y + h - 9.5, cw - 3, { color: INK, size: 6.5, minSize: 4.8, font: s.font, bold: true, align: 'center' });
      this.hits.push({ ...c, go: () => this.pick(ch) });
    });
  }
}

/** Choisir une porte. */
export class DoorScene extends Scene {
  constructor({ look, now, onPick }) {
    super();
    Object.assign(this, { look, now, onPick });
    this.closable = 'screen';
    this.ids = Object.keys(DOORS);
    this.sel = Math.max(0, this.ids.indexOf(now));
    this.hits = [];
    this.age = 0;
  }

  update(dt = 0) {
    const i = this.input;
    if ((this.age += dt) < 0.2) i.consumeTaps();
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    const step = ((i.pressed('right') ? 1 : 0) - (i.pressed('left') ? 1 : 0)) + ((i.pressed('down') ? 1 : 0) - (i.pressed('up') ? 1 : 0)) * this.cols;
    if (step) (this.sel = clamp(this.sel + step, 0, this.ids.length - 1)), this.game.audio.play('menu_move');
    if (i.cancelled()) return i.consume('start'), i.consume('secondary'), this.close();
    if (!hit && !i.validated()) return;
    i.consume('action');
    i.consume('start');
    this.game.audio.play('menu_ok');
    this.close();
    this.onPick(this.ids[hit ? hit.k : this.sel]);
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    drawNight(r);
    r.text('Quelle porte ici ?', r.width / 2, tall ? 10 : 4, { color: '#ffffff', size: tall ? 14 : 11, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    const m = 6;
    this.cols = tall ? 1 : 3;
    const top = tall ? 32 : 21;
    const rows = Math.ceil(this.ids.length / this.cols);
    const gap = 3;
    const h = Math.min(tall ? 38 : 46, (r.height - top - m - gap * (rows - 1)) / rows);
    const w = (r.width - 2 * m - gap * (this.cols - 1)) / this.cols;
    this.hits = this.ids.map((id, k) => {
      const b = { k, x: m + (k % this.cols) * (w + gap), y: top + Math.floor(k / this.cols) * (h + gap), w, h };
      const door = DOORS[id];
      if (k === this.sel && (!onTouch() || id === this.now)) roundRect(r, b.x - 1.5, b.y - 1.5, w + 3, h + 3, 8, '#ffc53a');
      roundRect(r, b.x, b.y, w, h, 7, '#d9b777');
      roundRect(r, b.x, b.y, w, h - 1.5, 7, id === this.now ? '#fff0c0' : '#fff7e4');
      const q = Math.min(24, h - 8);
      drawDoor(r, this.game, id, this.look, b.x + 5, b.y + (h - q) / 2 - 0.5, q);
      const x = b.x + q + 10;
      const room = w - q - 13;
      if (tall) {
        r.fitText(door.name, x, b.y + h / 2 - 10, room, { color: INK, size: 8.5, minSize: 6, font: s.font, bold: true });
        r.fitText(door.text, x, b.y + h / 2 + 1, room, { color: '#5e4c7c', size: 7, minSize: 4.8, font: s.font });
      } else { // cartes étroites : sur plusieurs lignes
        const n = wrapText(door.name, room, (t) => r.measure(t, 7.5, s.font, true)).length;
        const y = b.y + (h - n * 8 - 14) / 2;
        r.textBlock(door.name, x, y, room, { color: INK, size: 7.5, font: s.font, bold: true, lineHeight: 8, maxLines: 2 });
        r.textBlock(door.text, x, y + n * 8, room, { color: '#5e4c7c', size: 6, font: s.font, lineHeight: 6.8, maxLines: 2 });
      }
      return b;
    });
  }
}

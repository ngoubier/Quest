// L'ATELIER DES DONJONS — les donjons construits sur cet appareil : en créer, les changer, les faire essayer à quelqu'un.
// Un donjon ne se propose qu'une fois gagné par celui qui l'a construit : il est donc toujours possible.
// Après chaque essai, celui qui l'a construit voit les temps, l'avis des joueurs, et une croix là où ils sont tombés.
import { MenuScene, Scene, clamp, drawButton, drawClose, drawNight, isTall, roundRect, wrapText } from '../../engine/index.js';
import { MessageScene } from '../../gameplay/index.js';
import { LOOKS, MODELS } from '../data/donjons.js';
import { drawPlan, drawThing } from './dessin.js';
import { EditorScene } from './editeur.js';
import { MAX, best } from './garder.js';
import { clock } from './jouer.js';
import { verify } from './plan.js';

const INK = '#35206b';
const SOFT = '#6a5a88';
export const MOODS = { easy: 'Trop facile', good: 'Super !', hard: 'Trop dur' };

/** Base : des boutons à toucher, un choix au clavier, une croix pour sortir. */
class Board extends Scene {
  constructor(o) {
    super();
    Object.assign(this, o);
    this.sel = 0;
    this.keys = false;
    this.hits = [];
    this.age = 0;
  }

  enter() {
    this.game.audio.music.play('titre');
    this.game.audio.scape?.play(null);
    this.game.pictures.preload('decor/');
  }

  resume() {
    this.age = 0;
  }

  update(dt = 0) {
    const i = this.input;
    if ((this.age += dt) < 0.25) i.consumeTaps();
    const hit = this.hits.find((b) => i.tappedIn(b));
    i.consumeTaps();
    if (hit) (this.keys = false), (this.sel = this.hits.indexOf(hit));
    const n = this.hits.length;
    const d = (i.pressed('down') || i.pressed('right') ? 1 : 0) - (i.pressed('up') || i.pressed('left') ? 1 : 0);
    if (d) (this.sel = clamp(this.sel + (this.keys ? d : 0), 0, n - 1)), (this.keys = true), this.game.audio.play('menu_move');
    if (i.cancelled()) return i.consume('start'), i.consume('secondary'), this.game.audio.play('menu_ok'), this.leave();
    if (!hit && !i.validated()) return;
    i.consume('action');
    i.consume('start');
    const b = this.hits[this.sel];
    this.game.audio.play(b?.off ? 'menu_no' : 'menu_ok');
    b?.go();
  }

  /** Ce que toutes les pages de l'atelier se passent. */
  get shared() {
    const { store, player, profiles, makeDungeon, onLeave } = this;
    return { store, player, profiles, makeDungeon, onLeave };
  }

  spot(b) {
    this.hits.push(b);
    return this.keys && this.hits.length - 1 === this.sel;
  }

  button(r, box, label, go, o = {}) {
    drawButton(r, box, label, { size: 9, font: this.game.style.font, focus: this.spot({ ...box, go, off: o.kind === 'off' }), ...o });
  }

  /** Fond, titre et croix. */
  frame(r, title) {
    const s = this.game.style;
    const tall = isTall(r);
    drawNight(r);
    this.hits = [];
    r.fitText(title, 8, tall ? 9 : 4, r.width - 38, { color: '#ffffff', size: tall ? 15 : 12, minSize: 8, font: s.titleFont ?? s.font, bold: true });
    const [x, y] = [r.width - (tall ? 14 : 11), tall ? 17 : 10];
    drawClose(r, x, y, tall ? 9 : 7);
    return { tall, top: tall ? 32 : 21, cross: { x: x - 14, y: y - 14, w: 28, h: 28, go: () => this.leave() } };
  }
}

// ------------------------------------------------------------------ la liste des donjons
export class AtelierScene extends Board {
  /** @param {{ store: object, player: object, profiles: object, makeDungeon: (d) => object, onLeave: () => void }} o */
  constructor(o) {
    super(o);
    this.page = 0;
  }

  leave() {
    this.game.scenes.fade(() => this.onLeave());
  }

  open(id) {
    this.game.scenes.replace(new DungeonPage({ ...this.shared, id }));
  }

  create() {
    if (this.store.isFull) return this.game.scenes.push(new MessageScene(`${MAX} donjons au maximum. Efface-en un pour en construire un nouveau.`));
    this.game.scenes.push(new ModelScene({ look: 'labyrinthe', onPick: (m, k) => {
      const d = this.store.create(m, this.player.name, k > 0);
      edit(this, d);
    } }));
  }

  draw(r) {
    const s = this.game.style;
    const { tall, top, cross } = this.frame(r, 'L’atelier des donjons');
    const list = this.store.list().slice().reverse(); // le dernier construit en premier
    const m = 7;
    const w = r.width - 2 * m;
    const big = tall ? 30 : 23;
    this.button(r, { x: m, y: top, w, h: big }, 'Construire un donjon', () => this.create(), { kind: 'go', size: tall ? 12 : 10, font: s.titleFont });
    let y = top + big + 6;
    if (!list.length) {
      const h = Math.min(r.height - y - 8, tall ? 190 : 100);
      roundRect(r, m, y, w, h, 9, '#fff7e4');
      const icons = [...'SkMUT'];
      const z = tall ? 24 : 20;
      icons.forEach((c, k) => drawThing(r, this.game, c, LOOKS.labyrinthe, r.width / 2 + (k - icons.length / 2) * (z + 6) + 3, y + 12, z, this.player.sex));
      r.textBlock('Dessine tes salles. Cache des clés, des pièges, des monstres et un trésor. Gagne ton donjon une fois, puis passe le téléphone : qui le finira le plus vite ?', r.width / 2, y + z + 24, w - 20, { color: INK, size: tall ? 9 : 8, font: s.font, align: 'center', lineHeight: tall ? 13 : 11, maxLines: 8 });
      this.hits.push(cross);
      return;
    }
    const cols = tall ? 1 : 2;
    const rh = tall ? 48 : 42;
    const gap = 5;
    const foot = 22;
    const rows = Math.max(1, Math.floor((r.height - y - foot + gap) / (rh + gap)));
    const per = rows * cols;
    const pages = Math.ceil(list.length / per);
    this.page = clamp(this.page, 0, pages - 1);
    const cw = (w - gap * (cols - 1)) / cols;
    list.slice(this.page * per, (this.page + 1) * per).forEach((d, k) => {
      const b = { x: m + (k % cols) * (cw + gap), y: y + Math.floor(k / cols) * (rh + gap), w: cw, h: rh };
      if (this.spot({ ...b, go: () => this.open(d.id) })) roundRect(r, b.x - 1.5, b.y - 1.5, cw + 3, rh + 3, 9, '#ffc53a');
      roundRect(r, b.x, b.y, cw, rh, 8, '#d9b777');
      roundRect(r, b.x, b.y, cw, rh - 2, 8, '#fff7e4');
      const pw = rh * 1.25;
      drawPlan(r, this.game, d, { x: b.x + 4, y: b.y + 4, w: pw - 4, h: rh - 10 }, { sex: this.player.sex });
      const x = b.x + pw + 5;
      const room = cw - pw - 9;
      r.textBlock(d.name, x, b.y + 4, room, { color: INK, size: 7.5, font: s.font, bold: true, lineHeight: 8.5, maxLines: 2 });
      r.fitText(`par ${d.by}`, x, b.y + 21, room, { color: SOFT, size: 7, font: s.font });
      const n = d.plays.length;
      r.fitText(!d.proven ? 'En construction' : n ? `Prêt, essayé ${n} fois` : 'Prêt à être essayé', x, b.y + 30, room, { color: d.proven ? '#1f8541' : '#b0600a', size: 7, minSize: 5, font: s.font, bold: true });
    });
    if (pages > 1) {
      const by = r.height - foot + 2;
      this.button(r, { x: m, y: by, w: 50, h: 17 }, 'Avant', () => (this.page = Math.max(0, this.page - 1)), { kind: this.page ? 'plain' : 'off' });
      this.button(r, { x: r.width - m - 50, y: by, w: 50, h: 17 }, 'Après', () => (this.page = Math.min(pages - 1, this.page + 1)), { kind: this.page < pages - 1 ? 'plain' : 'off' });
      r.text(`${this.page + 1} sur ${pages}`, r.width / 2, by + 5, { color: '#ffffff', size: 7.5, font: s.font, align: 'center' });
    }
    this.hits.push(cross);
  }
}

/** Partir d'un donjon vide ou d'un exemple. */
class ModelScene extends Board {
  enter() {}

  leave() {
    this.close();
  }

  draw(r) {
    const s = this.game.style;
    const { tall, top, cross } = this.frame(r, 'Pour commencer');
    const m = 7;
    const gap = 5;
    const cols = tall ? 1 : 2;
    const rows = Math.ceil(MODELS.length / cols);
    const w = (r.width - 2 * m - gap * (cols - 1)) / cols;
    const h = Math.min(74, (r.height - top - 6 - gap * (rows - 1)) / rows);
    MODELS.forEach((d, k) => {
      const b = { x: m + (k % cols) * (w + gap), y: top + Math.floor(k / cols) * (h + gap), w, h };
      if (this.spot({ ...b, go: () => (this.close(), this.onPick(d, k)) })) roundRect(r, b.x - 1.5, b.y - 1.5, w + 3, h + 3, 10, '#ffc53a');
      roundRect(r, b.x, b.y, w, h, 9, '#d9b777');
      roundRect(r, b.x, b.y, w, h - 2, 9, '#fff7e4');
      const pw = Math.min(h * 1.25, w * 0.46);
      drawPlan(r, this.game, d, { x: b.x + 5, y: b.y + 5, w: pw - 5, h: h - 12 });
      const room = w - pw - 12;
      const lines = wrapText(d.name, room, (t) => r.measure(t, 9, s.font, true)).length;
      r.textBlock(d.name, b.x + pw + 7, b.y + 8, room, { color: INK, size: 9, font: s.font, bold: true, lineHeight: 10.5, maxLines: 2 });
      r.textBlock(d.text, b.x + pw + 7, b.y + 11 + 10.5 * Math.min(2, lines), room, { color: SOFT, size: 7, font: s.font, lineHeight: 9, maxLines: 3 });
    });
    this.hits.push(cross);
  }
}

// ------------------------------------------------------------------ construire, puis essayer
function edit(from, d) {
  const { shared, game } = from;
  const page = (id) => game.scenes.replace(new DungeonPage({ ...shared, id }));
  const open = (dungeon) => game.scenes.replace(new EditorScene({
    dungeon, sex: shared.player.sex,
    onSave: (x) => shared.store.save(x),
    onDone: (x) => page(x.id),
    onTest: (x) => play(from, x, shared.player, (res) => {
      if (res.won) {
        x.proven = true;
        shared.store.save(x);
        shared.store.addPlay(x.id, { who: shared.player.name, ...res, maker: true });
        return page(x.id);
      }
      open(x);
      game.scenes.push(new MessageScene('Pas encore gagné. Change ce qui est trop dur, ou essaie encore !'));
    }),
  }));
  game.scenes.fade(() => open(structuredClone(d)));
}

/** Lance le donjon ; `done({ won, time, falls })` quand c'est fini. */
function play({ shared, game }, d, profile, done) {
  game.scenes.fade(() => game.scenes.replace(shared.makeDungeon(d), { profile, onEnd: done }));
}

// ------------------------------------------------------------------ la page d'un donjon
class DungeonPage extends Board {
  get d() {
    return this.store.get(this.id);
  }

  leave() {
    this.game.scenes.replace(new AtelierScene(this.shared));
  }

  /** Qui joue ? Les autres joueurs d'abord ; un invité donne juste son âge (pour les questions des Gardiens). */
  give() {
    const push = (s) => this.game.scenes.push(s);
    const { d, player } = this;
    if (!d.proven) return push(new MessageScene('Gagne d’abord ton donjon une fois : comme ça, tout le monde saura qu’il est possible !'));
    const others = this.profiles.list().filter((p) => p.id !== player.id);
    const guest = () => push(new MenuScene({
      title: 'Quel âge a l’invité ?', width: 170,
      items: [6, 7, 8, 9, 10].map((age) => ({ label: age === 10 ? '10 ans ou plus' : `${age} ans`, onSelect: (m) => (m.close(), this.hand({ name: 'Invité', age, sex: 'g' })) })),
    }));
    push(new MenuScene({
      title: 'Qui va essayer ?', width: 180,
      items: [
        ...others.map((p) => ({ label: p.name, onSelect: (m) => (m.close(), this.hand(p)) })),
        { label: 'Un invité', onSelect: (m) => (m.close(), guest()) },
        { label: `${player.name}, encore une fois`, onSelect: (m) => (m.close(), this.hand(player)) },
        { label: 'Retour', onSelect: (m) => m.close() },
      ],
    }));
  }

  hand(p) {
    const { d } = this;
    const go = () => play(this, d, p, (res) => {
      this.game.scenes.replace(new MoodScene({ who: p.name, won: res.won, name: d.name, onPick: (mood) => {
        this.store.addPlay(d.id, { who: p.name, ...res, mood });
        this.game.scenes.replace(new DungeonPage({ ...this.shared, id: d.id }));
      } }));
    });
    if (p.name === this.player.name) return go();
    this.game.scenes.push(new HandScene({ who: p.name, by: d.by, name: d.name, go }));
  }

  more() {
    const push = (s) => this.game.scenes.push(s);
    push(new MenuScene({
      title: this.d.name, width: 180,
      items: [
        { label: 'Effacer les essais', enabled: () => this.d.plays.length > 0, onSelect: (m) => (m.close(), this.store.save({ ...this.d, plays: [] })) },
        { label: 'Effacer ce donjon', onSelect: (m) => (m.close(), push(new MenuScene({ title: 'Effacer ce donjon pour toujours ?', width: 180, items: [{ label: 'Non, je le garde', onSelect: (n) => n.close() }, { label: 'Oui, l’effacer', onSelect: (n) => (n.close(), this.store.remove(this.id), this.leave()) }] }))) },
        { label: 'Retour', onSelect: (m) => m.close() },
      ],
    }));
  }

  draw(r) {
    const { d } = this;
    if (!d) return;
    const s = this.game.style;
    const { tall, top, cross } = this.frame(r, d.name);
    const m = 7;
    const marks = d.plays.filter((p) => !p.maker).flatMap((p) => p.falls ?? []);
    const pw = tall ? r.width - 2 * m : r.width * 0.5;
    const bh = tall ? 28 : 21;
    const bottom = tall ? bh * 2 + 12 : 0;
    const ph = tall ? Math.min(pw * 0.72, r.height - top - bottom - 96) : r.height - top - 8;
    roundRect(r, m, top, pw, ph, 9, '#fff7e4');
    drawPlan(r, this.game, d, { x: m + 5, y: top + 5, w: pw - 10, h: ph - 10 }, { marks, sex: this.player.sex });
    const x = tall ? m : m + pw + 6;
    const w = tall ? r.width - 2 * m : r.width - x - m;
    let y = tall ? top + ph + 6 : top;
    const buttons = (by) => {
      this.button(r, { x, y: by, w, h: bh }, d.proven ? 'Faire essayer' : 'À gagner d’abord', () => (d.proven ? this.give() : this.first()), { kind: 'go', size: tall ? 12 : 9.5, font: s.titleFont });
      const half = (w - 4) / 2;
      this.button(r, { x, y: by + bh + 4, w: half, h: bh - 3 }, 'Modifier', () => edit(this, d), { kind: 'plain' });
      this.button(r, { x: x + half + 4, y: by + bh + 4, w: half, h: bh - 3 }, 'Effacer…', () => this.more(), { kind: 'plain' });
    };
    const end = r.height - bh * 2 - 8;
    this._results(r, d, marks, { x, y, w, h: end - y - 5 });
    buttons(end);
    this.hits.push(cross);
  }

  /** Celui qui l'a construit doit le gagner une fois. */
  first() {
    const { problem } = verify(this.d);
    if (problem) return this.game.scenes.push(new MessageScene(problem.text));
    const { d, player } = this;
    play(this, d, player, (res) => {
      if (res.won) this.store.save({ ...this.store.get(d.id), proven: true }), this.store.addPlay(d.id, { who: player.name, ...res, maker: true });
      this.game.scenes.replace(new DungeonPage({ ...this.shared, id: d.id }));
    });
  }

  _results(r, d, marks, b) {
    const s = this.game.style;
    roundRect(r, b.x, b.y, b.w, b.h, 8, '#fff7e4');
    const line = (t, y, o = {}) => r.fitText(t, b.x + 7, y, b.w - 14, { color: INK, size: 7.5, minSize: 5, font: s.font, ...o });
    if (!d.plays.length) {
      r.textBlock(d.proven ? 'Prêt ! Passe le téléphone à quelqu’un.' : 'Gagne ton donjon une fois pour pouvoir le faire essayer.', b.x + b.w / 2, b.y + 8, b.w - 14, { color: INK, size: 8, font: s.font, align: 'center', lineHeight: 10.5, maxLines: 4 });
      return;
    }
    let y = b.y + 6;
    const fits = () => y + 9 < b.y + b.h;
    line('Meilleurs temps', y, { bold: true, size: 8 });
    y += 11;
    const top3 = best(d).slice(0, b.h > 80 ? 5 : 3);
    top3.forEach((p, k) => { if (fits()) line(`${k + 1}. ${p.who} : ${clock(p.time)}`, y), (y += 9.5); });
    if (!top3.length) line('Personne ne l’a encore fini !', y), (y += 9.5);
    const last = d.plays.filter((p) => p.mood).at(-1);
    if (last && fits()) line(`Avis ${/^[aeiouéèêâîô]/i.test(last.who) ? 'd’' : 'de '}${last.who} : « ${MOODS[last.mood]} »`, y, { color: '#4c2fa6', bold: true }), (y += 10);
    if (marks.length && fits()) line(`Croix rouges : ${marks.length} chute${marks.length > 1 ? 's' : ''}`, y, { color: '#c01a34' });
  }
}

// ------------------------------------------------------------------ passer le téléphone, donner son avis
class HandScene extends Board {
  enter() {}

  leave() {
    this.close();
  }

  draw(r) {
    const s = this.game.style;
    const { tall, cross } = this.frame(r, '');
    const cx = r.width / 2;
    const y = r.height * (tall ? 0.26 : 0.16);
    r.textBlock(`Passe le téléphone à ${this.who} !`, cx, y, r.width - 40, { color: '#ffffff', size: tall ? 17 : 14, font: s.titleFont ?? s.font, bold: true, align: 'center', lineHeight: tall ? 21 : 17, maxLines: 3 });
    r.textBlock(`${this.name}, par ${this.by}. ${this.by}, ne dis rien : pas d’indice !`, cx, y + (tall ? 72 : 46), r.width - 40, { color: '#e6dcff', size: 9, font: s.font, align: 'center', lineHeight: 12, maxLines: 4 });
    const w = Math.min(170, r.width - 30);
    this.button(r, { x: cx - w / 2, y: r.height * 0.7, w, h: tall ? 34 : 26 }, 'C’est moi, je joue !', () => this.go(), { kind: 'go', size: 12, font: s.titleFont });
    this.hits.push(cross);
  }
}

class MoodScene extends Board {
  leave() {
    this.onPick(null);
  }

  draw(r) {
    const s = this.game.style;
    const { tall, cross } = this.frame(r, '');
    const cx = r.width / 2;
    const y = r.height * (tall ? 0.22 : 0.14);
    r.textBlock(`${this.who}, ce donjon était comment ?`, cx, y, r.width - 40, { color: '#ffffff', size: tall ? 16 : 13, font: s.titleFont ?? s.font, bold: true, align: 'center', lineHeight: tall ? 20 : 16, maxLines: 3 });
    const w = Math.min(160, r.width - 30);
    const h = tall ? 32 : 24;
    Object.entries(MOODS).forEach(([id, label], k) => this.button(r, { x: cx - w / 2, y: r.height * 0.45 + k * (h + 7), w, h }, label, () => this.onPick(id), { kind: id === 'good' ? 'go' : 'plain', size: 11 }));
    this.hits.push(cross);
  }
}

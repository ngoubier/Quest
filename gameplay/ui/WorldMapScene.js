import { MenuScene, Scene, drawPanel } from '../../engine/index.js';
import { check } from '../script/conditions.js';

// CARTE DU MONDE — un écran plein qui montre les lieux du jeu et permet d'y voyager.
//
//   new WorldMapScene({
//     title: 'Carte du royaume',
//     nodes: [{ id, label, name,                      nom complet, nom court
//               open: condition, done: condition,     lieu accessible ? quête du lieu finie ?
//               openText, doneText, closedText,       ce que dit le panneau du bas dans chaque cas
//               mapId, at: [tx, ty], facing }],       où arrive le héros (ou `play: script` : un niveau à part, sans carte ;
//                                                     `fresh: condition` : repère « ! Nouveau » tant qu'elle est vraie)
//     place(node, w, h) => { x, y },                  position du lieu sur une carte de w × h
//     paint(r, box, view) => [{ id, x, y, w, h }],    dessine la carte, renvoie les zones à toucher
//                                                     view : { nodes, state, here, selected, marks, hero }
//     tokens(state) => [couleur | null],              objets à réunir, comptés en haut (facultatif)
//     state, current: 'id', travel: true,
//     marks: { [id]: { kind: '?', text: '2 quêtes en cours' } },   repères au-dessus des lieux
//     hero(cx, ground, size),                         dessine le héros (facultatif)
//     onTravel(node), onClose(),
//     link: { name, color, open, openText, closedText, mark }, onLink(),   bouton en haut vers une autre carte (facultatif)
//     treasures(node, state) => { found, of }, openTreasures(node),   trésors cachés du lieu ; les toucher en montre la liste (facultatif)
//     canRestart(node), askRestart(node, carte),      bouton « Recommencer » à la place : tout le monde, ou ses monstres (facultatif)
//     canRevive(node), onRevive(node),                bouton « Monstres » : les faire revenir (facultatif) ;
//                                                     onRevive renvoie true si la carte doit se fermer
//   })
// Croix : passer d'un lieu à l'autre · Action ou bouton du panneau : y aller · Outil : monstres · B : fermer.
// À l'ouverture, la prochaine aventure (« ! ») est déjà choisie.

const HEAD = 20; // bandeau du haut (écran en hauteur)

export class WorldMapScene extends Scene {
  constructor(cfg) {
    super();
    this.cfg = cfg;
    this.nodes = cfg.nodes;
    const next = this.nodes.findIndex((n) => cfg.marks?.[n.id]?.kind === '!');
    this.index = next >= 0 ? next : Math.max(0, this.nodes.findIndex((n) => n.id === cfg.current));
    this.message = null;
    this.onLink = false; // le bouton de l'autre carte est choisi, à la place d'un lieu
    this.hits = []; // zones à toucher, mises à jour par draw
  }

  /** Lieu choisi, ou l'autre carte. */
  get node() {
    return this.onLink ? this.cfg.link : this.nodes[this.index];
  }

  /** Bouton vers l'autre carte : sous le titre, à gauche. null s'il n'y en a pas. */
  get linkButton() {
    if (!this.cfg.link) return null;
    const w = Math.min(88, 30 + this.cfg.link.name.length * 4.6);
    return this.tall ? { x: 5, y: HEAD + 4, w, h: 18 } : { x: 5, y: 16, w, h: 14 };
  }

  get tall() {
    return this.game.renderer.height > this.game.renderer.width * 1.15;
  }

  /** Panneau du bas. */
  get panel() {
    const r = this.game.renderer;
    const h = this.tall ? 54 : 34;
    return { x: 0, y: r.height - h, w: r.width, h };
  }

  /** Zone de la carte. */
  get box() {
    const top = this.tall ? HEAD : 0;
    return { x: 0, y: top, w: this.game.renderer.width, h: this.panel.y - top };
  }

  get button() {
    const p = this.panel;
    const w = this.tall ? 54 : p.w < 240 ? 40 : 58;
    const h = this.tall ? 26 : 20;
    const x = p.x + p.w - w - 7;
    if (this.tall && this.canRevive) return { x, y: p.y + 29, w, h: 21 };
    return { x, y: p.y + Math.round((p.h - h) / 2) + 1, w, h };
  }

  /** Bouton « Monstres » : au-dessus du premier (écran en hauteur) ou à sa gauche. null s'il n'y a rien à faire revenir. */
  get reviveButton() {
    if (!this.canRevive) return null;
    const b = this.button;
    return this.tall ? { ...b, y: this.panel.y + 5 } : { ...b, x: b.x - Math.max(b.w, 49) - 4, w: Math.max(b.w, 49) };
  }

  get canRevive() {
    return !this.onLink && !!(this.cfg.canRestart?.(this.node) || this.cfg.canRevive?.(this.node));
  }

  /** Le bouton rouge propose-t-il de tout recommencer, ou seulement les monstres ? */
  get canRestart() {
    return !this.onLink && !!this.cfg.canRestart?.(this.node);
  }

  /** Un monde vient de changer : nouveaux repères, et il reste choisi. */
  refresh(marks, node) {
    this.cfg.marks = marks;
    this.index = Math.max(0, this.nodes.findIndex((n) => n.id === node.id));
  }

  pos(n) {
    const b = this.box;
    return this.cfg.place(n, b.w, b.h);
  }

  /** L'état, avec ce que le joueur a gardé d'un monde recommencé (facultatif : `means()`). */
  get means() {
    return this.cfg.means?.() ?? this.cfg.state;
  }

  isOpen(n) {
    return check(n.open, this.means);
  }

  isDone(n) {
    return n.done ? check(n.done, this.cfg.state) : false;
  }

  /** Lieu le plus proche dans la direction (dx, dy). */
  neighbour(dx, dy, index = this.index) {
    const from = this.pos(this.nodes[index]);
    let best = -1;
    let bestScore = Infinity;
    this.nodes.forEach((n, i) => {
      if (i === index) return;
      const p = this.pos(n);
      const vx = p.x - from.x;
      const vy = p.y - from.y;
      const d = Math.hypot(vx, vy);
      const along = (vx * dx + vy * dy) / d;
      if (along < 0.35) return;
      const score = d * (2 - along);
      if (score < bestScore) (bestScore = score), (best = i);
    });
    return best;
  }

  update(dt) {
    const i = this.input;
    if (this.message && (this.message.t -= dt) <= 0) this.message = null;
    if (i.cancelled()) return this.leave();
    for (const [a, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
      if (!i.pressed(a)) continue;
      if (this.onLink) {
        if (dy > 0 || dx > 0) this.select(this.index);
        continue;
      }
      const k = this.neighbour(dx, dy);
      if (k >= 0) this.select(k);
      else if (dy < 0 && this.cfg.link) this.selectLink();
    }
    if (i.takeTap(this.button)) return this.choose();
    if (this.linkButton && i.takeTap(this.linkButton)) {
      this.selectLink();
      return this.choose();
    }
    if (this.chests && i.takeTap(this.chests)) return this.cfg.openTreasures?.(this.node);
    const again = this.reviveButton;
    if (again && (i.takeTap(again) || i.pressed('item'))) {
      i.consume('item');
      return this.askRevive();
    }
    // toucher un lieu le choisit (le plus proche si deux zones se touchent)
    const touched = this.hits.filter((h) => i.tappedIn(h));
    if (touched.length) {
      const t = i.taps[0];
      const far = (h) => Math.hypot(t.x - h.x - h.w / 2, t.y - h.y - h.h / 2);
      const hit = touched.sort((a, b) => far(a) - far(b))[0];
      i.consumeTaps();
      this.select(this.nodes.findIndex((n) => n.id === hit.id));
    }
    if (i.validated()) {
      i.consume('action');
      this.choose();
    }
  }

  select(k) {
    this.index = k;
    this.onLink = false;
    this.message = null;
    this.game.audio.play('menu_move');
  }

  selectLink() {
    this.onLink = true;
    this.message = null;
    this.game.audio.play('menu_move');
  }

  leave() {
    this.close();
    this.cfg.onClose?.();
  }

  /** Ce que fait le bouton : 'go' (y aller), 'stay' (on y est déjà), 'far' (carte seulement consultée), 'shut' (lieu fermé). */
  get action() {
    const n = this.node;
    if (!this.isOpen(n)) return 'shut';
    if (this.onLink) return 'link';
    if (n.id === this.cfg.current) return 'stay';
    return this.cfg.travel ? 'go' : 'far';
  }

  choose() {
    const n = this.node;
    if (this.action === 'link') return this.close(), this.cfg.onLink();
    if (this.action === 'shut') {
      this.game.audio.play('menu_no');
      this.message = { text: this.fmt(n.closedText ?? 'Ce lieu est fermé.'), t: 3 };
      return;
    }
    if (this.action === 'stay') return this.game.audio.play('menu_ok'), this.leave();
    if (this.action === 'far') {
      this.game.audio.play('menu_no');
      this.message = { text: 'Pour voyager, prends la route à la sortie d’un lieu.', t: 3 };
      return;
    }
    this.game.audio.play('menu_ok');
    this.close();
    this.cfg.onTravel?.(n);
  }

  /** On demande d'abord : les monstres peuvent faire mal. */
  askRevive() {
    const n = this.node;
    if (this.canRestart) return this.cfg.askRestart(n, this);
    this.game.audio.play('menu_ok');
    this.game.scenes.push(
      new MenuScene({
        title: `${this.fmt(n.name ?? n.label)} : faire revenir les monstres ? Tu gardes tous tes trésors.`,
        width: 180,
        items: [
          { label: 'Oui, je veux me battre', onSelect: (m) => (m.close(), this.revive(n)) },
          { label: 'Non', onSelect: (m) => m.close() },
        ],
      }),
    );
  }

  revive(n) {
    if (this.cfg.onRevive(n)) return this.close();
    this.message = { text: 'Les monstres sont revenus !', t: 4 };
  }

  fmt(t) {
    return this.cfg.format ? this.cfg.format(t) : t;
  }

  /** Phrase du panneau : état du lieu, puis où on est ou ce qui attend. */
  statusOf(n) {
    const again = n.done && !this.isDone(n) && check(n.done, this.means); // monde recommencé : sa pierre est gardée
    const parts = [again ? (n.againText ?? n.doneText) : this.isDone(n) ? (n.doneText ?? 'Terminé ✓') : this.isOpen(n) ? (n.openText ?? n.doneText) : (n.closedText ?? 'Fermé')];
    if (n.id === this.cfg.current) parts.push('Tu es ici');
    parts.push(this.cfg.marks?.[n.id]?.text);
    return this.fmt(parts.filter(Boolean).join(' · '));
  }

  draw(r) {
    const s = this.game.style;
    r.clear('#2674ba');
    const n = this.node;
    const tall = this.tall;
    this.hits = this.cfg.paint(r, this.box, { nodes: this.nodes, state: this.means, here: this.cfg.current, selected: n.id, marks: this.cfg.marks, hero: this.cfg.hero }) ?? [];
    // titre et objets à réunir
    const title = this.cfg.title ?? 'Carte';
    const tokens = this.cfg.tokens?.(this.means) ?? [];
    if (tall) {
      r.rect(0, 0, r.width, HEAD, s.box);
      r.rect(0, HEAD - 1, r.width, 1, s.border);
    }
    r.text(title, tall ? 7 : 5, tall ? 5 : 4, { color: tall ? s.accent : '#ffe8a0', size: 9, font: s.titleFont ?? s.font, bold: true, shadow: tall ? undefined : '#123a60' });
    tokens.forEach((col, i) => token(r.ctx, r.width - 9 - (tokens.length - 1 - i) * 11, tall ? 9.5 : 9, 4.6, col));
    this._drawLink(r, s);
    // panneau du bas
    const p = this.panel;
    if (s.panel) drawPanel(r, -8, p.y - 2, r.width + 16, p.h + 12, s);
    else r.rect(p.x, p.y, p.w, p.h, s.box), r.rect(p.x, p.y, p.w, 1, s.border);
    const b = this.button;
    const again = this.reviveButton;
    const tw = (again ?? b).x - 12;
    r.fitText(this.fmt(n.name ?? n.label), 7, p.y + (tall ? 6 : 5), tw, { color: s.accent, size: 9, font: s.titleFont ?? s.font, bold: true });
    const tr = this.isOpen(n) && this.cfg.treasures?.(n, this.cfg.state);
    r.textBlock(this.message?.text ?? this.statusOf(n), 7, p.y + (tall ? 18 : 15), tw, { color: s.text, size: 7, lineHeight: 8, maxLines: tall ? (tr ? 2 : 4) : tr ? 1 : 2, font: s.font });
    this.chests = null;
    if (tr) {
      const y = p.y + (tall ? 37 : 23);
      this.chests = { x: 0, y: y - 4, w: tw, h: 17 };
      for (let k = 0; k < tr.of; k++) smallChest(r, 8 + k * 14, y, k < tr.found);
      r.fitText(tr.found === tr.of ? 'Tous les trésors !' : `Trésors ${tr.found}/${tr.of}`, 11 + tr.of * 14, y + 1, tw - 11 - tr.of * 14, { color: s.accent, size: 8, font: s.font, bold: true });
    }
    const action = this.action;
    const label = { go: 'Y aller', link: 'Ouvrir', far: 'Y aller', shut: 'Fermé', stay: this.cfg.travel ? 'Rester ici' : 'Fermer' }[action];
    const live = action === 'go' || action === 'stay' || action === 'link';
    const button = (at, text, face, ink) => {
      r.rect(at.x, at.y, at.w, at.h, '#d8a840');
      r.rect(at.x + 1, at.y + 1, at.w - 2, at.h - 2, face);
      r.fitText(text, at.x + at.w / 2, at.y + at.h / 2, at.w - 4, { color: ink, size: 9, font: s.font, bold: true, align: 'center', baseline: 'middle' });
    };
    if (again) button(again, this.canRestart ? 'Recommencer' : 'Monstres', '#b8402e', '#ffffff');
    button(b, label, live ? '#3f9a45' : '#54443a', live ? '#ffffff' : '#e5d6bf');
  }

  /** Le bouton vers l'autre carte : son nom, une flèche (ou un cadenas), et son repère. */
  _drawLink(r, s) {
    const b = this.linkButton;
    if (!b) return;
    const { link } = this.cfg;
    const open = this.isOpen(link);
    r.rect(b.x, b.y, b.w, b.h, this.onLink ? '#ffffff' : (link.color ?? s.accent));
    r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, open ? '#4a3486' : '#54443a');
    r.fitText(this.fmt(link.name), b.x + 6, b.y + b.h / 2, b.w - 21, { color: open ? '#ffffff' : '#e5d6bf', size: 8, font: s.font, bold: true, baseline: 'middle' });
    const x = b.x + b.w - 12, y = b.y + b.h / 2;
    if (!open) padlock(r, x, y - 5);
    else for (let k = 0; k < 4; k++) r.rect(x + k, y - 4 + k, 2, 8 - 2 * k, link.color ?? s.accent);
    if (!link.mark) return;
    r.rect(b.x + b.w - 4, b.y - 4, 10, 10, '#3a2412');
    r.rect(b.x + b.w - 3, b.y - 3, 8, 8, link.mark === '!' ? '#ffd35a' : '#ffffff');
    r.text(link.mark, b.x + b.w + 1, b.y + 1.5, { color: '#3a2412', size: 7, font: s.font, bold: true, align: 'center', baseline: 'middle' });
  }
}

/** Cadenas, pour l'autre carte encore fermée. */
function padlock(r, x, y) {
  r.rect(x + 1.5, y, 5, 1.5, '#e5d6bf');
  r.rect(x + 1, y + 1, 1.5, 4, '#e5d6bf');
  r.rect(x + 5.5, y + 1, 1.5, 4, '#e5d6bf');
  r.rect(x, y + 4, 8, 6, '#ffc93c');
  r.rect(x + 3.3, y + 6, 1.4, 2.4, '#6a4210');
}

/** Petit coffre : plein de couleur (trésor trouvé) ou en creux (à chercher). */
function smallChest(r, x, y, found) {
  r.rect(x, y, 11, 9, found ? '#3a2412' : '#8a7358');
  r.rect(x + 1, y + 1, 9, 3, found ? '#e0913a' : '#d8c6a2');
  r.rect(x + 1, y + 5, 9, 3, found ? '#b8641e' : '#d8c6a2');
  r.rect(x + 4, y + 3, 3, 3, found ? '#ffd23f' : '#8a7358');
}

/** Losange plein (objet trouvé) ou vide (à trouver). */
function token(c, x, y, r, col) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r * 0.8, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r * 0.8, y);
  c.closePath();
  c.fillStyle = col ?? 'rgba(30,20,14,.45)';
  c.fill();
  c.lineWidth = 1;
  c.strokeStyle = col ? '#3a2412' : '#f4e2b4';
  c.stroke();
  if (!col) return;
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath();
  c.moveTo(x, y - r + 0.8);
  c.lineTo(x - r * 0.8 + 0.8, y);
  c.lineTo(x, y);
  c.fill();
}

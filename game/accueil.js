// ÉCRAN D'ACCUEIL — l'affiche du jeu et un seul gros bouton : « Jouer » reprend la partie du dernier joueur.
// Dans la barre du bas : le joueur, Quiz, Apprendre, Arène, Atelier, Parents. À la création : prénom, fille ou garçon, âge.
import { Scene, MenuScene, clamp, drawButton, drawPic, isTall, roundRect } from '../engine/index.js';
import { openParentSpace, PromptScene, HeroChoiceScene, MessageScene, StoryScene, keepData, needsBackup, openRestore, formatText, help, drawFace } from '../gameplay/index.js';
import { INTRO_STORY } from './data/story.js';
import { MAPS, QUESTS } from './data/index.js';
import { drawTitleArt } from './art/title.js';
import { versionText } from './version.js';

const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };

const GOLD = '#ffc53a';
const INK = '#35206b';

export class TitleScene extends Scene {
  /** @param {{ makeAdventure: () => object, makeArena: () => object, makeFree: () => object, makeQuiz: (profile: object, saves: object, onPlayer: () => void) => object, makeLearn: (profile: object, saves: object, more?: object) => object, makeWorkshop: (profile: object, saves: object, profiles: object) => object, onEnter?: () => void }} o */
  constructor(o) {
    super();
    this.o = o;
  }

  enter() {
    this.o.onEnter?.();
    this.adv = this.o.makeAdventure();
    this.profiles = this.adv.profiles;
    this.game.audio.music.play('titre');
    this.game.audio.scape?.play(null);
    this.game.pictures.preload('accueil/');
    this.backupDue = needsBackup(this.adv.saves, this.profiles);
    this.index = 0;
    this.keys = false; // contour doré du choix : seulement si on se sert des flèches
    this.hits = []; // boutons à toucher, mis à jour par draw
  }

  /** Le dernier qui a joué (aventure ou Quiz) ; sinon le dernier profil créé ; null : personne encore. */
  get last() {
    const quiz = this.adv.saves.load('quiz-joueur'); // { id } : le dernier joueur du Quiz
    const at = (p) => {
      const game = this.adv.saves.load(this.profiles.latest(p.id))?.savedAt ?? '';
      return quiz?.data.id === p.id && quiz.savedAt > game ? quiz.savedAt : game;
    };
    const list = this.profiles.list();
    return list.reduce((best, p) => (!best || at(p) >= at(best) ? p : best), null);
  }

  /** Boutons, dans l'ordre du clavier. */
  get buttons() {
    const p = this.last;
    if (!p) return [{ id: 'play', label: 'Jouer', go: () => this.newPlayer() }, { id: 'copy', label: 'Retrouver une copie', go: () => openRestore(this.game, { saves: this.adv.saves, profiles: this.profiles }) }];
    const has = this.profiles.hasGame(p.id);
    return [
      ...(this.backupDue ? [{ id: 'backup', label: 'Copie à faire', go: () => this.parents(true) }] : []),
      { id: 'play', label: 'Jouer', sub: this._place(p), go: () => this.start(p, has) },
      { id: 'who', label: p.name, disc: '#bfe6c4', go: () => this.players() },
      { id: 'quiz', label: 'Quiz', icon: 'portraits/owl', disc: '#4a74f0', go: () => this.quiz(p) },
      { id: 'learn', label: 'Apprendre', icon: 'portraits/teacher', disc: '#ffc53a', go: () => this.learn(p) },
      { id: 'arena', label: 'Arène', icon: 'portraits/minotaure', disc: '#f06a3c', go: () => this.arena(p) },
      { id: 'workshop', label: 'Atelier', icon: 'portraits/carpenter', disc: '#36b38a', go: () => this.workshop(p) },
      { id: 'parents', label: 'Parents', disc: '#e6dcff', go: () => this.parents() },
    ];
  }

  /** Où la partie reprend : « Continuer : Le Mont Givré » ; '' sans partie. */
  _place(p) {
    const name = MAPS[this.adv.saves.load(this.profiles.latest(p.id))?.data?.mapId]?.name;
    return name ? `Continuer : ${name}` : '';
  }

  start(p, load) {
    const g = this.game;
    keepData(); // demande à l'appareil de ne pas effacer les parties
    if (load) return g.scenes.fade(() => g.scenes.replace(this.adv, { load: true, slot: this.profiles.slot(p.id) }));
    this.profiles.clear(p.id); // nouvelle partie : l'ancienne est effacée
    // Nouvelle partie : l'histoire en images, puis le village.
    const pages = INTRO_STORY.map((x) => ({ ...x, text: formatText(x.text, { state: { profile: p }, word: (k) => k }) }));
    const begin = () => g.scenes.fade(() => g.scenes.replace(this.adv, { profile: { ...p } }));
    g.scenes.fade(() => g.scenes.replace(new StoryScene({ pages, onDone: begin })));
  }

  /** Le mode Quiz ; toucher le joueur permet d'en changer, sans passer par l'aventure. */
  quiz(p) {
    const g = this.game;
    const { saves } = this.adv;
    keepData();
    while (g.scenes.top !== this) g.scenes.pop();
    saves.save('quiz-joueur', { id: p.id });
    g.scenes.push(this.o.makeQuiz(this.profiles.get(p.id), saves, () => this.players((x) => this.quiz(x))));
  }

  /** Le mode Apprendre (game/apprendre/) : même joueur que le Quiz. */
  learn(p) {
    const g = this.game;
    const { saves } = this.adv;
    keepData();
    while (g.scenes.top !== this) g.scenes.pop();
    saves.save('quiz-joueur', { id: p.id });
    g.scenes.push(this.o.makeLearn(this.profiles.get(p.id), saves, { onPlayer: () => this.players((x) => this.learn(x)) }));
  }

  /** L'Arène (game/arene.js) : tout essayer, sans toucher à la partie du joueur. */
  arena(p) {
    const g = this.game;
    g.scenes.fade(() => g.scenes.replace(this.o.makeArena(), { profile: { ...p } }));
  }

  /** L'atelier des donjons (game/atelier/). */
  workshop(p) {
    const g = this.game;
    g.scenes.fade(() => g.scenes.replace(this.o.makeWorkshop({ ...p }, this.adv.saves, this.profiles)));
  }

  /** Tous les mondes (game/libre.js), depuis l'Espace parents : aucune partie d'enfant n'est touchée. */
  worlds() {
    const g = this.game;
    g.scenes.fade(() => {
      while (g.scenes.top !== this) g.scenes.pop();
      g.scenes.replace(this.o.makeFree(), { profile: { name: 'Parent', age: 8, sex: 'f', ...this.last } });
    });
  }

  parents(backup = false) {
    openParentSpace({ game: this.game, saves: this.adv.saves, profiles: this.profiles, questDefs: QUESTS, reportWhen: 'always', backup, makePractice: this.adv.cfg.makePractice, makeLevels: (p) => this.o.makeLearn(p, this.adv.saves, { start: { page: 'parents' } }), extra: [{ label: 'Tous les mondes (mode libre)', onSelect: () => this.worlds() }] });
  }

  // ---------------------------------------------------------------- nouveau joueur
  /** `then(profil)` : ce qui suit la création ; sans lui, l'aventure commence. */
  newPlayer(then = (p) => this.start(p, false)) {
    const push = (s) => this.game.scenes.push(s);
    if (this.profiles.isFull) return push(new MessageScene(`${this.profiles.max} joueurs au maximum. Un parent peut supprimer un profil dans l’Espace parents.`));
    const age = (name, sex) =>
      push(
        new MenuScene({
          title: `Quel âge as-tu, ${name} ?`,
          width: 170,
          items: Object.entries(CLASSES).map(([a, cls]) => ({ label: `${a} ans (${cls})`, onSelect: () => then(this.profiles.add({ name, age: Number(a), sex })) })),
        }),
      );
    push(
      new PromptScene({
        title: 'Comment t’appelles-tu ?',
        message: help('Écris ton prénom, puis touche « Valider ».', 'Écris ton prénom puis Entrée.'),
        placeholder: 'Prénom',
        maxLength: 16,
        onOk: (name) => push(new HeroChoiceScene({ onOk: (sex) => age(name, sex) })),
      }),
    );
  }

  // ---------------------------------------------------------------- choisir un joueur
  /** `then(profil)` : ce qu'on fait du joueur choisi ; sans lui, son menu s'ouvre. */
  players(then = null) {
    const menu = this.game.scenes.push(
      new MenuScene({
        title: 'Qui joue ?',
        width: 180,
        items: [
          ...this.profiles.list().map((p) => ({ label: `${p.name} (${p.age} ans)`, onSelect: (m) => (m.close(), then ? then(p) : this.player(p)) })),
          { label: '+ Nouveau joueur', onSelect: (m) => (m.close(), this.newPlayer(then ?? undefined)) },
          { label: 'Retour', onSelect: (m) => m.close() },
        ],
      }),
    );
    menu.index = Math.max(0, this.profiles.list().findIndex((p) => p.id === this.last?.id)); // celui qui joue
  }

  player(p) {
    const push = (s) => this.game.scenes.push(s);
    const has = this.profiles.hasGame(p.id);
    const restart = () =>
      push(
        new MenuScene({
          title: 'Effacer la partie et recommencer ?',
          width: 220,
          items: [{ label: 'Non', onSelect: (m) => m.close() }, { label: 'Oui, recommencer', onSelect: () => this.start(p, false) }],
        }),
      );
    push(
      new MenuScene({
        title: p.name,
        width: 190,
        items: [
          { label: has ? 'Continuer la partie' : 'Commencer', onSelect: () => this.start(this.profiles.get(p.id), has) },
          {
            label: 'Changer de personnage',
            onSelect: () => push(new HeroChoiceScene({ sex: this.profiles.get(p.id).sex ?? 'g', onOk: (sex) => this.profiles.update(p.id, { sex }) })),
          },
          ...(has ? [{ label: 'Recommencer du début', onSelect: restart }] : []),
          { label: 'Retour', onSelect: (m) => m.close() },
        ],
      }),
    );
  }

  // ---------------------------------------------------------------- boucle
  update() {
    const i = this.input;
    if (this.backupDue && (this._look = (this._look ?? 0) + 1) % 60 === 0) this.backupDue = needsBackup(this.adv.saves, this.profiles);
    const list = this.buttons;
    const n = list.length;
    // « Copie à faire » peut apparaître ou partir : le choix reste sur le même bouton.
    const at = list.findIndex((b) => b.id === this.choice);
    this.index = at >= 0 ? at : list.findIndex((b) => b.id === 'play');
    const step = (d) => ((this.keys = true), (this.index = (this.index + d + n) % n), this.game.audio.play('menu_move'));
    if (i.pressed('up') || i.pressed('left')) step(-1);
    if (i.pressed('down') || i.pressed('right')) step(1);
    const hit = this.hits.find((b) => i.tappedIn(b));
    if (hit) (i.consumeTaps(), (this.index = hit.index));
    this.choice = list[this.index].id;
    if (!hit && !i.validated()) return;
    i.consume('action');
    i.consume('start');
    this.game.audio.play('menu_ok');
    list[this.index].go();
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    this._poster(r, tall);
    this._logo(r, tall);
    const list = this.buttons;
    const bar = list.filter((b) => b.disc);
    this.hits = [];
    const place = (b, box) => {
      const index = list.indexOf(b);
      this.hits.push({ index, ...box });
      return this.keys && index === this.index;
    };
    const barH = bar.length ? (tall ? 41 : 31) : 0;
    const w = tall ? Math.min(r.width - 14, 240) : Math.min(150, r.width * 0.5);
    const x = tall ? (r.width - w) / 2 : r.width - w - 8;
    const big = tall ? 39 : 36;
    const small = tall ? 24 : 18;
    // De bas en haut : la barre (ses ronds dépassent), « Jouer », puis « Copie à faire ». Sans joueur : « Retrouver une copie » tout en bas.
    let y = r.height - big - (bar.length ? barH + (tall ? 17 : 15) : small + (tall ? 28 : 20));
    const play = list.find((b) => b.id === 'play');
    this._play(r, play, { x, y, w, h: big }, tall, place);
    const other = list.find((b) => b.id === 'copy' || b.id === 'backup');
    if (other) {
      const box = { x, y: other.id === 'copy' ? y + big + 6 : y - small - 5, w, h: small };
      drawButton(r, box, other.label, { kind: other.id === 'copy' ? 'plain' : 'gold', size: tall ? 9.5 : 8.5, font: s.font, focus: place(other, box) });
    }
    if (bar.length) this._bar(r, bar, barH, tall, place);
    r.text(versionText(), r.width - 4, 3, { color: 'rgba(255,255,255,.95)', size: 5.5, font: s.font, align: 'right' });
  }

  /** Le gros bouton, avec le lieu où la partie reprend. */
  _play(r, b, box, tall, place) {
    const s = this.game.style;
    const font = s.titleFont ?? s.font;
    const size = tall ? 19 : 16;
    drawButton(r, box, b.sub ? '' : b.label, { kind: 'go', size, font, focus: place(b, box) });
    if (!b.sub) return;
    const o = { color: '#ffffff', align: 'center', bold: true, baseline: 'middle' };
    const cx = box.x + box.w / 2;
    r.text(b.label, cx, box.y + box.h * 0.36, { ...o, size, font });
    r.fitText(b.sub, cx, box.y + box.h * 0.74, box.w - 12, { ...o, size: tall ? 7.5 : 7, font: s.font });
  }

  /** La barre du bas : un rond avec un visage et un mot pour chaque bouton. */
  _bar(r, list, h, tall, place) {
    const s = this.game.style;
    const c = r.ctx;
    const top = r.height - h;
    const rad = tall ? 12 : 10;
    roundRect(r, 0, top - 2, r.width, h + 2 + rad, rad, '#cfc3a4');
    roundRect(r, 0, top, r.width, h + rad, rad, '#ffffff');
    const span = Math.min(r.width - 6, 300);
    // Chaque bouton est aussi large que son mot : « Apprendre » tient à côté de « Quiz ».
    const size = Math.min(tall ? 8 : 7.5, r.width / 27);
    const q = Math.min(tall ? 16 : 14, (span / list.length) * 0.44); // rayon des ronds
    const words = list.map((b) => Math.max(q * 2, Math.min(span / 5, r.measure(b.label, size, s.font, true))));
    const free = (span - words.reduce((a, k) => a + k, 0)) / list.length;
    const cy = top + (tall ? 6.5 : 2.5);
    const disc = (cx, k, color) => (c.beginPath(), c.arc(cx, cy, k, 0, Math.PI * 2), (c.fillStyle = color), c.fill());
    let x = (r.width - span) / 2;
    list.forEach((b, k) => {
      const w = words[k] + free;
      const left = x;
      x += w;
      const cx = left + w / 2;
      const focus = place(b, { x: left, y: cy - q, w, h: r.height - cy + q });
      disc(cx, q, focus ? GOLD : '#ffffff');
      disc(cx, q - 2, b.disc);
      if (b.id === 'parents') this._family(c, cx, cy, q);
      else this._face(r, b, cx, cy, q);
      r.fitText(b.label, cx, r.height - (tall ? 9.5 : 7), w - 3, { color: INK, size, font: s.font, bold: true, align: 'center', baseline: 'middle' });
    });
  }

  /** Visage du joueur ; le hibou et le Minotaure en entier. */
  _face(r, b, cx, cy, q) {
    if (b.id === 'who') return drawFace(r, this.game.pictures, this.last, cx, cy, q - 2);
    const img = this.game.pictures.get(b.icon);
    if (img) drawPic(r, img, cx - q * 1.06, cy - q * 1.18, q * 2.12);
  }

  /** Un grand et un petit : l'Espace parents. */
  _family(c, cx, cy, q) {
    const person = (x, head, y, size, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, head, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(x, cy + q * 0.48, size, size * 1.15, 0, Math.PI, Math.PI * 2);
      c.fill();
    };
    person(cx - q * 0.2, q * 0.2, cy - q * 0.36, q * 0.38, '#7a58dc');
    person(cx + q * 0.32, q * 0.15, cy - q * 0.08, q * 0.25, '#ff7a59');
  }

  /** L'affiche remplit l'écran (rognée au besoin) ; le temps qu'elle charge, l'illustration dessinée. */
  _poster(r, tall) {
    const img = this.game.pictures.get(tall ? 'accueil/droit' : 'accueil/large');
    if (!img) return drawTitleArt(r, this.game.time, { groundY: r.height - (tall ? 90 : 60) });
    const k = Math.max(r.width / img.width, r.height / img.height);
    const [w, h] = [img.width * k, img.height * k];
    // écran droit : on garde le bas (les personnages) ; écran large : la gauche, où ils se tiennent
    drawPic(r, img, (r.width - w) * (tall ? 0.5 : 0.25), tall ? r.height - h : (r.height - h) * 0.6, w, h);
  }

  _logo(r, tall) {
    const c = r.ctx;
    const font = this.game.style.titleFont ?? this.game.style.font;
    const cx = tall ? r.width / 2 : r.width - 14 - Math.min(75, r.width * 0.24);
    const y = tall ? clamp(r.height * 0.05, 12, 24) : 12;
    const line = (text, size, ly, fill) => {
      c.save();
      c.font = `bold ${size}px ${font}`;
      c.textAlign = 'center';
      c.textBaseline = 'top';
      c.lineJoin = 'round';
      c.strokeStyle = '#35206b';
      c.lineWidth = size * 0.24;
      c.strokeText(text, cx, ly + 1.2);
      c.strokeText(text, cx, ly);
      c.fillStyle = fill;
      c.fillText(text, cx, ly);
      c.restore();
    };
    const k = tall ? 1 : 0.8;
    line('La Quête', 19 * k, y, '#ffc53a');
    line('d’Alia', 43 * k, y + 18 * k, '#ffffff');
  }
}

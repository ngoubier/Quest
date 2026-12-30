// ÉCRAN D'ACCUEIL — l'affiche du jeu et un seul gros bouton : « Jouer » reprend la partie du dernier joueur.
// Autour : changer de joueur, Espace parents, Quiz, Arène. À la création : prénom, fille ou garçon, âge.
import { Scene, MenuScene, clamp, drawButton, drawPic, isTall } from '../engine/index.js';
import { openParentSpace, PromptScene, HeroChoiceScene, MessageScene, StoryScene, keepData, needsBackup, openRestore, formatText, help } from '../gameplay/index.js';
import { INTRO_STORY } from './data/story.js';
import { QUESTS } from './data/index.js';
import { drawTitleArt } from './art/title.js';
import { versionText } from './version.js';

const CLASSES = { 6: 'CP', 7: 'CE1', 8: 'CE2', 9: 'CM1', 10: 'CM2' };

export class TitleScene extends Scene {
  /** @param {{ makeAdventure: () => object, makeArena: () => object, makeQuiz: (profile: object, saves: object) => object, onEnter?: () => void }} o */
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
    this.hits = []; // boutons à toucher, mis à jour par draw
  }

  /** Le dernier qui a joué ; sinon le dernier profil créé ; null : personne encore. */
  get last() {
    const at = (p) => this.adv.saves.load(this.profiles.latest(p.id))?.savedAt ?? '';
    const list = this.profiles.list();
    return list.reduce((best, p) => (!best || at(p) >= at(best) ? p : best), null);
  }

  /** Boutons, dans l'ordre du clavier. */
  get buttons() {
    const p = this.last;
    const parents = { id: 'parents', label: 'Parents', icon: 'icons/parents', go: () => this.parents() };
    if (!p) return [{ id: 'play', label: 'Jouer', go: () => this.newPlayer() }, { id: 'copy', label: 'Retrouver une copie', go: () => openRestore(this.game, { saves: this.adv.saves, profiles: this.profiles }) }];
    return [
      { id: 'play', label: 'Jouer', go: () => this.start(p, this.profiles.hasGame(p.id)) },
      { id: 'who', label: p.name, icon: `heros/${p.sex === 'f' ? 'f' : 'g'}0`, go: () => this.players() },
      parents,
      { id: 'quiz', label: 'Quiz', icon: 'icons/bulb', go: () => this.game.scenes.push(this.o.makeQuiz(p, this.adv.saves)) },
      { id: 'arena', label: 'Arène', icon: 'icons/sword', go: () => this.arena(p) },
      ...(this.backupDue ? [{ id: 'backup', label: 'Copie à faire', go: () => this.parents(true) }] : []),
    ];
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

  /** L'Arène (game/arene.js) : tout essayer, sans toucher à la partie du joueur. */
  arena(p) {
    const g = this.game;
    g.scenes.fade(() => g.scenes.replace(this.o.makeArena(), { profile: { ...p } }));
  }

  parents(backup = false) {
    openParentSpace({ game: this.game, saves: this.adv.saves, profiles: this.profiles, questDefs: QUESTS, reportWhen: 'always', backup });
  }

  // ---------------------------------------------------------------- nouveau joueur
  newPlayer() {
    const push = (s) => this.game.scenes.push(s);
    if (this.profiles.isFull) return push(new MessageScene(`${this.profiles.max} joueurs au maximum. Un parent peut supprimer un profil dans l’Espace parents.`));
    const age = (name, sex) =>
      push(
        new MenuScene({
          title: `Quel âge as-tu, ${name} ?`,
          width: 170,
          items: Object.entries(CLASSES).map(([a, cls]) => ({ label: `${a} ans (${cls})`, onSelect: () => this.start(this.profiles.add({ name, age: Number(a), sex }), false) })),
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
  players() {
    this.game.scenes.push(
      new MenuScene({
        title: 'Qui joue ?',
        width: 180,
        items: [
          ...this.profiles.list().map((p) => ({ label: `${p.name} (${p.age} ans)`, onSelect: (m) => (m.close(), this.player(p)) })),
          { label: '+ Nouveau joueur', onSelect: (m) => (m.close(), this.newPlayer()) },
          { label: 'Retour', onSelect: (m) => m.close() },
        ],
      }),
    );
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
    this.index = Math.min(this.index, n - 1);
    const step = (d) => ((this.index = (this.index + d + n) % n), this.game.audio.play('menu_move'));
    if (i.pressed('up') || i.pressed('left')) step(-1);
    if (i.pressed('down') || i.pressed('right')) step(1);
    const hit = this.hits.find((b) => i.tappedIn(b));
    if (hit) (i.consumeTaps(), (this.index = hit.index));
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
    const w = Math.min(r.width - 20, tall ? 168 : Math.min(150, r.width * 0.48));
    const x = tall ? (r.width - w) / 2 : r.width - w - 14;
    const big = tall ? 40 : 30;
    const small = tall ? 26 : 20;
    const gap = 6;
    const row = list.filter((b) => !['play', 'quiz', 'arena', 'backup'].includes(b.id));
    const extra = list.filter((b) => ['quiz', 'arena', 'backup'].includes(b.id)); // dernière ligne
    let y = r.height - (tall ? 22 : 14) - small - gap - big - (extra.length ? small + gap - 4 : 0);
    this.hits = [];
    const place = (b, box) => {
      const index = list.indexOf(b);
      this.hits.push({ index, ...box });
      return index === this.index;
    };
    const font = s.titleFont ?? s.font;
    let box = { x, y, w, h: big };
    drawButton(r, box, 'Jouer', { kind: 'go', size: tall ? 20 : 16, font, focus: place(list[0], box) });
    y += big + gap;
    const bw = (w - gap * (row.length - 1)) / row.length;
    row.forEach((b, k) => {
      box = { x: x + k * (bw + gap), y, w: bw, h: small };
      const pic = b.icon ? small - 4 : 0;
      drawButton(r, box, '', { kind: 'plain', focus: place(b, box) });
      if (pic) this._icon(r, b, box, pic);
      const room = bw - pic - 10;
      r.fitText(b.label, box.x + (pic ? pic + 5 : 4) + (pic ? room : bw - 8) / 2, y + (small - 2) / 2 + 0.5, pic ? room : bw - 8, { color: '#35206b', size: tall ? 9.5 : 8.5, font: s.font, bold: true, align: 'center', baseline: 'middle' });
    });
    y += small + gap;
    const ew = (w - gap * (extra.length - 1)) / extra.length;
    extra.forEach((b, k) => {
      box = { x: x + k * (ew + gap), y, w: ew, h: small - 4 };
      drawButton(r, box, b.label, { kind: b.id === 'backup' ? 'gold' : 'main', size: tall ? 9.5 : 8.5, font: s.font, focus: place(b, box) });
      if (b.icon) this._icon(r, b, box, small - 7);
    });
    r.text(versionText(), r.width - 4, r.height - 9, { color: 'rgba(255,255,255,.95)', size: 5.5, font: s.font, align: 'right' });
  }

  /** Visage du joueur (l'image du personnage est cadrée sur la tête), ou icône. */
  _icon(r, b, box, size) {
    const img = this.game.pictures.get(b.icon);
    if (!img) return;
    if (!b.icon.startsWith('heros/')) return drawPic(r, img, box.x + 4, box.y + 1, size);
    const c = r.ctx;
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    const q = img.width;
    c.drawImage(img, q * 0.24, q * 0.03, q * 0.52, q * 0.52, box.x + 4, box.y + 1, size, size);
    c.restore();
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

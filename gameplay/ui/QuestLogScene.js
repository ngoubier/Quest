import { Scene, wrapText, roundRect, isTall } from '../../engine/index.js';
import { drawPanel } from '../../engine/index.js';

// Liste des quêtes : celles à faire d'abord (principale ★ en tête), avec leur DIFFICULTÉ,
// l'objectif en cours et les indices déjà révélés ; puis les quêtes terminées.
// Deux onglets dès qu'une quête se joue ailleurs : le monde où l'on est (choisi à l'ouverture), ou tous les mondes.
// Haut/Bas : faire défiler · Gauche/Droite : changer d'onglet · Action / B : fermer.

export const DIFFICULTY = {
  1: { label: 'Facile', color: '#1c8a43' },
  2: { label: 'Moyenne', color: '#b36a00' },
  3: { label: 'Difficile', color: '#c92a47' },
};

export class QuestLogScene extends Scene {
  constructor(adv) {
    super();
    this.closable = true;
    this.transparent = true;
    this.adv = adv;
    this.scroll = 0;
    this.contentH = 0;
    this.viewH = 0;
    this.all = false; // false : seulement les quêtes de ce monde
    this.tabs = []; // zones des onglets, mises à jour par draw
  }

  /** Y a-t-il des quêtes (commencées ou finies) dans un autre monde ? Sinon, pas d'onglets. */
  get split() {
    return this.adv.quests.journal().some((q) => !this.adv.questHere(q.id));
  }

  /** Montre les quêtes de ce monde, ou de tous. */
  show(all) {
    if (!this.split || all === this.all) return;
    this.all = all;
    this.scroll = 0;
    this.game.audio.play('menu_move');
  }

  update() {
    const i = this.input;
    const { viewH } = this;
    const max = Math.max(0, this.contentH - viewH);
    if (i.down('down')) this.scroll = Math.min(max, this.scroll + 2);
    if (i.down('up')) this.scroll = Math.max(0, this.scroll - 2);
    if (i.pressed('left')) this.show(false);
    if (i.pressed('right')) this.show(true);
    const tab = this.tabs.find((b) => i.tappedIn(b));
    if (tab) {
      i.consumeTaps();
      return this.show(tab.all);
    }
    // Toucher l'écran : la suite de la liste, puis fermer.
    if (i.takeTap()) {
      if (this.scroll >= max) return this.close();
      this.scroll = Math.min(max, this.scroll + viewH - 20);
    }
    if (i.pressed('action') || i.pressed('secondary') || i.pressed('start') || i.pressed('quests')) {
      i.consume('action');
      i.consume('start');
      this.close();
    }
  }

  draw(r) {
    const s = this.game.style;
    const adv = this.adv;
    r.withAlpha(0.55, () => r.rect(0, 0, r.width, r.height, '#000'));
    const x = 6;
    const y = 6;
    const w = r.width - 12;
    // la fenêtre s'arrête où la liste s'arrête
    const h = Math.min(r.height - 12, Math.max(110, this.contentH + (this.split ? 46 : 40)));
    drawPanel(r, x, y, w, h, s);
    const { split } = this;
    const here = adv.questsHere;
    const list = adv.quests.journal();
    const away = list.filter((q) => q.status === 'active' && !adv.questHere(q.id));
    const all = this.all && split;
    // tous les mondes : celui où l'on est d'abord, puis dans l'ordre de l'aventure
    const regions = [...new Set([...adv.quests.defs.values()].map((d) => d.region))];
    const regionOf = (q) => adv.quests.def(q.id).region;
    const active = all ? [...here, ...regions.flatMap((g) => away.filter((q) => regionOf(q) === g))] : here;
    const done = list.filter((q) => q.status === 'done' && (all || adv.questHere(q.id)));
    this.tabs = [];
    if (split) this._drawTabs(r, x + 7, y + 6, w - 26, here.length, here.length + away.length);
    else {
      r.text(`QUÊTES À FAIRE (${active.length})`, r.width / 2, y + 7, { color: s.accent, size: 9, font: s.font, bold: true, align: 'center' });
      r.rect(x + 6, y + 21, w - 12, 1, s.border);
    }

    // Zone qui défile
    const top = y + (split ? 32 : 26);
    const viewH = (this.viewH = h - (top - y) - 8);
    const c = r.ctx;
    c.save();
    c.beginPath();
    c.rect(x + 3, top, w - 6, viewH);
    c.clip();
    let ty = top + 2 - this.scroll;
    const tx = x + 10;
    const wrapW = w - 26;
    const lines = (text, size) => wrapText(text, wrapW, (t) => r.measure(t, size, s.font));

    // Aucune quête principale : quel monde découvrir ensuite.
    const inside = adv.mapDef?.region;
    const advice = here.length ? null : adv.hereAdvice;
    const next = all || !here.length ? adv.nextPlace : null;
    if (next && next.id !== inside) {
      for (const l of lines(`★ Prochaine aventure : ${next.name ?? next.label}`, 8)) (r.text(l, tx, ty, { color: s.accent, size: 8, font: s.font, bold: true }), (ty += 11));
      for (const l of lines('→ Prends la route à la sortie, puis choisis ce lieu sur la carte.', 7)) (r.text(l, tx + 4, ty, { color: s.text, size: 7, font: s.font }), (ty += 9));
      ty += 7;
    }
    if (!active.length && (!next || next.id === inside)) {
      const others = away.length > 1 ? `${away.length} quêtes t’attendent dans d’autres mondes.` : 'Une quête t’attend dans un autre monde.';
      for (const t of [advice ?? 'Aucune quête en cours. Parle aux habitants pour en trouver !', ...(away.length ? [others] : [])]) {
        for (const l of lines(t, 8)) (r.text(l, tx, ty, { color: s.text, size: 8, font: s.font }), (ty += 11));
        ty += 4;
      }
      ty += 4;
    }
    let world = null;
    for (const q of active) {
      // Tous les mondes : le nom du monde au-dessus de ses quêtes
      if (all && regionOf(q) !== world) {
        world = regionOf(q);
        const mine = adv.questHere(q.id);
        roundRect(r, tx - 3, ty - 1, wrapW + 6, 13, 5, mine ? s.accent : (s.row ?? 'rgba(128,128,128,.14)'));
        r.fitText(`${adv.worldName(world) ?? ''}${mine ? ' (tu y es)' : ''}`, tx + 3, ty + 1.5, wrapW - 6, { color: mine ? s.box : s.text, size: 8, font: s.font, bold: true });
        ty += 16;
      }
      const def = adv.quests.def(q.id);
      const d = DIFFICULTY[def.difficulty ?? 1];
      const level = def.difficulty ?? 1;
      // Titre
      r.text(`${q.kind === 'main' ? '★ ' : ''}${adv.format(q.title)}`, tx, ty, { color: q.kind === 'main' ? s.accent : s.text, size: 8, font: s.font, bold: true });
      ty += 11;
      // Difficulté : ●●○ Moyenne
      for (let k = 0; k < 3; k++) r.rect(tx + 4 + k * 7, ty + 1, 5, 5, k < level ? d.color : s.dim);
      r.text(d.label, tx + 28, ty, { color: d.color, size: 7, font: s.font, bold: true });
      if (q.kind === 'main') r.text('principale', tx + w - 26, ty, { color: s.dim, size: 6, font: s.font, align: 'right' });
      ty += 10;
      // Lieu
      const place = adv.questPlace(q.id);
      if (place && (place.on || !split)) { // avec des onglets, le monde est déjà écrit
        const name = split && place.on ? place.name.replace(` (${place.on})`, '') : place.name;
        r.fitText(`📍 ${name}${place.here ? ' (tu y es)' : ''}`, tx + 4, ty, wrapW - 4, { color: place.here ? s.good : s.text, size: 7, font: s.font, bold: true });
        ty += 10;
      }
      // Objectif
      if (q.goal) {
        for (const l of lines(`→ ${adv.format(q.goal)}`, 7)) {
          r.text(l, tx + 4, ty, { color: s.text, size: 7, font: s.font });
          ty += 9;
        }
      }
      for (const hnt of q.hints ?? []) {
        for (const l of lines(`💡 ${adv.format(hnt)}`, 6)) {
          r.text(l, tx + 8, ty, { color: s.accent, size: 6, font: s.font });
          ty += 8;
        }
      }
      ty += 5;
      r.rect(tx, ty - 3, wrapW, 1, s.dim);
      ty += 2;
    }
    if (done.length) {
      r.text(`Terminées (${done.length})`, tx, ty, { color: s.dim, size: 7, font: s.font, bold: true });
      ty += 10;
      for (const q of done) {
        r.text(`✓ ${adv.format(q.title)}`, tx + 4, ty, { color: s.dim, size: 7, font: s.font });
        ty += 9;
      }
    }
    this.contentH = ty + this.scroll - top;
    c.restore();

    // Indication de défilement
    if (this.contentH > viewH) {
      const k = viewH / this.contentH;
      const bar = Math.max(10, Math.round(viewH * k));
      const pos = Math.round((this.scroll / (this.contentH - viewH)) * (viewH - bar));
      r.rect(x + w - 5, top + pos, 2, bar, s.border);
    }
  }

  /** Deux onglets : « Mont Givré (2) » et « Tous les mondes (5) ». Celui qu'on lit est plein. */
  _drawTabs(r, x, y, w, here, total) {
    const s = this.game.style;
    const bw = (w - 4) / 2;
    const h = 19;
    const name = this.adv.worldName(this.adv.mapDef?.region) ?? 'Ce monde';
    [[name, here, false], [isTall(r) ? 'Tous' : 'Tous les mondes', total, true]].forEach(([label, n, all], k) => {
      const b = { x: x + k * (bw + 4), y, w: bw, h, all };
      const on = all === this.all;
      roundRect(r, b.x, b.y, bw, h, 6, on ? s.accent : (s.row ?? 'rgba(128,128,128,.14)'));
      r.fitText(`${label} (${n})`, b.x + bw / 2, b.y + h / 2 + 0.5, bw - 8, { color: on ? s.box : s.text, size: 8, font: s.font, bold: true, align: 'center', baseline: 'middle' });
      this.tabs.push({ ...b, y: y - 4, h: h + 6 });
    });
  }
}

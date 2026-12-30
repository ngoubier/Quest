import { MenuScene, isTall, roundRect, drawButton, drawNight, drawPic } from '../../engine/index.js';

// MENU PAUSE — un grand bouton « Reprendre », puis des cases illustrées. Les réglages sont dans leur propre page.
// adv.pauseItems(leave) : autres cases (l'Arène) ; la première et la dernière sont larges (`wide`).
// Croix : passer d'une case à l'autre · Action : ouvrir · Annuler : reprendre. Au doigt : toucher la case.

export class PauseScene extends MenuScene {
  constructor(adv) {
    const leave = (fn) => (m) => (m.close(), fn());
    const cards = adv.state.album.length;
    super({
      title: 'Pause',
      items: adv.pauseItems?.(leave) ?? [
        { label: 'Reprendre', wide: 'go', onSelect: (m) => m.close() },
        { label: 'Quêtes', icon: 'scroll', onSelect: leave(() => adv.openQuests()) },
        { label: 'Sac', icon: 'bag', note: `${adv.bagItems().length} sur ${adv.bagCapacity()}`, onSelect: leave(() => adv.openBag()) },
        ...(adv.outsideMap ? [{ label: 'Plan', icon: 'map', onSelect: leave(() => adv.openPlan()) }] : []),
        ...(adv.hasWorldMap ? [{ label: adv.worldMap?.region ? adv.worldMap.title : 'Royaume', icon: 'castle', onSelect: leave(() => adv.openWorldMap()) }] : []),
        ...(adv.cfg.daily ? [{ label: 'Défi du jour', icon: 'star', note: adv.dailyDone ? 'fait' : 'à faire', onSelect: leave(() => adv.openDaily()) }] : []),
        ...(adv.cfg.questionBank ? [{ label: 'Album', icon: 'album', note: `${cards} fiche${cards > 1 ? 's' : ''}`, onSelect: leave(() => adv.openAlbum()) }] : []),
        ...(adv.cfg.hidden ? [{ label: 'Trésors', icon: 'chest', note: `${adv.cfg.hidden.list.filter((t) => adv.state.count(t.item)).length} sur ${adv.cfg.hidden.list.length}`, onSelect: leave(() => adv.openTreasures()) }] : []),
        { label: 'Indice', icon: 'bulb', note: `il t’en reste ${adv.state.count('hint')}`, onSelect: leave(() => adv.openHints()) },
        { label: 'Réglages', icon: 'gear', onSelect: leave(() => adv.openSettings()) },
        { label: 'Espace parents', wide: 'plain', icon: 'parents', onSelect: leave(() => adv.openParentSpace()) },
      ],
    });
    this.transparent = false;
    this.adv = adv;
    this.cols = 2;
  }

  /** Flèches : on se déplace dans la grille ; les boutons larges occupent toute leur ligne. */
  update(dt = 0) {
    const i = this.input;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const [key, [dx, dy]] of Object.entries(d)) {
      if (!i.pressed(key)) continue;
      i.consume(key);
      this._go(dx, dy);
    }
    super.update(dt);
  }

  _go(dx, dy) {
    const from = this.hits.find((b) => b.index === this.index);
    if (!from) return;
    const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];
    const [fx, fy] = mid(from);
    const next = this.hits
      .filter((b) => b !== from)
      .map((b) => [b, (mid(b)[0] - fx) * dx + (mid(b)[1] - fy) * dy, Math.abs((mid(b)[0] - fx) * dy) + Math.abs((mid(b)[1] - fy) * dx)])
      .filter(([b, along, side]) => along > 4 && (dy || side < 6))
      .sort((a, b) => a[1] - b[1] || a[2] - b[2]);
    if (!next.length) return;
    const row = next.filter((n) => Math.abs(n[1] - next[0][1]) < 6).sort((a, b) => a[2] - b[2]);
    this.index = row[0][0].index;
    this.game.audio.play('menu_move');
  }

  draw(r) {
    const s = this.game.style;
    const pics = this.game.pictures;
    const tall = isTall(r);
    drawNight(r);
    const w = Math.min(r.width - 12, tall ? 184 : 250);
    const x = (r.width - w) / 2;
    const tiles = this.items.filter((it) => !it.wide);
    this.cols = tall ? 2 : 4;
    const rows = Math.ceil(tiles.length / this.cols);
    const gap = 4;
    const top = tall ? 30 : 22;
    const big = tall ? 24 : 18;
    const small = tall ? 22 : 18;
    // les cases se partagent la hauteur
    const th = Math.min(tall ? 56 : 48, (r.height - top - big - small - gap * (rows + 2) - 6) / rows);
    const h = top + big + gap + rows * (th + gap) + small;
    let y = Math.max(2, (r.height - h) / 2);
    r.text(this.title, r.width / 2, y + (tall ? 5 : 3), { color: '#ffffff', size: tall ? 17 : 13, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    y += top;
    this.hits = [];
    const place = (it, b) => {
      const index = this.items.indexOf(it);
      this.hits.push({ index, ...b });
      return index === this.index;
    };
    const [resume, parents] = this.items.filter((it) => it.wide);
    let b = { x, y, w, h: big };
    drawButton(r, b, resume.label, { kind: resume.wide, size: tall ? 12 : 10, font: s.titleFont ?? s.font, focus: place(resume, b) });
    y += big + gap;
    const tw = (w - gap * (this.cols - 1)) / this.cols;
    tiles.forEach((it, k) => {
      const c = { x: x + (k % this.cols) * (tw + gap), y: y + Math.floor(k / this.cols) * (th + gap), w: tw, h: th };
      if (k === tiles.length - 1) c.w = x + w - c.x; // la dernière prend la place qui reste
      const on = place(it, c);
      if (on) roundRect(r, c.x - 1.5, c.y - 1.5, c.w + 3, c.h + 3, 9, '#ffc53a');
      roundRect(r, c.x, c.y, c.w, c.h, 8, '#d9b777');
      roundRect(r, c.x, c.y, c.w, c.h - 2, 8, '#fff7e4');
      const note = it.note && th > 34;
      const is = Math.min(tw - 16, th - (note ? 23 : 15));
      drawPic(r, pics?.get(`icons/${it.icon}`), c.x + (c.w - is) / 2, c.y + 2, is);
      const ty = c.y + 2 + is;
      r.fitText(it.label, c.x + c.w / 2, ty, tw - 6, { color: '#35206b', size: 9, font: s.font, bold: true, align: 'center' });
      if (note) r.fitText(it.note, c.x + c.w / 2, ty + 10.5, tw - 6, { color: '#76658f', size: 6, font: s.font, align: 'center' });
    });
    y += rows * (th + gap);
    b = { x, y, w, h: small };
    drawButton(r, b, parents.label, { kind: 'plain', size: 8.5, font: s.font, focus: place(parents, b) });
    drawPic(r, pics?.get(`icons/${parents.icon}`), x + 6, y + 1, small - 4);
  }
}

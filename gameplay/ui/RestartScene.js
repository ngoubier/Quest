import { MenuScene, isTall, drawButton, drawPanel, drawPic, roundRect, wrapText } from '../../engine/index.js';

// RECOMMENCER UN MONDE — avant de tout remettre à neuf, on montre ce qui revient et ce que le joueur garde.
//   new RestartScene({ name, back: [{ icon, text }], keep: [{ icon, text }], note, onAll, onMonsters })
// onMonsters : facultatif, faire seulement revenir les monstres. Le bouton choisi à l'ouverture est « Non ».

export class RestartScene extends MenuScene {
  constructor({ name, back, keep, note = null, onAll, onMonsters = null }) {
    const go = (fn) => (m) => (m.close(), fn());
    super({
      title: 'Recommencer ce monde ?',
      items: [
        { label: 'Oui, tout recommencer', short: 'Tout recommencer', kind: 'stop', onSelect: go(onAll) },
        ...(onMonsters ? [{ label: 'Seulement les monstres', short: 'Les monstres', kind: 'main', onSelect: go(onMonsters) }] : []),
        { label: 'Non, je ne change rien', short: 'Annuler', kind: 'plain', onSelect: (m) => m.close() },
      ],
    });
    Object.assign(this, { name, lists: [{ title: 'Ce qui revient', rows: back, tint: '#ffe3c2' }, { title: 'Ce que tu gardes', rows: keep, tint: '#dfe6fb' }], note });
    this.index = this.items.length - 1;
    this.closable = true;
  }

  draw(r) {
    const s = this.game.style;
    const tall = isTall(r);
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#1a0b3c'));
    const w = Math.min(r.width - 8, tall ? 190 : 300);
    const pad = 8;
    const gap = 5;
    const size = tall ? 8 : 7;
    const line = size + 2;
    const cw = tall ? w - pad * 2 : (w - pad * 2 - gap) / 2;
    const fit = (t) => r.measure(t, size, s.font, true);
    const lists = this.lists.map((l) => {
      const rows = l.rows.map((row) => ({ ...row, lines: wrapText(row.text, cw - 29, fit) }));
      const hs = rows.map((row) => Math.max(tall ? 17 : 14, row.lines.length * line + 3));
      return { ...l, rows, hs, h: 14 + hs.reduce((a, b) => a + b, 0) + 3 };
    });
    const note = this.note ? wrapText(this.note, w - pad * 2 - 4, fit) : [];
    const bh = tall ? 24 : 18;
    const n = this.items.length;
    const top = tall ? 34 : 27;
    const body = tall ? lists[0].h + gap + lists[1].h : Math.max(lists[0].h, lists[1].h);
    const h = top + body + (note.length ? note.length * line + 5 : 0) + gap + (tall ? n * (bh + 3) : bh) + pad - 1;
    const x = (r.width - w) / 2;
    let y = Math.max(2, (r.height - h) / 2);
    drawPanel(r, x, y, w, h, s);
    r.biggest = { x, y, w, h };
    r.fitText(this.title, r.width / 2, y + 6, w - 34, { color: s.accent, size: tall ? 12 : 11, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    r.fitText(this.name, r.width / 2, y + (tall ? 21 : 17), w - 20, { color: s.dim, size: 8, font: s.font, bold: true, align: 'center' });
    y += top;
    lists.forEach((l, k) => {
      const bx = x + pad + (tall ? 0 : k * (cw + gap));
      const by = y + (tall && k ? lists[0].h + gap : 0);
      roundRect(r, bx, by, cw, tall ? l.h : body, 7, l.tint);
      r.text(l.title, bx + 7, by + 3.5, { color: s.accent, size: size + 0.5, font: s.font, bold: true });
      let ry = by + 14;
      l.rows.forEach((row, i) => {
        const is = tall ? 14 : 12;
        drawPic(r, this.game.pictures?.get(`icons/${row.icon}`), bx + 6, ry + (l.hs[i] - is) / 2, is);
        const ty = ry + (l.hs[i] - row.lines.length * line) / 2 + 1;
        row.lines.forEach((t, j) => r.text(t, bx + 24, ty + j * line, { color: s.text, size, font: s.font, bold: true }));
        ry += l.hs[i];
      });
    });
    y += body;
    note.forEach((t, j) => r.text(t, r.width / 2, y + 4 + j * line, { color: s.text, size, font: s.font, bold: true, align: 'center' }));
    if (note.length) y += note.length * line + 5;
    y += gap;
    this.hits = [];
    const bw = tall ? w - pad * 2 : (w - pad * 2 - gap * (n - 1)) / n;
    this.items.forEach((it, index) => {
      const b = tall ? { x: x + pad, y: y + index * (bh + 3), w: bw, h: bh } : { x: x + pad + index * (bw + gap), y, w: bw, h: bh };
      drawButton(r, b, bw < 80 ? it.short : it.label, { kind: it.kind, size: tall ? 9.5 : 8, font: s.font, focus: index === this.index });
      this.hits.push({ index, ...b });
    });
  }
}

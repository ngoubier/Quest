import { Scene, wrapText, drawPanel, drawButton, drawPic } from '../../engine/index.js';

// « LA DERNIÈRE FOIS… » — quand on revient après plusieurs heures : ce qu'on a réussi, quoi faire, où aller.
// Une seule page, un seul bouton. Le contenu est préparé par AdventureScene.recap().

const ICON = 24;
const BTN = 22;

export class RecapScene extends Scene {
  /** @param {{ title: string, text: string, icon: string, item?: string|null }[]} lines  item : objet du jeu à montrer au lieu de l'icône */
  constructor(lines) {
    super();
    this.transparent = true;
    this.lines = lines;
    this.button = { x: 0, y: 0, w: 0, h: 0 };
  }

  update() {
    const i = this.input;
    const hit = i.tappedIn(this.button);
    i.consumeTaps();
    if (!hit && !i.validated() && !i.cancelled()) return;
    i.consume('action');
    i.consume('start');
    this.game.audio.play('menu_ok');
    this.close();
  }

  draw(r) {
    const s = this.game.style;
    r.withAlpha(0.45, () => r.rect(0, 0, r.width, r.height, '#000'));
    const w = Math.min(r.width - 16, 230);
    const x = Math.round((r.width - w) / 2);
    const tx = x + 14 + ICON;
    const rows = this.lines.map((l) => {
      const text = wrapText(l.text, x + w - 10 - tx, (t) => r.measure(t, 8, s.font));
      return { ...l, text, h: Math.max(ICON, 9 + text.length * 10) };
    });
    const gap = 7;
    const h = 28 + rows.reduce((n, l) => n + l.h + gap, 0) + BTN + 10;
    let y = Math.max(2, Math.round((r.height - h) / 2));
    drawPanel(r, x, y, w, h, s);
    r.text('La dernière fois…', r.width / 2, y + 8, { color: s.accent, size: 12, font: s.titleFont ?? s.font, bold: true, align: 'center' });
    y += 28;
    for (const l of rows) {
      if (l.item) this.game.themes.current.sprites.objects.draw(r, l.item, x + 8, y, { scale: ICON / 16 });
      else drawPic(r, this.game.pictures?.get(`icons/${l.icon}`), x + 8, y, ICON);
      r.text(l.title, tx, y, { color: s.dim, size: 6.5, font: s.font, bold: true });
      l.text.forEach((t, k) => r.text(t, tx, y + 9 + k * 10, { color: s.text, size: 8, font: s.font }));
      y += l.h + gap;
    }
    this.button = { x: x + 10, y, w: w - 20, h: BTN };
    drawButton(r, this.button, 'C’est parti !', { kind: 'go', size: 10, font: s.font });
  }
}

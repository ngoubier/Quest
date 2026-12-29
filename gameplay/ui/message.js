import { Scene, wrapText, drawPanel } from '../../engine/index.js';

/** Petit message qui se ferme sur n'importe quel bouton. */
export class MessageScene extends Scene {
  constructor(text) {
    super();
    this.transparent = true;
    this.text = text;
  }

  update() {
    const i = this.input;
    if (i.takeTap() || i.pressed('action') || i.pressed('secondary') || i.pressed('start')) {
      i.consume('action');
      i.consume('start');
      this.close();
    }
  }

  draw(r) {
    const s = this.game.style;
    const lines = wrapText(this.text, r.width - 80, (t) => r.measure(t, 8, s.font));
    const h = lines.length * 12 + 20;
    const y = (r.height - h) / 2;
    drawPanel(r, 30, y, r.width - 60, h, s);
    lines.forEach((l, i) => r.text(l, r.width / 2, y + 10 + i * 12, { color: s.text, size: 8, font: s.font, align: 'center' }));
  }
}

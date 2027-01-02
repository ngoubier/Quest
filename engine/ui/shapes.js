// Formes simples de l'interface : rectangles arrondis, boutons, pastilles, croix de fermeture.
// Tout est en pixels logiques, dessiné par le canvas (net à toutes les tailles d'écran).

/** Trace un rectangle arrondi (sans le remplir). */
export function roundPath(c, x, y, w, h, rad) {
  const q = Math.max(0, Math.min(rad, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}

/** Rectangle arrondi plein. `color` : couleur ou dégradé. */
export function roundRect(r, x, y, w, h, rad, color) {
  if (w <= 0 || h <= 0) return;
  roundPath(r.ctx, x, y, w, h, rad);
  r.ctx.fillStyle = color;
  r.ctx.fill();
}

/** Contour arrondi, à l'intérieur du rectangle. */
export function roundStroke(r, x, y, w, h, rad, color, t = 1) {
  roundPath(r.ctx, x + t / 2, y + t / 2, w - t, h - t, rad);
  r.ctx.strokeStyle = color;
  r.ctx.lineWidth = t;
  r.ctx.stroke();
}

/** Couleurs des boutons : [dessus, tranche du bas, texte]. */
export const BUTTONS = {
  go: ['#36b35a', '#1f8541', '#ffffff'],
  main: ['#7c5ae0', '#4c2fa6', '#ffffff'],
  blue: ['#3a74d4', '#1b4a96', '#ffffff'],
  plain: ['#ffffff', '#d9c9a6', '#35206b'],
  gold: ['#ffc53a', '#cf8f12', '#4a2a00'],
  stop: ['#ef3f5b', '#b3223c', '#ffffff'],
  off: ['#e9dfca', '#cfc2a6', '#8d8098'],
};

/**
 * Bouton en relief, son texte au milieu.
 * @param {{x:number,y:number,w:number,h:number}} b
 * @param {{kind?:keyof BUTTONS, size?:number, font?:string, focus?:boolean, align?:'center'|'left'}} [o]  focus : choisi au clavier
 */
export function drawButton(r, b, label, { kind = 'plain', size = 8, font, focus = false, align = 'center', pad = 4 } = {}) {
  const [face, edge, ink] = BUTTONS[kind];
  const rad = Math.min(7, b.h * 0.36);
  if (focus) roundRect(r, b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, rad + 1.5, '#ffc53a');
  roundRect(r, b.x, b.y, b.w, b.h, rad, edge);
  roundRect(r, b.x, b.y, b.w, b.h - 2, rad, face);
  const x = align === 'center' ? b.x + b.w / 2 : b.x + pad;
  r.fitText(label, x, b.y + (b.h - 2) / 2 + 0.5, b.w - pad * 2, { color: ink, size, font, bold: true, align, baseline: 'middle' });
}

/** Croix de fermeture ronde, centrée en (x, y). */
export function drawClose(r, x, y, rad = 9) {
  const c = r.ctx;
  const disc = (dy, q, col) => (c.beginPath(), c.arc(x, y + dy, q, 0, Math.PI * 2), (c.fillStyle = col), c.fill());
  disc(1.2, rad, '#8a1b30');
  disc(0, rad, '#ffffff');
  disc(0, rad - 1.4, '#ef3f5b');
  const k = rad * 0.32;
  c.beginPath();
  c.moveTo(x - k, y - k);
  c.lineTo(x + k, y + k);
  c.moveTo(x + k, y - k);
  c.lineTo(x - k, y + k);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.stroke();
}

/** La flèche « retour » des modes Apprendre et Quiz : un bouton clair, comme dans leurs pages. */
export function drawBack(r, x, y, rad = 10) {
  const c = r.ctx;
  roundRect(r, x - rad, y - rad + 1.8, rad * 2, rad * 2, 6, '#dcd0b4');
  roundRect(r, x - rad, y - rad, rad * 2, rad * 2, 6, '#fffdf6');
  c.beginPath();
  c.moveTo(x + 1.8, y - 3.8);
  c.lineTo(x - 2, y);
  c.lineTo(x + 1.8, y + 3.8);
  c.strokeStyle = '#22304f';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

/** Cœur de `size` pixels de large ; `fill` : 1 plein, 0.5 à moitié, 0 vide. */
export function drawHeart(r, x, y, size, fill = 1) {
  const c = r.ctx;
  const path = () => {
    const k = size / 10;
    c.beginPath();
    c.moveTo(x + 5 * k, y + 9.4 * k);
    c.bezierCurveTo(x - 2.4 * k, y + 4.4 * k, x + 0.4 * k, y - 1.6 * k, x + 5 * k, y + 2.2 * k);
    c.bezierCurveTo(x + 9.6 * k, y - 1.6 * k, x + 12.4 * k, y + 4.4 * k, x + 5 * k, y + 9.4 * k);
    c.closePath();
  };
  path();
  c.fillStyle = fill >= 1 ? '#ff4564' : 'rgba(255,255,255,.28)';
  c.fill();
  if (fill > 0 && fill < 1) {
    c.save();
    c.beginPath();
    c.rect(x - 1, y - 1, size / 2 + 1, size + 2);
    c.clip();
    path();
    c.fillStyle = '#ff4564';
    c.fill();
    c.restore();
  }
  if (fill > 0) {
    c.beginPath();
    c.arc(x + size * 0.28, y + size * 0.32, size * 0.1, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.fill();
  }
}

/** Étoile à 5 branches, centrée. */
export function drawStar(r, x, y, rad, color, edge = null) {
  const c = r.ctx;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? rad * 0.48 : rad;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.lineJoin = 'round';
  if (edge) ((c.strokeStyle = edge), (c.lineWidth = 1.6), c.stroke());
  c.fillStyle = color;
  c.fill();
}

/** Fond violet des grands écrans (menu). `colors` : haut et bas. */
export function drawNight(r, alpha = 1, colors = ['#7c5ae0', '#3f2794']) {
  const g = r.ctx.createLinearGradient(0, 0, 0, r.height);
  g?.addColorStop?.(0, colors[0]);
  g?.addColorStop?.(1, colors[1]);
  r.withAlpha(alpha, () => r.rect(0, 0, r.width, r.height, g ?? colors[1]));
}

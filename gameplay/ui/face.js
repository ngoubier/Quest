/** Visage d'un joueur dans un rond : l'image du héros, cadrée sur la tête. */
export function drawFace(r, pictures, profile, cx, cy, rad) {
  const c = r.ctx;
  const disc = () => (c.beginPath(), c.arc(cx, cy, rad, 0, Math.PI * 2));
  disc();
  c.fillStyle = '#bfe6c4';
  c.fill();
  const img = pictures?.get(`heros/${profile.sex === 'f' ? 'f' : 'g'}0`);
  if (!img) return;
  const n = img.width;
  c.save();
  disc();
  c.clip();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, n * 0.24, n * 0.03, n * 0.52, n * 0.52, cx - rad, cy - rad, rad * 2, rad * 2);
  c.restore();
}

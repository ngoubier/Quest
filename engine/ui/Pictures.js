// Images de l'interface (icônes, portraits), chargées seulement quand on en a besoin.
//   game.pictures = new Pictures('./img/', { icons: ['bag', ...], portraits: [...] })
//   game.pictures.get('icons/bag')   → l'image, ou null (pas encore chargée, inconnue, illisible)

export class Pictures {
  constructor(base, sets, ext = 'webp') {
    this.base = base;
    this.ext = ext;
    this.known = new Set(Object.entries(sets).flatMap(([dir, names]) => names.map((n) => `${dir}/${n}`)));
    this.images = new Map();
  }

  has(name) {
    return this.known.has(name);
  }

  url(name) {
    return `${this.base}${name}.${this.ext}`;
  }

  get(name) {
    if (!this.known.has(name) || typeof Image === 'undefined') return null;
    let e = this.images.get(name);
    if (!e) {
      const img = new Image();
      e = { img, ready: false };
      img.onload = () => (e.ready = true);
      img.src = this.url(name);
      this.images.set(name, e);
    }
    return e.ready ? e.img : null;
  }

  /** Charge tout d'avance. */
  preload(prefix = '') {
    for (const n of this.known) if (n.startsWith(prefix)) this.get(n);
  }
}

/** Pose une image (en l'adoucissant) dans la case donnée. Renvoie false si elle manque. */
export function drawPic(r, img, x, y, w, h = w) {
  if (!img) return false;
  const c = r.ctx;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, x, y, w, h);
  c.restore();
  return true;
}

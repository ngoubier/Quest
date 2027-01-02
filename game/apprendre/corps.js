// Le corps : une image par couche, et une carte des régions de la même forme pour savoir ce qu'on touche.
// Images calculées à partir de BodyParts3D (sources : en bas de l'écran « Découvrir »).
import { MUSCLES, ORGANES, PEAU, SQUELETTE } from '../../content/apprendre/decouvrir.js';

const IMC = new URL('../img/apprendre/decouvrir/corps/', import.meta.url).href, images = {};
const image = (src) => images[src] ??= new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete images[src]; ko(new Error(src)); }; i.src = IMC + src; });
const pixels = {};
const regions = (nom) => pixels[nom] ??= image(nom + '_id.png').catch((e) => { delete pixels[nom]; throw e; }).then((i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, r = new Uint8Array(c.width * c.height); for (let k = 0; k < r.length; k++) r[k] = Math.round(d[k * 4] / 12); return { w: c.width, h: c.height, r }; });
export const COUCHES = { peau: ['Peau', PEAU], mus: ['Muscles', MUSCLES], org: ['Organes', ORGANES], os: ['Squelette', SQUELETTE] };
/** Le mannequin dans une scène. Renvoie de quoi le commander. */
export function mannequin(scene, touche, absent = () => {}) {
  const cv = document.createElement('canvas'); scene.prepend(cv); const x = cv.getContext('2d');
  let w = 1, h = 1, dpr = 1, couche = 'peau', dos = 0, v = { s: .2, x: 0, y: 0 }, but = null, choix = null, teinte = '#ffc53d', ote = new Set(), I = {}, R = null, avant = null, wipe = 1, surim = {}, mie = null, mort = false, aide = null, calque = null;
  const W = 878, H = 2100;
  const cadre = (x0, y0, x1, y1) => { const s = Math.min(w / (x1 - x0), h / (y1 - y0)); return { s, x: w / 2 - (x0 + x1) / 2 * s, y: h / 2 - (y0 + y1) / 2 * s }; };
  const entier = () => calque ? cadre(...calque.boite) : couche === 'org' ? cadre(190, 0, 690, 1075) : cadre(20, -10, 858, 2090);
  const borne = (q) => { const m = entier().s; q.s = Math.max(m, Math.min(q.s, m * 9)); q.x = Math.min(w * .5 - 60 * q.s, Math.max(w * .5 - (W - 60) * q.s, q.x)); q.y = Math.min(h * .5 - 20 * q.s, Math.max(h * .5 - (H - 20) * q.s, q.y)); return q; };
  const nomR = (px, py, val) => couche === 'peau' && val === 2 ? (!dos && px > 417 && px < 462 && py > 158 && py < 206 ? 20 : py > 985 && py < 1230 && (px < 205 || px > 672) ? 21 : 2) : couche === 'os' && val === 16 ? 2 : val;
  // la région choisie est peinte en jaune par-dessus
  const peint = (n, co) => { const cle = couche + dos + n + co; return surim[cle] ??= (() => { const c = document.createElement('canvas'); c.width = R.w; c.height = R.h; const k = c.getContext('2d'), d = k.createImageData(R.w, R.h), [a, b, e] = [1, 3, 5].map((i) => parseInt(co.slice(i, i + 2), 16)); for (let i = 0; i < R.r.length; i++) if (R.r[i] && nomR(i % R.w * 2, (i / R.w | 0) * 2, R.r[i]) === n) { d.data[i * 4] = a; d.data[i * 4 + 1] = b; d.data[i * 4 + 2] = e; d.data[i * 4 + 3] = co === '#ffc53d' ? 165 : 215; } k.putImageData(d, 0, 0); return c; })(); };
  const ordre = Object.keys(ORGANES);
  function corps(c) {
    if (c === 'org') {
      if (!I.peau0 || !I.os0) return; x.globalAlpha = .2; x.drawImage(I.peau0, 0, 0); x.globalAlpha = .16; x.drawImage(I.os0, 0, 0); x.globalAlpha = 1;
      if (calque) { if (I.o_cerveau) calque.dessine(x, performance.now(), I, 1 / v.s); return; }
      for (const k of ordre) { if (ote.has(k) || !I['o_' + k]) continue; const b = ORGANES[k].b; x.globalAlpha = choix && mie && choix !== k ? .3 : 1; if (choix === k || aide === k) { x.shadowColor = teinte; x.shadowBlur = 22 * dpr; } x.drawImage(I['o_' + k], b[0], b[1]); if (choix === k || aide === k) { x.drawImage(I['o_' + k], b[0], b[1]); x.shadowBlur = 0; } x.globalAlpha = 1; }
      if (mie) { const [a, b] = mie; x.strokeStyle = '#ffd65a'; x.lineWidth = 9; x.setLineDash([2, 16]); x.lineCap = 'round'; x.beginPath(); mie[2].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.stroke(); x.setLineDash([]); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 27, 0, 7); x.fill(); x.font = '36px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(mie[3], a, b + 2); }
    } else { const i = I[c + dos]; if (i) x.drawImage(i, 0, 0); if (c === couche && R) { if (choix) x.drawImage(peint(choix, teinte), 0, 0, W, H); if (aide) x.drawImage(peint(aide, '#ffc53d'), 0, 0, W, H); } }
  }
  function dessine() {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    const met = () => x.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.x * dpr, v.y * dpr), y = v.y + (-20 + wipe * 2140) * v.s;
    if (wipe < 1 && avant) { x.save(); x.beginPath(); x.rect(0, y * dpr, cv.width, cv.height); x.clip(); met(); corps(avant); x.restore(); x.save(); x.beginPath(); x.rect(0, 0, cv.width, y * dpr); x.clip(); met(); corps(couche); x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#ffd65a'; x.fillRect(0, y * dpr - 2 * dpr, cv.width, 4 * dpr); }
    else { met(); corps(couche); }
  }
  let tps = 0, anime = false;
  function pas(t) {
    if (mort || !cv.isConnected) { mort = true; return; } const dt = Math.min(50, t - tps); tps = t; let encore = false;
    if (but) { const k = 1 - Math.pow(.004, dt / 350); for (const c of ['s', 'x', 'y']) v[c] += (but[c] - v[c]) * k; if (Math.abs(but.s - v.s) < .002 * but.s && Math.abs(but.x - v.x) + Math.abs(but.y - v.y) < .6) { v = but; but = null; } else encore = true; }
    if (wipe < 1) { wipe = Math.min(1, wipe + dt / 750); encore = true; }
    if (calque) encore = true;
    dessine(); if (encore) requestAnimationFrame(pas); else anime = false;
  }
  const bouge = () => { if (!anime) { anime = true; tps = performance.now(); requestAnimationFrame(pas); } };
  const taille = () => { const r = scene.getBoundingClientRect(); if (!r.width) return; w = r.width; h = r.height; dpr = Math.min(2.500, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); v = but = entier(); but = null; dessine(); };
  const ro = new ResizeObserver(taille); ro.observe(scene);
  const charge = () => charger().catch(() => !mort && absent()); // sans Internet, les images manquent la première fois
  async function charger() {
    if (couche === 'org') { await Promise.all(['peau0', 'os0', ...ordre.map((k) => 'o_' + k)].map(async (k) => { I[k] ??= await image(k + '.webp'); })); R = null; }
    else { const c = couche + dos; const [i, r] = await Promise.all([image(c + '.webp'), regions(c)]); I[c] = i; if (c === couche + dos) R = r; }
    bouge();
  }
  // ce qui est touché : le point exact, sinon le plus proche à un petit doigt de distance
  const alpha = {};
  const plein = (k, px, py) => { const b = ORGANES[k].b; if (ote.has(k) || px < b[0] || py < b[1] || px >= b[2] || py >= b[3]) return false; const a = alpha[k] ??= (() => { const i = I['o_' + k], c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0); return q.getImageData(0, 0, c.width, c.height); })(); return a.data[((py - b[1] | 0) * a.width + (px - b[0] | 0)) * 4 + 3] > 90; };
  const lit = (px, py) => { if (couche === 'org') { for (let i = ordre.length; i--;) if (I['o_' + ordre[i]] && plein(ordre[i], px, py)) return ordre[i]; return null; } if (!R) return null; const a = px >> 1, b = py >> 1; if (a < 0 || b < 0 || a >= R.w || b >= R.h) return null; const n = nomR(px, py, R.r[b * R.w + a]); return COUCHES[couche][1][n] ? n : null; };
  const cherche = (cx, cy) => { for (let r = 0; r <= 20; r += 2) for (let i = 0; i < (r ? 16 : 1); i++) { const t = i * Math.PI / 8, n = lit((cx + Math.cos(t) * r - v.x) / v.s, (cy + Math.sin(t) * r - v.y) / v.s); if (n) return n; } return null; };
  const pts = new Map(); let glisse = 0, ecart = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const zoomA = (f, cx, cy) => { const q = { ...(but ?? v) }, s = Math.max(entier().s, Math.min(q.s * f, entier().s * 9)); q.x = cx - (cx - q.x) * s / q.s; q.y = cy - (cy - q.y) * s / q.s; q.s = s; return borne(q); };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); if (pts.size === 1) glisse = 0; };
  cv.onpointermove = (e) => {
    if (!pts.has(e.pointerId)) return; const a = pts.get(e.pointerId), b = pos(e); glisse += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (pts.size === 2) { const o = [...pts].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); but = null; v = zoomA(d1 / Math.max(20, d0), (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); glisse = 99; }
    else if (glisse > 9) { but = null; v = borne({ s: v.s, x: v.x + b[0] - a[0], y: v.y + b[1] - a[1] }); }
    pts.set(e.pointerId, b); bouge();
  };
  cv.onpointerup = cv.onpointercancel = (e) => {
    const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (e.type !== 'pointerup' || !p || glisse > 9) return;
    const px = (p[0] - v.x) / v.s, py = (p[1] - v.y) / v.s, n = cherche(...p);
    // un visage ou une main trop petits pour le doigt : on s'approche d'abord
    if (couche === 'peau' && !dos && v.s * 180 < 110 && !aide) { const z = py < 300 && px > 320 && px < 560 ? [300, 0, 580, 320] : null; if (z) { but = cadre(...z); choix = null; bouge(); touche(null, 'visage'); return; } }
    if (n) touche(n);
  };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const [a, b] = pos(e); but = zoomA(e.deltaY < 0 ? 1.300 : .77, a, b); bouge(); }, { passive: false });
  taille(); charge();
  return (scene.mannequin = {
    couche(c) { if (c === couche) return; avant = couche; couche = c; if (c === 'org' || avant === 'org') dos = 0; wipe = avant ? 0 : 1; choix = aide = mie = null; R = null; but = entier(); charge(); },
    place: (c) => { couche = c; dos = 0; wipe = 1; choix = aide = mie = null; R = null; v = entier(); but = null; charge(); },
    tourne() { dos ^= 1; choix = aide = null; R = null; charge(); return dos; }, get dos() { return dos; }, get nom() { return couche; },
    choisit(n, co = '#ffc53d') { choix = n; teinte = co; aide = null; bouge(); }, aide(n) { aide = n; if (couche === 'org') teinte = '#ffc53d'; bouge(); },
    ote(k) { ote.add(k); choix = null; bouge(); }, remet() { ote.clear(); bouge(); }, get otes() { return ote.size; },
    zoom(f) { but = zoomA(f, w / 2, h / 2); bouge(); }, entier() { but = entier(); bouge(); },
    trajet(org, l, t, dessin = '🍞') { choix = org || null; teinte = '#ffc53d'; const n = l.length - 1, q = Math.min(n, t * n), i = Math.min(n ? n - 1 : 0, Math.floor(q)), a = l[i], b = l[i + 1] ?? a; mie = [a[0] + (b[0] - a[0]) * (q - i), a[1] + (b[1] - a[1]) * (q - i), l, dessin]; bouge(); },
    /** Remplace les organes par un dessin animé : { boite: la partie montrée, dessine(x, t, images, u) }. */
    calque(c) { calque = c; c.place = Object.fromEntries(ordre.map((k) => [k, ORGANES[k].b])); cv.style.pointerEvents = 'none'; but = entier(); bouge(); },
    // pour les essais : le point de l'écran où se trouve une région
    ou(n) { const r = cv.getBoundingClientRect(); for (let y = 6; y < h; y += 3) for (let a = 6; a < w; a += 3) if (lit((a - v.x) / v.s, (y - v.y) / v.s) == n) return [r.left + a, r.top + y]; return null; }, pret: () => couche === 'org' ? !!I.o_cerveau && !but : !!R && !but,
  });
}

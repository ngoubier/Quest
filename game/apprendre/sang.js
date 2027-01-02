// Le voyage de l'oxygène : l'air, le cœur, les vaisseaux et les deux loupes, dessinés par-dessus le mannequin (voir `calque` dans corps.js).
// Coordonnées : celles de l'image du corps (878 × 2100). La droite de l'image est la gauche du corps.
const BLEU = '#9fe0ff', GRIS = '#b9b3c9', VIF = '#ff4b3a', SOMBRE = '#8f2036';
const miroir = (l) => l.map(([a, b]) => [878 - a, b]), decale = (l, d) => l.map(([a, b]) => [a + d, b]);
/** Une ligne souple qui passe par les points, avec les longueurs pour avancer à vitesse égale. */
function ligne(l) {
  const p = [];
  for (let i = 0; i < l.length - 1; i++) { const a = l[i - 1] ?? l[i], b = l[i], c = l[i + 1], d = l[i + 2] ?? c; for (let k = 0; k < 12; k++) { const t = k / 12, f = (n) => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); p.push([f(0), f(1)]); } }
  p.push(l.at(-1)); const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const long = s.at(-1); return { p, long, en(k) { const d = Math.max(0, Math.min(1, k)) * long; let i = 1; while (i < s.length - 1 && s[i] < d) i++; const q = (d - s[i - 1]) / (s[i] - s[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * q]; } };
}
const deux = (l) => [ligne(l), ligne(miroir(l))];
const AIR = [[[318, 232], [375, 222], [424, 196], [439, 240], [440, 320], [440, 405], [408, 440], [368, 470], [345, 535]], [[560, 232], [503, 222], [454, 196], [439, 240], [440, 320], [440, 405], [475, 440], [525, 465], [552, 530]]].map(ligne);
const BRAS = [[350, 385], [245, 425], [205, 570], [184, 725], [155, 880], [118, 1050]], JAMBE = [[405, 955], [338, 1060], [330, 1250], [352, 1440], [338, 1650], [348, 1930]], TETE = [[412, 330], [392, 205], [415, 110]];
const DEPART = [[490, 530], [466, 470], [455, 418]], DOS = [[490, 530], [466, 470], [462, 412], [492, 425], [472, 620], [452, 870]];
const ARTERES = [ligne([...DEPART, ...BRAS]), ligne([...DEPART, ...miroir(BRAS)]), ligne([...DEPART, ...TETE]), ligne([...DEPART, ...miroir(TETE)]), ligne([...DOS, ...JAMBE]), ligne([...DOS, ...miroir(JAMBE)])];
const HAUT = [[414, 420], [412, 500]], BAS = [[424, 870], [416, 640], [412, 500]], retour = (l, d, fin) => ligne([l.at(-1), ...decale(l, d).reverse(), ...fin]);
const VEINES = [retour(BRAS, 28, HAUT), retour(miroir(BRAS), -28, HAUT), retour(TETE, -28, HAUT), retour(miroir(TETE), 28, HAUT), retour(JAMBE, -28, BAS), retour(miroir(JAMBE), 28, BAS)];
// entre le cœur et les poumons : à l'aller le sang est sombre, au retour il est vif
const ALLER = [[[452, 525], [470, 455], [440, 428], [378, 440], [338, 500]], [[452, 525], [470, 455], [505, 432], [550, 450], [566, 500]]].map(ligne);
const REVIENT = [[[345, 545], [392, 505], [455, 486], [494, 492]], [[566, 545], [535, 505], [494, 492]]].map(ligne);

let coeur = null; // les gros vaisseaux du cœur sont bleus dans le modèle ; ici le sang a sa vraie couleur
function vraiCoeur(i) {
  if (coeur) return coeur; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const q = c.getContext('2d'); q.drawImage(i, 0, 0);
  const d = q.getImageData(0, 0, c.width, c.height), a = d.data; for (let k = 0; k < a.length; k += 4) if (a[k + 2] > a[k] + 12) { const l = a[k + 2] / 200; a[k] = 150 * l; a[k + 1] = 38 * l; a[k + 2] = 60 * l; } q.putImageData(d, 0, 0); return (coeur = c);
}
const LARGE = [-40, 0, 918, 2030];
const BOITES = [[240, 70, 638, 640], [245, 340, 633, 860], [285, 335, 595, 640], LARGE, [110, 1010, 590, 1510], LARGE, [240, 70, 638, 640], LARGE];
/** Ce qu'on voit à une étape (0 à 7) : { boite, dessine(x, t, I, u), vite } ; u : la taille d'un pixel de l'écran. */
export function tableau(etape, calme = false) {
  let h = 0, avant = null;
  const T = {
    boite: BOITES[etape], vite: 1,
    dessine(x, t, I, u) {
      if (avant !== null) h += Math.min(60, t - avant) / 1000 * T.vite; avant = t;
      const rond = (p, r, c, bord) => { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fillStyle = c; x.fill(); if (bord) { x.lineWidth = Math.max(1.5, u); x.strokeStyle = bord; x.stroke(); } };
      const globule = (p, vif, r) => { rond(p, r, vif ? VIF : SOMBRE, '#ffe3dc'); rond(p, r * .45, vif ? '#ff8d7c' : '#b04a5c'); };
      const gaz = (p, o, r) => rond(p, r, o ? BLEU : GRIS, o ? '#fff' : '#4b4560');
      const souffle = Math.sin(h * Math.PI / 2), bat = calme ? 0 : Math.pow(Math.max(0, Math.sin(h * 2 * Math.PI * 1.1)), 6);
      const image = (k, b, s = 1, i = I['o_' + k]) => { const w = b[2] - b[0], g = b[3] - b[1]; x.drawImage(i, b[0] - w * (s - 1) / 2, b[1] - g * (s - 1) / 2, w * s, g * s); };
      const tuyaux = (l, c, e) => { x.lineCap = x.lineJoin = 'round'; for (const [co, la] of [['#ffe3dc', e + 2.4 * u], [c, e]]) { x.strokeStyle = co; x.lineWidth = la; x.beginPath(); for (const { p } of l) p.forEach((a, i) => x[i ? 'lineTo' : 'moveTo'](...a)); x.stroke(); } };
      const coule = (l, vitesse, ecart, f) => { for (const c of l) { const n = Math.max(2, Math.round(c.long / ecart)); for (let i = 0; i < n; i++) { const k = (i / n + h * vitesse / c.long) % 1; f(c.en(k), k, c); } } };
      const B = T.place, loin = etape === 3 || etape === 5 || etape === 7, pres = etape === 2, petit = 4.6 * u;
      const art = etape === 3 || etape === 4 || etape === 7, vei = etape >= 4 && etape !== 6;
      if (loin) { x.globalAlpha = .75; image('cerveau', B.cerveau); x.globalAlpha = 1; }
      if (etape !== 4) {
        x.globalAlpha = loin ? .8 : 1; image('poumons', B.poumons, calme ? 1 : 1 + .035 * souffle); x.globalAlpha = 1; image('trachee', B.trachee);
        if (etape === 6) tuyaux(ALLER, SOMBRE, 11); if (pres) tuyaux(REVIENT, VIF, 13);
      }
      const e = Math.max(11, 2.6 * u); if (vei) tuyaux(VEINES, SOMBRE, e); if (art) tuyaux(ARTERES, VIF, e);
      if (etape !== 4) image('coeur', B.coeur, (loin ? 1.25 : 1) + .07 * bat, vraiCoeur(I.o_coeur));
      // ce qui avance
      const r = loin ? 3.6 * u : 9;
      if (vei && etape !== 4) coule(VEINES, loin ? 260 : 120, 30 * u, (p, k) => { if (k < .97) { globule(p, false, r); gaz([p[0] + r, p[1] - r], false, r * .62); } });
      if (art && etape !== 4) coule(ARTERES, 260, 30 * u, (p, k) => { if (k > .04) { globule(p, true, r); gaz([p[0] + r, p[1] - r], true, r * .62); } });
      if (pres) coule(REVIENT, 55, 62, (p) => { globule(p, true, 12); gaz([p[0] + 11, p[1] - 10], true, 7); });
      if (etape === 6) coule(ALLER, 60, 62, (p) => { globule(p, false, 10); gaz([p[0] + 9, p[1] - 9], false, 6); });
      if (etape === 0) coule(AIR, 120, 62, (p) => gaz(p, true, petit * 1.1));
      if (etape === 6) coule(AIR, 120, 70, (p, k, c) => gaz(c.en(1 - k), false, petit * 1.1));
      if (etape === 1) loupe([338, 520], [440, 722], 126, true);
      if (etape === 4) { coule(ARTERES.slice(4), 90, 60, (p) => globule(p, true, 9)); coule(VEINES.slice(4), 90, 60, (p) => globule(p, false, 9)); loupe([335, 1180], [428, 1330], 142, false); }

      /** Une loupe : l'air et le sang dans le poumon, ou le sang et le muscle. Les gaz se croisent. */
      function loupe(ou, c, R, poumon) {
        x.strokeStyle = '#ffd65a'; x.lineWidth = 2.5 * u; x.beginPath(); x.arc(...ou, 9 * u, 0, 7); x.stroke(); x.beginPath(); const a = Math.atan2(c[1] - ou[1], c[0] - ou[0]); x.moveTo(ou[0] + Math.cos(a) * 9 * u, ou[1] + Math.sin(a) * 9 * u); x.lineTo(...c); x.stroke();
        x.save(); x.beginPath(); x.arc(...c, R, 0, 7); x.fillStyle = poumon ? '#f4b3ae' : '#c9756c'; x.fill(); x.save(); x.clip(); x.translate(...c);
        const bande = (k) => poumon ? [(-1.1 + 2.2 * k) * R, (.16 + .42 * Math.sin(Math.PI * k)) * R] : [(-1.1 + 2.2 * k) * R, .5 * R];
        if (poumon) { for (const [q, z, g] of [[-1.02, -.5, .52], [1.02, -.5, .52], [0, -.32, .66]]) { x.beginPath(); x.arc(q * R, z * R, g * R, 0, 7); x.fillStyle = '#e9f6ff'; x.fill(); x.lineWidth = .045 * R; x.strokeStyle = '#d9827c'; x.stroke(); } }
        else for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(-1.2 * R, (-1.02 + i * .31) * R, 2.4 * R, .27 * R, .1 * R); x.fillStyle = i % 2 ? '#a9443f' : '#b8524b'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = .018 * R; for (let k = -11; k < 12; k++) { x.beginPath(); x.moveTo(k * .11 * R, (-1 + i * .31) * R); x.lineTo(k * .11 * R, (-.77 + i * .31) * R); x.stroke(); } }
        // le petit vaisseau : sa couleur change au milieu
        const g = x.createLinearGradient(-.5 * R, 0, .5 * R, 0); g.addColorStop(0, poumon ? '#c9687a' : '#ffb0a4'); g.addColorStop(1, poumon ? '#ffb0a4' : '#c9687a');
        x.beginPath(); for (let k = 0; k <= 30; k++) x[k ? 'lineTo' : 'moveTo'](...bande(k / 30)); x.lineCap = 'butt'; x.lineWidth = .34 * R; x.strokeStyle = '#d9827c'; x.stroke(); x.lineWidth = .29 * R; x.strokeStyle = g; x.stroke();
        for (let i = 0; i < 5; i++) { const k = (i / 5 + h * .09) % 1, p = bande(k), ox = poumon ? k > .5 : k < .5; globule(p, ox, .105 * R); if (ox) gaz([p[0] + .07 * R, p[1] - .07 * R], true, .05 * R); else gaz([p[0] - .13 * R, p[1] + .08 * R], false, .05 * R); }
        for (let i = 0; i < 4; i++) { // l'oxygène va vers ceux qui en manquent, le gaz carbonique fait le chemin inverse
          const k = (i / 4 + h * .28) % 1, v = .5 - .5 * Math.cos(Math.PI * k), hautY = (poumon ? -.5 : -.55) + (i % 2) * .16, basY = poumon ? .5 : .44; x.globalAlpha = Math.min(1, 5 * k, 5 * (1 - k));
          const o = poumon ? hautY + (basY - hautY) * v : basY + (hautY - basY) * v, q = poumon ? basY + (hautY - basY) * v : hautY + (basY - hautY) * v;
          gaz([poumon ? (.08 + .1 * i) * R : (-.5 + .1 * i) * R, o * R], true, .062 * R); gaz([poumon ? (-.42 + .1 * i) * R : (.12 + .1 * i) * R, q * R], false, .062 * R); x.globalAlpha = 1;
        }
        x.font = `700 ${Math.max(.13 * R, 13 * u)}px "Iris Nunito", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        for (const [m, y] of poumon ? [['l’air', -.78], ['le sang', .84]] : [['le muscle', -.78], ['le sang', .82]]) { x.lineWidth = 4 * u; x.strokeStyle = '#fff'; x.strokeText(m, 0, y * R); x.fillStyle = '#22304f'; x.fillText(m, 0, y * R); }
        x.restore(); x.beginPath(); x.arc(...c, R, 0, 7); x.lineWidth = 4 * u; x.strokeStyle = '#ffd65a'; x.stroke(); x.restore();
      }
    },
  };
  return T;
}

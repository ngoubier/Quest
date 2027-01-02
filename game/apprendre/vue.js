// ÉCRANS DU MODE APPRENDRE, en HTML : matières et thèmes (menus.js, communs avec le Quiz), frise, cartes, mots, maths (tables ici, le reste dans maths.js), fiches, et les niveaux pour les parents.
// Chargés seulement quand on ouvre le mode (apprendre.js). Contenu : content/apprendre/. Niveaux et progrès : progres.js.
import { Speech } from '../../engine/index.js';
import { CONTINENTS, FRANCE, VOISINS } from '../../content/quiz/cartes.js';
import { CONTRAIRES, FAMILLES, FICHES, FLEUVES, FRISE, MERS, MONDE, MONTS, PERIODES, PONT, PYRAMIDE, ROUE, TERRES, VILLES, VISITES } from '../../content/apprendre/donnees.js';
import { DETAILS } from '../../content/apprendre/details.js';
import { AUTRES, CAPITALE_COURTE, CAPITALE_DISCUTEE, COURT, REGIONS, SOSIES, TOUS, du, largeur, regionsDe } from '../../content/apprendre/pays.js';
import { CARTES } from '../../content/apprendre/continents-pays.js';
import { PHOTOS } from '../../content/apprendre/photos.js';
import { DEPTS, DEPTS_NOMS, DEPTS_FORMES, DEPTS_LOUPE, DEPTS_CADRES } from '../../content/apprendre/departements.js';
import { EUROPE, EUROPE_NOMS } from '../../content/apprendre/europe.js';
import { SCENES } from '../../content/apprendre/scenes.js';
import { STYLES } from './styles.js';
import { STYLES_DECOUVRIR } from './decouvrir-styles.js';
import { decouvrir } from './decouvrir.js';
import { passeport, sceau } from './passeport.js';
import { STYLES_LANGUES } from './langues-styles.js';
import { idsMaison, idsTrain, idsVerbes, jeuxDeLangue } from './langues.js';
import { MATIERES, CLASSES, juger } from './progres.js';
import { maths } from './maths.js';
import { menus } from './menus.js';
import { deNom, remise } from './remise.js';
import { STYLES_MENUS } from './menus-styles.js';
import { STYLES_BRAVO, fete, finFete } from './bravo.js';

CARTES.europe = { formes: EUROPE, noms: EUROPE_NOMS };
const IMG = new URL('../img/', import.meta.url).href;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const melange = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const maj = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * Ouvre le mode dans `racine` (un shadow root). Renvoie { retour, ouvre, juge, ferme }.
 * @param {{ nom: string, etat: object, garde: () => void, hibou: string, start?: object, mode?: 'apprendre' | 'quiz', practice: object, quiz: object, onPlayer?: (mode: string) => void, onQuiz?: (F: object) => void, son?: (nom: string) => void, onClose: () => void }} o
 *   start : où ouvrir (content/apprendre/liens.js, ou { page: 'parents' } et { page: 'remise' }) ; « retour » ferme alors le mode
 */
export function openView(racine, { nom, etat, garde, hibou, start = null, mode = 'apprendre', practice, quiz, onPlayer = null, onQuiz = null, son = () => {}, onClose }) {
  racine.innerHTML = `<style>${STYLES}${STYLES_DECOUVRIR}${STYLES_LANGUES}${STYLES_MENUS}${STYLES_BRAVO}</style><div id="fond"><div id="app"><header><button id="retour" aria-label="Retour">‹</button><h1 id="titre">Apprendre</h1>${onPlayer ? `<button id="joueur" aria-label="Changer de joueur">${esc(nom)} ▾</button>` : ''}</header><main id="vue"></main></div></div>`;
  const $ = (s, d = racine) => d.querySelector(s), vue = $('#vue'), fond = $('#fond');
  const vu = (id) => { if (!etat.vu[id]) { etat.vu[id] = 1; PASSEPORT.verifie(id); garde(); } };
  const nbVu = (ids) => ids.filter((i) => etat.vu[i]).length;
  const cl = (x) => x.cl ?? x[0], niveau = (m) => etat.niv[m];
  let voulu = null, montre = null; // mot à montrer d'abord ; montrer un calcul
  const juge = (m, bon) => { juger(etat, m, bon); garde(); };
  // ce qui peut être demandé à ce niveau (au moins quatre choses, les plus simples d'abord)
  const pourJeu = (l, m) => { const p = l.filter((x) => cl(x) <= niveau(m)); return p.length >= 4 ? p : [...l].sort((a, b) => cl(a) - cl(b)).slice(0, 4); };
  // le plus souvent, on demande ce qui correspond au niveau, et parfois une révision
  const tire = (l, m, sauf) => { const p = pourJeu(l, m).filter((x) => x.id !== sauf), h = Math.max(...p.map(cl)), pres = p.filter((x) => cl(x) >= h - 1); return melange(Math.random() < .75 ? pres : p)[0]; };
  const dire = (texte, lang = 'fr') => Speech.speak(texte, { lang: lang === 'en' ? 'en-GB' : 'fr-FR', rate: 0.9 });
  const ecoute = (t, lang = 'fr') => `<button class="ecoute" data-dire="${esc(t)}" data-lang="${lang}" aria-label="Écouter">🔊</button>`;
  fond.addEventListener('click', (e) => { const b = e.target.closest('[data-dire]'); if (b) dire(b.dataset.dire, b.dataset.lang); });
  // Le jeu n'entend pas le clavier. Échap : retour ; les dessins SVG se touchent aussi avec Entrée ou Espace.
  fond.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') retour();
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[tabindex]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  // Une photo absente (sans Internet) laisse la place au dessin.
  fond.addEventListener('error', (e) => { const f = e.target.closest?.('.photos figure'); if (f) { const e0 = f.closest('.gauche'); f.remove(); e0.querySelector('.suite')?.remove(); if (!e0.querySelector('figure')) e0.innerHTML = `<div class="embleme">${e0.dataset.im}</div>`; } }, true);
  const note = (im, nom, date, txt, plus = '', role = '') => `<div class="haut"><span class="im">${im}</span><div><h2>${maj(nom)}</h2>${role ? `<span class="role">${role}</span>` : ''}${date ? `<span class="date">${date}</span>` : ''}</div>${ecoute(`${nom}. ${txt}`)}</div><p>${txt}</p>${plus}`;
  const pose = (el, html) => { finFete(el); el.innerHTML = html; el.scrollTop = 0; };
  const { gagne, perdu, encore } = fete({ fond: () => fond, son: (juste) => son(juste ? 'quiz_ok' : 'quiz_ko') });

  const compte = (ids) => `<i>${nbVu(ids)} sur ${ids.length} découverts</i>`;

  // ---------------------------------------------------------------- frise du temps
  const an = (a) => (a < 0 ? (a <= -5000 ? `il y a ${Math.abs(a) >= 1e6 ? '3,3 millions d’années' : `environ ${({ 400000: '400 000', 18000: '20 000', 9000: '11 000' })[-a]} ans`}` : `vers −${-a}`) : a === 50 || a === 105 || a === 500 || a === 1100 || a === 1290 || a === 1450 || a === 1503 || a === 1827 ? `vers ${a}` : String(a)).replace('vers −776', '−776').replace('vers −52', '−52').replace('vers −51', '−51');
  const ilya = (a) => { const n = new Date().getFullYear() - a - (a < 0 ? 1 : 0); return a <= -5000 ? '' : n > 1000 ? `il y a environ ${(Math.round(n / 100) * 100).toLocaleString('fr-FR')} ans` : `il y a ${n} ans`; };
  const noteFrise = (x) => `<div class="haut"><div><h2>${x.nom}</h2><span class="role">${x.role}</span>${x.vie ? `<span class="vie">${maj(x.vie)}</span>` : ''}</div></div><p class="fait"><b>${maj(an(x.an))} :</b> ${x.fait}.</p><p>${x.txt}</p><div class="rangee"><button class="or" data-fiche="${esc(x.nom)}">📖 La fiche</button></div>`;
  let genre = '';
  // la barre du temps : le début de chaque période, puis des années rondes, à leur place entre les cartes voisines
  const REPERES = [[[-1e5, '−100 000'], [-1e4, '−10 000']], [-3000, -2000, -1000, [1, 'an 1'], 200, 400], [600, 800, 1000, 1200, 1400], [1500, 1550, 1600, 1650, 1700, 1750], [1800, 1850, 1900, 1950, 2000]], DEBUTS = [-4e6, -3300, 476, 1492, 1789, new Date().getFullYear() + 1];
  const barre = (m, i, n) => {
    const L = (a) => (i ? a : -Math.log(-a)), pts = [[DEBUTS[i], 0], ...m.map((x, j) => [x.an, (j >> 1) + (j % 2 ? .72 : .28)]), [DEBUTS[i + 1], n]], ou = (a) => { const j = pts.findIndex((p) => p[0] > a), [p, q] = [pts[j - 1], pts[j]]; return p[1] + (q[1] - p[1]) * (L(a) - L(p[0])) / (L(q[0]) - L(p[0])); };
    let fin = i ? .24 : -.3, h = i ? `<b class="debut">${String(DEBUTS[i]).replace('-', '−')}</b>` : ''; const max = n - (i === 4 ? .8 : .24);
    for (const y of REPERES[i]) { const [a, nom] = Array.isArray(y) ? y : [y, String(y).replace('-', '−')], x = ou(a); if (x - fin < (i ? .36 : .44) || x > max) continue; fin = x; h += `<b style="left:calc(${x.toFixed(3)}*var(--w))">${nom}</b>`; }
    return `<div class="ligne">${h}${i === 4 ? '<b class="debut auj">aujourd’hui</b>' : ''}</div>`;
  };
  function frise() {
    const l = FRISE.filter((x) => !genre || x.g === genre), carteFrise = (x, c) => x ? `<button class="carte ${c} ${etat.vu['f:' + x.nom] ? 'vu' : ''}" data-f="${FRISE.indexOf(x)}"><span>${x.im}</span><b>${x.nom}</b><em>${an(x.an)}</em></button>` : '';
    vue.innerHTML = `<div class="barre epoques">${PERIODES.map((p, i) => `<button style="--c:${p.c}" data-ere="${i}">${p.nom}</button>`).join('')}</div>
<div class="duo"><div class="scene"><div class="frise" tabindex="0" aria-label="Frise du temps, à faire glisser">${PERIODES.map((p, i) => { const m = l.filter((x) => x.per === i); return `<section class="ere" style="--c:${p.c};--n:${Math.max(1, Math.ceil(m.length / 2))}"><h3>${p.nom}<small>${p.de}</small></h3>${barre(m, i, Math.max(1, Math.ceil(m.length / 2)))}<div class="cols">${[...Array(Math.max(1, Math.ceil(m.length / 2)))].map((_, k) => `<div class="col">${carteFrise(m[2 * k], 'h')}${carteFrise(m[2 * k + 1], 'b')}</div>`).join('')}</div></section>`; }).join('')}</div></div>
  <div class="note frise-note" aria-live="polite"><h2>Fais glisser la frise</h2><p>À gauche, le plus ancien. À droite, aujourd’hui. Touche une carte pour savoir qui c’est, ou à quoi ça sert.</p></div></div>`;
    const f = $('.frise'), eres = [...f.children], bt = [...vue.querySelectorAll('[data-ere]')];
    const suit = () => { const x = f.scrollLeft + f.clientWidth * .45; let n = 0; eres.forEach((e, i) => { if (e.offsetLeft <= x) n = i; }); if (suit.n !== n) { suit.n = n; bt.forEach((b, i) => b.setAttribute('aria-current', i === n)); const q = bt[n].parentNode; q.scrollTo({ left: bt[n].offsetLeft - (q.clientWidth - bt[n].offsetWidth) / 2, behavior: 'smooth' }); } };
    f.onscroll = suit; suit();
    bt.forEach((b, i) => (b.onclick = () => f.scrollTo({ left: eres[i].offsetLeft, behavior: 'smooth' })));
    f.onwheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); if (!f.pas) { f.pas = 1; setTimeout(() => (f.pas = 0), 180); f.scrollBy({ left: Math.sign(e.deltaY) * $('.col').offsetWidth, behavior: 'smooth' }); } } };
    if (genre) f.scrollLeft = eres[PERIODES.findIndex((_, i) => l.some((x) => x.per === i))].offsetLeft; // une période vide ne s'ouvre pas en premier
    f.onclick = (e) => { const b = e.target.closest('.carte'); if (!b) return; const x = FRISE[b.dataset.f]; vu('f:' + x.nom); b.classList.add('vu'); f.querySelectorAll('.carte').forEach((c) => c.setAttribute('aria-pressed', c === b)); pose($('.note'), noteFrise(x)); };
  }

  // ---------------------------------------------------------------- cartes
  let carte = 'continents', zoom = 1, choisi = null, defi = null;
  let vueE = 'pays', vueD = 'noms';
  const FR = ['visites', 'villes', 'relief'];
  const AIDE = { continents: 'Touche un continent pour le découvrir. Fais glisser la carte pour voir tout le monde.', animaux: 'Chaque rond cache un animal, là où il vit. Touche-le pour le découvrir ! Fais glisser la carte pour en voir d’autres.', monuments: 'Chaque rond cache un monument. Touche-le pour le découvrir ! Fais glisser la carte pour en voir d’autres.', capitales: 'Touche une ville : c’est la capitale de son pays. Fais glisser la carte pour en voir d’autres.', visites: 'Chaque rond cache un lieu de France. Touche-le pour le découvrir !', villes: 'Touche une ville pour la découvrir.', departements: 'Touche un département pour voir son nom, son numéro et son chef-lieu : la ville de la préfecture. Le + agrandit la carte.', relief: 'Touche un fleuve en bleu ou un triangle de montagne.' };
  const AIDE_E = { pays: 'Touche un pays pour voir son drapeau et sa capitale.', capitales: 'Touche un pays ou un point violet : c’est sa capitale.', drapeaux: 'Touche un drapeau pour savoir de quel pays il est.' };
  const LES_TROIS = [['pays', 'Pays'], ['capitales', 'Capitales'], ['drapeaux', 'Drapeaux']], VUES = { ...Object.fromEntries(Object.keys(REGIONS).map((r) => [r, LES_TROIS])), departements: [['noms', 'Noms'], ['chefs', 'Chefs-lieux'], ['numeros', 'Numéros']] };
  function cartes() {
    const france = FR.includes(carte);
    vue.innerHTML = `<div class="duo"><div class="scene ${REGIONS[carte] ? 'europe' : carte}"><div class="defil-carte"></div>${VUES[carte] ? `<div class="vues">${VUES[carte].map(([k, n]) => `<button data-e="${k}" aria-pressed="${k === (REGIONS[carte] ? vueE : vueD)}">${n}</button>`).join('')}</div>` : ''}<div class="zoom"><button data-z="-1" aria-label="Réduire la carte">−</button><button data-z="1" aria-label="Agrandir la carte">+</button></div></div><div class="note" aria-live="polite"></div></div>`;
    vue.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => { if (REGIONS[carte]) vueE = b.dataset.e; else vueD = b.dataset.e; if (defi || !choisi) { defi = choisi = null; accueilCarte(); } vue.querySelectorAll('[data-e]').forEach((x) => x.setAttribute('aria-pressed', x === b)); trace(); }));
    vue.querySelectorAll('[data-z]').forEach((b) => (b.onclick = () => { zoom = Math.max(mini(), Math.min(carte === 'europe' || carte === 'departements' ? 7 : VUES[carte] ? 14 : 4, zoom * (b.dataset.z > 0 ? 1.5 : 1 / 1.5))); trace(); }));
    const d = $('.defil-carte');
    d.onclick = (e) => { let c = e.target.closest('[data-id]'); if (pastilles() && e.clientX) { const l = [...d.querySelectorAll('[data-id]')].map((g) => { const b = g.querySelector('.halo').getBoundingClientRect(); return [Math.hypot(b.x + b.width / 2 - e.clientX, b.y + b.height / 2 - e.clientY), g]; }).sort((a, b) => a[0] - b[0])[0]; c = l[0] < 26 ? l[1] : null; } if (c) touche(c.dataset.id); };
    trace(true); if (defi) pose($('.note'), question()); else accueilCarte();
  }
  const mini = () => { const d = $('.defil-carte'); return FR.includes(carte) || VUES[carte] ? 1 : Math.min(1, d.clientWidth / (359.5 / 165 * d.clientHeight)); };
  const image = (im, a, b, t) => (im[0] === '<' ? im.replace('<svg', `<svg x="${a - t / 2}" y="${b - t / 2}"`).replace(/"1em"/g, `"${t}"`) : `<text class="e" x="${a}" y="${b + 1}" font-size="${t}">${im}</text>`);
  const pastilles = () => ['animaux', 'monuments', 'visites'].includes(carte); // le dessin n'apparaît que sur la pastille touchée
  const jouable = () => carte !== 'relief';
  const accueilCarte = () => { pose($('.note'), note(REGIONS[carte] ? REGIONS[carte].im : FR.includes(carte) || carte === 'departements' ? '🇫🇷' : '🧭', REGIONS[carte] ? REGIONS[carte].nom : carte === 'departements' ? 'Les départements' : FR.includes(carte) ? 'La France' : 'Le monde', '', (REGIONS[carte] ? AIDE_E[vueE] : AIDE[carte]) + (carte === 'departements' && trouves() ? ` ${bilan()}` : ''), jouable() ? '<div class="rangee"><button class="or" id="defi">🎲 Où est… ?</button></div>' : '')); if (jouable()) $('#defi').onclick = nouveauDefi; };
  const drapeau = (c, t = 54) => { const q = largeur(c), w = Math.round(Math.min(t, t * .72 * q)); return `<img class="drapeau${c === 'np' ? ' nu' : ''}" src="${IMG}apprendre/drapeaux/${c}.webp" alt="" width="${w}" height="${Math.round(w / q)}">`; }; // toujours à ses vraies proportions
  const lieux = () => (carte === 'departements' ? Object.entries(DEPTS).map(([id, d]) => ({ id, cl: d[0], nom: d[1], im: `<span class="plaque">${id}</span>`, role: `Chef-lieu : ${d[2]}`, chef: d[2], court: d[4], txt: d[4] + (d[1].endsWith(d[3]) ? '' : ` Région : ${d[3]}.`) })) : carte === 'continents' ? Object.entries(TERRES).map(([id, t]) => ({ id, cl: 0, nom: t[3], txt: t[4], im: '🌍' })) : REGIONS[carte] ? Object.entries(REGIONS[carte].pays).map(([id, p]) => ({ id, cl: p[0], nom: p[1], im: drapeau(p[2]), role: `Capitale : ${p[3]}`, txt: p[8], p })) : carte === 'villes' ? Object.entries(VILLES).map(([n, v]) => ({ id: n, cl: v[0], nom: n, x: v[1], y: v[2], txt: v[3], im: '📍' })) : (carte === 'visites' ? VISITES : MONDE[carte] ?? []).map((m) => ({ id: m[4], cl: m[0], nom: m[4], x: m[1], y: m[2], im: m[3], txt: m[5], role: DETAILS[m[4]]?.role })));
  const aFiche = (m) => (m.p || DETAILS[m.id] ? `<button class="${defi ? '' : 'or'}" data-fiche="${esc(m.id)}">📖 La fiche</button>` : '');
  // Europe : chaque pays est une forme ; les noms, points ou drapeaux s'affichent quand ils ont la place
  const TEINTES = ['#cdbcf0', '#f2c3da', '#e3c79f', '#fbeec6'], COULEURS = {};
  const couleursDe = (r) => (COULEURS[r] ??= teintes(CARTES[r].formes, Object.keys(REGIONS[r].pays)));
  function teintes(formes, ids) { // deux voisins n'ont jamais la même couleur
    const COULEUR = {}, pts = {}; for (const [k, l] of Object.entries(formes)) if (ids.includes(k)) for (const r of l) for (const p of r.split(/[ |]/)) (pts[p] ??= new Set()).add(k);
    const V = {}; for (const e of Object.values(pts)) for (const a of e) for (const b of e) if (a !== b) (V[a] ??= new Set()).add(b);
    const ordre = [...ids].sort((a, b) => (V[b]?.size ?? 0) - (V[a]?.size ?? 0)), pose = (i) => { if (i === ordre.length) return true; const k = ordre[i]; for (let n = 0; n < 4; n++) { const c = (n + i) % 4; if ([...(V[k] ?? [])].every((v) => COULEUR[v] !== c)) { COULEUR[k] = c; if (pose(i + 1)) return true; } } delete COULEUR[k]; return false; };
    pose(0); return COULEUR;
  }
  const CONTOURS = {}, contours = (r) => (CONTOURS[r] ??= Object.entries(CARTES[r].formes).flatMap(([i, l]) => l.map((f) => { const P = f.split('|')[0].split(' ').map((p) => p.split(',').map(Number)), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [i, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), P]; })));
  const dansContour = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  function tracePays(w, h) {
    const { pays: LES_PAYS, boite: B } = REGIONS[carte], { formes: FORMES, noms: NOMS } = CARTES[carte], COULEUR = couleursDe(carte), aide = defi && !defi.fini && defi.rate > 1 ? defi.c.id : '', juste = Math.min(w / (B[1] - B[0]), h / (B[3] - B[2])), k = juste * zoom, W = Math.max(w, (B[1] - B[0]) * k), H = Math.max(h, (B[3] - B[2]) * k), dx = (W - (B[1] - B[0]) * k) / 2, dy = (H - (B[3] - B[2]) * k) / 2;
    const at = (x, y) => [dx + (x - B[0]) * k, dy + (B[3] - y) * k], ch = (r) => 'M' + r.split(' ').map((p) => at(...p.split(',').map(Number)).map((n) => n.toFixed(1)).join(' ')).join('L') + 'z', forme = (l) => l.map((r) => r.split('|').map(ch).join('')).join('');
    const cache = !!defi && !defi.fini; let s = `<path d="${forme(FORMES.X)}" fill="#d9d6ce" stroke="#aba595" stroke-width=".8"/>` + Object.keys(AUTRES).filter((i) => FORMES[i]).map((i) => `<g class="cible" data-id="x:${i}" tabindex="0" role="button" aria-label="${cache ? 'un territoire' : AUTRES[i][0]}"><path class="halo" fill-rule="evenodd" d="${forme(FORMES[i])}" fill="${choisi === 'x:' + i ? '#fff3cf' : '#d9d6ce'}" stroke="#aba595" stroke-width=".8"/></g>`).join(''), haut = '', pris = [];
    const libre = (x, y, a, b) => { const r = [x - a / 2, y - b / 2, x + a / 2, y + b / 2]; if (pris.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return false; pris.push(r); return true; };
    const km = (X, Y) => [B[0] + (X - dx) / k, B[3] - (Y - dy) / k], terres = contours(carte);
    // ce nom couvrirait-il la terre d'un autre pays ?
    const surVoisin = (id, X, Y, a, T) => [-.5, -.25, 0, .25, .5].some((u) => [-.4, .4].some((v) => { const [q, r] = km(X + u * a, Y + v * T); return terres.some(([i, x0, x1, y0, y1, P]) => i !== id && q > x0 && q < x1 && r > y0 && r < y1 && dansContour(q, r, P)); }));
    const ids = Object.keys(LES_PAYS).sort((a, b) => (b === choisi) - (a === choisi) || NOMS[b][2] * NOMS[b][3] - NOMS[a][2] * NOMS[a][3]), G = {};
    const points = ids.filter((i) => Math.min(NOMS[i][2], NOMS[i][3] * 2) * k < 20).map((i) => [i, ...at(NOMS[i][0], NOMS[i][1])]); // un nom ne touche pas le point d'un autre pays
    for (const id of ids) {
      const p = LES_PAYS[id], n = NOMS[id], on = choisi === id, cap = vueE === 'capitales', drap = vueE === 'drapeaux', [x, y] = at(...(cap ? [n[4], n[5]] : drap ? [n[6], n[7]] : [n[0], n[1]])), petit = Math.min(n[2], n[3] * 2) * k < 20;
      const d = forme(FORMES[id]); let t = '', f = '';
      if (id === aide && (petit || cap)) f = `<circle cx="${x}" cy="${y}" r="15" fill="#ffc53d" stroke="#22304f" stroke-width="1.5"/>`;
      if (petit && !cap) f += `<circle cx="${x}" cy="${y}" r="13" fill="#fff0"/><circle class="halo" cx="${x}" cy="${y}" r="${on ? 6 : 3.6}" fill="${on ? '#ffc53d' : TEINTES[COULEUR[id]]}" stroke="#22304f" stroke-width="1.5"/>`;
      if (cap) f += `<circle cx="${x}" cy="${y}" r="13" fill="#fff0"/><circle class="halo" cx="${x}" cy="${y}" r="${on ? 7 : 4.2}" fill="#6d35e0" stroke="#fff" stroke-width="1.5"/>`;
      if (!cache) {
        if (drap) { const q = largeur(p[2]), l0 = Math.max(20, Math.min(46, n[8] * k * 2.2)) * (on ? 1.3 : 1), l = l0 * Math.sqrt(q / 1.5), hd = l / q; if ((on || !petit || zoom > 2) && (libre(x, y, l + 2, hd + 2) || on)) t = `<g data-id="${id}"><image href="${IMG}apprendre/drapeaux/${p[2]}.webp" x="${x - l / 2}" y="${y - hd / 2}" width="${l}" height="${hd}"/>${p[2] === 'np' ? '' : `<rect x="${x - l / 2}" y="${y - hd / 2}" width="${l}" height="${hd}" fill="none" stroke="#22304f" stroke-width="${on ? 2 : .8}"/>`}</g>`; }
        { const nom = cap ? CAPITALE_COURTE[id] ?? p[3] : COURT[id] ?? p[1].replace(/^(la |le |les |l’)/, ''), place = n[2] * k, max = on ? 16 : k < .1 ? 12.5 : 14.5; let T = cap ? 12 : Math.min(max, place * 1.7 / (nom.length * .56)); if (on) T = Math.max(T, 15); else if (T > 9 && T < 10.5) T = 10.5; const a = nom.length * T * .58, yy = cap || petit ? y + T * .5 + 7 : y; if (on || (T >= 10.5 && (cap || !petit))) { // un petit pays : son nom tomberait sur son voisin
            const ou = [1, .88].flatMap((g) => [[0, 0], [0, -.5], [0, .5], [0, -.95], [0, .95], [-.14, 0], [.14, 0], [.2, 0], [.2, -.5], [-.2, 0], [-.16, .8], [.16, -.8], [.16, .8], [-.16, -.8]].map(([u, v]) => [g, cap ? 0 : u * place, cap ? 0 : v * T])), va = ou.find(([g, u, v]) => T * g >= 10.4 && Math.abs(v * T) <= n[3] * k * .5 && libre(x + u, yy + v, a * g, T * g)) ?? (on ? [1, 0, 0] : null);
            if (va) t = `<text x="${Math.max(a / 2 + 3, Math.min(W - a / 2 - 3, x + va[1])).toFixed(1)}" y="${(yy + va[2]).toFixed(1)}" font-size="${(T * va[0]).toFixed(1)}" style="stroke-width:3px" pointer-events="none">${nom}</text>`;
          } }
        if (!t && !cap && !drap && !on) { const nom = COURT[id] ?? p[1].replace(/^(la |le |les |l’)/, ''), T = k < .1 ? 11.5 : 13.5, a = nom.length * T * .56, r = petit ? 7 : n[2] * k / 2 + 3, r2 = petit ? 7 : n[3] * k / 2 + 2, ou = [[0, r2 + T * .6], [r + a / 2, 0], [-r - a / 2, 0], [0, -r2 - T * .6], [a * .35, r2 + T * .6], [-a * .35, r2 + T * .6]].find(([u, v]) => { const X = x + u, Y = y + v; return X - a / 2 > 2 && X + a / 2 < W - 2 && Y > T && Y < H - T && !surVoisin(id, X, Y, a, T) && points.every(([i, q, r]) => i === id || Math.abs(q - X) > a / 2 + 10 || Math.abs(r - Y) > T / 2 + 6) && libre(X, Y, a, T); }); if (ou) t = `<text x="${(x + ou[0]).toFixed(1)}" y="${(y + ou[1]).toFixed(1)}" font-size="${T}" style="stroke-width:3px" pointer-events="none">${nom}</text>`; } // sinon à côté, mais jamais sur un voisin
      }
      G[id] = `<g class="cible" data-id="${id}" tabindex="0" role="button" aria-label="${cache ? 'un pays' : esc(p[1])}"><path class="halo" fill-rule="evenodd" d="${d}" fill="${on ? '#ffc53d' : TEINTES[COULEUR[id]]}" stroke="${id === aide ? '#ffc53d' : on ? '#22304f' : '#6a5a3a'}" stroke-width="${id === aide ? 5 : on ? 2 : .8}" stroke-linejoin="round"/>${f}</g>`; haut += t;
    }
    const grands = ids.filter((i) => NOMS[i][2] > 90), petits = ids.filter((i) => NOMS[i][2] <= 90), dessus = choisi && G[choisi] ? choisi : aide; // les très petits pays passent devant
    return [W, H, s + [...grands, ...petits].filter((i) => i !== dessus).map((i) => G[i]).join('') + (dessus && grands.includes(dessus) ? G[dessus] + petits.map((i) => G[i]).join('') : dessus ? G[dessus] : '') + haut];
  }
  // Départements : une couleur par région, l'outre-mer dans des cadres, une loupe pour Paris et ses voisins
  const cleD = () => ({ noms: 'd:', chefs: 'dc:', numeros: 'dn:' }[vueD]), trouves = () => Object.keys(DEPTS).filter((i) => etat.vu[cleD() + i]).length, bilan = () => `Dans le jeu, tu en as trouvé ${trouves()} sur 101.`;
  function tireDept(avant) { // les plus connus et ceux de l'Aquitaine d'abord ; un palier de plus quand tous sont trouvés
    const reste = lieux().filter((m) => m.id !== avant && !etat.vu[cleD() + m.id]), deja = lieux().filter((m) => m.id !== avant && etat.vu[cleD() + m.id]), p = Math.min(...reste.map((m) => m.cl)), l = !reste.length || (deja.length > 4 && Math.random() < .2) ? deja : reste.filter((m) => m.cl === p);
    return l[Math.random() * l.length | 0];
  }
  function traceDepts(w, h) {
    const B = [-368, 672, 4126, 5136], juste = Math.min(w / (B[1] - B[0]), h / (B[3] - B[2])), k = juste * zoom, W = Math.max(w, (B[1] - B[0]) * k), H = Math.max(h, (B[3] - B[2]) * k), reste = W - (B[1] - B[0]) * k, dx = h < w && reste > 90 && reste < 200 ? reste - 2 : reste / 2, dy = (H - (B[3] - B[2]) * k) * (h > w ? .2 : .5);
    const at = (x, y) => [dx + (x - B[0]) * k, dy + (B[3] - y) * k], ch = (r) => 'M' + r.split(' ').map((p) => at(...p.split(',').map(Number)).map((n) => n.toFixed(1)).join(' ')).join('L') + 'z', forme = (l) => l.map((r) => r.split('|').map(ch).join('')).join('');
    const cache = !!defi && !defi.fini, loupe = Object.keys(DEPTS_LOUPE), pris = [], chefs = vueD === 'chefs', G = {}; let haut = '', cadres = '';
    const libre = (x, y, a, b) => { const r = [x - a / 2, y - b / 2, x + a / 2, y + b / 2]; if (pris.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return false; pris.push(r); return true; };
    const ecris = (x, y, T, l) => l.map((m, i) => `<text x="${Math.max(m.length * T * .29 + 3, Math.min(W - m.length * T * .29 - 3, x)).toFixed(1)}" y="${(y + (i - (l.length - 1) / 2) * T * 1.02).toFixed(1)}" font-size="${T.toFixed(1)}" style="stroke-width:3px" pointer-events="none">${m}</text>`).join('');
    const coupe = (n) => { if (n.length < 11 || !/[- ]/.test(n)) return [n]; const c = [...n.matchAll(/[- ]/g)].map((m) => m.index + 1).sort((a, b) => Math.abs(a - n.length / 2) - Math.abs(b - n.length / 2))[0]; return [n.slice(0, c).trim(), n.slice(c)]; };
    const fond = (id) => (choisi === id ? '#ffc53d' : TEINTES[DEPTS[id][5]]), aide = cache && defi.rate > 1 ? defi.c.id : '';
    const trait = (id, d, lw = .8) => `<path class="halo" fill-rule="evenodd" d="${d}" fill="${fond(id)}" stroke="${id === aide ? '#ffc53d' : id === choisi ? '#22304f' : '#6a5a3a'}" stroke-width="${id === aide ? 5 : id === choisi ? 2 : lw}" stroke-linejoin="round"/>`;
    for (const [x0, y0, x1, y1, id] of DEPTS_CADRES) { const [a, b] = at(x0, y1), q = `<rect x="${a}" y="${b}" width="${(x1 - x0) * k}" height="${(y1 - y0) * k}" rx="6" fill="${DEPTS[id] && choisi === id ? '#fff3cf' : '#d3ebf8'}" stroke="${id === aide ? '#ffc53d' : '#16427c'}" stroke-width="${id === aide ? 5 : 1.5}"/>`; if (DEPTS[id]) { G[id] = q; continue; }
      const [c, d] = at(162, 4886), T = Math.min(16, 26 * k); cadres += `<path d="M${c} ${d}L${a + (x1 - x0) * k} ${b}M${c} ${d}L${a + (x1 - x0) * k} ${b + (y1 - y0) * k}" stroke="#16427c" stroke-width="1.2" stroke-dasharray="4 4"/>${q}${T > 8 ? ecris(a + (x1 - x0) * k / 2, b + 16 * k, T, [id]) : ''}`; }
    const ids = Object.keys(DEPTS).sort((a, b) => (b === choisi) - (a === choisi) || DEPTS_NOMS[b][2] - DEPTS_NOMS[a][2]);
    for (const id of ids) {
      const d = DEPTS[id], n = DEPTS_NOMS[id], on = choisi === id, mer = !!G[id], [x, y] = at(n[0], n[1]), [cx, cy] = at(n[4], n[5]), cadre = mer && DEPTS_CADRES.find((c) => c[4] === id);
      let f = (G[id] ?? '') + trait(id, forme(DEPTS_LOUPE[id] ?? DEPTS_FORMES[id]));
      if (!mer && n[2] * k < 12) f += `<circle cx="${x}" cy="${y}" r="12" fill="#fff0"/>`;
      if (chefs) f += `<circle class="halo" cx="${cx}" cy="${cy}" r="${on ? 6 : Math.max(2.6, Math.min(4.5, 6 * k))}" fill="#6d35e0" stroke="#fff" stroke-width="1.3"/>`;
      if (!cache) {
        const nom = chefs ? d[2] : d[1].replace(/^(la |le |les |l’)/, '').replace('La Réunion', 'Réunion'), L = vueD === 'numeros' ? [id] : coupe(nom), long = Math.max(...L.map((m) => m.length));
        if (mer) { const [a] = at(cadre[0] + 98, 0), [, b] = at(0, (cadre[1] + cadre[3]) / 2), l = 98 * k, T = Math.min(16, l / ((chefs ? 9 : 10) * .58)), ok = T >= 9.6, N = vueD === 'numeros' || !ok ? [id] : L; haut += ecris(a + l / 2, b, ok && N === L ? T : Math.min(18, l / 1.9), N); }
        else if (chefs) { const T = on ? 15 : 11.5, a = long * T * .58, yy = cy + 6 + T * .55 * L.length; if ((on || k > .5) && (libre(cx, yy, a, T * L.length + 1) || on)) haut += ecris(cx, yy, T, L); }
        else { // le nom s'il tient dans le département, sinon le numéro
          const large = (N, T) => Math.max(...N.map((m) => m.length)) * T * .56, T = Math.min(on ? 16 : Math.min(14.5, 9 + k * 8), n[2] * k * 1.04 / (long * .56)), T2 = Math.min(vueD === 'numeros' ? 15 : 13, Math.max(10, n[2] * k * .5));
          if (on && vueD !== 'numeros') libre(x, y, large(L, Math.max(14, T)), 15 * L.length), haut += ecris(x, y, Math.max(14, T), L); else if (vueD !== 'numeros' && T >= 10.5 && T * L.length < n[3] * k * .8 && libre(x, y, large(L, T), T * L.length)) haut += ecris(x, y, T, L); else if (on || (n[2] * k > 11 && libre(x, y, large([id], T2), T2))) haut += ecris(x, y, on ? 15 : T2, [id]);
        }
      }
      G[id] = `<g class="cible" data-id="${id}" tabindex="0" role="button" aria-label="${cache ? 'un département' : esc(d[1])}">${f}</g>`;
    }
    const voisins = VOISINS.map((p) => `<path d="${ch(p.split(' ').map((q) => { const [x, y] = q.split(','); return `${(x * 69).toFixed(1)},${y * 100}`; }).join(' '))}" fill="#d9d6ce" stroke="#d9d6ce" stroke-width="5"/>`).join('');
    const petits = loupe.map((id) => `<g data-id="${id}">${trait(id, forme(DEPTS_FORMES[id]), .5)}</g>`).join(''), dessus = [choisi, aide].filter((i) => DEPTS[i] && !DEPTS_LOUPE[i]);
    return [W, H, voisins + petits + ids.filter((i) => !dessus.includes(i) && !DEPTS_LOUPE[i]).map((i) => G[i]).join('') + dessus.map((i) => G[i]).join('') + cadres + [...loupe].sort((a, b) => (a === choisi || a === aide) - (b === choisi || b === aide)).map((i) => G[i]).join('') + haut];
  }
  function trace(debut) {
    const d = $('.defil-carte'); if (!d) return;
    const france = FR.includes(carte), w = d.clientWidth, h = d.clientHeight;
    const centre = (W, H, s, x0) => { const cx = debut ? null : (d.scrollLeft + w / 2) / d.scrollWidth, cy = debut ? null : (d.scrollTop + h / 2) / d.scrollHeight; d.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`; if (debut) d.scrollLeft = x0 - w / 2; else { d.scrollLeft = cx * d.scrollWidth - w / 2; d.scrollTop = cy * d.scrollHeight - h / 2; } };
    if (VUES[carte]) { const [W, H, s] = (REGIONS[carte] ? tracePays : traceDepts)(w, h); return centre(W, H, s, W / 2); }
    let [x0, x1, y0, y1, kx] = france ? [-9, 14.5, 41, 51.6, .69] : [-169.5, 190, -81, 84, 1];
    const juste = france ? Math.min(h / 10.6, w / (15.3 * .69)) : h / 165; if (france) { const m = (h / juste - 10.6) / 2; y0 -= m; y1 += m; } // toute la France est visible, de Brest à Strasbourg
    const k = juste * zoom, W = (x1 - x0) * kx * k, H = (y1 - y0) * k;
    const at = (x, y) => [(x - x0) * kx * k, (y1 - y) * k], P = (l) => l.map((p) => at(...p).map((n) => n.toFixed(1)).join(' ')).join('L');
    const terre = (s, f, st, lw = 1) => `<path d="M${P(s.split(' ').map((p) => p.split(',').map(Number)))}z" fill="${f}" stroke="${st}" stroke-width="${lw}"/>`;
    const g = (id, nom, html) => `<g class="cible" data-id="${esc(id)}" tabindex="0" role="button" aria-label="${esc(nom)}">${html}</g>`;
    const cache = !!defi && !defi.fini; let s = '';
    if (france) {
      s += VOISINS.map((p) => terre(p, '#d8cfb8', '#b0a488')).join('') + FRANCE.map((p) => terre(p, '#fbf0c8', '#6a5a3a', 1.6)).join('');
      const relief = carte === 'relief';
      for (const [n, [, pts, lab]] of Object.entries(FLEUVES)) { const on = choisi === n, l = `<path d="M${P(pts)}" fill="none" stroke="${on ? '#1b4a96' : '#4a9ad4'}" stroke-width="${relief ? on ? 7 : 4 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`; s += relief ? g(n, n, `<path d="M${P(pts)}" fill="none" stroke="#fff0" stroke-width="30"/>${l}<text x="${at(...lab)[0]}" y="${at(...lab)[1]}" font-size="14" style="fill:#1b4a96">${n}</text>`) : l; }
      for (const [n, [, pts]] of Object.entries(MONTS)) { const t = (q) => pts.map(([x, y]) => { const [a, b] = at(x, y); return `<path d="M${a - q} ${b + q * .7}L${a} ${b - q}L${a + q} ${b + q * .7}z" fill="${choisi === n ? '#5a3518' : '#a9825a'}" stroke="#fff"/>`; }).join(''); if (!relief) { s += t(5); continue; } const [mx, my] = n === 'les Alpes' ? at(8.05, 45.2) : n === 'le Massif central' ? at(2.1, 46.8) : at(pts.reduce((a, p) => a + p[0], 0) / pts.length, Math.min(...pts.map((p) => p[1]))); s += g(n, n, pts.map(([x, y]) => { const [a, b] = at(x, y); return `<circle cx="${a}" cy="${b}" r="17" fill="#fff0"/>`; }).join('') + t(11) + `<text x="${mx}" y="${my + 20}" font-size="14">${n.replace(/^les? /, '')}</text>`); }
      for (const [n, x, y] of MERS) { const [a, b] = at(x, y); s += `<text class="n" x="${a}" y="${b}" font-size="14" style="fill:#16427c;font-style:italic">${n.split(' ').map((m, i, t) => n.startsWith('la') ? (i ? '' : n) : `<tspan x="${a}" dy="${i ? 16 : 0}">${m}</tspan>`).join('')}</text>`; }
    } else {
      for (const [id, l] of Object.entries(CONTINENTS)) { const on = choisi === id, f = TERRES[id][0], f2 = on ? l.map((p) => terre(p, f, '#fff', 7)).join('') : ''; s += (carte === 'continents' ? g(id, cache ? 'un continent' : TERRES[id][3], f2 + l.map((p) => terre(p, f, '#5a4030', on ? 2 : .8)).join('') + (id === 'oceanie' || id === 'europe' ? `<circle cx="${at(...TERRES[id][1])[0]}" cy="${at(...TERRES[id][1])[1]}" r="28" fill="#fff0"/>` : '')) : l.map((p) => terre(p, f, '#5a4030', .8)).join('')); }
      if (carte === 'continents' && !cache) for (const t of Object.values(TERRES)) { const [a, b] = at(...t[1]), m = t[2].replace('Amérique du', 'Amérique|du').split('|'); s += `<text font-size="15" pointer-events="none">${m.map((x, i) => `<tspan x="${a}" y="${b + (i - (m.length - 1) / 2) * 16}">${x}</tspan>`).join('')}</text>`; }
      for (const [n, x, y] of [['Atlantique', -38, 28], ['Pacifique', -140, -8], ['Indien', 78, -27]]) { const [a, b] = at(x, y); s += `<text class="n" font-size="13" style="fill:#16427c;font-style:italic"><tspan x="${a}" y="${b}">océan</tspan><tspan x="${a}" y="${b + 14}">${n}</tspan></text>`; }
    }
    // pastilles : « ? », puis « ✓ » une fois découverte (jamais pendant le jeu) ; un rond doré aide après deux erreurs
    const R = france ? 14 : Math.max(9, Math.min(14, 5.6 * k)), pastille = (m, a, b) => { const v = !cache && etat.vu['c:' + m.id], aide = cache && defi.rate > 1 && defi.c.id === m.id; return `<circle cx="${a}" cy="${b}" r="${R + 5}" fill="${aide ? '#ffc53d' : '#fff0'}"/><circle class="halo" cx="${a}" cy="${b}" r="${R}" fill="${v ? '#fff' : '#1b4a96'}" stroke="${v ? '#1b4a96' : '#fff'}" stroke-width="2"/><text x="${a}" y="${b + 1}" font-size="${R * 1.35}" style="stroke:none;fill:${v ? '#1b4a96' : '#fff'}" pointer-events="none">${v ? '✓' : '?'}</text>`; };
    if (carte !== 'continents' && carte !== 'relief') for (const m of lieux()) {
      const [a, b] = at(m.x, m.y), on = choisi === m.id, nom = cache ? 'un lieu de la carte' : m.nom;
      s += carte === 'villes' || carte === 'capitales' ? g(m.id, nom, `<circle cx="${a}" cy="${b}" r="20" fill="#fff0"/><circle class="halo" cx="${a}" cy="${b}" r="${on ? 9 : 6.5}" fill="${on ? '#ffc53d' : '#6d35e0'}" stroke="#fff" stroke-width="2"/>${cache ? '' : `<text x="${a}" y="${b + 17}" font-size="13.5">${m.nom}</text>`}`)
        : on ? '' : g(m.id, cache || !etat.vu['c:' + m.id] ? 'un lieu à découvrir' : m.nom, pastille(m, a, b));
    }
    const pris = pastilles() && lieux().find((m) => m.id === choisi);
    if (pris) { const [a, b] = at(pris.x, pris.y); s += g(pris.id, pris.nom, `<circle class="halo" cx="${a}" cy="${b}" r="22" fill="#ffc53d" stroke="#16305f" stroke-width="1.5"/>${image(pris.im, a, b, 27)}`); }
    centre(W, H, s, at(france ? 2.35 : 25, 0)[0]);
  }
  function touche(id) {
    if (defi && !defi.fini) return repond(id);
    if (id.startsWith('x:')) { const [nom, txt] = AUTRES[id.slice(2)]; choisi = id; defi = null; trace(); pose($('.note'), note('🗺️', nom, '', txt, '<div class="rangee"><button class="or" id="defi">🎲 Où est… ?</button></div>')); return void ($('#defi').onclick = nouveauDefi); } // en gris : pas un pays à part
    choisi = id; defi = null; trace();
    const f = carte === 'relief' && (FLEUVES[id] ?? MONTS[id]), m = f ? { im: FLEUVES[id] ? '🏞️' : '🏔️', nom: id, txt: f[0] } : lieux().find((x) => x.id === id);
    vu('c:' + id); pose($('.note'), note(m.im, m.nom, '', m.txt, jouable() ? `<div class="rangee">${aFiche(m)}<button class="${m.p || DETAILS[m.id] ? '' : 'or'}" id="defi">🎲 Où est… ?</button></div>` : '', m.role)); if (jouable()) $('#defi').onclick = nouveauDefi;
  }
  function nouveauDefi() { const c = carte === 'departements' ? tireDept(defi?.c.id) : tire(REGIONS[carte] ? lieux().filter((m) => m.cl < 5 && !(vueE === 'capitales' && CAPITALE_DISCUTEE.includes(m.id))) : lieux(), 'Géographie', defi?.c.id); defi = { c, rate: 0 }; choisi = null; trace(); pose($('.note'), question()); }
  const question = () => {
    const c = defi.c, aide = 'Touche le bon endroit sur la carte. Tu peux la faire glisser.';
    if (REGIONS[carte] && vueE === 'drapeaux') return note(drapeau(c.p[2], 84), 'À quel pays est ce drapeau ?', '', 'Touche le pays sur la carte.');
    if (REGIONS[carte] && vueE === 'capitales') return note('🔎', `Où est ${c.p[3]} ?`, '', 'Touche le point de cette capitale.');
    if (carte === 'departements' && vueD === 'chefs') return note('🔎', `Où est ${c.chef} ?`, '', 'Touche le point de cette ville, ou son département.');
    if (carte === 'departements' && vueD === 'numeros') return note(c.im, `Quel est le département ${c.id} ?`, '', 'Touche le département qui porte ce numéro.');
    return note(REGIONS[carte] || ['continents', 'villes', 'capitales', 'departements'].includes(carte) ? '🔎' : c.im, `Où est ${c.nom} ?`.replace('Où est les', 'Où sont les'), '', aide);
  };
  const jaune = () => (defi.rate > 1 ? 'Regarde ce qui est en jaune.' : '');
  function repond(id) {
    const gris = id.startsWith('x:') && AUTRES[id.slice(2)], m = gris ? { nom: gris[0] } : lieux().find((x) => x.id === id);
    const dept = carte === 'departements', voir = () => { const d = $('.defil-carte'), a = d.getBoundingClientRect(), r = [...d.querySelectorAll('[data-id]')].findLast((g) => g.dataset.id === defi.c.id).getBoundingClientRect(); d.scrollLeft += r.x + r.width / 2 - a.x - a.width / 2; d.scrollTop += r.y + r.height / 2 - a.y - a.height / 2; };
    if (id === defi.c.id) { if (!defi.rate) { if (dept) vu(cleD() + id); else juge('Géographie', true); } defi.fini = true; choisi = id; vu('c:' + id); trace(); const cap = m.p && vueE === 'capitales'; gagne($('.note'), { sous: cap ? `C’est ${m.p[3]}.` : dept && vueD === 'chefs' ? `C’est ${m.chef}.` : `C’est ${m.nom}.`.replace('C’est les', 'Ce sont les'), ecoute: m.p ? m.im : '', texte: dept ? `${m.court} <b>Trouvés : ${trouves()} sur 101.</b>` : m.txt, boutons: `<button class="or" id="defi">Encore un</button>${aFiche(m)}<button id="stop">Explorer</button>`, role: cap ? `Capitale ${du(m.nom)}` : dept && vueD === 'chefs' ? maj(m.nom) : m.role ?? '' }); $('#defi').onclick = nouveauDefi; $('#stop').onclick = () => { defi = choisi = null; trace(); accueilCarte(); }; return; }
    if (!defi.rate++ && !dept) juge('Géographie', false); if (pastilles() || dept || REGIONS[carte]) { trace(); if (defi.rate > 1) voir(); }
    const ici = dept ? `${vueD === 'chefs' ? `Ici, c’est ${m.chef}.` : vueD === 'numeros' ? `Ici, c’est ${m.nom}, numéro ${m.id}.` : `Ici, c’est ${m.nom}.`} ${defi.rate > 1 ? 'Essaie celui qui est entouré de jaune.' : 'Cherche encore.'}`.replace('c’est les', 'ce sont les') : !gris && REGIONS[carte] && vueE === 'capitales' ? `Ici, c’est ${m.p[3]}, en ${m.nom}.`.replace(/, en (le |les |la |l’|)/, ' (').replace(/\.$/, `). ${jaune() || 'Cherche encore.'}`) : `Ici, c’est ${m.nom}. ${REGIONS[carte] && jaune() ? jaune() : REGIONS[carte] && vueE !== 'pays' ? 'Cherche encore.' : pastilles() && defi.rate > 1 ? 'Essaie le rond entouré de jaune.' : `Cherche encore ${defi.c.nom}.`}`.replace('c’est les', 'ce sont les');
    pose($('.note'), question()); const q = $('.note h2').textContent, im = $('.note .im')?.innerHTML ?? ''; perdu($('.note'), { sous: q, texte: ici, ecoute: im.includes('<svg') ? `<span class="im">${im}</span>` : '' });
  }

  // ---------------------------------------------------------------- fiche détaillée (monument, pays, élément de la frise)
  function fermeFiche() { const g = $('.grande-fiche'); if (!g) return false; g.remove(); [...vue.children].forEach((e) => (e.inert = false)); Speech.stop(); return true; }
  function ouvreFiche(id) {
    const pays = TOUS[id], chez = pays ? regionsDe(id) : [], x = FRISE.find((f) => f.nom === id); let D = DETAILS[id] ?? {}; if (D.de) D = DETAILS[D.de];
    const lieu = [...MONDE.monuments, ...VISITES].find((m) => m[4] === id), nom = maj(pays ? pays[1] : id), role = pays ? `Pays ${chez.map((r) => REGIONS[r].de).join(' et ')}` : x?.role ?? D.role;
    const faits = pays ? [['Capitale', pays[3]], ['Habitants', pays[5]], ['Langue', pays[6]], ['Monnaie', pays[7]], ...(chez.includes('europe') ? [['Union européenne', pays[4] ? 'oui' : 'non']] : [])] : D.t ?? [];
    const intro = pays ? '' : x ? `${x.txt}` : lieu?.[5] ?? '', wiki = (D.w ?? pays?.[9] ?? nom.replace(/^(La |Le |Les |L’)/, '')).replace(/’/g, "'");
    const url = (b, t) => `https://fr.${b}.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`, P = pays ? null : PHOTOS[D.p] ?? PHOTOS[id];
    const art = P ? `<div class="photos">${P.map(([f, leg, qui, lic, licu, page, pw, ph]) => `<figure><img src="${IMG}apprendre/photos/${f}.webp" width="${pw}" height="${ph}" alt="${esc(leg)}" loading="lazy"${pw < ph * 1.15 ? ' class="haute"' : ''}><figcaption><b>${leg}</b><small>Image : <a href="${page}" target="_blank" rel="noopener">${esc(qui)}</a>, <a href="${licu}" target="_blank" rel="noopener">${lic}</a></small></figcaption></figure>`).join('')}</div>${P.length > 1 ? `<p class="suite">${P.map((_, i) => `<button data-photo="${i}" aria-label="Image ${i + 1}" aria-current="${!i}"></button>`).join('')}</p>` : ''}` : pays ? `<div class="embleme">${drapeau(pays[2], 240)}</div>` : `<div class="embleme">${x?.im ?? lieu?.[3] ?? ''}</div>`;
    const g = document.createElement('article'); g.className = 'grande-fiche'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', nom);
    g.innerHTML = `<div class="gauche" data-im="${esc(x?.im ?? lieu?.[3] ?? '🖼️')}">${art}</div><div class="droite"><div class="haut"><div><h2>${nom}</h2><span class="role">${role ?? ''}</span></div>${ecoute([nom, role, intro, D.h, D.s ?? pays?.[8]].filter(Boolean).join('. ').replace(/\.\./g, '.'))}</div>${x ? `<p class="fait"><b>${maj(an(x.an))}${x.an > -5000 ? `, ${ilya(x.an)}` : ''} :</b> ${x.fait}.</p>` : ''}${intro ? `<p>${intro}</p>` : ''}<dl>${faits.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${D.h ? `<p>${D.h}</p>` : ''}${D.s || pays ? `<p class="sais"><b>💡 Le savais-tu ?</b> ${D.s ?? pays[8]}</p>` : ''}<div class="liens"><b>Pour en lire plus</b><div class="rangee"><a href="${url('vikidia', (D.v ?? pays?.[10] ?? wiki).replace(/’/g, "'"))}" target="_blank" rel="noopener">Vikidia, pour les 8 à 13 ans</a><a href="${url('wikipedia', wiki)}" target="_blank" rel="noopener">Wikipédia</a></div></div><div class="rangee"><button class="or" data-ferme>‹ Retour</button></div></div>`;
    [...vue.children].forEach((e) => (e.inert = true)); vue.append(g); const ph = g.querySelector('.photos');
    if (ph) { const bt = [...g.querySelectorAll('[data-photo]')]; bt.forEach((b, i) => (b.onclick = () => ph.scrollTo({ left: i * ph.clientWidth, behavior: 'smooth' }))); ph.onscroll = () => bt.forEach((b, i) => b.setAttribute('aria-current', i === Math.round(ph.scrollLeft / ph.clientWidth))); }
    g.querySelector('[data-ferme]').focus({ preventScroll: true });
  }
  fond.addEventListener('click', (e) => { const b = e.target.closest('[data-fiche]'); if (b) ouvreFiche(b.dataset.fiche); else if (e.target.closest('[data-ferme]')) fermeFiche(); });

  // ---------------------------------------------------------------- album des drapeaux du monde, et son jeu
  let coin = 'tous';
  const duCoin = () => Object.entries(coin === 'tous' ? TOUS : { ...REGIONS[coin].pays, ...REGIONS[coin].petits });
  function album() {
    const choix = [['tous', 'Tous'], ...Object.entries(REGIONS).map(([r, x]) => [r, x.nom.replace(/^l’/, '').replace('Amérique', 'Am.')])];
    const nu = (n) => n.replace(/^(la |le |les |l’)/, ''), l = duCoin().sort((a, b) => nu(a[1][1]).localeCompare(nu(b[1][1]), 'fr'));
    vue.innerHTML = `<div class="barre coins">${choix.map(([k, n]) => `<button data-coin="${k}" aria-pressed="${k === coin}">${n}</button>`).join('')}</div><div class="defile"><div class="album">${l.map(([id, p]) => `<button data-fiche="${id}" aria-label="${esc(p[1])}"><span>${drapeau(p[2], 88)}</span><b>${maj(nu(p[1]))}</b></button>`).join('')}</div></div><div class="bas"><button class="or" id="devine">🎲 À quel pays est ce drapeau ?</button></div>`;
    vue.querySelectorAll('[data-coin]').forEach((b) => (b.onclick = () => { coin = b.dataset.coin; const x = $('.coins').scrollLeft; album(); $('.coins').scrollLeft = x; }));
    vue.querySelectorAll('.album [data-fiche]').forEach((b) => b.addEventListener('click', () => vu('c:' + b.dataset.fiche)));
    $('#devine').onclick = () => devine();
  }
  function devine(avant) {
    const l = duCoin().filter(([, p]) => p[0] < 5).map(([id, p]) => ({ id, cl: p[0], p })), c = tire(l, 'Géographie', avant), sosies = SOSIES.filter((s) => s.includes(c.id)).flat();
    const autres = melange(l.filter((x) => x.id !== c.id && !sosies.includes(x.id))).sort((a, b) => Math.abs(a.cl - c.cl) - Math.abs(b.cl - c.cl)).slice(0, 3); let faux = 0;
    vue.innerHTML = `<div class="jeu devine"><p class="message">À quel pays est ce drapeau ?</p><div class="grand-drapeau">${drapeau(c.p[2], 260)}</div><div class="choix">${melange([c, ...autres]).map((x) => `<button class="mot" data-r="${x.id}">${maj(x.p[1])}</button>`).join('')}</div><div class="rangee"><button id="album">Tous les drapeaux</button></div></div>`;
    $('#album').onclick = album;
    vue.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => {
      if (b.dataset.r !== c.id) { if (!faux++) juge('Géographie', false); b.classList.add('non'); b.disabled = true; return encore($('.message'), `Le drapeau ${du(TOUS[b.dataset.r][1])} est différent.`); }
      if (!faux) juge('Géographie', true); vu('c:' + c.id); $('.message').textContent = 'À quel pays est ce drapeau ?'; $('.jeu>.rangee').remove();
      gagne($('.choix'), { sous: `C’est le drapeau ${du(c.p[1])}.`, texte: `Capitale : ${c.p[3]}. ${c.p[8]}`, boutons: `<button class="or" id="suite">Encore un</button><button data-fiche="${c.id}">📖 La fiche</button><button id="album">Tous les drapeaux</button>` });
      $('#suite').onclick = () => devine(c.id); $('#album').onclick = album;
    }));
  }

  // ---------------------------------------------------------------- mots
  let langue = 'fr', jeuMots = 'familles', rang = 0;
  function mots() {
    const mat = langue === 'en' ? 'Anglais' : 'Français', n0 = niveau(mat), rg = (x) => (x.cl <= n0 ? n0 - x.cl : 10 + x.cl); if (!rang || !mots.l) mots.l = [...FAMILLES[langue]].sort((a, b) => rg(a) - rg(b));
    if (voulu) mots.l.sort((a, b) => (b.m === voulu) - (a.m === voulu));
    const L = mots.l, en = langue === 'en';
    if (jeuMots === 'contraires') return contraires();
    voulu = null;
    const F = L[rang % L.length], n = F.mots.length, pos = [[22, 40], [78, 40], [25, 66], [75, 66], [50, 53]].slice(0, n); let fait = 0, faux = 0;
    vue.innerHTML = `<div class="jeu"><div class="rangee"><p class="message"><b>${F.t ? `Le thème : ${F.m}, ${F.f}.` : en ? `La famille de « ${F.m} », ${F.f}.` : `La famille de « ${F.m} ».`}</b> Touche les mots qui vont dans l’arbre. Attention, il y a un intrus.</p>${ecoute(F.m, langue)}</div>
  <div class="cote" style="flex:1;display:${matchMedia('(orientation:landscape) and (min-width:600px)').matches ? 'grid' : 'flex'};flex-direction:column;gap:12px"><div class="arbre"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 90q50-10 100 0v10H0z" fill="#9ccf7e"/><path d="M44 96q4-20 3-50h6q-1 30 3 50z" fill="#8a5c33"/><path d="M49 64Q40 54 24 42M51 64Q60 54 76 42M49 80Q40 74 26 67M51 80Q60 74 74 67" stroke="#8a5c33" stroke-width="2.2" fill="none"/><ellipse cx="50" cy="40" rx="47" ry="36" fill="#6cb562" opacity=".45"/></svg><span class="feuille" style="left:50%;top:18%;border:0;background:none;font-size:46px">${F.im}</span>${pos.map(([x, y]) => `<span class="feuille vide" style="left:${x}%;top:${y}%">?</span>`).join('')}<span class="feuille tronc" style="left:50%;top:88%">${F.m}</span></div>
  <div class="choix">${melange([...F.mots.map((m) => [...m, 1]), [...F.non, 0]]).map(([m, s, b]) => `<button class="mot" data-m="${esc(m)}" data-s="${esc(s)}" data-b="${b}">${m}</button>`).join('')}</div></div>
  <div class="rangee"><button id="suite" class="or">Autre famille</button></div></div>`;
    const msg = $('.message'); msg.style.minHeight = `${Math.max(84, msg.offsetHeight)}px`; // l'arbre ne bouge pas
    const suite = () => { rang++; mots(); };
    vue.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => {
      const { m, s } = b.dataset; dire(m, langue);
      if (b.dataset.b === '0') { if (!faux++) juge(mat, false); b.classList.add('non'); encore(msg, s, 'C’est l’intrus !'); return; }
      if (b.disabled) return; b.disabled = true; b.classList.add('bon'); b.innerHTML = `${m}<small>${s}</small>`;
      const f = vue.querySelectorAll('.feuille.vide')[0]; f.textContent = m; f.classList.remove('vide'); fait++;
      if (fait < n) msg.innerHTML = `<b>${maj(m)}</b> : ${s}.`;
      else { msg.innerHTML = `<b>${F.t ? `Le thème : ${F.m}, ${F.f}.` : en ? `La famille de « ${F.m} », ${F.f}.` : `La famille de « ${F.m} ».`}</b>`; vue.querySelector('.jeu>.rangee:last-child').remove(); gagne($('.choix'), { sous: 'L’arbre est complet.', texte: `<b>${maj(m)}</b> : ${s}.<br>L’intrus était « ${F.non[0]} ». ${F.non[1]}`, boutons: '<button class="or" id="suite">Autre famille</button>' }); $('#suite').onclick = suite; }
      if (fait === n && !faux) juge(mat, true);
      if (fait === n) vu(`m:${langue}:${F.m}`);
    }));
    $('#suite').onclick = suite;
  }
  const choisis = (l) => { const x = voulu && CONTRAIRES[langue].find((c) => c[2] === voulu || c[4] === voulu || sansArticle(c[2]) === voulu || sansArticle(c[4]) === voulu); voulu = null; return [...(x ? [x] : []), ...melange(l.filter((c) => c !== x))].slice(0, 4); };
  const sansArticle = (m) => m.replace(/^(la |le |les |l’)/, '');
  function contraires() {
    const en = langue === 'en', mat = en ? 'Anglais' : 'Français', l = pourJeu(CONTRAIRES[langue], mat), recents = l.slice(-8), p = choisis(recents.length >= 4 ? recents : l); let main = null, fait = 0, faux = 0;
    const cartes = melange(p.flatMap((x, i) => [[i, x[1], x[2]], [i, x[3], x[4]]]));
    vue.innerHTML = `<div class="jeu"><div class="rangee"><p class="message"><b>Chaque mot a son contraire.</b> Touche un mot, puis son contraire${en ? '. Chaque mot se prononce' : ''}.</p></div><div class="choix large">${cartes.map(([i, im, m]) => `<button class="mot" data-p="${i}" data-m="${esc(m)}"><span style="font-size:34px">${im}</span><br>${m}</button>`).join('')}</div><div class="rangee"><button id="suite" class="or">D’autres mots</button></div></div>`;
    const msg = $('.message');
    vue.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
      dire(b.dataset.m, langue); if (b.classList.contains('bon')) return;
      if (!main || main === b) { b.classList.toggle('pris'); main = main ? null : b; return; }
      const a = main; main = null; a.classList.remove('pris');
      if (a.dataset.p === b.dataset.p) { a.classList.add('bon'); b.classList.add('bon'); fait++; if (fait === 4 && faux < 2) juge(mat, true); const x = p[b.dataset.p]; msg.innerHTML = `<b>${maj(x[2])} et ${x[4]}</b> : ce sont des contraires.${en ? ` En français : ${x[5]}.` : ''}`; if (fait === 4) { vue.querySelectorAll('.jeu>.rangee').forEach((x) => x.remove()); gagne($('.choix'), { sous: 'Tout est trouvé.', texte: `<ul class="paires">${p.map((x) => `<li>${x[1]} ${x[2]} <b>↔</b> ${x[4]} ${x[3]}${en ? `<small>${x[5]}</small>` : ''}</li>`).join('')}</ul>`, boutons: '<button class="or" id="suite">D’autres mots</button>' }); $('#suite').onclick = mots; } }
      else { if (++faux === 3) juge(mat, false); for (const c of [a, b]) { c.classList.add('non'); setTimeout(() => c.classList.remove('non'), 700); } encore(msg, `« ${a.dataset.m} » et « ${b.dataset.m} » ne sont pas des contraires.`); }
    }));
    $('#suite').onclick = mots;
  }

  // ---------------------------------------------------------------- tables
  let op = null, chasse = null;
  function tables() {
    const f = (a, b) => (op === '×' ? a * b : a + b);
    vue.innerHTML = `<div class="duo"><div class="scene plein"><div class="grille"><button class="tete" disabled>${op}</button>${[...Array(10)].map((_, i) => `<button class="tete" data-t="${i + 1}" aria-label="table de ${i + 1}">${i + 1}</button>`).join('')}${[...Array(10)].map((_, a) => `<button class="tete" data-t="${a + 1}" aria-label="table de ${a + 1}">${a + 1}</button>` + [...Array(10)].map((_, b) => `<button data-a="${a + 1}" data-b="${b + 1}" aria-label="${a + 1} ${op} ${b + 1}">${f(a + 1, b + 1)}</button>`).join('')).join('')}</div></div><div class="note" aria-live="polite"></div></div>`;
    const cases = [...vue.querySelectorAll('[data-a]')], N = $('.note');
    montre = (a, b) => {
      cases.forEach((c) => { const x = +c.dataset.a, y = +c.dataset.b; c.classList.toggle('voie', (x === a && y <= b) || (y === b && x <= a)); c.classList.toggle('ici', x === a && y === b); });
      const r = f(a, b); let d = '';
      // des points à compter : a lignes de b pour la multiplication, deux paquets pour l'addition
      if (op === '×') for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) d += `<circle cx="${j * 11 + 6}" cy="${i * 11 + 6}" r="4.4" fill="${i % 2 ? '#2f66c2' : '#ee8a3c'}"/>`;
      else for (let i = 0; i < r; i++) d += `<circle cx="${(i % 10) * 11 + 6}" cy="${(i / 10 | 0) * 11 + 6}" r="4.4" fill="${i < a ? '#ee8a3c' : '#2f66c2'}"/>`;
      const w = (op === '×' ? b : Math.min(10, r)) * 11 + 1, h = (op === '×' ? a : Math.ceil(r / 10)) * 11 + 1;
      const lu = op === '×' ? `${a} fois ${b}, ${r}` : `${a} plus ${b}, ${r}`;
      pose(N, `<div class="haut"><div><h2>${a} ${op} ${b} = ${r}</h2><p>${op === '×' ? `${a} ligne${a > 1 ? 's' : ''} de ${b}.` : `${a} et encore ${b}.`}${a !== b ? ` ${b} ${op} ${a}, c’est pareil : ${r}.` : op === '×' ? ' C’est un carré !' : ` C’est le double de ${a}.`}</p></div>${ecoute(lu)}</div><div class="points"><svg viewBox="0 0 ${w} ${h}" height="${Math.min(112, h * 2)}" role="img" aria-label="${r} points">${d}</svg></div>`);
    };
    if (chasse) {
      const reste = cases.filter((c) => +c.textContent === chasse), total = reste.length; let n = 0, faux = 0;
      cases.forEach((c) => (c.textContent = '')); // on cherche le calcul, pas le nombre écrit
      const dis = (t) => n === total ? gagne(N, { sous: `Tu as trouvé tous les ${chasse}.`, texte: t.replace('Oui, ', ''), boutons: '<button class="or" id="autre">Un autre nombre</button>' }) : pose(N, `<div class="haut"><span class="im">🔎</span><div><h2>Trouve ${chasse}</h2><span class="date">${n} sur ${total}</span></div></div><p>${t}</p>`);
      dis(`Touche toutes les cases dont le résultat est ${chasse}. Regarde les nombres bleus en haut et à gauche.`);
      cases.forEach((c) => (c.onclick = () => { if (c.classList.contains('trouve')) return; const a = +c.dataset.a, b = +c.dataset.b, r = f(a, b); c.textContent = r; if (r === chasse) { c.classList.add('trouve'); n++; dis(n === total ? `Oui, ${a} ${op} ${b} = ${r}.` : `Oui, ${a} ${op} ${b} = ${r}. Il en reste ${total - n}.`); if (n === total && faux < 2) juge('Calcul', true); if (n === total) $('#autre').onclick = () => { chasse = cible(); tables(); }; } else { if (++faux === 3) juge('Calcul', false); c.classList.add('rate'); perdu(N, { sous: `${a} ${op} ${b} = ${r}`, texte: `${r < chasse ? 'C’est trop petit.' : 'C’est trop grand.'} Cherche ${chasse}. Trouvés : ${n} sur ${total}.` }); setTimeout(() => { c.classList.remove('rate'); c.textContent = ''; }, 1400); } }));
      vue.querySelectorAll('[data-t]').forEach((b) => (b.disabled = true));
      return;
    }
    cases.forEach((c) => (c.onclick = () => montre(+c.dataset.a, +c.dataset.b)));
    vue.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { const t = +b.dataset.t; cases.forEach((c) => { c.classList.remove('ici'); c.classList.toggle('voie', +c.dataset.a === t); }); const s = [...Array(10)].map((_, i) => f(t, i + 1)); pose(N, `<div class="haut"><div><h2>La table de ${t}</h2><p>${op === '×' ? `On avance de ${t} en ${t} :` : 'On avance de 1 en 1 :'} ${s.join(', ')}.</p></div>${ecoute(`La table de ${t}. ${s.map((r, i) => `${t} ${op === '×' ? 'fois' : 'plus'} ${i + 1}, ${r}`).join('. ')}`)}</div>`); }));
    montre(3, 4);
  }
  const cible = () => { const l = op === '×' ? [[6, 8, 10, 12], [6, 8, 10, 12, 16, 20], [12, 18, 20, 24, 30, 36], [18, 24, 36, 40, 56, 63, 72], [24, 36, 40, 42, 48, 54, 56, 63, 72]][niveau('Calcul')] : [[5, 6, 7, 8, 9], [8, 9, 10, 11, 12], [11, 12, 13, 14, 15], [13, 14, 15, 16], [14, 15, 16, 17]][niveau('Calcul')]; return melange(l.filter((x) => x !== chasse))[0]; };

  // ---------------------------------------------------------------- fiches
  function fiches() {
    vue.innerHTML = `<div class="defile"><div class="liste">${FICHES.map((f) => `<button class="tuile" data-va="fiche-${f.id}"><span class="art"><svg viewBox="0 20 400 220" preserveAspectRatio="xMidYMid slice">${SCENES[f.id]()}</svg></span><b>${f.nom}</b><small>${f.mat}${etat.vu['fiche:' + f.id] ? '<i>Terminée ⭐</i>' : ''}</small></button>`).join('')}</div></div>`;
  }
  function fiche(F) {
    const faits = new Set(); let la = -1;
    vue.innerHTML = `<div class="duo dessinee"><div class="scene" style="background:#0b1d3b"><svg class="dessin" viewBox="0 0 400 260"><svg width="400" height="260">${SCENES[F.id]()}</svg><g id="ronds"></g></svg></div><div class="note" aria-live="polite">${note(F.im, F.nom, '', F.intro)}</div></div>`;
    const R = $('#ronds'), N = $('.note');
    const ronds = () => (R.innerHTML = F.points.map(([x, y, n], i) => `<g class="cible pastille ${faits.has(i) ? 'vu' : ''} ${la === i ? 'la' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${n}"><circle cx="${x}" cy="${y}" r="24" style="fill:#fff0;stroke:none"/><circle class="halo" cx="${x}" cy="${y}" r="14"/><text x="${x}" y="${y + 1}">${i + 1}</text></g>`).join(''));
    ronds();
    R.onclick = (e) => { const g = e.target.closest('[data-i]'); if (!g) return; la = +g.dataset.i; faits.add(la); ronds(); const [, , n, t] = F.points[la], tout = faits.size === F.points.length; pose(N, note(F.im, n, '', t, tout ? '<div class="rangee"><button class="or" id="q">🎲 La petite question</button></div>' : `<p class="date">${faits.size} sur ${F.points.length}</p>`)); if (tout) $('#q').onclick = pose1; };
    const pose1 = () => { let faux = 0; const [q, c] = F.q; pose(N, `<h2 style="font-size:19px">${q}</h2><div class="rangee" style="gap:9px">${melange(c).map((x) => `<button data-r="${esc(x)}">${x}</button>`).join('')}</div>`); N.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { if (b.dataset.r !== c[0]) { if (!faux++) juge(F.mat, false); b.classList.add('non'); if (!N.querySelector('.message')) N.querySelector('.rangee').insertAdjacentHTML('beforebegin', '<p class="message"></p>'); return encore(N.querySelector('.message'), 'Essaie une autre réponse.'); } if (!faux) juge(F.mat, true); vu('fiche:' + F.id); gagne(N, { sous: 'Tu gagnes l’étoile de la fiche ⭐', texte: `C’était bien « ${c[0]} ».`, boutons: `<button class="or" data-va="fiches">Une autre fiche</button>${onQuiz ? '<button id="trois">🦉 Trois questions du Quiz</button>' : ''}` }); if (onQuiz) $('#trois').onclick = () => onQuiz(F); })); };
  }

  // ---------------------------------------------------------------- côté parents (proposition)
  function parents() {
    vue.innerHTML = `<div class="defile"><div class="guide"><img src="${hibou}" alt=""><p>${esc(nom)} ne voit jamais ces niveaux. Ils servent aux jeux d’Apprendre et aux questions du Quiz ; tout le reste est visible à tout âge.</p></div><div class="niveaux">${Object.entries(MATIERES).map(([m, i]) => `<article><span>${i}</span><div><h2>${m}</h2><p>Niveau <b>${CLASSES[niveau(m)]}</b></p><div class="marches">${CLASSES.map((c, k) => `<i class="${k <= niveau(m) ? 'plein' : ''}"></i>`).join('')}</div><small>${etat.suite[m]?.length ? `${etat.suite[m].filter(Boolean).length} bonnes réponses sur les ${etat.suite[m].length} dernières` : 'Pas encore de réponse'}</small></div><div class="regle"><button data-n="1" data-m="${m}" aria-label="Monter ${m}" ${niveau(m) > 3 ? 'disabled' : ''}>+</button><button data-n="-1" data-m="${m}" aria-label="Baisser ${m}" ${niveau(m) < 1 ? 'disabled' : ''}>−</button></div></article>`).join('')}</div><p class="aide">Le niveau de départ vient de l’âge du profil. Trois bonnes réponses de suite dans une matière : il monte. Trois mauvaises de suite : il redescend.</p></div>`;
    vue.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const m = b.dataset.m, y = $('.defile').scrollTop; etat.niv[m] = Math.max(0, Math.min(4, etat.niv[m] + +b.dataset.n)); etat.serie[m] = 0; garde(); parents(); $('.defile').scrollTop = y; }));
  }

  // ---------------------------------------------------------------- écrans de choix : on choisit ici, puis le contenu s'ouvre sans autre bouton de tri
  const SEA = 'style="background:#7ec4ec"', dessin = (v, h, mode = 'meet') => [`<svg viewBox="${v}" preserveAspectRatio="xMidYMid ${mode}">${h}</svg>`, SEA], emo = (c, ...l) => [l.map((e) => `<span>${e}</span>`).join(''), `style="background:${c}"`];
  // une petite carte colorée : les points sont arrondis, les voisins restent collés
  const petite = (formes, ids, pas, teinte) => ids.map((id) => `<path d="${formes[id].flatMap((q) => q.split('|').slice(0, 1)).map((q) => { const l = []; for (const p of q.split(' ')) { const [x, y] = p.split(','), m = `${Math.round(x / pas) * pas} ${-Math.round(y / pas) * pas}`; if (m !== l.at(-1)) l.push(m); } return l.length > 3 ? `M${l.join('L')}z` : ''; }).join('')}" fill="${teinte(id)}" stroke="#6a5a3a" stroke-width="${pas / 3}"/>`).join('');
  const terreFr = (plus) => { const P = (p) => `${(p[0] * 69).toFixed(0)} ${(-p[1] * 100).toFixed(0)}`; return dessin('-360 -5120 1030 860', `${FRANCE.map((l) => `<path d="M${l.split(' ').map((p) => P(p.split(',').map(Number))).join('L')}z" fill="#fbf0c8" stroke="#6a5a3a" stroke-width="8"/>`).join('')}${plus(P)}`); };
  const monde = () => dessin('40 0 250 120', Object.entries(CONTINENTS).map(([id, l]) => l.map((q) => `<path d="M${q.split(' ').map((p) => { const [x, y] = p.split(','); return `${(+x + 169.5).toFixed(1)} ${(84 - y).toFixed(1)}`; }).join('L')}z" fill="${TERRES[id][0]}"/>`).join('')).join(''), 'slice');
  const drapeauxArt = (...l) => emo('#cfe3f7', ...l.map((c) => drapeau(c, 50)));
  const C_ = (l) => l.map((n) => 'c:' + n), noms4 = (k) => C_(MONDE[k].map((m) => m[4])), friseDe = (g) => FRISE.filter((x) => !g || x.g === g).map((x) => 'f:' + x.nom), famDe = (l) => FAMILLES[l].map((x) => `m:${l}:${x.m}`);
  // clé : [titre de la page, nom sur la tuile, dessin, ce qui se découvre]
  const CHOIX = {
    frise: [['', [
      ['tout', 'La frise du temps', 'Toute la frise', () => [`<svg viewBox="0 8 230 104" preserveAspectRatio="xMidYMid meet" style="overflow:visible;background:#fff4d8"><path d="M-400 82h500v16h-500z" fill="${PERIODES[0].c}"/><path d="M100 82h500v16H100z" fill="${PERIODES[4].c}"/>${PERIODES.map((p, i) => `<path d="M${i * 46} 82h46v16h-46z" fill="${p.c}"/>${i % 2 ? '' : `<text class="e" x="${[36, 0, 115, 0, 194][i]}" y="42" font-size="44">${['🦣', '', '🏰', '', '🚀'][i]}</text><path d="M${i * 46 + 23} 70v20" stroke="${p.c}" stroke-width="4"/>`}`).join('')}</svg>`, ''], () => friseDe('')],
      ['p', 'Personnages', 'Personnages', () => emo('#f3dfb4', '🤴', '👸', '👩‍🔬'), () => friseDe('p')],
      ['i', 'Inventions', 'Inventions', () => emo('#cfe3f7', '🔥', '💡', '🚂'), () => friseDe('i')],
      ['e', 'Événements', 'Événements', () => emo('#e3dcf7', '📜', '🗳️', '🌕'), () => friseDe('e')]]]],
    cartes: [['🌍 Le monde', [
      ['continents', 'Continents', 'Continents', monde, () => C_(Object.keys(TERRES))],
      ['animaux', 'Animaux', 'Animaux', () => emo('#dff0d4', '🦒', '🐧', '🐼'), () => noms4('animaux')],
      ['monuments', 'Monuments', 'Monuments', () => emo('#f3dfb4', '🗽', '🗿', '🕌'), () => noms4('monuments')],
      ['capitales', 'Capitales', 'Capitales', () => emo('#cfe3f7', '🏙️', '📍'), () => noms4('capitales')]]],
    ['🗺️ Les pays', Object.entries(REGIONS).map(([r, { nom, de, pays, boite: b }]) => [r, `Pays ${de}`, maj(nom), () => dessin(`${b[0]} ${-b[3]} ${b[1] - b[0]} ${b[3] - b[2]}`, petite(CARTES[r].formes, Object.keys(pays), r === 'europe' ? 30 : 60, (i) => TEINTES[couleursDe(r)[i]])), () => C_(Object.keys(pays))])],
    ['🇫🇷 La France', [
      ['departements', 'Départements', 'Départements', () => dessin('-360 -5120 1030 860', petite(DEPTS_FORMES, Object.keys(DEPTS).filter((i) => i.length < 3), 10, (id) => TEINTES[DEPTS[id][5]])), () => C_(Object.keys(DEPTS))],
      ['villes', 'Villes de France', 'Villes', () => terreFr((P) => Object.values(VILLES).map((v) => { const [x, y] = P([v[1], v[2]]).split(' '); return `<circle cx="${x}" cy="${y}" r="26" fill="#6d35e0" stroke="#fff" stroke-width="8"/>`; }).join('')), () => C_(Object.keys(VILLES))],
      ['visites', 'France à visiter', 'Lieux à visiter', () => emo('#f2c3da', '🏰', '🌋', '🏖️'), () => C_(VISITES.map((m) => m[4]))],
      ['relief', 'Fleuves et monts', 'Fleuves et monts', () => terreFr((P) => Object.values(FLEUVES).map((l) => `<path d="M${l[1].map(P).join('L')}" fill="none" stroke="#2f7fc4" stroke-width="20" stroke-linejoin="round"/>`).join('') + Object.values(MONTS).map((m) => m[1].map((p) => { const [x, y] = P(p).split(' ').map(Number); return `<path d="M${x - 42} ${y + 30}L${x} ${y - 42}L${x + 42} ${y + 30}z" fill="#a9825a" stroke="#fff" stroke-width="6"/>`; }).join('')).join('')), () => C_([...Object.keys(FLEUVES), ...Object.keys(MONTS)])]]]],
    drapeaux: [['', [['monde', 'Drapeaux du monde', 'Drapeaux du monde', () => drapeauxArt('br', 'jp', 'fr', 'ke', 'ca')]]]],
    mots: [['🇫🇷 En français', [
      ['fr-familles', 'Familles de mots', 'Familles', () => emo('#dff0d4', '🌳'), () => famDe('fr')],
      ['fr-contraires', 'Contraires', 'Contraires', () => emo('#ffe0c2', '☀️', '🌙')],
      ['verbes', '', 'Conjugaison', () => emo('#cfe3f7', '⚙️', '✏️'), idsVerbes],
      ['train', '', 'Le train des phrases', () => emo('#e3dcf7', '🚂', '🚃'), idsTrain]]],
    ['🇬🇧 En anglais', [
      ['en-familles', 'Mots anglais', 'Familles', () => emo('#dff0d4', '🌳'), () => famDe('en')],
      ['en-contraires', 'Contraires anglais', 'Contraires', () => emo('#ffe0c2', '☀️', '🌙')],
      ['maison', '', 'La maison', () => emo('#f3dfb4', '🏠', '🐱'), idsMaison]]]],
    tables: [['👀 Explorer la table', [
      ['add', 'Addition', 'Addition', () => emo('#ffe0c2', '➕')],
      ['mul', 'Multiplication', 'Multiplication', () => emo('#cfe3f7', '✖️')]]],
    ['🎲 La chasse aux nombres', [
      ['chasse-add', 'La chasse', 'Addition', () => emo('#ffe0c2', '🔎', '➕')],
      ['chasse-mul', 'La chasse', 'Multiplication', () => emo('#cfe3f7', '🔎', '✖️')]]]],
  };
  // les maths : les tables, puis les trois thèmes de maths.js, chacun avec son écran de choix
  const THEMES = maths({ vue, juge, niveau, dire, vu, gagne, perdu, encore }), dans = (fond, d) => () => [`<span class="md">${d()}</span>`, `style="background:${fond}"`];
  CHOIX.maths = [['', [['tables', 'Les tables', 'Les tables', () => emo('#dfe6fb', '➕', '✖️')], ...Object.entries(THEMES).map(([k, [titre, fond, d]]) => [k, titre, titre, dans(fond, d)])]]];
  for (const [k, [titre, fond, , l]] of Object.entries(THEMES)) CHOIX[k] = [['', l.map(([c, n, d]) => [c, titre, n, dans(fond, d)])]];
  const menu = (page) => () => { vue.innerHTML = `<div class="defile">${CHOIX[page].map(([titre, l]) => `${titre ? `<h2 class="groupe">${titre}</h2>` : ''}<div class="tuiles choisir c-${page}">${l.map(([k, , nom, art, ids], i) => { const [a, st] = art(); return `<button class="tuile${l.length % 2 && i === l.length - 1 ? ' grande' : ''}" data-va="${page === 'maths' ? k : `${page}:${k}`}"><span class="art" ${st}>${a}</span><b>${nom}</b>${ids ? `<small>${compte(ids())}</small>` : ''}</button>`; }).join('')}</div>`).join('')}</div>`; };
  const PREPARE = {
    drapeaux: () => album(),
    frise: (k) => { genre = k === 'tout' ? '' : k; frise(); },
    cartes: (k) => { carte = k; zoom = 1; choisi = defi = null; cartes(); },
    mots: (k) => { [langue, jeuMots] = k.split('-'); rang = 0; mots(); },
    tables: (k) => { op = k.endsWith('mul') ? '×' : '+'; chasse = k.startsWith('chasse') ? cible() : null; tables(); },
    ...Object.fromEntries(Object.entries(THEMES).map(([t, x]) => [t, (k) => x[3].find((y) => y[0] === k)[3]()])),
  };
  const deLangue = jeuxDeLangue({ $, vue, etat, vu, niveau, juge, dire, ecoute, esc, melange, va: (h) => va(h), titre: (t) => ($('#titre').textContent = t), gagne, encore });
  /** Une page : « cartes » est l'écran de choix, « cartes:europe » la carte. Renvoie [titre, dessiner]. */
  const ecran = (h) => { const M = MENUS.page(h); if (M) return M; if (PAGES[h]) return PAGES[h]; const jeu = deLangue(h); if (jeu) return jeu; const F = FICHES.find((f) => 'fiche-' + f.id === h); if (F) return [F.nom, () => fiche(F)]; const [p, k] = h.split(':'); return k ? [CHOIX[p].flatMap((g) => g[1]).find((x) => x[0] === k)[1], () => PREPARE[p](k)] : PAGES[p]; };

  // ---------------------------------------------------------------- navigation
  const PAGES = { frise: ['La frise du temps', menu('frise')], cartes: ['Les cartes', menu('cartes')], mots: ['Mots et phrases', menu('mots')], maths: ['Les maths', menu('maths')], tables: ['Les tables', menu('tables')], ...Object.fromEntries(Object.entries(THEMES).map(([k, x]) => [k, [x[0], menu(k)]])), fiches: ['Les fiches', fiches], parents: [`Niveaux : ${nom}`, parents], remise: [`Quiz ${deNom(nom)}`, remise({ vue, nom, etat, garde, practice, esc })], passeport: ['Mon passeport', () => PASSEPORT.page()] };
  const DEC = decouvrir({ racine, vue, etat, vu, juge, gagne, perdu, encore }), existe = (h) => { try { return !!ecran(h)?.[1]; } catch { return false; } };
  const PASSEPORT = passeport({ racine, vue, nom, etat, garde, va: (h) => va(h), existe });
  Object.assign(PAGES, DEC.PAGES);
  /** Une activité, d'après son adresse : son nom, son dessin et ce qui s'y découvre. */
  const act = (a) => {
    const F = FICHES.find((f) => 'fiche-' + f.id === a), d = DEC.activite(a) ?? trainArt[a];
    if (F) return { nom: F.nom, art: () => [`<svg viewBox="0 20 400 220" preserveAspectRatio="xMidYMid slice">${SCENES[F.id]()}</svg>`, ''], ids: () => ['fiche:' + F.id] };
    if (d) return { nom: d[0], art: d[1] };
    const [p, k] = (a ?? '').split(':'), x = CHOIX[p]?.flatMap((g) => g[1]).find((y) => y[0] === k);
    return x && { nom: x[2], art: x[3], ids: x[4] };
  };
  const trainArt = { ...Object.fromEntries(Object.entries({ europe: ['fr', 'it', 'es', 'de', 'gr'], afrique: ['ma', 'sn', 'za', 'ke', 'cm'], asie: ['jp', 'cn', 'in', 'kr', 'tr'], ameriqueNord: ['us', 'ca', 'mx', 'cu', 'jm'], ameriqueSud: ['br', 'ar', 'cl', 'pe', 'uy'], oceanie: ['au', 'nz', 'pg', 'fj', 'vu'] }).map(([r, l]) => ['drapeaux:' + r, ['Drapeaux', () => drapeauxArt(...l)]])), 'train:folle': ['La phrase folle', () => emo('#ffe08a', '🐉', '😋', '🧦')], 'train:atteler': ['Accrocher les wagons', () => emo('#a6dcf7', '🚂', '🚃')], 'train:controle': ['Le contrôleur', () => emo('#dcd0f5', '🎫', '🔍')] };
  const MENUS = menus({ vue, etat, practice, mode, quiz, act, actsDe: (g) => CHOIX[g][0][1].map((x) => `${g}:${x[0]}`), idsEre: (n) => FRISE.filter((x) => x.per === n).map((x) => 'f:' + x.nom), va: (h) => va(h), ouvre: (c) => ouvre(c), affiche: () => affiche(), bilan: () => PASSEPORT.bilan(), credits: DEC.credits });
  const hauts = {}; let avant = null; // où chaque liste était descendue
  const pile = []; // pages ouvertes : « retour » revient à la précédente
  function affiche() {
    const h = pile.at(-1), [titre, dessine, m] = ecran(h);
    Speech.stop(); DEC.quitte(); PASSEPORT.quitte(); hauts[avant] = $('.defile,.cle')?.scrollTop; $('#titre').innerHTML = `${m ? `<span class="rond" style="--clair:${m.clair}">${m.im}</span>` : ''}${esc(titre)}`;
    vue.classList.toggle('dec', !!DEC.PAGES[h] || h === 'passeport'); dessine();
    if ($('.defile,.cle')) $('.defile,.cle').scrollTop = hauts[h] ?? 0; avant = h;
  }
  const va = (h) => { const i = pile.indexOf(h); if (i >= 0) pile.length = i; pile.push(h); affiche(); };
  function retour() {
    if (fermeFiche()) return;
    pile.pop(); if (!pile.length) return onClose(); affiche();
  }
  /** Ouvre ce que montre une cible de content/apprendre/liens.js. */
  function ouvre(c) {
    if (c.va) return va(c.va);
    if (c.page === 'fiche') return va('fiche-' + c.id);
    if (c.page === 'cartes') vueE = c.vue ?? 'pays';
    if (c.page === 'mots') voulu = c.mot;
    va(c.page + ({ cartes: ':' + c.couche, mots: `:${c.langue}-${c.jeu}`, tables: c.op === '×' ? ':mul' : ':add', frise: ':tout', parents: '' }[c.page] ?? ''));
    if (c.page === 'cartes' && c.id) touche(c.id);
    if (c.page === 'tables') montre(c.a, c.b);
    if (c.page === 'frise') { const f = $('.frise'), el = c.nom ? f.querySelector(`[data-f="${FRISE.findIndex((x) => x.nom === c.nom)}"]`) : null; f.scrollLeft = el ? el.parentNode.offsetLeft + el.closest('.ere').offsetLeft - (f.clientWidth - el.parentNode.offsetWidth) / 2 : f.children[c.ere].offsetLeft; el?.click(); }
  }
  fond.addEventListener('click', (e) => { const b = e.target.closest('[data-va]'); if (b) return va(b.dataset.va); const c = e.target.closest('[data-mode],[data-do]'); if (c) MENUS.touche(c, pile.at(-1)); });
  $('#retour').onclick = retour; if (onPlayer) $('#joueur').onclick = () => onPlayer(MENUS.mode);
  let large = innerWidth; const ro = new ResizeObserver(() => { if (pile.at(-1).startsWith('cartes:') && fond.clientWidth && innerWidth !== large) { trace(true); large = innerWidth; } }); ro.observe(fond);
  start ? ouvre(start) : va('accueil');
  return { retour, juge, rafraichit: () => MENUS.page(pile.at(-1)) && affiche(), ferme: () => { DEC.quitte(); PASSEPORT.quitte(); ro.disconnect(); Speech.stop(); } };
}

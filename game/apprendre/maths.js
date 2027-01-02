// LES MATHS DU MODE APPRENDRE : fractions, heure et marché (les tables sont dans vue.js). Chaque thème a une activité à
// explorer et trois jeux. Dessins : maths-dessins.js. Niveaux : une matière chacun dans progres.js (Fractions, Heure, Monnaie).
import { BILLETS, PIECES, argent, billet, ciel, droite, horloge, largeur, piece, pizza, tablette } from './maths-dessins.js';
import { marques } from './bravo.js';

const SAIT = { fractions: 'Fractions', heure: 'Heure', marche: 'Monnaie' };

const HEURES = ['minuit', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'midi'], MINS = { 5: 'cinq', 10: 'dix', 20: 'vingt', 25: 'vingt-cinq' };
/** « huit heures et quart ». jour : ajoute « du matin », « de l'après-midi », « du soir ». */
export function mots(t, jour = false) {
  const m = t % 60, H = (Math.floor(t / 60) + (m > 30 ? 1 : 0)) % 24, nom = H === 0 ? 'minuit' : H === 12 ? 'midi' : `${HEURES[H % 12]} heure${H % 12 === 1 ? '' : 's'}`, seul = H === 0 || H === 12;
  const q = !m ? '' : m === 15 ? ' et quart' : m === 30 ? (seul ? ' et demi' : ' et demie') : m === 45 ? ' moins le quart' : m < 30 ? ` ${MINS[m]}` : ` moins ${MINS[60 - m]}`;
  return nom + q + (jour && !seul ? (H < 12 ? ' du matin' : H < 18 ? ' de l’après-midi' : ' du soir') : '');
}
// sur un cadran d'école, midi se lit « midi » ; on garde donc les heures de 1 à 12
export const lire12 = (t) => mots(t % 720 < 60 ? (t % 720) + 720 : t % 720);

/**
 * Les trois thèmes, pour les écrans de choix de vue.js : { fractions: [titre, fond, dessin, [[clé, nom, dessin, ouvrir], …]], … }.
 * @param {{ vue: HTMLElement, juge: (matiere: string, bon: boolean) => void, niveau: (matiere: string) => number, dire: (texte: string) => void, vu: (id: string) => void, gagne: (zone: HTMLElement, o: object) => void }} o
 *   vu : ce qui est découvert ou réussi, « fraction:3/4 », « heure:7h30 », « marche:200 » (une pièce, en centimes) ou « marche:payer »
 */
export function maths({ vue, juge: note, niveau, dire, vu, gagne, perdu, encore }) {
  let sujet = ''; // ce que la question en cours fait découvrir
  const juge = (m, ok) => { note(m, ok); if (ok) vu(sujet); }, sur = (id) => { sujet = id; };
  const cleH = (t) => `heure:${Math.floor(t / 60) % 12 || 12}h${String(t % 60).padStart(2, '0')}`;
  const $ = (s, d = vue) => d.querySelector(s), $$ = (s, d = vue) => [...d.querySelectorAll(s)];
  const de = (l) => l[Math.floor(Math.random() * l.length)], ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const melange = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
  /** Jamais un « ? » ou un « € » seul en début de ligne. */
  const typo = (h) => h.replace(/ ([?!:;€])/g, '\u00a0$1').replace(/(\d) (h|min|c|mm)\b/g, '$1\u00a0$2').replace(/(\sh) (\d\d)/g, '$1\u00a0$2');

  // ------------------------------------------------------------------ le cadre commun des jeux
  /** Pose une question. q, d, b : la question, le dessin, les boutons. Deux essais, sauf pour un choix entre réponses. */
  function cadre(q, d, b, cls = '') {
    vue.innerHTML = `<div class="mj ${cls}"><h2 class="q">${typo(q)}</h2><div class="d">${d}</div><div class="b">${typo(b)}<div class="fin" aria-live="polite"><p></p></div></div></div>`;
  }
  const msg = (t) => { $('.fin').innerHTML = `<p>${typo(t)}</p>`; };
  function termine(bon, texte, suite, reponses = '') {
    const bouton = '<button class="or" id="suite">Suivant</button>';
    if (bon) gagne($('.b'), { texte: typo(texte), boutons: bouton }); else perdu($('.b'), { titre: 'Regarde !', marques: reponses, texte: typo(texte), boutons: bouton });
    $('#suite').onclick = suite;
  }
  const valider = (nom) => `<div class="rang"><button class="or" id="ok">${nom}</button></div>`;
  /** Une question à choix : [texte, bon]. */
  const choix = (l) => `<div class="choix">${l.map(([t, b], i) => `<button data-c="${i}" data-b="${b ? 1 : 0}">${t}</button>`).join('')}</div>`;
  function ecouteChoix(m, texte, suite, apres) {
    $$('.choix button').forEach((b) => (b.onclick = () => { const ok = b.dataset.b === '1'; juge(SAIT[m], ok); $$('.choix button').forEach((x) => { x.disabled = true; if (x.dataset.b === '1') x.classList.add('bon'); }); if (!ok) b.classList.add('non'); apres?.(ok); termine(ok, texte, suite, ok ? '' : marques(b.innerHTML, $$('.choix button').find((x) => x.dataset.b === '1').innerHTML)); }));
  }
  /** Une construction à valider : au premier oubli on aide, au second on montre. */
  function construit(m, { juste, aide, texte, montre, suite }) {
    let essai = 0, clos = false;
    $('#ok').onclick = () => {
      if (clos) return; const ok = juste(); if (!essai) juge(SAIT[m], ok); essai++;
      if (!ok && essai < 2) return encore($('.fin'), typo(aide().replace(/ Essaie encore\.$/, '')));
      clos = true; $('#ok').disabled = true; $('#ok').style.visibility = 'hidden'; montre(ok); termine(ok, texte(), suite);
    };
    return () => clos;
  }
  let dernier = ''; const nouveau = (f) => { let x, i = 0; do x = f(); while (JSON.stringify(x) === dernier && ++i < 9); dernier = JSON.stringify(x); return x; };

  // ------------------------------------------------------------------ fractions
  const NOMS = { 2: 'demi', 3: 'tiers', 4: 'quart', 5: 'cinquième', 6: 'sixième', 8: 'huitième', 10: 'dixième', 12: 'douzième' }, NB = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  const elide = (s) => (/^un/.test(s) ? '’' : 'e ') + s; // « que » devant « un demi » : qu’un demi
  const lue = (n, d) => `${NB[n]} ${NOMS[d]}${n > 1 && d !== 3 ? 's' : ''}`;
  const fr = (n, d) => `<span class="fr" role="img" aria-label="${lue(n, d)}"><i>${n}</i><i>${d}</i></span>`;
  const simple = (n, d) => { const g = pgcd(n, d); return [n / g, d / g]; };

  function couper() {
    let n = 4, pris = [1];
    cadre('Touche les parts à servir', '', `<div class="grande"></div><div class="rang coupes" role="group" aria-label="Nombre de parts"><span class="en">En combien de parts ?</span>${[2, 3, 4, 6, 8].map((k) => `<button class="bleu" data-n="${k}">${k}</button>`).join('')}</div>`, 'libre');
    $('.fin').remove();
    const voir = (foyer) => {
      $('.d').innerHTML = pizza(n, pris, { jouer: true }); const k = pris.length, [a, b] = simple(k, n); if (k && foyer != null) vu(`fraction:${k}/${n}`);
      $('.grande').innerHTML = !k ? '<p>Rien n’est servi. Touche une part de la pizza.</p>' : `${fr(k, n)}<p><b>${k === n ? 'Toute la pizza' : lue(k, n)}</b>${k === n ? `${lue(k, n)}, c’est 1 pizza entière.` : b !== n ? `C’est pareil qu${elide(lue(a, b))}.` : `${k} part${k > 1 ? 's' : ''} sur ${n} parts égales.`}</p>`;
      $$('.coupes button').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.n === n)); if (foyer != null) $(`[data-i="${foyer}"]`)?.focus({ preventScroll: true });
    };
    $('.d').onclick = (e) => { const g = e.target.closest('.part'); if (!g) return; const i = +g.dataset.i; pris = pris.includes(i) ? pris.filter((x) => x !== i) : [...pris, i]; voir(i); };
    $$('.coupes button').forEach((b) => (b.onclick = () => { n = +b.dataset.n; pris = [0]; voir(); })); voir();
  }

  function servir() {
    const N = niveau(SAIT.fractions), [n, d, c] = nouveau(() => N === 0 ? de([[1, 2, 2], [1, 4, 4], [2, 4, 4], [3, 4, 4]]) : N === 1 ? (() => { const d = de([3, 4, 6]); return [ent(1, d - 1), d, d]; })() : N === 2 ? (() => { const d = de([5, 6, 8]); return [ent(2, d - 1), d, d]; })() : N === 3 ? de([[1, 2, 4], [1, 2, 6], [1, 2, 8], [1, 4, 8], [3, 4, 8], [1, 3, 6], [2, 3, 6]]) : de([[1, 3, 12], [2, 3, 12], [3, 4, 12], [1, 4, 12], [5, 6, 12], [1, 6, 12], [3, 4, 8]]));
    const bon = (n * c) / d; let pris = [];
    sur(`fraction:${n}/${d}`); cadre(`Sers ${fr(n, d)} de la pizza`, '', valider('C’est servi !'));
    const voir = (foyer) => { $('.d').innerHTML = pizza(c, pris, { jouer: true }); if (foyer != null) $(`[data-i="${foyer}"]`)?.focus({ preventScroll: true }); };
    msg('Touche les parts à servir.');
    const clos = construit('fractions', {
      juste: () => pris.length === bon,
      aide: () => c === d ? `En bas, ${d} : la pizza a ${d} parts égales. En haut, ${n} : le nombre de parts à servir. Essaie encore.` : `Partage d’abord les ${c} parts en ${d} groupes égaux, puis sers ${n} groupe${n > 1 ? 's' : ''}. Essaie encore.`,
      texte: () => c === d ? `${maj(lue(n, d))} : ${n} part${n > 1 ? 's' : ''} sur ${d}.` : `${maj(lue(n, d))}, c’est pareil qu${elide(lue(bon, c))}.`,
      montre: (ok) => { if (!ok) pris = [...Array(bon).keys()]; $('.d').innerHTML = pizza(c, pris); }, suite: servir,
    });
    $('.d').onclick = (e) => { const g = e.target.closest('.part'); if (!g || clos()) return; const i = +g.dataset.i; pris = pris.includes(i) ? pris.filter((x) => x !== i) : [...pris, i]; voir(i); }; voir();
  }
  const maj = (s) => s[0].toUpperCase() + s.slice(1);

  function comparer() {
    const N = niveau(SAIT.fractions), cache = N >= 3, [a, b] = nouveau(() => N === 0 ? melange(de([[[1, 2], [1, 4]], [[1, 4], [3, 4]], [[1, 2], [2, 4]], [[1, 2], [3, 4]]])) : N === 1 ? melange(de([[[1, 3], [1, 4]], [[2, 3], [1, 3]], [[2, 6], [5, 6]], [[1, 2], [2, 4]], [[1, 2], [1, 3]]])) : N === 2 ? melange(de([[[3, 8], [5, 8]], [[1, 5], [1, 8]], [[1, 2], [4, 8]], [[1, 3], [2, 6]], [[1, 2], [3, 8]], [[2, 5], [4, 5]]])) : N === 3 ? melange(de([[[1, 2], [3, 6]], [[3, 4], [6, 8]], [[1, 2], [5, 8]], [[1, 4], [3, 8]], [[1, 6], [1, 8]], [[2, 3], [5, 6]], [[1, 2], [5, 10]]])) : melange(de([[[2, 3], [3, 4]], [[2, 5], [1, 2]], [[2, 3], [4, 6]], [[3, 5], [1, 2]], [[4, 5], [8, 10]], [[1, 3], [2, 5]], [[5, 6], [3, 4]]])));
    const va = a[0] / a[1], vb = b[0] / b[1], r = Math.abs(va - vb) < 1e-9 ? 2 : va > vb ? 0 : 1;
    const t = (f, i) => `<button class="tab" data-r="${i}">${fr(...f)}${tablette(...f, cache)}</button>`;
    sur(`fraction:${(r === 1 ? b : a).join('/')}`); cadre('Où reste-t-il le plus de chocolat ?', t(a, 0) + t(b, 1) + '<button class="bleu" data-r="2">C’est pareil</button>', '');
    msg(cache ? 'Les deux tablettes ont la même taille.' : 'Touche la bonne tablette.');
    $$('[data-r]').forEach((x) => (x.onclick = () => {
      const ok = +x.dataset.r === r; juge(SAIT.fractions, ok); $$('.tab').forEach((y, i) => ($('svg', y).outerHTML = tablette(...[a, b][i], false)));
      $$('[data-r]').forEach((y) => { y.disabled = true; if (+y.dataset.r === r) y.classList.add('bon'); }); if (!ok) x.classList.add('non');
      const [g, p] = r === 1 ? [b, a] : [a, b];
      termine(ok, r === 2 ? `${maj(lue(...a))} et ${lue(...b)}, c’est la même quantité.` : g[1] === p[1] ? `Les parts sont égales : ${g[0]}, c’est plus que ${p[0]}.` : g[0] === p[0] ? `En ${g[1]}, les parts sont plus grandes qu’en ${p[1]}.` : `${maj(lue(...g))}, c’est plus qu${elide(lue(...p))}.`, comparer);
    }));
  }

  function sauter() {
    const N = niveau(SAIT.fractions), [n, d, u, g] = nouveau(() => N === 0 ? (() => { const d = de([2, 4]); return [ent(1, d - 1), d, 1, d]; })() : N === 1 ? (() => { const d = de([3, 4, 5]); return [ent(1, d - 1), d, 1, d]; })() : N === 2 ? (() => { const d = de([5, 6, 8, 10]); return [ent(2, d - 1), d, 1, d]; })() : N === 3 ? (() => { const d = de([2, 3, 4, 5]); return [ent(d + 1, 2 * d - 1), d, 2, d]; })() : de([[1, 2, 1, 8], [3, 4, 1, 8], [2, 3, 1, 6], [1, 3, 1, 12], [3, 4, 1, 12], [5, 6, 1, 12], [3, 2, 2, 4], [5, 4, 2, 8], [4, 3, 2, 6]]));
    const M = u * g, bon = (n * g) / d; let la = 0;
    sur(`fraction:${n}/${d}`); cadre(`Emmène le lièvre à ${fr(n, d)}`, '', `<div class="rang"><button class="bleu" data-p="-1" aria-label="Reculer d’un trait">◀</button><button class="or" id="ok">C’est là !</button><button class="bleu" data-p="1" aria-label="Avancer d’un trait">▶</button></div>`);
    const voir = () => { $('.d').innerHTML = droite(u, g, la); }, va = (x) => { if (clos()) return; la = Math.max(0, Math.min(M, x)); voir(); };
    msg('Touche la ligne, ou avance avec les flèches.');
    const clos = construit('fractions', {
      juste: () => la === bon,
      aide: () => g === d ? `De 0 à 1, il y a ${d} morceaux égaux. Le lièvre doit en sauter ${n}. Essaie encore.` : `Partage le chemin de 0 à 1 en ${d} morceaux égaux : chacun fait ${g / d} petits traits. Essaie encore.`,
      texte: () => n > d ? `${maj(lue(n, d))}, c’est plus que 1 : ${n} sauts d’${lue(1, d)}.` : n === 1 ? `Un seul saut d’${lue(1, d)}.` : `${n} sauts d’${lue(1, d)}.`,
      montre: () => { $('.d').innerHTML = droite(u, g, bon, { n, pas: g / d }); }, suite: sauter,
    });
    $$('[data-p]').forEach((b) => (b.onclick = () => va(la + +b.dataset.p)));
    const pointe = (e) => { const s = $('.droite'); if (!s) return; const m = s.getScreenCTM(), x = (e.clientX - m.e) / m.a; va(Math.round(((x - 22) / 316) * M)); };
    $('.d').style.touchAction = 'none'; $('.d').onpointerdown = (e) => { $('.d').setPointerCapture(e.pointerId); pointe(e); }; $('.d').onpointermove = (e) => { if (e.buttons) pointe(e); }; voir();
  }

  // ------------------------------------------------------------------ heure
  const num = (t) => { const h = Math.floor(t / 60) % 24, m = t % 60; return m ? `${h}\u00a0h\u00a0${String(m).padStart(2, '0')}` : `${h}\u00a0h`; };
  /** Le bouton qui dit l'heure comme on la dit vraiment ; vue.js écoute data-dire. Jamais avant la réponse quand il faut la lire. */
  const voix = (phrase, nom = 'Écouter l’heure', dedans = '') => `<button class="ecoute heure" data-dire="${phrase}." aria-label="${nom}">${dedans}<span>🔊</span></button>`;
  /** Branche les deux aiguilles du cadran. Elles restent liées : la petite suit la grande. */
  function aiguilles(s, lis, change, pas = 5) {
    let quoi = null, avant = 0, brut = 0;
    const angle = (e) => { const r = s.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return [((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, Math.hypot(x, y) / (Math.min(r.width, r.height) / 2)]; };
    const ecart = (a, b) => ((a - b + 540) % 360) - 180;
    s.onpointerdown = (e) => { const [a, r] = angle(e), t = lis(), eh = Math.abs(ecart(a, (t / 2) % 360)), em = Math.abs(ecart(a, (t % 60) * 6)); quoi = r < .56 && eh < em ? 'h' : 'm'; avant = a; brut = t; s.setPointerCapture(e.pointerId); e.preventDefault(); if (quoi === 'm' && em > 14) { brut = t + ecart(a, (t % 60) * 6) / 6; change(Math.round(brut / pas) * pas); } };
    s.onpointermove = (e) => { if (!quoi) return; const [a] = angle(e), k = ecart(a, avant); avant = a; brut += quoi === 'm' ? k / 6 : k * 2; if (quoi === 'm') change(Math.round(brut / pas) * pas); else { const m = ((lis() % 60) + 60) % 60; change(Math.round((brut - m) / 60) * 60 + m); } };
    s.onpointerup = s.onpointercancel = () => (quoi = null);
  }
  const tourne = (s, t) => { $('.ph', s).setAttribute('transform', `rotate(${(t / 2) % 360})`); $('.gm', s).setAttribute('transform', `rotate(${(t % 60) * 6})`); };
  const REGLE = `<div class="regle"><button class="bleu h" data-k="-60">− 1 h</button><button class="bleu h" data-k="60">+ 1 h</button><button class="bleu m" data-k="-5">− 5 min</button><button class="bleu m" data-k="5">+ 5 min</button></div>`;
  const MOMENTS = [[0, '😴', 'Tout le monde dort'], [420, '🥱', 'On se lève'], [450, '🥣', 'Le petit déjeuner'], [480, '🎒', 'En route pour l’école'], [510, '✏️', 'La classe'], [615, '⚽', 'La récréation'], [630, '📚', 'La classe'], [720, '🍽️', 'Le déjeuner'], [810, '🎨', 'La classe'], [990, '🥐', 'Le goûter'], [1020, '🚲', 'On joue dehors'], [1110, '🛁', 'Le bain'], [1140, '🍲', 'Le dîner'], [1200, '📖', 'L’histoire du soir'], [1230, '😴', 'Tout le monde dort']];

  function journee() {
    let t = 495;
    cadre('Tourne les aiguilles', `<div class="ciel"></div>${horloge(t, { minutes: true, mobile: true })}`, `<div class="dit"><p aria-live="polite"></p>${voix('')}</div>${REGLE}`, 'jour'); $('.fin').remove();
    const s = $('.cadran'), voir = () => { const c = MOMENTS.findLast((x) => x[0] <= t); if (t !== 495) vu(`heure:${c[2]}`); $('.ciel').innerHTML = `${ciel(t)}<p class="moment"><span>${c[1]}</span>${c[2]}</p>`; $('.dit p').innerHTML = `<b>${num(t)}</b>${maj(mots(t, true))}`; $('.dit .ecoute').dataset.dire = `Il est ${mots(t, true)}.`; tourne(s, t); };
    const va = (x) => { t = ((x % 1440) + 1440) % 1440; voir(); }; aiguilles(s, () => t, (x) => va(x)); $$('[data-k]').forEach((b) => (b.onclick = () => va(t + +b.dataset.k))); voir();
  }
  const heureAuHasard = (N) => (ent(1, 12) % 12) * 60 + (N === 0 ? 0 : N === 1 ? de([0, 30, 30]) : N === 2 ? de([15, 30, 45, 15, 45]) : N === 3 ? de([5, 10, 20, 25, 35, 15, 45]) : de([5, 20, 25, 35, 40, 50, 55]));
  const num12 = (t) => num(t % 720 < 60 ? (t % 720) + 720 : t % 720);

  function lireHeure() {
    const N = niveau(SAIT.heure), t = nouveau(() => heureAuHasard(N)), m = t % 60, h = Math.floor(t / 60), faux = new Set();
    const ajoute = (x) => { x = ((x % 720) + 720) % 720; if (x !== t) faux.add(x); };
    ajoute((Math.round(m / 5) % 12) * 60 + (h % 12) * 5); // les deux aiguilles confondues
    if (m > 30) ajoute(t + 60); else ajoute(t - 60); if (N >= 1) ajoute(h * 60 + ((60 - m) % 60)); for (let i = 0; faux.size < 3 && i < 30; i++) ajoute(N === 0 ? ent(0, 11) * 60 : h * 60 + de([0, 15, 30, 45]) + de([0, 60]));
    const mot = N >= 3 && Math.random() < .5, nom = (x) => (mot ? maj(lire12(x)) : num12(x));
    sur(cleH(t)); cadre('Quelle heure est-il ?', horloge(t), choix(melange([[nom(t), 1], ...[...faux].slice(0, 3).map((x) => [nom(x), 0])])).replace(/vingt-cinq/g, '<span style="white-space:nowrap">vingt-cinq</span>')); msg('La petite aiguille bleue montre l’heure. La grande, les minutes.');
    ecouteChoix('heure', `${num12(t)}, c’est ${lire12(t)}.${m ? ` Grande aiguille sur le ${m / 5} : ${m} minutes.` : ' Grande aiguille sur le 12.'}`, lireHeure, () => $('.d').insertAdjacentHTML('beforeend', voix(`Il est ${lire12(t)}`)));
  }
  function regler() {
    const N = niveau(SAIT.heure), b = nouveau(() => heureAuHasard(N)); let t = ((b + de([2, 3, 4, 8, 9]) * 60) - (b % 60) + 720) % 720;
    sur(cleH(b)); cadre(`<span class="qv"><span>Mets l’horloge à ${N >= 2 && Math.random() < .5 ? lire12(b) : num12(b)}</span> ${voix(`Mets l’horloge à ${lire12(b)}`, 'Écouter la consigne')}</span>`, horloge(t, { mobile: true, minutes: N < 3 }), REGLE + valider('C’est l’heure !')); msg('Tourne les aiguilles avec le doigt, ou touche les boutons.');
    const s = $('.cadran'), va = (x) => { if (clos()) return; t = ((x % 720) + 720) % 720; tourne(s, t); };
    const clos = construit('heure', {
      juste: () => t === b,
      aide: () => t % 60 !== b % 60 ? `Regarde la grande aiguille. Chaque chiffre vaut 5 minutes : ${b % 60 ? `le ${b % 60 / 5} vaut ${b % 60} minutes` : 'sur le 12, l’heure est pile'}. Essaie encore.` : `Les minutes sont bonnes. Regarde la petite aiguille bleue : elle montre l’heure. Essaie encore.`,
      texte: () => `${num12(b)}, c’est ${lire12(b)}.${b % 60 ? ` Petite aiguille entre le ${Math.floor(b / 60) || 12} et le ${Math.floor(b / 60) + 1}.` : ''}`, montre: () => { tourne(s, b); s.style.pointerEvents = 'none'; $$('[data-k]').forEach((x) => (x.disabled = true)); }, suite: regler,
    });
    aiguilles(s, () => t, va); $$('[data-k]').forEach((x) => (x.onclick = () => va(t + +x.dataset.k)));
  }
  const duree = (d) => { const h = Math.floor(d / 60), m = d % 60; return h ? (m ? `${h}\u00a0h\u00a0${String(m).padStart(2, '0')}\u00a0min` : `${h}\u00a0h`) : `${m}\u00a0min`; };
  function durer() {
    const N = niveau(SAIT.heure), [a, d] = nouveau(() => N === 0 ? [ent(9, 16) * 60, ent(1, 3) * 60] : N === 1 ? de([[ent(9, 17) * 60 + 30, ent(1, 3) * 60], [ent(9, 17) * 60, de([30, 90])]]) : N === 2 ? [ent(9, 17) * 60 + de([0, 15, 30]), de([15, 30, 45, 75, 90])] : N === 3 ? [ent(9, 17) * 60 + de([30, 40, 45, 50]), de([20, 25, 35, 40, 50])] : [ent(9, 17) * 60 + de([20, 35, 40, 50, 55]), de([75, 85, 95, 110, 130, 145])]);
    const f = a + d, quoi = de(d <= 30 ? ['Le goûter', 'Le dessin animé'] : d <= 75 ? ['Le match de foot', 'La leçon de musique'] : d <= 150 ? ['Le film', 'La balade à vélo'] : ['Le voyage en train', 'La sortie au musée']);
    const faux = new Set(); const plus = (x) => { if (x > 0 && x !== d) faux.add(x); }; if (N >= 2) plus(Math.abs((f % 60) - (a % 60)) + (f % 60 < a % 60 ? 60 : 0)); melange(N < 2 ? [d + 60, d - 60, d + 30, d - 30, d + 120] : [d + 60, d + 10, d - 10, d + 15, d - 5, d + 30]).forEach(plus);
    sur('heure:durer'); cadre(`${quoi} : combien de temps ?`, `<div class="deux">${[['Début', a], ['Fin', f]].map(([n, t]) => `<figure>${horloge(t)}<figcaption>${voix(mots(t, true), `${n} : ${num(t)}. Écouter l’heure`, `<small>${n}</small> <b>${num(t)}</b> `)}</figcaption></figure>`).join('')}</div>`, choix(melange([[duree(d), 1], ...[...faux].slice(0, 3).map((x) => [duree(x), 0])])));
    const pas = []; let t = a; if (t % 60 && Math.ceil(t / 60) * 60 <= f) { const u = Math.ceil(t / 60) * 60; pas.push([u, u - t]); t = u; } if (f - t >= 60) { const u = t + Math.floor((f - t) / 60) * 60; pas.push([u, u - t]); t = u; } if (t < f) pas.push([f, f - t]);
    const texte = (a % 60 === f % 60 || pas.length === 1) ? `De ${num(a)} à ${num(f)}, il y a ${duree(d)}.` : `De ${num(a)}${pas.map(([u, k], i) => `${i ? ', puis' : ''} à ${num(u)} : ${duree(k)}`).join('')}. En tout : ${duree(d)}.`;
    msg('Pars du début, et avance jusqu’à la fin.'); ecouteChoix('heure', texte, durer);
  }

  // ------------------------------------------------------------------ marché
  const eu = (c) => (c < 100 ? `${c}\u00a0c` : c % 100 ? `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}\u00a0€` : `${c / 100}\u00a0€`), somme = (l) => l.reduce((a, b) => a + b, 0);
  const nomA = (v) => (v < 100 ? `${v} centime${v > 1 ? 's' : ''}` : `${v / 100} euro${v > 100 ? 's' : ''}`);
  const sou = (v, plus = '', k = 1) => `<button class="sous ${BILLETS[v] ? 'billet' : ''}" data-v="${v}" ${plus} aria-label="${BILLETS[v] ? 'Billet' : 'Pièce'} de ${nomA(v)}"><span style="display:block;width:${(largeur(v) * k).toFixed(1)}px">${argent(v)}</span></button>`;
  const VALEURS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  /** Le moins de pièces et de billets possible. */
  const mieux = (c) => { const l = []; for (const v of [...VALEURS].reverse()) while (c >= v) { l.push(v); c -= v; } return l; };
  const ETAL = [['🥖', 'La baguette', 100, 180], ['🥐', 'Le croissant', 100, 190], ['🧀', 'Le fromage', 300, 900], ['🍯', 'Le miel', 500, 1400], ['🥚', 'La boîte d’œufs', 200, 480], ['🍊', 'Le filet d’oranges', 200, 490], ['🍌', 'Le kilo de bananes', 200, 350], ['🥕', 'La botte de carottes', 200, 350], ['🍇', 'La barquette de raisin', 200, 490], ['💐', 'Le bouquet de fleurs', 600, 1700], ['🥧', 'La tarte aux pommes', 700, 1600], ['🥜', 'Le sachet de cacahuètes', 200, 450]];
  const PAS = [100, 100, 50, 10, 5], CAISSE = [[100, 200, 500], [100, 200, 500, 1000], [50, 100, 200, 500, 1000], [10, 20, 50, 100, 200, 500, 1000], [5, 10, 20, 50, 100, 200, 500, 1000]];
  function achat(N) { // un article et un prix vraisemblable, au pas du niveau
    for (;;) { const [im, nom, a, b] = de(ETAL), p = ent(Math.ceil(a / PAS[N]), Math.floor(b / PAS[N])) * PAS[N]; if (p < 100 || p > (N ? 1700 : 900) || (N > 1 && p % 100 === 0 && Math.random() < .8)) continue; return { im, nom, p }; }
  }
  /** Le comptoir et la caisse. Renvoie la liste posée. */
  function comptoir(N, vide) {
    const pose = []; let ferme = () => false;
    const voir = () => { $('.compt').innerHTML = pose.length ? pose.map((v, i) => sou(v, `data-i="${i}"`)).join('') : `<em>${vide}</em>`; $('.total').textContent = pose.length ? `Sur le comptoir : ${eu(somme(pose))}` : 'Sur le comptoir : rien'; };
    $('.tiroir').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b || ferme()) return; if (pose.length >= 18) return msg('Le comptoir est plein. Touche une pièce posée pour la reprendre.'); pose.push(+b.dataset.v); pose.sort((a, b) => b - a); voir(); };
    $('.compt').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b || ferme()) return; pose.splice(+b.dataset.i, 1); voir(); };
    voir(); return { pose, voir, garde: (f) => (ferme = f), met: (l) => { pose.splice(0, 9e9, ...l); voir(); } };
  }
  const tiroir = (N) => `<div class="tiroir">${CAISSE[N].map((v) => sou(v)).join('')}</div>`;

  function argentLibre() {
    cadre('Touche une pièce ou un billet', `<div class="planche"><div class="rang">${VALEURS.slice(0, 8).map((v) => sou(v, 'aria-pressed="false"', 1.22)).join('')}</div><div class="rang">${VALEURS.slice(8).map((v) => sou(v, 'aria-pressed="false"', 1)).join('')}</div></div>`, '<div class="fichep" aria-live="polite"></div>'); $('.fin').remove();
    const TXT = {
      1: 'La plus petite de toutes les pièces.', 2: 'Un fin sillon fait tout le tour de sa tranche.', 5: 'Attention : elle est plus grande que la pièce de 10 centimes, mais elle vaut moins.', 10: 'Attention : elle est plus petite que la pièce de 5 centimes, mais elle vaut plus.', 20: 'Son bord a sept petites encoches.', 50: 'Attention : elle est plus grande que la pièce de 1 euro, mais elle vaut moins.',
      100: 'Anneau doré, centre argenté.', 200: 'Anneau argenté, centre doré. C’est la plus grande pièce.', 500: 'Le billet gris. C’est le plus petit billet.', 1000: 'Le billet rouge.', 2000: 'Le billet bleu.', 5000: 'Le billet orange.',
    }, VAUT = { 1: 'Il en faut 100 pour faire 1 €', 2: 'Il en faut 50 pour faire 1 €', 5: 'Il en faut 20 pour faire 1 €', 10: 'Il en faut 10 pour faire 1 €', 20: 'Il en faut 5 pour faire 1 €', 50: 'Il en faut 2 pour faire 1 €', 100: '1 € = 100 centimes', 200: '2 € = 2 pièces de 1 €', 500: '5 € = 2 pièces de 2 € et 1 pièce de 1 €', 1000: '10 € = 2 billets de 5 €', 2000: '20 € = 2 billets de 10 €', 5000: '50 € = 5 billets de 10 €' };
    const montre = (v) => { $$('.planche .sous').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === v)); const n = nomA(v), t = TXT[v]; $('.fichep').innerHTML = typo(`<div class="haut"><h2>${maj(n)}</h2><button class="ecoute" aria-label="Écouter">🔊</button></div><p><b>${VAUT[v]}.</b></p><p>${t}</p><p>Taille vraie : ${PIECES[v] ? `${String(PIECES[v][0]).replace('.', ',')} mm de large` : `${BILLETS[v][0]} mm sur ${BILLETS[v][1]} mm`}.</p>`); $('.ecoute').onclick = () => dire(`${n}. ${VAUT[v].replace(/=/g, ', c’est').replace(/€/g, 'euros').replace(/\b1 euros/g, 'un euro')}. ${t}`); };
    $('.planche').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { vu(`marche:${b.dataset.v}`); montre(+b.dataset.v); } }; montre(200);
  }
  function compter() {
    const N = niveau(SAIT.marche), l = nouveau(() => { const c = [[100, 100, 200, 200], [100, 200, 200, 500, 500, 1000], [50, 50, 100, 200, 500], [10, 20, 50, 100, 200, 500], [5, 10, 20, 50, 100, 200, 500]][N]; let r; do r = [...Array(ent(3, [4, 5, 5, 6, 7][N]))].map(() => de(c)); while (somme(r) < 100 || (N > 1 && somme(r) % 100 === 0) || r.filter((v) => v >= 500).length > 2); return r.sort((a, b) => b - a); });
    const s = somme(l), faux = new Set(), pas = PAS[N]; const plus = (x) => { if (x > 0 && x !== s) faux.add(x); };
    if (N === 0) plus(l.length * 100); melange([s + pas, s - pas, s + 2 * pas, s + 100, s - 100, s - 2 * pas]).forEach(plus);
    sur('marche:compter'); cadre('Combien y a-t-il ?', `<div class="compt">${l.map((v) => sou(v, 'disabled', 1.12)).join('')}</div>`, choix(melange([[eu(s), 1], ...[...faux].slice(0, 3).map((x) => [eu(x), 0])]))); msg('Commence par ce qui vaut le plus.');
    let t = 0; ecouteChoix('marche', `On ajoute : ${l.map((v) => eu((t += v))).join(', ')}.`, compter);
  }
  const article = (a, plus = '') => `<div class="etal"><span>${a.im}</span><div><small>${a.nom}</small><br></div><b class="prix">${eu(a.p)}</b>${plus}</div>`;
  const trop = (a, b) => (a > b ? `Il y a ${eu(a - b)} de trop.` : `Il manque ${eu(b - a)}.`);

  function payer() {
    const N = niveau(SAIT.marche), a = nouveau(() => achat(N));
    sur('marche:payer'); cadre('Paie le compte juste', `${article(a)}<div class="compt"></div><p class="total"></p>`, tiroir(N) + valider('Payer')); msg('Touche l’argent pour le poser. Touche-le encore pour le reprendre.');
    const c = comptoir(N, 'Pose l’argent ici');
    c.garde(construit('marche', { juste: () => somme(c.pose) === a.p, aide: () => `${trop(somme(c.pose), a.p)} Essaie encore.`,
      texte: () => { const m = mieux(a.p); return c.juste && c.pose.length > m.length ? `C’est le compte juste. Avec moins de pièces : ${m.map(eu).join(' + ')}.` : `${m.map(eu).join(' + ')}${m.length > 1 ? ` = ${eu(a.p)}` : ''}.`; },
      montre: (ok) => { c.juste = ok; if (!ok) c.met(mieux(a.p)); $('.compt').classList.add('ok'); $('.tiroir').style.pointerEvents = 'none'; }, suite: payer }));
  }
  function rendre() {
    const N = niveau(SAIT.marche), [a, recu] = nouveau(() => { let a; do a = achat(N); while (!N && a.p > 900); const l = [500, 1000, 2000].filter((v) => v > a.p && v - a.p <= 1500); return [a, N < 2 ? l[0] : de(l.slice(0, 2))]; }), r = recu - a.p;
    sur('marche:rendre'); cadre(`${`Le client donne ${eu(recu)}`}. Rends la monnaie`, `${article(a, sou(recu, 'tabindex="-1"', .8))}<div class="compt"></div><p class="total"></p>`, tiroir(N) + valider('Rendre')); msg('Pars du prix, et ajoute jusqu’à ce que le client a donné.');
    const c = comptoir(N, 'Pose la monnaie à rendre ici');
    const sauts = () => { const e = Math.ceil(a.p / 100) * 100, l = []; if (e !== a.p) l.push([e - a.p, e]); if (e < recu) l.push([recu - e, recu]); return l; };
    c.garde(construit('marche', { juste: () => somme(c.pose) === r, aide: () => { const [k, j] = sauts()[0]; return sauts().length > 1 ? `De ${eu(a.p)} à ${eu(j)}, il faut ${eu(k)}. Et ensuite, jusqu’à ${eu(recu)} ?` : `Compte de ${eu(a.p)} jusqu’à ${eu(recu)}. Essaie encore.`; },
      texte: () => `${eu(a.p)}${sauts().map(([k, j], i) => `${i ? ', puis' : ''} + ${eu(k)} = ${eu(j)}`).join('')}. On rend ${eu(r)}.`,
      montre: (ok) => { if (!ok) c.met(mieux(r)); $('.compt').classList.add('ok'); $('.tiroir').style.pointerEvents = 'none'; }, suite: rendre }));
  }

  // ------------------------------------------------------------------ écrans de choix
  const THEMES = {
    fractions: ['Les fractions', '#fff0cf', () => pizza(4, [0]), [['couper', 'Couper la pizza', () => pizza(6, [0, 1]), couper], ['servir', 'Sers la bonne part', () => pizza(4, [0, 1, 2]), servir], ['comparer', 'Le plus de chocolat', () => `<svg viewBox="0 0 300 130"><svg y="4" width="300" height="50" viewBox="0 0 300 50">${tablette(1, 2).replace(/<\/?svg[^>]*>/g, '')}</svg><svg y="74" width="300" height="50" viewBox="0 0 300 50">${tablette(3, 4).replace(/<\/?svg[^>]*>/g, '')}</svg></svg>`, comparer], ['sauter', 'Les sauts du lièvre', () => droite(1, 4, 3).replace('class="droite"', ''), sauter]]],
    heure: ['L’heure', '#dbe9fd', () => horloge(615), [['journee', 'La journée', () => `<svg class="plein" viewBox="130 20 200 130" preserveAspectRatio="xMidYMid slice">${ciel(1215).replace(/<\/?svg[^>]*>/g, '').replace(/gc/g, 'gt')}</svg>`, journee], ['lire', 'Quelle heure est-il ?', () => horloge(210), lireHeure], ['regler', 'Règle l’horloge', () => horloge(500), regler], ['durer', 'Combien de temps ?', () => `<svg viewBox="0 0 230 110"><svg width="105" height="110" viewBox="-110 -110 220 220">${horloge(840).replace(/<\/?svg[^>]*>/g, '')}</svg><svg x="125" width="105" height="110" viewBox="-110 -110 220 220">${horloge(930).replace(/<\/?svg[^>]*>/g, '')}</svg></svg>`, durer]]],
    marche: ['Le marché', '#f3e4cb', () => `<svg viewBox="0 0 150 112">${[[1000, 6, 2, 104], [200, 20, 50, 58], [50, 80, 54, 54]].map(([v, x, y, w]) => `<svg x="${x}" y="${y}" width="${w}" height="${w * (BILLETS[v] ? BILLETS[v][1] / BILLETS[v][0] : 1)}" viewBox="${BILLETS[v] ? `0 0 ${BILLETS[v][0]} ${BILLETS[v][1]}` : '-50 -50 100 100'}">${argent(v).replace(/<\/?svg[^>]*>/g, '')}</svg>`).join('')}</svg>`, [['argent', 'Pièces et billets', () => piece(200), argentLibre], ['compter', 'Combien y a-t-il ?', () => `<svg viewBox="0 0 190 100">${[[100, 0], [50, 92]].map(([v, x]) => `<svg x="${x}" width="96" height="100" viewBox="-50 -50 100 100">${piece(v).replace(/<\/?svg[^>]*>/g, '')}</svg>`).join('')}</svg>`, compter], ['payer', 'Paie le compte juste', () => billet(500), payer], ['rendre', 'Rends la monnaie', () => '<span>🧀</span><b class="prix">6,50 €</b>', rendre]]],
  };
  return Object.fromEntries(Object.entries(THEMES).map(([k, [titre, fond, art, l]]) => [k, [titre, fond, art, l.map(([c, nom, ...x]) => [c, typo(nom).replace(/(a-t-il|est-il)(\S*)/, '<span style="white-space:nowrap">$1$2</span>'), ...x])]]));
}

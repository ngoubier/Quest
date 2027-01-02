// DÉCOUVRIR LE MONDE, dans le mode Apprendre : le corps humain, l'espace, les animaux, la rue à cinq époques.
// Textes : content/apprendre/decouvrir.js. `decouvrir` renvoie { PAGES, quitte } ; les pages s'ajoutent à celles de vue.js.
import { ANIMAUX, ASTRES, CHOSES, EPOQUES, GROUPES, INTRUS, MUSCLES, ORGANES, OXYGENE, OXYGENE_COURSE, PHOTOS_ANIMAUX, PLANETES, QUESTIONS, SQUELETTE, TAILLE, TARTINE } from '../../content/apprendre/decouvrir.js';
import { RUE } from '../../content/apprendre/rue.js';
import { COUCHES, mannequin } from './corps.js';
import { planete } from './planete.js';
import { finFete } from './bravo.js';
import { tableau } from './sang.js';

const IMG = new URL('../img/apprendre/decouvrir/', import.meta.url).href;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), maj = (s) => s[0].toUpperCase() + s.slice(1);
const melange = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/** @param {{ racine: ShadowRoot, vue: HTMLElement, etat: object, vu: (id: string) => void, juge: (matiere: string, bon: boolean) => void, gagne: (zone: HTMLElement, o: object) => void }} o */
export function decouvrir({ racine, vue, etat, vu, juge, gagne, perdu, encore }) {
  const $ = (s, d = racine) => d.querySelector(s), $$ = (s, d = racine) => [...d.querySelectorAll(s)];
  const pose = (el, h) => { finFete(el); el.innerHTML = h.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); el.scrollTop = 0; };
  const note = (nom, role, txt, plus = '') => `<div class="haut"><div><h2>${maj(nom)}</h2>${role ? `<span class="role">${role}</span>` : ''}</div></div><p>${txt}</p>${plus}`;
  const bouton = (id, t, cl = 'or') => `<button id="${id}" class="${cl}">${t}</button>`;
  let fin = null; // à appeler en quittant la page

  // ---------------------------------------------------------------- écrans de choix
  const tuile = (href, art, nom, txt = '', cl = '') => `<button class="tuile ${cl}" data-va="${href}"><span class="art ${art[2] ?? ''}" ${art[1]}>${art[0]}</span><b>${nom}</b>${txt ? `<small>${txt}</small>` : ''}</button>`;
  const NUIT = 'style="background:radial-gradient(120% 120% at 30% 20%,#27498a,#0c1c3c)"', im = (s, h = '') => `<img src="${IMG}${s}" alt="" ${h}>`;
  const corpsArt = (c, boite, organes) => [`<svg viewBox="${boite}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${organes ? organes.map((k) => `<image href="${IMG}corps/o_${k}.webp" x="${ORGANES[k].b[0]}" y="${ORGANES[k].b[1]}"/>`).join('') : `<image href="${IMG}corps/${c}0.webp"/>`}</svg>`, 'style="background:#dbe8fb"'];
  const ART = {
    corps: () => [`<svg viewBox="150 20 1310 560" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><image href="${IMG}corps/mus0.webp" x="-60"/><image href="${IMG}corps/os0.webp" x="560"/></svg>`, 'style="background:#dbe8fb"'],
    espace: () => [im('espace/s_saturne.webp') + im('espace/s_terre.webp', 'style="height:48px"'), NUIT],
    animaux: () => [im('animaux/machaon.webp'), '', 'large'],
    rue: () => [`<svg viewBox="20 30 360 270" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${RUE.defs}${RUE.E[1]}</svg>`, ''],
  };
  const MENUS = {
    corps: ['Le corps humain', [['corps:explorer', ART.corps, 'Explorer', 'De la peau jusqu’aux os.', 'grande'], ['corps:oxygene', () => corpsArt('org', '262 290 354 300', ['poumons', 'trachee', 'coeur']), 'Le voyage de l’oxygène'], ['corps:tartine', () => corpsArt('org', '240 575 390 330', ['foie', 'estomac', 'grele', 'colon']), 'Le voyage d’une tartine'], ['corps:trouve', () => corpsArt('os', '140 20 600 420'), 'Où est-ce ?', 'Trouve les os, les muscles et les organes.', 'grande']]],
    espace: ['L’espace', [['espace:voyage', ART.espace, 'Le voyage', 'De planète en planète.', 'grande'], ['espace:tailles', () => [im('espace/s_jupiter.webp') + im('espace/s_terre.webp', 'style="height:12px"'), NUIT], 'Les tailles'], ['espace:ordre', () => [['mercure', 'venus', 'terre'].map((k) => im(`espace/s_${k}.webp`, 'style="height:38px"')).join(''), NUIT], 'Dans l’ordre']]],
    animaux: ['Les animaux', [['animaux:arbre', () => [im('animaux/rainette.webp'), '', 'large'], 'L’arbre des animaux', 'Des poils, des plumes, six pattes…', 'grande'], ['animaux:ranger', () => [im('animaux/ornithorynque.webp'), '', 'large'], 'À ranger'], ['animaux:qui', () => [im('animaux/lion.webp', 'style="object-position:50% 25%"'), '', 'large'], 'Qui est-ce ?']]],
    rue: ['La rue à travers le temps', [['rue:promenade', ART.rue, 'La promenade', 'La même rue, à cinq époques.', 'grande'], ['rue:intrus', () => [`<svg viewBox="-40 -40 80 50">${RUE.I.velo[3]}</svg>`, 'style="background:#f3dfb4"'], 'L’intrus', 'Un objet s’est trompé d’époque.', 'grande']]],
  };
  const menu = (m) => () => { vue.innerHTML = `<div class="defile"><div class="tuiles choisir">${MENUS[m][1].map(([h, a, n, t, c]) => tuile(h, a(), n, t, c)).join('')}</div></div>`; };
  /** D'où viennent les images : les licences demandent de le dire. */
  const credits = `<details class="sources"><summary>Pour les parents : d’où viennent les images ?</summary>
  <p>Corps : <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener">BodyParts3D</a>, © The Database Center for Life Science, licence CC BY 4.0, allégé par <a href="https://github.com/ashemag/human-atlas" target="_blank" rel="noopener">Human Atlas</a>, puis recoloré ici. C’est le corps d’un homme adulte. Les vêtements et le contour des poumons ont été ajoutés ; les muscles du visage et le grand dorsal manquent dans ce modèle.</p>
  <p>Planètes : <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener">Solar System Scope</a>, licence CC BY 4.0, d’après les images de la NASA. Le bleu de Neptune a été éclairci.</p>
  <p>Animaux : photos de Wikimedia Commons. L’auteur est écrit sur chaque photo. La rue est dessinée pour le jeu.</p></details>`;
  /** [nom, dessin] d'une activité, d'après son adresse. */
  const activite = (a) => { const x = Object.values(MENUS).flatMap((m) => m[1]).find((y) => y[0] === a); return x && [x[2], x[1]]; };

  // ---------------------------------------------------------------- le corps
  const pageCorps = (aide, barre = '') => { vue.innerHTML = `${barre}<div class="duo corps"><div class="scene nuit"><div class="outils"><button id="plus" aria-label="Agrandir">+</button><button id="moins" aria-label="Voir en entier">−</button><button id="dos" aria-label="Voir l’autre côté">🔄</button></div></div><div class="note" aria-live="polite">${aide}</div></div>`; };
  const sansImage = () => pose($('.note'), '<h2>Les images manquent</h2><p>La première fois, il faut Internet pour les voir. Ensuite, elles restent dans le jeu.</p>');
  const fiche = (c, n) => c === 'org' ? ORGANES[n].t : COUCHES[c][1][n];
  const AIDE_C = { peau: ['Le corps', 'Touche une partie du corps. Puis retire la peau, avec les boutons du haut.'], mus: ['Les muscles', 'Ils tirent sur les os pour bouger le corps. Il y en a plus de 600 ! Touche un muscle.'], org: ['Les organes', 'Chacun a son travail. Touche un organe, puis retire-le pour voir ce qui se cache derrière.'], os: ['Le squelette', 'Un adulte a 206 os. Touche un os pour savoir son nom.'] };
  function explorer(debut = 'peau') {
    const intro = (c) => `<h2>${AIDE_C[c][0]}</h2><p>${AIDE_C[c][1]}</p>`;
    pageCorps(intro(debut), `<div class="barre couches">${Object.entries(COUCHES).map(([k, [n]]) => `<button data-c="${k}" aria-pressed="${k === debut}">${n}</button>`).join('')}</div>`);
    const N = $('.note'), B = $('#dos');
    const m = mannequin($('.scene'), (n, quoi) => {
      if (quoi === 'visage') return pose(N, '<h2>Le visage</h2><p>Touche les yeux, le nez, la bouche, une oreille ou les cheveux.</p>');
      const f = fiche(m.nom, n); m.choisit(n); vu('corps:' + m.nom + n);
      pose(N, note(f[0], f[1], f[2], m.nom === 'org' ? `<div class="rangee">${bouton('ote', 'Retirer')}${m.otes ? bouton('remet', 'Tout remettre', '') : ''}</div>` : ''));
      if ($('#ote')) $('#ote').onclick = () => { m.ote(n); pose(N, `<h2>Regarde derrière !</h2><p>Touche un autre organe.</p><div class="rangee">${bouton('remet', 'Tout remettre', '')}</div>`); rem(); }; rem();
    }, sansImage);
    const rem = () => { if ($('#remet')) $('#remet').onclick = () => { m.remet(); pose(N, intro('org')); }; };
    $$('[data-c]').forEach((b) => (b.onclick = () => { if (b.dataset.c === m.nom) return; m.couche(b.dataset.c); $$('[data-c]').forEach((q) => q.setAttribute('aria-pressed', q === b)); B.style.visibility = b.dataset.c === 'org' ? 'hidden' : ''; pose(N, intro(b.dataset.c)); }));
    outils(m); 
  }
  const outils = (m) => { $('#plus').onclick = () => m.zoom(1.700); $('#moins').onclick = () => m.entier(); $('#dos').onclick = () => m.tourne(); };
  function trouve() {
    pageCorps(''); const N = $('.note'); let but = null, rates = 0, avant = '', fini = false;
    const tout = [...Object.entries(ORGANES).filter(([k]) => !['reins', 'oesophage'].includes(k)).map(([k, o]) => ['org', k, o.t]), ...Object.entries(SQUELETTE).map(([k, t]) => ['os', +k, t]), ...Object.entries(MUSCLES).map(([k, t]) => ['mus', +k, t])];
    const DOS = { mus: [3, 9, 10, 11, 14, 8], os: [6] };
    const m = mannequin($('.scene'), (n) => {
      if (fini || !n) return;
      if (n === but[1]) { fini = true; juge('Sciences', rates === 0); m.choisit(n, '#55c46a'); vu('corps:' + but[0] + n); gagne(N, { sous: maj(but[2][0]), texte: but[2][2], boutons: bouton('suite', 'Un autre') }); $('#suite').onclick = question; }
      else { rates++; m.choisit(n, '#e0584c'); if (rates >= 2) setTimeout(() => !fini && m.aide(but[1]), 700); perdu(N, { sous: `Où ${acc(but[2][0])} ?`, texte: `Ici, c’est ${fiche(but[0], n)[0]}. ${rates >= 2 ? 'Regarde la partie en jaune.' : 'Cherche encore.'}`.replace('c’est les', 'ce sont les') }); }
    }, sansImage);
    const acc = (s) => (/^les | et /.test(s) ? 'sont ' : 'est ') + s;
    function question() {
      const l = tout.filter((q) => q[2][3] <= Math.max(0, etat.niv.Sciences) && q[1] !== avant), h = l.filter((q) => q[2][3] >= etat.niv.Sciences - 1); but = melange(Math.random() < .7 && h.length > 2 ? h : l)[0]; avant = but[1]; rates = 0; fini = false;
      m.place(but[0]); if (DOS[but[0]]?.includes(but[1])) m.tourne(); $('#dos').style.visibility = but[0] === 'org' ? 'hidden' : '';
      pose(N, `<p class="consigne">Où ${acc(but[2][0])} ?</p><p>${but[2][1]}.</p>`); $('.scene').but = but[1]; 
    }
    outils(m); question();
  }
  function tartine() {
    pageCorps(''); $('.outils').remove(); const N = $('.note'), m = mannequin($('.scene'), () => {}, sansImage); m.place('org');  let i = 0, t0 = 0, stop = false; fin = () => (stop = true);
    const [PAIN] = ['🍞'];
    function etape() {
      const [nom, txt, org, pts] = TARTINE[i], der = i === TARTINE.length - 1; if (org) vu('corps:org' + org);
      pose(N, `${note(nom, '', txt)}<div class="rangee">${bouton('suite', i ? der ? 'Recommencer' : 'La suite' : 'Avaler !')}</div>`);
      $('#suite').onclick = () => { i = der ? 0 : i + 1; etape(); };
      t0 = performance.now(); const moi = i, duree = 500 + pts.length * 480, va_ = (t) => { if (stop || moi !== i) return; const k = Math.max(0, Math.min(1, (t - t0) / duree)); m.trajet(org, pts, k, i < 2 ? PAIN : i === 4 && k > .7 ? '💩' : i === 2 ? '🥣' : '✨'); if (k < 1) requestAnimationFrame(va_); }; requestAnimationFrame(va_);
    }
    etape();
  }

  function oxygene() {
    pageCorps(''); $('.outils').outerHTML = '<p class="legende"><span><i></i>oxygène</span><span><i class="gris"></i>gaz carbonique</span></p>';
    const N = $('.note'), m = mannequin($('.scene'), () => {}, sansImage), calme = matchMedia('(prefers-reduced-motion:reduce)').matches; m.place('org'); let i = 0;
    const MONTRE = { 0: 'trachee', 1: 'poumons', 2: 'coeur', 3: 'cerveau' };
    function etape() {
      const d = tableau(i, calme), der = i === OXYGENE.length - 1; m.calque(d); if (MONTRE[i]) vu('corps:org' + MONTRE[i]);
      const ecrit = ([nom, txt]) => { pose(N, `${note(nom, '', txt)}<div class="rangee">${der ? bouton('cours', d.vite > 1 ? 'Repose-toi' : 'Cours !') + bouton('suite', 'Recommencer', '') : bouton('suite', 'La suite')}</div>`);
        $('#suite').onclick = () => { i = der ? 0 : i + 1; etape(); }; if (der) $('#cours').onclick = () => { d.vite = d.vite > 1 ? 1 : 2.2; ecrit(d.vite > 1 ? OXYGENE_COURSE : OXYGENE[i]); }; };
      ecrit(OXYGENE[i]);
    }
    etape();
  }

  // ---------------------------------------------------------------- l'espace
  const ciel = (() => { let u; return () => u ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 420; const x = c.getContext('2d'); let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 130; i++) { x.fillStyle = ['#fff', '#cfe0ff', '#ffe9c4'][i % 3]; x.globalAlpha = .3 + h() * .7; x.beginPath(); x.arc(h() * 420, h() * 420, .4 + h() * h() * 1.500, 0, 7); x.fill(); } return `url(${c.toDataURL()})`; })(); })();
  const ageLa = (a) => Math.floor(etat.age * 365.256 / a.an), ageTxt = (a) => { const n = ageLa(a); return a.id === 'terre' ? `Tu as <b>${etat.age} ans</b>.` : n < 1 ? `Là-bas, tu n’aurais <b>pas encore 1 an</b> !` : `Là-bas, tu aurais <b>${n} an${n > 1 ? 's' : ''}</b> !`; };
  let astre = 3;
  function voyage() {
    vue.innerHTML = `<div class="duo"><div class="scene nuit espace"><div class="etoiles" style="background-image:${ciel()}"></div><img class="fixe" alt=""><canvas></canvas><div class="fusee"><span>🚀</span></div><button class="fleche g" aria-label="Vers le Soleil">‹</button><button class="fleche d" aria-label="S’éloigner du Soleil">›</button><div class="route">${ASTRES.map((a, i) => `<button data-i="${i}" aria-label="${maj(a.nom)}">${im(`espace/s_${a.id}.webp`)}</button>`).join('')}</div></div><div class="note espace-note" aria-live="polite"></div></div>`;
    const S = $('.scene'), cv = $('canvas'), F = $('.fusee'), P = planete(cv, `${IMG}espace/ring.png`, (ok) => { sale = true; if (!ok) S.classList.add('sans'); }); let sale = true, t0 = performance.now(), ang = .3, enCours = false, taille = 1, mort = false; fin = () => (mort = true);
    const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const dim = () => { const r = S.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = r.width * d; cv.height = Math.max(1, r.height - 50) * d; cv.style.height = r.height - 50 + 'px'; sale = true; }; const ro = new ResizeObserver(dim); ro.observe(S);
    if (!P) S.classList.add('sans'); ASTRES.forEach((a) => P?.tex(`${IMG}espace/${a.im}.webp`));
    const boucle = (t) => { if (mort || !cv.isConnected) return; const a = ASTRES[astre], dt = Math.min(60, t - t0); t0 = t; if (!calme) ang -= dt * .00016 * (a.sens ?? 1); if (!calme || sale) sale = !P.dessine({ carte: `${IMG}espace/${a.im}.webp`, angle: ang, pente: a.sens ? 0 : -a.pente * Math.PI / 180, vue: a.anneau ? .35 : 0, soleil: a.soleil, anneau: a.anneau, air: a.air, r: a.r }); requestAnimationFrame(boucle); }; if (P) requestAnimationFrame(boucle);
    const montre = () => { const a = ASTRES[astre]; $('.fixe').src = `${IMG}espace/s_${a.id}.webp`; vu('espace:' + a.id); $('.etoiles').style.backgroundPosition = `${-astre * 90}px 0`; $$('.route button').forEach((b, i) => b.setAttribute('aria-current', i === astre)); $('.fleche.g').disabled = !astre; $('.fleche.d').disabled = astre === ASTRES.length - 1;
      pose($('.note'), `${note(a.nom, a.role, a.t)}<dl>${a.f.map(([q, r]) => `<div><dt>${q}</dt><dd>${r}</dd></div>`).join('')}</dl>${a.an ? `<p class="age">🎂 ${ageTxt(a)}</p>` : ''}`); };
    const aller = (i) => { if (enCours || i === astre || i < 0 || i >= ASTRES.length) return; enCours = true; const s = i > astre ? 'g' : 'd'; S.classList.add('part-' + s); F.className = 'fusee'; void F.offsetWidth; F.classList.add(s === 'g' ? 'va' : 'vient');
      setTimeout(() => { astre = i; montre(); S.classList.add('saute'); S.classList.remove('part-' + s); S.classList.add('part-' + (s === 'g' ? 'd' : 'g')); void cv.offsetWidth; S.classList.remove('saute', 'part-g', 'part-d'); enCours = false; }, calme ? 0 : 300); };
    $('.fleche.g').onclick = () => aller(astre - 1); $('.fleche.d').onclick = () => aller(astre + 1); $$('.route button').forEach((b) => (b.onclick = () => aller(+b.dataset.i)));
    let x0 = null; S.onpointerdown = (e) => (x0 = e.clientX); S.onpointerup = (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) aller(astre + (e.clientX < x0 ? 1 : -1)); x0 = null; }; cv.style.touchAction = 'pan-y'; montre();
  }
  function tailles() {
    const T = 15; // largeur de la Terre, en points : tout le reste est à la même échelle
    vue.innerHTML = `<div class="duo"><div class="scene nuit"><div class="etoiles" style="background-image:${ciel()}"></div><div class="tailles" tabindex="0" aria-label="Les planètes à la même échelle, à faire glisser"><button class="bord" data-id="soleil"><i style="width:${109 * T}px;height:${109 * T}px"></i><b>Soleil</b></button>${PLANETES.map((a) => `<button data-id="${a.id}"><span class="rond" style="height:${a.d * T}px;width:${a.d * T}px"><img src="${IMG}espace/s_${a.id}.webp" alt="" style="${a.anneau ? `width:${a.d * T * 2.030}px` : `width:${a.d * T}px`}"><span class="terres"></span></span><b>${maj(a.nom.replace('la ', ''))}</b></button>`).join('')}</div></div><div class="note" aria-live="polite"><h2>Toutes à la même échelle</h2><p>Fais glisser vers la droite. Touche une planète pour la comparer à la Terre.</p></div></div>`;
    $('.tailles').onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; const a = ASTRES.find((q) => q.id === b.dataset.id); vu('espace:' + a.id); $$('.terres').forEach((t) => (t.innerHTML = '')); $$('.tailles button').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (a.d > 2 && !a.soleil) $('.terres', b).innerHTML = [...Array(Math.floor(a.d + .15))].map((_, i) => `<img src="${IMG}espace/s_terre.webp" alt="" style="width:${T}px;animation-delay:${i * .07}s">`).join(''); pose($('.note'), note(a.nom, '', TAILLE[a.id])); };
  }
  function ordre() {
    let n = 0, rates = 0; const l = melange(PLANETES);
    vue.innerHTML = `<div class="jeu"><div class="piste"><div class="sol">${im('espace/s_soleil.webp')}</div>${PLANETES.map((_, i) => `<div>${i + 1}</div>`).join('')}</div><p class="message consigne">Touche les planètes, de la plus proche du Soleil à la plus lointaine.</p><div class="lot">${l.map((a) => `<button data-id="${a.id}">${im(`espace/s_${a.id}.webp`)}${maj(a.nom.replace('la ', ''))}</button>`).join('')}</div><div class="rangee" id="bas"></div></div>`;
    $('.lot').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const a = PLANETES[n], M = $('.message'); $$('.lot .non').forEach((q) => q.classList.remove('non'));
      if (b.dataset.id === a.id) { b.disabled = true; const c = $$('.piste div:not(.sol)')[n]; c.className = 'plein'; c.innerHTML = im(`espace/s_${a.id}.webp`); vu('espace:' + a.id); n++; rates = 0; M.textContent = n < 8 ? `Oui ! ${maj(a.nom)} est la ${n === 1 ? '1re' : n + 'e'}. Et après ?` : '';
        if (n === 8) { $('.lot').remove(); gagne($('#bas'), { sous: 'Tout le Système solaire est en place.', texte: `<p class="sais"><b>Pour s’en souvenir :</b> « <b>M</b>on <b>V</b>ieux, <b>T</b>u <b>M</b>’as <b>J</b>eté <b>S</b>ur <b>U</b>ne <b>N</b>avette ! » La première lettre de chaque mot est celle d’une planète.</p>`, boutons: bouton('encore', 'Recommencer') }); M.remove(); $('#encore').onclick = ordre; } }
      else { b.classList.add('non'); rates++; encore(M, rates > 1 ? `Cherche ${a.nom}.` : 'Essaie une autre planète.'); } };
  }

  // ---------------------------------------------------------------- les animaux
  const CADRE = { manchot: '50% 0', autruche: '50% 6%', crocodile: '8% 90%', pipistrelle: '60% 50%', flamant: '66% 50%', requin: '82% 50%', salamandre: '92% 50%', saumon: '6% 50%', triton: '35% 50%', fourmi: '58% 50%', hippocampe: '88% 50%', mesange: '80% 50%', dauphin: '72% 50%', tortue: '62% 50%', clown: '60% 15%' }; // la tête reste visible dans une petite image
  const A = Object.fromEntries(ANIMAUX.map((a) => [a.id, a])), du = (g) => ANIMAUX.filter((a) => a.g === g), ph = (id, cl = '', t = '') => `<img src="${IMG}animaux/${id}.webp" alt="${t}" class="${cl}" style="object-position:${CADRE[id] ?? '50% 50%'}">`;
  const credit = (id) => { const p = PHOTOS_ANIMAUX[id]; return `<p class="credit">Photo : <a href="${p[2]}" target="_blank" rel="noopener">${esc(p[0])}</a>, ${p[3] ? `<a href="${p[3]}" target="_blank" rel="noopener">${p[1]}</a>` : p[1]}</p>`; };
  function arbre() {
    const f = (k) => `<button data-va="animaux:${k}">${ph(du(k)[0].id)}<span><b>${maj(GROUPES[k].q)}</b>${GROUPES[k].nom}</span></button>`, L = Object.keys(GROUPES);
    vue.innerHTML = `<div class="jeu cle"><div><p class="noeud">Il a un squelette à l’intérieur</p><div class="feuilles">${L.filter((k) => GROUPES[k].s).map(f).join('')}</div></div><div><p class="noeud">Il n’a pas de squelette à l’intérieur</p><div class="feuilles">${L.filter((k) => !GROUPES[k].s).map(f).join('')}</div></div></div>`;
  }
  const groupe = (k) => () => {
    const l = du(k), G = GROUPES[k];
    vue.innerHTML = `<div class="duo bete"><div class="scene"></div><div class="note" aria-live="polite"></div></div><div class="barre vignettes">${l.map((a) => `<button data-a="${a.id}" aria-label="${maj(a.nom)}">${ph(a.id)}</button>`).join('')}</div>`;
    const montre = (id) => { const a = A[id]; vu('animaux:' + id); $('.scene').innerHTML = `${ph(id, 'fondu')}${ph(id, 'photo entier', a.nom)}${credit(id)}`; $$('.vignettes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.a === id)); pose($('.note'), `${note(a.nom, maj(G.q), a.t)}<p class="sais"><b>${G.nom} :</b> ${G.t[0].toLowerCase() + G.t.slice(1)}</p>`); };
    $('.vignettes').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) montre(b.dataset.a); }; montre(l[0].id);
  };
  let dernier = '';
  function ranger() {
    const n = etat.niv.Sciences, l = ANIMAUX.filter((a) => a.n <= n && a.id !== dernier), h = l.filter((a) => a.n >= n - 1), a = melange(Math.random() < .6 && h.length > 3 ? h : l)[0], G = GROUPES[a.g]; dernier = a.id; let rates = 0;
    vue.innerHTML = `<div class="duo"><div class="scene">${ph(a.id, 'fondu')}${ph(a.id, 'photo entier', a.nom)}${credit(a.id)}</div><div class="note ranger-note" aria-live="polite"></div></div>`; const N = $('.note');
    const poser = (q, ch, bon, apres, non) => { pose(N, `<p class="consigne">${q}</p><div class="choix ${ch.length > 2 ? '' : 'un'}">${ch.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('')}</div><p class="message" hidden></p>`); $('.choix').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.k === bon) { b.classList.add('bon'); $$('.choix button').forEach((x) => (x.disabled = true)); setTimeout(apres, 650); } else { rates++; b.classList.add('non'); b.disabled = true; const M = $('.message'); M.hidden = false; encore(M, non(b.dataset.k)); } }; };
    const P2 = () => { const m = Object.keys(GROUPES).filter((k) => GROUPES[k].s === G.s); let ch = melange(m.filter((k) => k !== a.g)).slice(0, n < 1 ? 1 : 3); ch = melange([...ch, a.g]); poser(`Et qu’a ${a.nom} ?`, ch.map((k) => [k, maj(GROUPES[k].q)]), a.g, bravo, (k) => `Ça, c’est pour ${GROUPES[k].nom.toLowerCase()}. Regarde bien la photo.`); };
    const bravo = () => { juge('Sciences', !rates); vu('animaux:' + a.id); gagne(N, { sous: `C’est chez ${G.nom.toLowerCase()}.`, texte: `<b>${maj(a.nom)}.</b> ${a.t}`, boutons: bouton('suite', 'Un autre animal') }); $('#suite').onclick = ranger; };
    if (n < 1) P2(); else poser(`${maj(a.nom)} : y a-t-il un squelette dans son corps ?`, [['1', 'Oui'], ['0', 'Non']], String(G.s), P2, () => G.s ? 'Il y en a un. On ne le voit pas, car il est sous la peau.' : 'Il n’y a pas de squelette dans son corps.');
  }
  function qui() {
    const pris = melange(ANIMAUX.filter((a) => a.id !== 'dauphin' && a.n <= Math.max(2, etat.niv.Sciences))), l = []; for (const a of pris) if (l.length < 12 && l.filter((b) => b.g === a.g).length < 3) l.push(a); const X = melange(l)[0]; let reste = [...l], q = 0, fini = false; 
    vue.innerHTML = `<div class="jeu"><div class="cote2"><div class="trombi">${l.map((a) => `<button data-a="${a.id}">${ph(a.id)}<span>${maj(a.nom.replace(/^(le |la |l’)/, ''))}</span></button>`).join('')}</div><div style="display:flex;flex-direction:column;gap:12px"><p class="consigne message" aria-live="polite">J’ai choisi un animal. Pose-moi des questions !</p><div class="questions">${QUESTIONS.map(([k, t]) => `<button data-q="${k}">${t}</button>`).join('')}</div></div></div></div>`;
    const M = $('.message'), utile = () => $$('[data-q]').forEach((b) => { const o = reste.filter((a) => a.c.includes(b.dataset.q)).length; if (!o || o === reste.length) b.disabled = true; }); utile();
    const trouve = (sous) => { fini = true; vu('animaux:' + X.id); M.hidden = true; gagne($('.questions'), { sous, texte: X.t, boutons: bouton('encore', 'Rejouer') }); $('#encore').onclick = qui; };
    $('.questions').onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b || b.disabled) return; q++; const k = b.dataset.q, oui = X.c.includes(k); reste = reste.filter((a) => a.c.includes(k) === oui); $$('.trombi button').forEach((t) => t.classList.toggle('sorti', !reste.some((a) => a.id === t.dataset.a))); M.textContent = `${b.textContent} ${oui ? 'Oui !' : 'Non.'} ${reste.length === 1 ? 'Il n’en reste qu’un : touche-le !' : `Il reste ${reste.length} animaux.`}`; utile(); if (reste.length > 1 && $$('[data-q]').every((x) => x.disabled)) M.textContent += ' Plus de questions : devine !'; };
    $('.trombi').onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b || fini || b.classList.contains('sorti')) return; if (b.dataset.a === X.id) { b.classList.add('bon'); b.style.outline = '5px solid #55a863'; $$('.trombi button').forEach((t) => t.classList.toggle('sorti', t !== b)); trouve(`C’était ${X.nom}${q ? `, trouvé en ${q} question${q > 1 ? 's' : ''}` : ''}.`); } else { reste = reste.filter((a) => a.id !== b.dataset.a); b.classList.add('sorti'); encore(M, `Ce n’est pas ${A[b.dataset.a].nom}.`); utile(); } };
  }

  // ---------------------------------------------------------------- la rue
  let epoque = 0;
  function promenade() {
    vue.innerHTML = `<svg width="0" height="0" style="position:absolute">${RUE.defs}</svg><div class="duo"><div class="scene rue"><div class="vue-rue" id="r1"></div><div class="vue-rue" id="r2"></div><div class="rideau" hidden></div><div class="titre-epoque"><b></b><span></span></div></div><div class="note" aria-live="polite"></div></div><div class="temps"><input type="range" id="annee" min="0" max="4" step="0.01" value="${epoque}" aria-label="Voyager dans le temps"><div>${EPOQUES.map((e, i) => `<button data-e="${i}">${e[0]}</button>`).join('')}</div></div>`;
    const R1 = $('#r1'), R2 = $('#r2'), C = $('#annee'), N = $('.note'), D = $('.rideau'); let a = -1, b = -1, ici_ = '', mort = false, anim = 0; fin = () => (mort = true);
    const aide = () => { ici_ = ''; pose(N, '<h2>Que de choses à voir !</h2><p>Touche une maison, un habit, une lumière… Puis glisse le rond jaune pour changer d’époque.</p>'); };
    const dit = (k) => { const [t, x] = CHOSES[k][epoque]; ici_ = k; vu('rue:' + epoque + k); pose(N, note(t, EPOQUES[epoque][1], x)); $$('.chose').forEach((g) => g.classList.toggle('ici', g.dataset.k === k)); };
    const regle = (v) => { const g = Math.min(3, Math.floor(v)), f = v - g; if (a !== g) { a = g; R1.innerHTML = RUE.dessine(g); } if (b !== g + 1) { b = g + 1; R2.innerHTML = RUE.dessine(b); } R2.style.clipPath = `inset(0 0 0 ${(1 - f) * 100}%)`; R2.style.pointerEvents = f > .5 ? '' : 'none'; D.hidden = f < .01 || f > .99; D.style.left = (1 - f) * 100 + '%';
      const e = Math.round(v); if (e !== epoque || !$('.titre-epoque b').textContent) { epoque = e; $('.titre-epoque').innerHTML = `<b>${EPOQUES[e][1]}</b><span>${EPOQUES[e][2]}</span>`; $$('[data-e]').forEach((q, i) => q.setAttribute('aria-pressed', i === e)); if (ici_) dit(ici_); } if (ici_) $$('.chose').forEach((q) => q.classList.toggle('ici', q.dataset.k === ici_)); };
    const vers = (c) => { cancelAnimationFrame(anim); const d = +C.value, t0 = performance.now(), T = 250 + 420 * Math.min(1.500, Math.abs(c - d)); const p = (t) => { if (mort) return; const k = Math.max(0, Math.min(1, (t - t0) / T)), v = d + (c - d) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2); C.value = v; regle(k === 1 ? c : v); if (k < 1) anim = requestAnimationFrame(p); }; anim = requestAnimationFrame(p); };
    C.oninput = () => { cancelAnimationFrame(anim); regle(+C.value); }; C.onchange = () => vers(Math.round(+C.value)); $$('[data-e]').forEach((q) => (q.onclick = () => vers(+q.dataset.e)));
    const S = $('.scene'); let x0 = null, v0 = 0, tire = false;
    S.onpointerdown = (e) => { x0 = e.clientX; v0 = +C.value; tire = false; cancelAnimationFrame(anim); };
    S.onpointermove = (e) => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 10 && !tire) { tire = true; S.setPointerCapture(e.pointerId); } if (tire) { C.value = Math.max(0, Math.min(4, v0 - d / S.clientWidth)); regle(+C.value); } };
    S.onpointerup = S.onpointercancel = (e) => { if (tire) { const d = +C.value - v0; vers(Math.abs(d) > .18 ? Math.max(0, Math.min(4, Math.round(v0) + Math.sign(d) * Math.max(1, Math.round(Math.abs(d))))) : Math.round(v0)); setTimeout(() => (tire = false), 0); } x0 = null; };
    S.onclick = (e) => { if (tire) return; const g = e.target.closest('.chose'); if (g) dit(g.dataset.k); }; aide(); regle(epoque);
  }
  let dernIntrus = '';
  function intrus() {
    const cas = []; for (const [k, [nom, des, places, , parEpoque]] of Object.entries(RUE.I)) for (let e = 0; e < 5; e++) if (e < des && k !== dernIntrus && !(e === 3 && k === 'avion')) for (const p of parEpoque?.[e] ?? places) cas.push([k, nom, e, p]);
    const n = etat.niv.Histoire, [k, nom, e, p] = melange(cas.filter((c) => n > 1 || ['avion', 'velo', 'portable', 'telephone', 'scooter'].includes(c[0])))[0]; dernIntrus = k; let rates = 0, fini = false;
    vue.innerHTML = `<svg width="0" height="0" style="position:absolute">${RUE.defs}</svg><div class="duo"><div class="scene rue"><div class="vue-rue">${RUE.dessine(e, `<g class="chose" data-k="intrus" tabindex="0" role="button" aria-label="Un objet"><g transform="translate(${p[0]} ${p[1]})"><circle r="20" fill="transparent"/>${RUE.I[k][3]}</g></g>`)}</div><div class="titre-epoque"><b>${EPOQUES[e][1]}</b><span>${EPOQUES[e][2]}</span></div></div><div class="note" aria-live="polite"><p class="consigne">Un objet s’est trompé d’époque.</p><p>Il n’existait pas encore ! Trouve-le et touche-le.</p></div></div>`;
    const N = $('.note');
    $('.scene').onclick = (ev) => { const g = ev.target.closest('.chose'); if (!g || fini) return; $$('.ici').forEach((q) => q.classList.remove('ici'));
      if (g.dataset.k === 'intrus') { fini = true; g.classList.add('ici'); juge('Histoire', !rates); vu('rue:i' + k); gagne(N, { sous: maj(nom), texte: INTRUS[k], boutons: bouton('suite', 'Une autre rue') }); $('#suite').onclick = intrus; }
      else { rates++; g.classList.add('ici'); perdu(N, { sous: `${CHOSES[g.dataset.k][e][0]} : à sa place !`, texte: rates > 2 ? `Un indice : cherche ${nom}.` : 'Cet objet existait déjà à cette époque. Cherche encore.' }); } };
  }

  // ---------------------------------------------------------------- pages : [titre, dessiner]
  const PAGES = { ...Object.fromEntries(Object.entries(MENUS).map(([k, m]) => [k, [m[0], menu(k)]])),
    'corps:explorer': ['Le corps humain', () => explorer()], 'corps:trouve': ['Où est-ce ?', trouve], 'corps:oxygene': ['Le voyage de l’oxygène', oxygene], 'corps:tartine': ['Le voyage d’une tartine', tartine],
    'espace:voyage': ['Le voyage', voyage], 'espace:tailles': ['Les tailles', tailles], 'espace:ordre': ['Dans l’ordre', ordre],
    'animaux:arbre': ['L’arbre des animaux', arbre], 'animaux:ranger': ['À ranger', ranger], 'animaux:qui': ['Qui est-ce ?', qui], ...Object.fromEntries(Object.keys(GROUPES).map((k) => ['animaux:' + k, [GROUPES[k].nom, groupe(k)]])),
    'rue:promenade': ['La rue', promenade], 'rue:intrus': ['L’intrus', intrus] };
  return { PAGES, activite, credits, quitte() { fin?.(); fin = null; } };
}

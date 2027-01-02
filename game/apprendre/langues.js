// LES JEUX DE LANGUE du mode Apprendre : la machine à conjuguer, le train des phrases, la maison en anglais.
// vue.js les ouvre depuis « Les mots » et prête ses outils. Contenu : content/apprendre/langues.js ; dessins : dessins-langues.js.
import { VERBES, GROUPES_V, PRONOMS, RANG, TEMPS, conjugue, forme, sujet, astuce, ROLES, PHRASES, FOLLE, PIECES, PREPS, CACHETTES } from '../../content/apprendre/langues.js';
import { CIEL, LOCO, dessine, tableau, toit } from '../../content/apprendre/dessins-langues.js';

const un = (l) => l[Math.random() * l.length | 0], maj = (s) => s[0].toUpperCase() + s.slice(1);
const DOIGT = 52; // largeur d'un doigt, en pixels

/** Ce que chaque jeu fait découvrir (progrès de l'enfant). */
export const idsVerbes = () => VERBES.map((v) => 'conj:' + v.id), idsTrain = () => PHRASES.map((p) => 'train:' + p.id), idsMaison = () => Object.entries(PIECES).flatMap(([p, { o }]) => Object.keys(o).map((k) => `maison:${p}:${k}`));

/**
 * Les pages de ces jeux. Renvoie ecran(page) : [titre, dessiner], ou undefined si la page est à un autre.
 * @param {{ $: Function, vue: Element, etat: object, vu: Function, niveau: Function, juge: Function, dire: Function, ecoute: Function, esc: Function, melange: Function, va: (page: string) => void, titre: (t: string) => void, gagne: Function }} o
 */
export function jeuxDeLangue({ $, vue, etat, vu, niveau, juge, dire, ecoute, esc, melange, va, titre, gagne }) {
  const tous = (s, d = vue) => [...d.querySelectorAll(s)];
  const points = (n, total) => `<div class="pas" role="img" aria-label="Question ${n + 1} sur ${total}">${[...Array(total)].map((_, i) => `<i class="${i < n ? 'fait' : i === n ? 'la' : ''}"></i>`).join('')}</div>`;
  const suivant = (txt = 'Suivant') => `<button class="or" id="suite">${txt}</button>`;
  function bilan(im, titre, txt, rejouer, retour, nomRetour) {
    vue.innerHTML = `<div class="panneau bilan gagne"><div class="im">${im}</div><h2>${titre}</h2><p>${txt}</p><div class="rangee"><button class="or" id="encore">Encore une partie</button><button data-va="${retour}">${nomRetour}</button></div></div>`;
    $('#encore').onclick = rejouer;
  }

  // ---------------------------------------------------------------- la machine à conjuguer
  const dit = (v, t, p) => { const f = forme(v, t, p); return `${TEMPS[t][0]}, ${sujet(p, f)}${f} ${v.suite}.`; };
  let laisse = null;
  function verbes() {
    laisse = null;
    vue.innerHTML = `<div class="defile lang"><button class="or longue" data-va="verbe:melange">🎯 Jouer avec tous les verbes</button>${GROUPES_V.map(([n, a, b]) => `<h2 class="groupe" style="margin-top:14px">${n}</h2><div class="verbes">${VERBES.slice(a, b).map((v) => `<button data-va="verbe:${v.id}"><span>${v.im}</span>${v.inf}</button>`).join('')}</div>`).join('')}</div>`;
  }
  const roue = (id, l, nom) => `<div class="cadre"><div class="roue" id="${id}" aria-label="${nom}">${l.map((x, i) => `<button data-i="${i}" tabindex="-1">${x}</button>`).join('')}</div></div>`;
  function machine(idv) {
    const T4 = ['imp', 'pc', 'pr', 'fut'], m = laisse?.de === idv ? laisse.m : { p: 0, v: VERBES.findIndex((x) => x.id === idv), t: 2 }; laisse = null;
    vue.innerHTML = `<div class="duo cote2"><div class="scene" id="dessin"></div><div class="panneau"><div class="phrase" id="phrase"></div><p class="astuce" id="astuce"></p><div class="roues">${roue('p', PRONOMS, 'Qui ?')}${roue('v', VERBES.map((v) => v.inf), 'Quel verbe ?')}${roue('t', T4.map((t) => TEMPS[t][0]), 'Quand ?')}</div><div class="bas"><button id="hasard">🎲 Au hasard</button><button class="or" id="jouer">🎯 Jouer</button></div></div></div>`;
    const montre = () => {
      const v = VERBES[m.v], t = T4[m.t], p = PRONOMS[m.p], [a, b] = conjugue(v, t, p), s = sujet(p, a + b); vu('conj:' + v.id); titre(maj(v.inf));
      $('#dessin').innerHTML = `<svg viewBox="0 0 400 230" role="img" aria-label="${esc(dit(v, t, p))}">${tableau(v, t, p)}</svg>`; $('#dessin').style.background = CIEL[t];
      $('#phrase').innerHTML = `<p>${TEMPS[t][0]}, ${s}${a}${b ? `<mark>${b}</mark>` : ''} ${v.suite}.</p>${ecoute(dit(v, t, p))}`;
      $('#astuce').innerHTML = `<b>${maj(TEMPS[t][1])}.</b> ${astuce(v, t, p)}`;
      for (const k of 'pvt') tous('button', $('#' + k)).forEach((x, i) => x.setAttribute('aria-current', i === m[k]));
    };
    for (const k of 'pvt') {
      const r = $('#' + k), h = () => r.firstElementChild.offsetHeight, va = (i, doux = true) => r.scrollTo({ top: i * h(), behavior: doux ? 'smooth' : 'instant' });
      r.va = va; r.tabIndex = 0; va(m[k], false);
      r.onscroll = () => { if (!r.isConnected) return; const i = Math.max(0, Math.min(r.children.length - 1, Math.round(r.scrollTop / h()))); if (i !== m[k]) { m[k] = i; montre(); } };
      r.onclick = (e) => { const b = e.target.closest('button'); if (b) va(+b.dataset.i); };
      r.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); va(Math.max(0, Math.min(r.children.length - 1, m[k] + d))); } };
    }
    $('#hasard').onclick = () => { for (const k of 'pvt') { const n = $('#' + k).children.length; $('#' + k).va((m[k] + 1 + (Math.random() * (n - 1) | 0)) % n); } };
    $('#jouer').onclick = () => { laisse = { de: idv, m }; va('jeu:' + VERBES[m.v].id); };
    montre();
  }
  // temps demandés selon le niveau caché ; on n'interroge pas « je suis allé(e) » quand plusieurs orthographes sont possibles
  const tempsPour = (n) => Object.keys(TEMPS).filter((t) => TEMPS[t][2] <= n);
  function questionVerbe(v, genre) {
    const n = niveau('Français'), t = genre === 'quand' ? un(['imp', 'pc', 'pr', 'fut']) : un(tempsPour(n)), flou = (q, x) => x === 'pc' && v.aux === 'e' && ['je', 'tu', 'on', 'vous'].includes(q);
    const p = un(PRONOMS.filter((q) => !flou(q, t))), f = forme(v, t, p), s = sujet(p, f), suite = ` ${v.suite}.`;
    if (genre === 'quand') {
      const q = maj(s) + f + suite;
      return { v, t, p, secret: true, consigne: 'C’est quand ?', html: q, dire: q, choix: [['Avant', t === 'imp' || t === 'pc'], ['Maintenant', t === 'pr'], ['Plus tard', t === 'fut']], aide: `Écoute la fin du verbe : ${f}.`, bravo: `${maj(TEMPS[t][1])} : ${dit(v, t, p)}` };
    }
    if (genre === 'qui') {
      const autres = melange(PRONOMS.filter((q) => !flou(q, t) && forme(v, t, q) !== f && !(t === 'pc' && v.aux === 'e' && RANG[q] === RANG[p]))), pris = []; for (const q of autres) if (!pris.some((x) => RANG[x] === RANG[q])) pris.push(q);
      if (p === 'je' && s === 'j’') return questionVerbe(v, 'forme'); // « j’ » donnerait la réponse
      return { v, t, p, secret: true, consigne: 'Qui va avec ce verbe ?', html: `<span class="trou">&nbsp;</span> ${f}${suite}`, dire: '', choix: melange([[p, true], ...pris.slice(0, 3).map((q) => [q, false])]), aide: `Regarde la fin du verbe : ${f}.`, bravo: maj(s) + f + suite };
    }
    const faux = new Set(); const aj = (x) => { if (x !== f && faux.size < 3) faux.add(x); };
    const memeT = melange(PRONOMS.filter((q) => !flou(q, t)).map((q) => forme(v, t, q)).filter((x) => x !== f)); aj(memeT[0]); aj(memeT.find((x) => !faux.has(x)) ?? f);
    for (const x of melange(tempsPour(Math.max(1, n)).filter((x) => x !== t && !flou(p, x)))) aj(forme(v, x, p)); memeT.forEach(aj);
    return { v, t, p, consigne: `Le verbe « ${v.inf} » ${t === 'imp' ? 'à l’imparfait' : 'au ' + TEMPS[t][1]}`, html: `${TEMPS[t][0]}, ${s}<span class="trou">&nbsp;</span>${suite}`, dire: '', choix: melange([[f, true], ...[...faux].map((x) => [x, false])]), aide: `${astuce(v, t, p)}`, bravo: dit(v, t, p) };
  }
  function jeuVerbe(id) {
    const TOTAL = 6; let k = 0; const genres = melange(['forme', 'forme', 'forme', 'qui', 'qui', 'quand']), sac = melange(VERBES.filter((v) => v.cl <= Math.max(1, niveau('Français'))));
    const pose = () => {
      if (k === TOTAL) return bilan('⚙️', 'La machine a tout conjugué !', 'Les roues t’attendent pour d’autres phrases.', () => jeuVerbe(id), 'mots:verbes', 'Choisir un verbe');
      const q = questionVerbe(id === 'melange' ? sac[k % sac.length] : VERBES.find((v) => v.id === id), genres[k]); let premier = true;
      vue.innerHTML = `${points(k, TOTAL)}<div class="duo cote2"><div class="scene" style="background:${CIEL[q.secret ? 'pr' : q.t]}"><svg viewBox="0 0 400 230" aria-hidden="true">${tableau(q.v, q.t, q.p, q.secret)}</svg></div><div class="panneau"><p class="role">${q.consigne}</p><div class="phrase"><p>${q.html}</p>${q.dire ? ecoute(q.dire) : ''}</div><div class="choix">${q.choix.map(([x], i) => `<button data-i="${i}">${x}</button>`).join('')}</div><div class="pied" aria-live="polite"></div></div></div>`;
      $('.choix').onclick = (e) => {
        const b = e.target.closest('button'); if (!b || b.disabled) return; const bon = q.choix[b.dataset.i][1]; if (premier) { juge('Français', bon); premier = false; }
        b.classList.add(bon ? 'bon' : 'non'); b.disabled = true;
        if (!bon) { $('.pied').innerHTML = `<p>${q.aide}</p>`; return; }
        tous('.choix button').forEach((x) => (x.disabled = true)); $('.scene svg').innerHTML = tableau(q.v, q.t, q.p); $('.scene').style.background = CIEL[q.t];
        gagne($('.panneau'), { texte: q.bravo, ecoute: ecoute(q.bravo.replace(/^.* : /, '')), boutons: suivant() }); $('#suite').onclick = () => { k++; pose(); };
      };
    };
    pose();
  }

  // ---------------------------------------------------------------- le train des phrases
  const wagon = (w, { vide, ici, couleur = true, i, bouton } = {}) => `<${bouton ? 'button' : 'div'} class="wagon ${ici ? 'ici' : ''}" ${i !== undefined ? `data-w="${i}"` : ''} style="--c:${couleur ? ROLES[w.r][2] : '#4b5876'}"><span class="im">${vide ? '' : w.im}</span><span class="caisse ${vide ? 'vide' : ''}"><span>${vide ? ROLES[w.r][0] : w.html ?? w.t}</span></span></${bouton ? 'button' : 'div'}>`;
  const texte = (ph) => ph.w.map((w) => w.t).join(' ') + '.';
  function train() {
    const t = (va, art, fond, nom, txt) => `<button class="tuile" data-va="${va}"><span class="art" style="background:${fond}">${art}</span><b>${nom}</b><small>${txt}</small></button>`;
    vue.innerHTML = `<div class="defile"><div class="grandes">${t('train:folle', '<span>🐉</span><span>😋</span><span>🧦</span>', '#ffe08a', 'La phrase folle', 'Change les wagons et invente des bêtises.')}${t('train:atteler', '<span>🚂</span><span>🚃</span><span>🚃</span>', '#a6dcf7', 'Accrocher les wagons', 'Remets la phrase dans l’ordre.')}${t('train:controle', '<span>🎫</span><span>🔍</span>', '#dcd0f5', 'Le contrôleur', 'Trouve le verbe, puis le sujet.')}</div></div>`;
  }
  function folle() {
    const m = { s: 0, v: 0, o: 0, l: 1, plus: false, non: false };
    vue.innerHTML = `<div class="duo cote2 rail"><div class="gare"><div class="train"></div></div><div class="panneau"><div class="phrase" id="phrase"></div><p class="astuce" id="astuce"></p><div class="regles"><div role="group" aria-label="Combien ?"><button data-plus="">Singulier</button><button data-plus="1">Pluriel</button></div><div role="group" aria-label="Oui ou non"><button data-non="">Oui</button><button data-non="1">Non</button></div></div><button class="longue" id="hasard">🎲 Une autre bêtise</button></div></div>`;
    const montre = (bouge, raison = '') => {
      const s = FOLLE.s[m.s], v = FOLLE.v[m.v], o = FOLLE.o[m.o], l = FOLLE.l[m.l], fin = m.plus ? 'nt' : '', w = [{ r: 's', t: s[m.plus ? 1 : 0], im: m.plus ? s[2] + s[2] : s[2] }, { r: 'v', t: (m.non ? 'ne ' : '') + v[0] + fin + (m.non ? ' pas' : ''), html: (m.non ? '<mark>ne</mark> ' : '') + v[0] + (fin ? '<mark>nt</mark>' : '') + (m.non ? ' <mark>pas</mark>' : ''), im: m.non ? '🚫' : v[1] }, { r: 'o', t: o[m.non ? 1 : 0], im: o[2] }, { r: 'l', t: l[0], im: l[1] }];
      $('.train').innerHTML = LOCO.replace('<svg', '<div class="loco"><svg') + '</div>' + w.map((x, i) => wagon(x, { i, bouton: true })).join(''); if (bouge !== undefined) $(`[data-w="${bouge}"]`).firstElementChild.classList.add('saute');
      const ph = w.map((x) => x.t).join(' ') + '.'; $('#phrase').innerHTML = `<p>${ph}</p>${ecoute(ph)}`;
      $('#astuce').innerHTML = raison || 'Touche un wagon pour le changer.';
      tous('[data-plus]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.plus === m.plus)); tous('[data-non]').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.non === m.non));
    };
    $('.train').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; const i = +b.dataset.w, k = 'svol'[i]; m[k] = (m[k] + 1) % FOLLE[k].length; montre(i); $(`[data-w="${i}"]`).focus({ preventScroll: true }); };
    $('.regles').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if ('plus' in b.dataset) { m.plus = !!b.dataset.plus; montre(1, m.plus ? 'Au pluriel, le verbe prend <b>-nt</b>, qu’on n’entend pas.' : 'Au singulier, le verbe finit ici par <b>-e</b>.'); } else { m.non = !!b.dataset.non; montre(1, m.non ? 'Pour dire non, <b>ne</b> et <b>pas</b> entourent le verbe.' : 'Touche un wagon pour le changer.'); } };
    $('#hasard').onclick = () => { for (const k of 'svol') m[k] = (m[k] + 1 + (Math.random() * (FOLLE[k].length - 1) | 0)) % FOLLE[k].length; montre(); $('.gare').classList.remove('arrive'); void $('.gare').offsetWidth; $('.gare').classList.add('arrive'); };
    montre();
  }
  // le plus souvent des phrases du niveau, parfois une plus facile
  const tirePhrases = (n) => { const h = Math.min(3, niveau('Français')), pres = melange(PHRASES.filter((x) => x.cl === h)), reste = melange(PHRASES.filter((x) => x.cl === h - 1 || (h === 0 && x.cl === 0))); return [...new Set([...pres.slice(0, n - 1), ...reste, ...pres])].slice(0, n); };
  const pluriel = (s) => /^(les|mes)\b/i.test(s);
  function gare(contenu, bas) { vue.innerHTML = `${contenu.points}<div class="duo cote2 rail"><div class="gare arrive"><div class="train"></div></div><div class="panneau">${bas}<div class="pied" aria-live="polite"></div></div></div>`; }
  // le train s'en va, puis la suite ; rien si l'enfant a quitté la page entre-temps
  const partir = (suite) => { const g = $('.gare'); g.classList.remove('roule', 'arrive'); g.classList.add('part'); setTimeout(() => g.isConnected && suite(), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1000); };
  function atteler() {
    const TOTAL = 5, l = tirePhrases(TOTAL); let k = 0;
    const pose = () => {
      if (k === TOTAL) return bilan('🚉', 'Terminus !', 'Toutes les phrases sont bien arrivées.', atteler, 'mots:train', 'Les jeux du train');
      const ph = l[k]; let n = 0, premier = true; const v = ph.w.find((w) => w.r === 'v'), s = ph.w.find((w) => w.r === 's').t, tuiles = melange([...ph.w.map((w) => [w.t, w]), [ph.piege, null]]);
      gare({ points: points(k, TOTAL) }, `<div class="quai">${tuiles.map(([t], i) => `<button data-i="${i}">${t}</button>`).join('')}</div>`);
      const montre = () => { $('.train').innerHTML = `<div class="loco">${LOCO}</div>` + ph.w.map((w, i) => wagon(w, { vide: i >= n, ici: i === n })).join(''); };
      $('.pied').innerHTML = `<p>Quel groupe de mots va dans le wagon entouré de jaune ?</p>`; montre();
      $('.quai').onclick = (e) => {
        const b = e.target.closest('button'); if (!b || n >= ph.w.length) return; const w = tuiles[b.dataset.i][1], bon = w === ph.w[n];
        if (!bon) { if (premier) { juge('Français', false); premier = false; } b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); setTimeout(() => b.classList.remove('non'), 900);
          $('.pied').innerHTML = `<p>${!w && ph.w[n].r === 'v' ? `Accorde le verbe avec « ${s} »${pluriel(s) ? ' : c’est le pluriel' : /^(nous|tu)$/.test(s) ? '' : ' : c’est le singulier'}.` : `Ce wagon attend la réponse à la question « ${ROLES[ph.w[n].r][0]} »`}</p>`; return; }
        b.classList.add('parti'); b.disabled = true; n++; montre(); $(`.train > :nth-child(${n + 1}) .caisse`).classList.add('saute');
        if (n < ph.w.length) { $('.pied').innerHTML = `<p>Bien ! Et maintenant : <b>${ROLES[ph.w[n].r][0]}</b></p>`; return; }
        vu('train:' + ph.id); if (premier) juge('Français', true); $('.gare').classList.add('roule');
        gagne($('.panneau'), { sous: 'Le train est prêt.', texte: texte(ph), ecoute: ecoute(texte(ph)), boutons: suivant('En route !') }); $('#suite').onclick = (e) => { e.currentTarget.disabled = true; partir(() => { k++; pose(); }); };
      };
    };
    pose();
  }
  function controle() {
    const TOTAL = 5, l = tirePhrases(TOTAL), Q = { v: ['Touche le verbe : il dit ce que fait le sujet.', 'le verbe'], s: ['Touche le sujet : qui fait l’action ?', 'le sujet'], o: ['Touche le complément qui dit quoi.', 'le complément : il répond à « quoi ? »'], l: ['Touche le complément qui dit où.', 'le complément de lieu'], t: ['Touche le complément qui dit quand.', 'le complément de temps'] }; let k = 0;
    const pose = () => {
      if (k === TOTAL) return bilan('🎫', 'Tous les billets sont contrôlés !', 'Tu as trouvé le rôle de chaque wagon.', controle, 'mots:train', 'Les jeux du train');
      const ph = l[k], ordre = ['v', 's', ...ph.w.map((w) => w.r).filter((r) => r !== 'v' && r !== 's')], su = {}; let n = 0, premier = true;
      gare({ points: points(k, TOTAL) }, `<div class="phrase"><p>${texte(ph)}</p>${ecoute(texte(ph))}</div><p class="consigne"></p>`);
      const montre = () => { $('.train').innerHTML = `<div class="loco">${LOCO}</div>` + ph.w.map((w, i) => wagon(w, { i, bouton: true, couleur: !!su[w.r] })).join(''); $('.consigne').innerHTML = n < ordre.length ? `<b>${Q[ordre[n]][0]}</b>` : '<b>Chaque wagon a sa couleur.</b>'; };
      montre();
      $('.train').onclick = (e) => {
        const b = e.target.closest('[data-w]'); if (!b || n >= ordre.length) return; const w = ph.w[b.dataset.w]; if (su[w.r]) return;
        if (w.r !== ordre[n]) { if (premier) { juge('Français', false); premier = false; } b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); setTimeout(() => b.classList.remove('non'), 900); $('.pied').innerHTML = `<p>« ${w.t.replace(',', '')} » répond à une autre question : ${ROLES[w.r][0]}</p>`; return; }
        su[w.r] = 1; n++; montre(); $(`[data-w="${b.dataset.w}"] .caisse`).classList.add('saute'); $('.pied').innerHTML = `<p><b>Oui !</b> « ${w.t.replace(',', '')} », c’est ${Q[w.r][1]}.</p>`;
        if (n === ordre.length) { vu('train:' + ph.id); if (premier) juge('Français', true); $('.gare').classList.add('roule'); gagne($('.panneau'), { sous: 'Chaque wagon a sa couleur.', texte: texte(ph), ecoute: ecoute(texte(ph)), boutons: suivant('En route !') }); $('#suite').onclick = (e) => { e.currentTarget.disabled = true; partir(() => { k++; pose(); }); }; }
      };
    };
    pose();
  }

  // ---------------------------------------------------------------- la maison en anglais
  const the = (x) => 'the ' + x[0], phraseEn = (x, mot) => maj(x[2].replace('{}', mot));
  const de = (fr) => /^le /.test(fr) ? 'du ' + fr.slice(3) : /^les /.test(fr) ? 'des ' + fr.slice(4) : 'de ' + fr;
  const ouFr = (prep, fr) => prep === 'next to' ? 'à côté ' + de(fr) : `${PREPS[prep]} ${fr}`;
  function maison() {
    vue.innerHTML = `<div class="defile"><div class="maison">${toit()}<div class="murs">${['bedroom', 'bathroom', 'living', 'kitchen', 'garden'].map((id) => `<button class="${id === 'garden' ? 'jardin' : ''}" data-va="piece:${id}"><svg viewBox="0 0 400 300" preserveAspectRatio="xMinYMid slice">${dessine(id, null, false)}</svg><b lang="en">${maj(PIECES[id].en)}<small lang="fr">${PIECES[id].fr}</small></b></button>`).join('')}</div></div></div>`;
  }
  const murs = (id) => `background:linear-gradient(${({ kitchen: ['#ffe6b0', '#c98f5f'], living: ['#bcd9ee', '#d3a06c'], bedroom: ['#d9cdf3', '#c99a72'], bathroom: ['#c4e6ea', '#8fa9bd'], garden: ['#a6dcf7', '#86c166'] })[id].map((c) => c + ' 50%')})`;
  const decor = (id, chat) => `<svg class="piece" viewBox="0 0 400 300">${dessine(id, chat)}</svg>`;
  // Un doigt est large : près d'un petit objet (la pomme, le savon), c'est lui qu'on touche, pas le meuble derrière.
  const vise = (e) => {
    const g = e.target.closest('[data-o]'); if (!e.clientX) return g; // au clavier
    const petits = tous('[data-o]').map((o) => { const r = o.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom); return { o, petit: Math.min(r.width, r.height) < DOIGT, loin: Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY), dehors: Math.hypot(dx, dy) }; }).filter((x) => x.petit && (x.dehors === 0 || x.loin <= DOIGT / 2)).sort((a, b) => a.loin - b.loin);
    return petits[0]?.o ?? g;
  };
  const saute = (g) => { g.classList.remove('saute'); void g.getBoundingClientRect(); g.classList.add('saute'); };
  function piece(id) {
    const X = PIECES[id], O = X.o, ids = Object.keys(O);
    vue.innerHTML = `<div class="duo cote2 piecebox"><div class="scene" style="${murs(id)}">${decor(id)}</div><div class="panneau anglais"><div id="mot" aria-live="polite"></div><p class="compte"></p><div class="jeux2"><button class="or" id="trouve">🔍 Trouve l’objet</button><button class="or" id="cache">🐱 Cherche le chat</button></div></div></div>`;
    $('#mot').innerHTML = `<h2 lang="en">${maj(X.en)}</h2><p class="fr">${X.fr}</p><p>Touche un objet pour entendre son nom en anglais.</p>`;
    const compte = () => { $('.compte').textContent = `${ids.filter((o) => etat.vu[`maison:${id}:${o}`]).length} sur ${ids.length} découverts`; }; compte();
    $('.piece').onclick = (e) => { const g = vise(e); if (!g) return; const x = O[g.dataset.o]; vu(`maison:${id}:${g.dataset.o}`); compte(); saute(g); const s = phraseEn(x, the(x)); dire(`${the(x)}. ${s}`, 'en');
      $('#mot').innerHTML = `<div class="haut rangee"><div style="flex:1"><h2 lang="en">${the(x)}</h2><p class="fr">${x[1]}</p></div>${ecoute(`${the(x)}. ${s}`, 'en')}</div><p class="en" lang="en" style="margin-top:6px">${s}</p><p>${x[3]}</p>`; };
    $('#trouve').onclick = () => va('trouve:' + id); $('#cache').onclick = () => va('chat:' + id);
  }
  // poser une question : le texte anglais est toujours écrit, la voix le lit en plus
  function salle(id, k, total, chat, en, plus = '') {
    vue.innerHTML = `${points(k, total)}<div class="duo cote2 piecebox"><div class="scene" style="${murs(id)}">${decor(id, chat)}</div><div class="panneau anglais"><div class="phrase"><p lang="en">${en}</p>${ecoute(en.replace(/<br>/g, ' '), 'en')}</div>${plus}<div class="pied" aria-live="polite"></div></div></div>`; dire(en.replace(/<br>/g, ' '), 'en');
  }
  function trouve(id) {
    const TOTAL = 5, O = PIECES[id].o, l = melange(Object.keys(O)).slice(0, TOTAL); let k = 0;
    const pose = () => {
      if (k === TOTAL) return bilan('🔍', 'Well done!', 'Bien joué ! Tu connais ces mots en anglais.', () => trouve(id), 'piece:' + id, 'Revoir la pièce');
      const x = O[l[k]]; let premier = true, fini = false; salle(id, k, TOTAL, null, niveau('Anglais') >= 2 ? phraseEn(x, 'it') + '<br>What is it?' : `Where is ${the(x)}?`); $('.pied').innerHTML = `<p>Touche le bon objet dans le dessin.</p>`;
      $('.piece').onclick = (e) => { const g = vise(e); if (!g || fini) return; const bon = g.dataset.o === l[k], y = O[g.dataset.o]; if (premier) { juge('Anglais', bon); premier = false; } saute(g);
        if (!bon) { $('.pied').innerHTML = `<p><span lang="en"><b>No, that is ${the(y)}.</b></span><br>${maj(y[1])}. Cherche encore.</p>`; return; }
        fini = true; vu(`maison:${id}:${l[k]}`); const s = `Yes! ${phraseEn(x, the(x))}`; dire(s, 'en'); gagne($('.panneau'), { texte: `<b lang="en">${s}</b><br>${x[3]}`, ecoute: ecoute(s, 'en'), boutons: suivant() }); $('#suite').onclick = () => { k++; pose(); }; };
    };
    pose();
  }
  const AUTRES = { under: ['on', 'in'], on: ['under', 'behind'], in: ['under', 'next to'], behind: ['under', 'in'], 'next to': ['on', 'under'] };
  function chat(id) {
    const TOTAL = 5, O = PIECES[id].o, l = melange(CACHETTES[id]).slice(0, TOTAL); let k = 0; const dOu = (o, p) => `${p} ${the(O[o])}`;
    const pose = () => {
      if (k === TOTAL) return bilan('🐱', 'You found me!', 'Tu as trouvé le chat dans toutes ses cachettes.', () => chat(id), 'piece:' + id, 'Revoir la pièce');
      const c = l[k], [o, p] = c, fr = `Le chat est ${ouFr(p, O[o][1])}.`, en = `The cat is ${dOu(o, p)}.`; let premier = true, fini = false;
      const trouveLe = () => { fini = true; dire(`Yes! ${en}`, 'en'); gagne($('.panneau'), { texte: `<b lang="en">Yes! ${en}</b><br>${fr}`, ecoute: ecoute(`Yes! ${en}`, 'en'), boutons: suivant() }); $('#suite').onclick = () => { k++; pose(); }; };
      if (k % 2) { // le chat se montre : où est-il ?
        const meme = ['tree', 'fence'].includes(o) ? [] : melange(AUTRES[p]).map((q) => dOu(o, q)), ailleurs = melange(CACHETTES[id].filter((x) => x[0] !== o && x[1] !== 'next to')).map((x) => dOu(x[0], x[1]));
        const choix = melange([[dOu(o, p), true], ...[...meme.slice(0, 1), ...new Set(ailleurs)].slice(0, 2).map((x) => [x, false])]);
        salle(id, k, TOTAL, c, 'Where is the cat?', `<div class="choix un">${choix.map(([x], i) => `<button lang="en" data-i="${i}">${maj(x)}</button>`).join('')}</div>`); saute($('.chat').firstElementChild);
        $('.choix').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled || fini) return; const bon = choix[b.dataset.i][1]; if (premier) { juge('Anglais', bon); premier = false; } b.classList.add(bon ? 'bon' : 'non'); b.disabled = true; if (bon) return trouveLe(); $('.pied').innerHTML = `<p>Regarde bien : il est ${ouFr(p, O[o][1])}.</p>`; };
      } else { // le chat est caché : on suit l'indice
        salle(id, k, TOTAL, null, `Where is the cat?<br>It is ${dOu(o, p)}.`); $('.pied').innerHTML = `<p>Le chat est caché. Touche le bon endroit.</p>`;
        $('.scene').onclick = (e) => { const g = vise(e); if (!g || fini) return; const bon = g.dataset.o === o, y = O[g.dataset.o]; if (premier) { juge('Anglais', bon); premier = false; }
          if (!bon) { saute(g); $('.pied').innerHTML = `<p><b lang="en">No, that is ${the(y)}.</b><br>Cherche ${ouFr(p, O[o][1])}.</p>`; return; }
          $('.scene').innerHTML = decor(id, c); trouveLe(); };
      }
    };
    pose();
  }

  return (h) => {
    const [a, b] = h.split(':'), v = VERBES.find((x) => x.id === b), p = PIECES[b];
    if (h === 'mots:verbes') return ['Choisis un verbe', verbes];
    if (h === 'mots:train') return ['Le train des phrases', train];
    if (h === 'mots:maison') return ['The house', maison];
    if (h === 'verbe:melange') return ['Tous les verbes', () => jeuVerbe(b)];
    if (v && a === 'verbe') return [maj(v.inf), () => machine(b)];
    if (v && a === 'jeu') return [maj(v.inf), () => jeuVerbe(b)];
    if (a === 'train') return { folle: ['La phrase folle', folle], atteler: ['Accrocher les wagons', atteler], controle: ['Le contrôleur', controle] }[b];
    if (p) return { piece: [maj(p.en), () => piece(b)], trouve: ['Trouve l’objet', () => trouve(b)], chat: ['Cherche le chat', () => chat(b)] }[a];
  };
}

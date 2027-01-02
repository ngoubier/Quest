// LES ÉCRANS COMMUNS D'APPRENDRE ET DU QUIZ : les matières, les thèmes d'une matière, les activités d'un thème, « Mes progrès ».
// Un interrupteur, en haut, passe d'un mode à l'autre sans changer de place. Plan : content/apprendre/plan.js.
// Pages : « accueil », « matiere:histoire », « theme:histoire/moyen-age », « progres ».
import { PLAN } from '../../content/apprendre/plan.js';
import { TAMPONS, sceau } from './passeport.js';
import { idsQuiz } from './series.js';

/**
 * @param {{ vue: HTMLElement, etat: object, practice: object, mode: string, act: (adresse: string) => object, actsDe: (groupe: string) => string[], idsEre: (n: number) => string[],
 *   va: (page: string) => void, ouvre: (cible: object) => void, affiche: () => void, quiz: { serie: Function, melange: Function, erreurs: Function, semaine: Function }, bilan: () => string, credits: string }} o
 *   act : { nom, art: () => [html, attributs, classe], ids?: () => string[] } d'une activité
 */
export function menus({ vue, etat, practice: P, mode, act, actsDe, idsEre, va, ouvre, affiche, quiz, bilan, credits }) {
  const emo = (s, fond) => [s.split(' ').map((x) => `<span>${x}</span>`).join(''), `style="background:${fond}"`];
  const dessin = (a, m) => act(a)?.art() ?? emo(a, m.clair);
  /** Les activités d'un thème : { nom, art, ids, pre, ouvre }. `pre` : le tampon qui compte ses découvertes. */
  const activites = (t) => (typeof t.activites === 'string' ? actsDe(t.activites) : t.activites).map((a) => {
    if (typeof a !== 'string') return { nom: a.nom, art: () => dessin(a.art, t.mat), ids: a.per === undefined ? act(a.ids)?.ids : () => idsEre(a.per), ouvre: () => ouvre(a.cible) };
    const x = act(a), groupe = a.split(':')[0], pre = { fractions: 'fraction', heure: 'heure', marche: 'marche' }[groupe] ?? groupe;
    return { ...x, pre: !x.ids && TAMPONS[pre] ? pre : null, ouvre: () => va(a) };
  });
  const art = (a) => `<span class="art ${a[2] ?? ''}" ${a[1]}>${a[0]}</span>`, couleurs = (m) => `style="--c:${m.c};--clair:${m.clair}"`;

  // ---------------------------------------------------------------- progrès
  /** Découvertes d'un thème : celles de ses activités, ou celles que demande son tampon. Renvoie [faites, en tout]. */
  const decouvert = (t) => {
    const l = activites(t), ids = [...new Set(l.flatMap((a) => a.ids?.() ?? []))], out = [ids.filter((i) => etat.vu[i]).length, ids.length];
    for (const p of new Set(l.map((a) => a.pre).filter(Boolean))) { out[0] += Math.min(TAMPONS[p][1], Object.keys(etat.vu).filter((k) => k.startsWith(p + ':')).length); out[1] += TAMPONS[p][1]; }
    return out;
  };
  const reussi = (t) => { const ids = idsQuiz(P, t); return [ids.filter((i) => P.ok.has(i)).length, ids.length]; };
  const somme = (m, f) => m.themes.map(f).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const jauge = ([n, s], cl = '') => `<span class="jauge ${cl}"><i style="width:${s ? (n / s) * 100 : 0}%"></i></span>`;
  const estQuiz = () => mode === 'quiz', pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

  // ---------------------------------------------------------------- écrans
  const inter = () => `<div class="inter" role="group" aria-label="Que veux-tu faire ?"><button data-mode="apprendre" aria-pressed="${!estQuiz()}">💡 Apprendre</button><button data-mode="quiz" aria-pressed="${estQuiz()}">🎯 Quiz</button></div>`;
  function accueil() {
    const e = P.review(Infinity).length, f = estQuiz() ? reussi : decouvert;
    const autre = (fait, im, nom, txt, non = '') => `<button class="mat autre" data-do="${fait}" ${non}><span class="ic"><span>${im}</span></span><span class="t"><b>${nom}</b><small>${txt}</small></span></button>`;
    vue.innerHTML = `${inter()}<div class="mats defile">${PLAN.map((m) => `<button class="mat" ${couleurs(m)} data-va="matiere:${m.id}"><span class="ic"><span>${m.im}</span></span><span class="t"><b>${m.nom}</b>${jauge(somme(m, f))}</span></button>`).join('')}${estQuiz() ? autre('erreurs', '🔁', 'Mes erreurs', e ? `${e} à revoir` : 'Rien à revoir', e ? '' : 'disabled') : autre('surprise', '🎁', 'Mon passeport', bilan())}</div>
<div class="bas">${estQuiz() ? '<button class="or" data-do="melange">🎲 Tout mélanger</button>' : '<button class="or" data-do="hasard">🎲 Au hasard</button>'}<button data-va="progres">⭐ Mes progrès</button></div>`;
  }
  function matiere(m) {
    const sous = (t) => {
      if (estQuiz()) { const p = reussi(t); return p[1] ? `${p[0]} sur ${p[1]} réussies${jauge(p)}` : 'Questions sans fin'; }
      if (!t.activites.length) return '🎯 Dans le Quiz';
      const p = decouvert(t); return p[1] ? `${p[0]} sur ${p[1]} découverts${jauge(p)}` : pluriel(activites(t).length, 'activité');
    };
    vue.innerHTML = `${inter()}<div class="defile"><div class="tuiles themes" ${couleurs(m)}>${m.themes.map((t, i) => `<button class="tuile ${m.themes.length % 2 && i === m.themes.length - 1 ? 'seule' : ''}" data-theme="${t.id}">${art(t.art ? dessin(t.art, m) : activites(t)[0].art())}<b>${t.nom}</b><small>${sous(t)}</small></button>`).join('')}</div>${m.id === 'sciences' ? credits : ''}</div>${estQuiz() ? '<div class="bas"><button class="or" data-do="melange">🎲 Tout mélanger</button></div>' : ''}`;
    vue.querySelectorAll('[data-theme]').forEach((b) => (b.onclick = () => { const t = m.themes.find((x) => x.id === b.dataset.theme); estQuiz() || !t.activites.length ? quiz.serie(t) : va(`theme:${m.id}/${t.id}`); }));
  }
  function theme(t) {
    const l = activites(t);
    vue.innerHTML = `<div class="defile"><div class="tuiles themes" ${couleurs(t.mat)}>${l.map((a, i) => `<button class="tuile ${l.length % 2 && i === l.length - 1 ? 'seule' : ''}" data-act="${i}">${art(a.art())}<b>${a.nom}</b></button>`).join('')}</div><button class="or long" data-do="serie">🎯 Me tester</button></div>`;
    vue.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => l[+b.dataset.act].ouvre()));
    vue.querySelector('[data-do=serie]').onclick = () => quiz.serie(t);
  }
  function progres() {
    const n = Object.keys(etat.tampon).length;
    vue.innerHTML = `<div class="defile"><button class="pass" data-va="passeport">${sceau('espace', etat.tampon.espace)}<span><b>Mon passeport</b>${n ? `${pluriel(n, 'tampon')} gagné${n > 1 ? 's' : ''}` : 'Pas encore de tampon'}</span></button><div class="lignes">${PLAN.map((m) => `<button data-va="matiere:${m.id}" ${couleurs(m)}><span class="rond">${m.im}</span><b>${m.nom}</b><span class="paire"><span>Découvert</span>${jauge(somme(m, decouvert), 'd')}<span>Réussi</span>${jauge(somme(m, reussi), 'r')}</span></button>`).join('')}</div><button class="long" data-do="semaine">📅 Ma semaine de quiz</button></div>`;
  }

  /** [titre, dessiner, matière] d'une page commune, ou rien. */
  const page = (h) => {
    if (h === 'accueil') return [estQuiz() ? 'Quiz' : 'Apprendre', accueil];
    if (h === 'progres') return ['Mes progrès', progres];
    const [genre, x] = h.split(':'), [id, k] = (x ?? '').split('/'), m = PLAN.find((y) => y.id === id), t = m?.themes.find((y) => y.id === k);
    if (genre === 'matiere' && m) return [m.nom, () => matiere(m), m];
    return genre === 'theme' && t ? [t.nom, () => theme(t), m] : null;
  };
  const FAIRE = {
    surprise: () => va('passeport'), erreurs: () => quiz.erreurs(), semaine: () => quiz.semaine(),
    melange: (h) => quiz.melange(h === 'accueil' ? PLAN : [page(h)[2]]),
    hasard: () => { const l = PLAN.flatMap((m) => m.themes).filter((t) => t.activites.length), a = activites(l[Math.random() * l.length | 0]); a[Math.random() * a.length | 0].ouvre(); },
  };
  return {
    page,
    get mode() { return mode; },
    /** Un toucher sur la page `h` : l'interrupteur et les boutons du bas. */
    touche(b, h) { if (b.dataset.mode) { mode = b.dataset.mode; affiche(); } else FAIRE[b.dataset.do]?.(h); },
  };
}

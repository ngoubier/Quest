// REMETTRE LE QUIZ À ZÉRO, depuis l'Espace parents : les réponses d'un enfant, toutes ou dans une matière, et son niveau caché si on le veut.
// L'aventure, le passeport, les découvertes d'Apprendre et les questions écrites par les parents ne sont jamais touchés.
import { PLAN, matiereDe } from '../../content/apprendre/plan.js';
import { CLASSES } from './progres.js';
import { idsQuiz } from './series.js';

const PARTIES = { quotidien: 'vie', ecoute: 'anglais', dictee: 'francais' }; // parties du suivi par jour qui n'ont pas le nom de leur matière (content/apprendre/plan.js)

/** Une partie du suivi par jour est-elle dans cette matière ? */
const partDe = (m) => (p) => m.id === (PARTIES[p] ?? p);

/** Ce qui est gardé pour une matière : { ok: identifiants réussis, missed: identifiants à revoir }. */
function reponses(P, m) {
  const ids = new Set([...m.themes.flatMap((t) => idsQuiz(P, t)), ...P.custom.filter((q) => matiereDe(q) === m).map((q) => q.id)]);
  return { ok: [...P.ok].filter((i) => ids.has(i)), missed: [...P.missed].filter(([, q]) => (q.rubrique ?? matiereDe(q).nom) === m.nom).map(([i]) => i) };
}

/** Efface les réponses au Quiz dans ces matières (null : toutes) ; `niveau` : leur niveau caché revient aussi à celui de l'âge. Renvoie de quoi tout remettre. */
export function effacer(P, etat, matieres = null, niveau = false) {
  const avant = structuredClone({ ok: [...P.ok], missed: [...P.missed], days: P.days, niv: etat.niv, serie: etat.serie, suite: etat.suite });
  if (!matieres) P.reset({});
  else {
    const l = matieres.map((m) => reponses(P, m));
    P.reset({ ok: l.flatMap((x) => x.ok), missed: l.flatMap((x) => x.missed), part: (p) => matieres.some((m) => partDe(m)(p)) });
  }
  if (niveau) for (const t of (matieres ?? PLAN).flatMap((m) => m.themes)) {
    etat.niv[t.niv] = Math.max(0, Math.min(CLASSES.length - 1, etat.age - 6));
    delete etat.serie[t.niv];
    delete etat.suite[t.niv];
  }
  return () => { P.restore(avant); Object.assign(etat, { niv: avant.niv, serie: avant.serie, suite: avant.suite }); };
}

/** « de Tom », « d’Alia ». */
export const deNom = (nom) => (/^[aeiouyhàâäéèêëîïôöùûü]/i.test(nom) ? `d’${nom}` : `de ${nom}`);

/** La page : on choisit, on confirme, et l'on peut encore tout remettre tant qu'elle est ouverte. */
export function remise({ vue, nom, etat, garde, practice: P, esc }) {
  let choix = '*', niveau = false;
  const depart = () => CLASSES[Math.max(0, Math.min(CLASSES.length - 1, etat.age - 6))], $ = (s) => vue.querySelector(s);
  // le suivi par jour a commencé après les premières réponses : on montre le plus grand des deux comptes
  const nombre = (ok, missed, part) => Math.max(ok + missed, Object.values(P.days).reduce((n, d) => n + Object.entries(d).reduce((a, [k, [x]]) => a + (part(k.split(':')[1]) ? x : 0), 0), 0));
  const dit = (n) => (n ? `${n} réponse${n > 1 ? 's' : ''}` : 'Pas de réponse');
  function choisir() {
    const l = PLAN.map((m) => { const r = reponses(P, m); return { id: m.id, im: m.im, nom: m.nom, clair: m.clair, n: nombre(r.ok.length, r.missed.length, partDe(m)) }; });
    const tout = { id: '*', im: '🎯', nom: 'Toutes les matières', clair: '#fbecc6', n: nombre(P.ok.size, P.missed.size, () => true) };
    const vide = (x) => !x.n, lignes = [tout, ...l];
    if (vide(lignes.find((x) => x.id === choix))) choix = '*';
    vue.innerHTML = `<div class="defile remise"><h2>Quelles réponses ${esc(deNom(nom))} au Quiz ?</h2><div class="quoi" role="radiogroup">${lignes.map((x) => `<button role="radio" aria-checked="${x.id === choix}" data-quoi="${x.id}" ${vide(x) ? 'disabled' : ''}><span class="rond" style="--clair:${x.clair}">${x.im}</span><span><b>${x.nom}</b><small>${dit(x.n)}</small></span></button>`).join('')}</div>
<button class="aussi" role="switch" aria-checked="${niveau}"><i></i><span><b>Remettre aussi le niveau de départ</b><small>${depart()}, d’après l’âge. Sinon, le niveau atteint est gardé.</small></span></button></div><div class="bas"><button class="or" data-suite ${vide(tout) ? 'disabled' : ''}>Effacer…</button></div>`;
    vue.querySelectorAll('[data-quoi]').forEach((b) => (b.onclick = () => { const y = $('.defile').scrollTop; choix = b.dataset.quoi; choisir(); $('.defile').scrollTop = y; }));
    $('.aussi').onclick = () => { const y = $('.defile').scrollTop; niveau = !niveau; choisir(); $('.defile').scrollTop = y; };
    $('[data-suite]').onclick = confirmer;
  }
  const choisie = () => PLAN.find((m) => m.id === choix), ou = () => (choisie() ? `en ${choisie().nom}` : 'dans toutes les matières');
  function confirmer() {
    vue.innerHTML = `<div class="defile remise"><article><h2>Effacer les réponses ${esc(deNom(nom))} au Quiz ${ou()} ?</h2><p><b>Effacé :</b> questions réussies, erreurs à revoir et suivi par jour${niveau ? `. Le niveau revient à ${depart()}` : ''}.</p><p><b>Gardé :</b> ${niveau ? '' : 'le niveau atteint, '}l’aventure et ses pièces, le passeport, les découvertes d’Apprendre, tes questions et les autres enfants.</p></article></div><div class="bas"><button data-non>Annuler</button><button class="or" data-oui>Oui, effacer</button></div>`;
    $('[data-non]').onclick = choisir;
    $('[data-oui]').onclick = () => { const remettre = effacer(P, etat, choisie() && [choisie()], niveau); garde(); fini(remettre); };
  }
  function fini(remettre) {
    vue.innerHTML = `<div class="defile remise"><article><h2>C’est effacé.</h2><p>${esc(nom)} recommence le Quiz à zéro ${ou()}.</p><p>Une erreur ? Tu peux tout remettre maintenant. Après avoir quitté cette page, ce ne sera plus possible.</p></article></div><div class="bas"><button data-non>↩ Tout remettre</button><button class="or" data-oui>C’est bon</button></div>`;
    $('[data-non]').onclick = () => { remettre(); garde(); choisir(); };
    $('[data-oui]').onclick = () => { choix = '*'; niveau = false; choisir(); };
  }
  return choisir;
}

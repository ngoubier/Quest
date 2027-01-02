// DU QUIZ AU MODE APPRENDRE : après une erreur, « Revoir la fiche » ouvre l'endroit qui donne la réponse.
// lessonOf(question) renvoie une cible, ou null s'il n'y a rien d'utile à montrer :
//   { page: 'frise', nom } ou { page: 'frise', ere } · { page: 'cartes', couche, id?, vue? } · { page: 'mots', jeu, langue, mot }
//   { page: 'tables', op, a, b } · { page: 'fiche', id }
// Une cible doit montrer la réponse : tests/apprendre.test.js vérifie que chacune existe.
import { TOUS, regionsDe } from './pays.js';
import { CONTRAIRES, FAMILLES, MONDE, PERIODES, TERRES } from './donnees.js';

const frise = (nom) => ({ page: 'frise', nom });
const ere = (n) => ({ page: 'frise', ere: n });
const carte = (couche, id) => ({ page: 'cartes', couche, ...(id && { id }) });
const fiche = (id) => ({ page: 'fiche', id });

/** Questions d'histoire, de géographie et de sciences : [identifiants, cible]. */
const PAR_ID = [
  [/^hist-(grottes|lascaux)$/, frise('La grotte de Lascaux')],
  [/^hist-feu$/, frise('Le feu apprivoisé')],
  [/^hist-(agriculture|prog-neolithique)$/, frise('L’agriculture')],
  [/^(hist-ecriture|img-frise-debut-1)$/, frise('L’écriture')],
  [/^hist-(pyramides|pharaon|momie)$/, fiche('pyramide')],
  [/^lieu-antiquite-olympiques$/, frise('Les Jeux olympiques')],
  [/^(hist-(gaulois|cesar|alesia)|img-frise-evenement-1)$/, frise('Vercingétorix')],
  [/^lieu-antiquite-aqueduc$/, frise('Le pont du Gard')],
  [/^hist-clovis$/, frise('Clovis')],
  [/^hist-(charlemagne|800)$/, frise('Charlemagne')],
  [/^hist-cathedrale$/, frise('Notre-Dame de Paris')],
  [/^(hist-(jeanne|classe-moyen-age-1429)|img-frise-evenement-2)$/, frise('Jeanne d’Arc')],
  [/^hist-(chateau|moyen-age)$/, fiche('chateau')],
  [/^hist-imprimerie$/, frise('L’imprimerie')],
  [/^(hist-(colomb|1492)|img-frise-debut-3)$/, frise('Christophe Colomb')],
  [/^hist-renaissance$/, frise('Léonard de Vinci')],
  [/^hist-prog-magellan$/, frise('Le premier tour du monde')],
  [/^hist-prog-edit-nantes$/, frise('Henri IV')],
  [/^(hist-(roi-soleil|versailles)|img-frise-evenement-3)$/, frise('Louis XIV')],
  [/^(hist-bastille|img-frise-(debut-4|date-0))$/, frise('La Révolution française')],
  [/^(hist-napoleon|img-frise-date-1)$/, frise('Napoléon Ier')],
  [/^hist-prog-stephenson$/, frise('La locomotive')],
  [/^hist-prog-abolition-1848$/, frise('La fin de l’esclavage')],
  [/^(hist-ferry|img-frise-date-2)$/, frise('L’instruction obligatoire')],
  [/^hist-pasteur$/, frise('Louis Pasteur')],
  [/^(hist-tour-eiffel|img-frise-evenement-4)$/, frise('La tour Eiffel')],
  [/^(hist-1918|img-frise-date-3)$/, frise('La Première Guerre mondiale')],
  [/^(hist-vote-femmes|img-frise-date-4)$/, frise('Le vote des femmes')],
  [/^hist-8-mai$/, frise('La fin de la guerre')],
  [/^hist-lune$/, frise('Le premier pas sur la Lune')],
  [/^geo-ue$/, frise('L’euro')],
  [/^hist-ordre-1$/, ere(0)],
  [/^hist-(ordre-2|prog-476)$/, ere(2)],
  [/^hist-prog-epoque-actuelle$/, ere(4)],
  [/^geo-(capitale-fr|pays|seine)$/, carte('villes', 'Paris')],
  [/^geo-marseille$/, carte('villes', 'Marseille')],
  [/^geo-rennes$/, carte('villes', 'Rennes')],
  [/^geo-prog-ue-strasbourg$/, carte('villes', 'Strasbourg')],
  [/^geo-loire$/, carte('relief', 'la Loire')],
  [/^geo-rhone$/, carte('relief', 'le Rhône')],
  [/^geo-garonne$/, carte('relief', 'la Garonne')],
  [/^geo-(alpes|mont-blanc)$/, carte('relief', 'les Alpes')],
  [/^geo-pyrenees$/, carte('relief', 'les Pyrénées')],
  [/^geo-(ocean-ouest|mer-sud|manche)$/, carte('relief')],
  [/^geo-continent-fr$/, carte('continents', 'europe')],
  [/^geo-sahara$/, carte('continents', 'afrique')],
  [/^geo-amazonie$/, carte('continents', 'ameriqueSud')],
  [/^geo-prog-ocean-amerique$/, carte('continents')],
  [/^geo-kangourou$/, carte('animaux', 'le kangourou')],
  [/^geo-(fleuve|littoral|montagne-haut|classe-climats-(une-plaine|baisse))$/, fiche('paysage')],
  [/^(sci-vapeur|geo-prog26-climats-de-rivieres-ou-du-sous-s)$/, fiche('eau')],
  [/^geo-classe-climats-(la-lave|le-cratere|le-magma)$/, fiche('volcan')],
];

const MERVEILLES = { 'les pyramides de Gizeh': 'les pyramides de Gizeh', 'la Grande Muraille de Chine': 'la Grande Muraille', 'la tour Eiffel': 'la tour Eiffel', 'la statue de la Liberté': 'la statue de la Liberté', 'le Machu Picchu': 'Machu Picchu' };
const lieu = (couche, nom) => (MONDE[couche].some((m) => m[4] === nom) ? carte(couche, nom) : null);

/** Questions sur une image : la carte de France, celle du monde, la frise. */
function parImage(q) {
  const { image: im, id, answer } = q;
  if (im.map === 'france') {
    if (/region/.test(id)) return null; // les régions ne sont pas sur nos cartes
    if (im.city) return carte('villes', im.city);
    if (/fleuve-ville/.test(id)) return carte('villes', answer);
    return carte('relief', im.river ?? im.mountain);
  }
  if (im.map === 'monde') {
    if (im.ocean) return carte('continents');
    if (/-animal-/.test(id)) return lieu('animaux', answer);
    if (/-merveille-/.test(id)) return lieu('monuments', MERVEILLES[answer]);
    if (/-capitale-/.test(id)) return lieu('capitales', answer);
    if (/-(pays|fleuve)-/.test(id)) return null;
    const c = Object.entries(TERRES).find(([, t]) => t[3] === im.continent);
    return c ? carte('continents', c[0]) : null;
  }
  const n = im.timeline ? PERIODES.findIndex((p) => String(answer).replace(/^(la |le |les |l’)/, '').toLowerCase() === p.nom.toLowerCase()) : -1;
  return n >= 0 ? ere(n) : null;
}

/** Un calcul des tables de 1 à 10 : 7 × 8, 8 × ? = 56, 56 ÷ 8, 6 + 7, le double de 7. */
function parCalcul(q) {
  const ok = (op, a, b) => ([a, b].every((n) => Number.isInteger(n) && n >= 1 && n <= 10) ? { page: 'tables', op, a, b } : null);
  const p = q.prompt;
  const r = Number(q.answer);
  let m = p.match(/^(\d+) ([×+]) (\d+|\?) = (\d+|\?)(?: \?)?$/);
  if (m) return ok(m[2], Number(m[1]), m[3] === '?' ? r : Number(m[3]));
  m = p.match(/^(\d+) ÷ (\d+) = \?$/);
  if (m) return ok('×', Number(m[2]), r);
  m = p.match(/^Quel est le double de (\d+) \?$/);
  return m ? ok('×', 2, Number(m[1])) : null;
}

const nu = (s) => s.replace(/^(la |le |les |l’)/, '');

/** Un mot expliqué dans une famille, ou un couple de contraires. */
function parMot(q) {
  const langue = q.subject === 'anglais' ? 'en' : 'fr';
  const cite = q.prompt.match(/« (.+?) »/)?.[1];
  const a = (m) => m === cite || m === q.answer;
  if (langue === 'fr') {
    if (/^fr-contr/.test(q.id)) return CONTRAIRES.fr.some((x) => [x[2], x[4]].map(nu).includes(cite) && [x[2], x[4]].map(nu).includes(q.answer)) ? { page: 'mots', jeu: 'contraires', langue, mot: cite } : null;
    const f = /^fr-famille/.test(q.id) && FAMILLES.fr.find((x) => nu(x.m) === cite && x.mots.some(([m]) => m === q.answer));
    return f ? { page: 'mots', jeu: 'familles', langue, mot: f.m } : null;
  }
  if (!/^en-(fr|en|img|img2|cat|big|yes|no)\b/.test(q.id)) return null; // un mot seul, pas une phrase
  const f = FAMILLES.en.find((x) => x.mots.some(([m]) => a(m)));
  if (f) return { page: 'mots', jeu: 'familles', langue, mot: f.m };
  const c = CONTRAIRES.en.find((x) => a(x[2]) || a(x[4]));
  return c ? { page: 'mots', jeu: 'contraires', langue, mot: a(c[2]) ? c[2] : c[4] } : null;
}

/** Un pays, son drapeau ou sa capitale : la carte de son continent. */
function parPays({ id, answer }) {
  const vue = /capitale/.test(id) ? 'capitales' : /drapeau-/.test(id) ? 'drapeaux' : 'pays';
  const hit = /^(geo-capitale-|geo-botte$|img-drapeau-|img-montagne-voisin-|pays-)/.test(id) && Object.entries(TOUS).find(([, p]) => p[vue === 'capitales' ? 3 : 1] === answer);
  return hit ? { ...carte(regionsDe(hit[0])[0], hit[0]), vue } : null;
}

/** Où revoir la réponse de cette question dans le mode Apprendre ? */
export function lessonOf(q) {
  if (!q || q.custom) return null; // question d'un parent
  const id = String(q.id).replace(/^ecoute:/, '');
  if (q.subject === 'maths') return q.image ? null : parCalcul(q);
  if (q.subject === 'francais' || q.subject === 'anglais') return parMot({ ...q, id });
  const pays = parPays({ id, answer: q.answer });
  if (pays) return pays;
  const hit = PAR_ID.find(([ids]) => ids.test(id));
  if (hit) return hit[1];
  if (/^geo-capitale-/.test(id)) return lieu('capitales', q.answer);
  return typeof q.image === 'object' && q.image ? parImage(q) : null;
}

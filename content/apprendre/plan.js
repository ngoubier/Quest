// LE PLAN COMMUN DES MODES APPRENDRE ET QUIZ : sept matières, leurs thèmes, et pour chaque thème ce qu'on découvre et ce qu'on demande.
// Une nouvelle activité ou un nouveau thème de questions : une ligne ici. tests/plan.test.js vérifie que rien n'est oublié.
//
// matière : { id, nom, im, c (couleur), clair (fond), niv (niveau caché, game/apprendre/progres.js), themes }. Ni rouge ni vert : ils sont gardés pour les réponses.
// thème : { id, nom, activites, questions, art?, niv? }
//   activites : adresses du mode Apprendre (« cartes:continents »), ou { nom, cible, art, per? } ; cible : voir liens.js ; per : période de la frise
//   questions : [matière du Quiz, thème du Quiz] (content/quiz/qcm.js ; « pays » : content/quiz/pays.js), ou { kinds } pour des calculs fabriqués
//   art : le dessin (emojis, ou adresse d'une activité) ; sans lui, celui de la première activité
const ere = (per) => ({ nom: 'Sur la frise', cible: { page: 'frise', ere: per }, art: 'frise:tout', per });
const pays = (r) => [['pays', 'Pays', `cartes:${r}`], ['capitales', 'Capitales', '🏙️ 📍'], ['drapeaux', 'Drapeaux', `drapeaux:${r}`]].map(([vue, nom, art]) => ({ nom, cible: { page: 'cartes', couche: r, vue }, art, ids: `cartes:${r}` }));
const continent = (id, nom, r = id) => ({ id, nom, activites: pays(r), questions: [...(r === 'europe' ? [['geographie', r]] : []), ['pays', r]], art: `cartes:${r}` });

export const PLAN = [
  { id: 'francais', nom: 'Français', im: '📖', c: '#a83f93', clair: '#f6dff1', niv: 'Français', themes: [
    { id: 'vocabulaire', nom: 'Vocabulaire', activites: ['mots:fr-familles', 'mots:fr-contraires'], questions: [['francais', 'images'], ['francais', 'vocabulaire']] },
    { id: 'conjugaison', nom: 'Conjugaison', activites: [{ nom: 'Les roues des verbes', cible: { va: 'mots:verbes' }, art: 'mots:verbes', ids: 'mots:verbes' }, { nom: 'Tous les verbes', cible: { va: 'verbe:melange' }, art: '🎯 ✏️' }], questions: [['francais', 'conjugaison']] },
    { id: 'phrases', nom: 'Les phrases', activites: ['train:folle', 'train:atteler', 'train:controle'], questions: [['francais', 'grammaire'], ['francais', 'accords']] },
    { id: 'orthographe', nom: 'Orthographe', activites: [], questions: [['dictee', 'mots'], ['francais', 'homophones'], ['francais', 'sons']], art: '✏️ 🔤' },
  ] },
  { id: 'maths', nom: 'Maths', im: '🔢', c: '#6a4fd0', clair: '#e5dffb', niv: 'Calcul', themes: [
    { id: 'tables', nom: 'Calcul et tables', activites: [
      { nom: 'Table d’addition', cible: { va: 'tables:add' }, art: 'tables:add' }, { nom: 'Table de multiplication', cible: { va: 'tables:mul' }, art: 'tables:mul' },
      { nom: 'Chasse aux additions', cible: { va: 'tables:chasse-add' }, art: 'tables:chasse-add' }, { nom: 'Chasse aux multiplications', cible: { va: 'tables:chasse-mul' }, art: 'tables:chasse-mul' },
    ], questions: [['maths', 'calcul'], ['maths', 'tables'], ['maths', 'problemes']] },
    { id: 'fractions', nom: 'Fractions', niv: 'Fractions', activites: 'fractions', questions: [['maths', 'fractions']] },
    { id: 'figures', nom: 'Nombres et figures', activites: [], questions: [['maths', 'nombres'], ['maths', 'figures'], ['maths', 'images'], ['maths', 'hasard']], art: '📐 📊' },
  ] },
  { id: 'histoire', nom: 'Histoire', im: '🏰', c: '#9a6a10', clair: '#fbecc6', niv: 'Histoire', themes: [
    { id: 'temps', nom: 'Le temps qui passe', activites: ['frise:tout', 'frise:p', 'frise:i', 'frise:e', 'rue:promenade', 'rue:intrus'], questions: [['histoire', 'temps']] },
    { id: 'prehistoire', nom: 'La Préhistoire', activites: [ere(0)], questions: [['histoire', 'prehistoire']], art: '🦣 🔥' },
    { id: 'antiquite', nom: 'L’Antiquité', activites: [ere(1), 'fiche-pyramide'], questions: [['histoire', 'antiquite']], art: '🏛️ 🏺' },
    { id: 'moyen-age', nom: 'Le Moyen Âge', activites: [ere(2), 'fiche-chateau'], questions: [['histoire', 'moyen-age']], art: '🏰 👑' },
    { id: 'modernes', nom: 'Les Temps modernes', activites: [ere(3)], questions: [['histoire', 'rois']], art: '⛵ 📜' },
    { id: 'contemporain', nom: 'De la Révolution à nos jours', activites: [ere(4)], questions: [['histoire', 'republique']], art: '🚂 🚀' },
  ] },
  { id: 'geographie', nom: 'Géographie', im: '🌍', c: '#1f74b8', clair: '#d8eafa', niv: 'Géographie', themes: [
    { id: 'monde', nom: 'Le monde', activites: ['cartes:continents', 'cartes:animaux', 'cartes:monuments', 'cartes:capitales', 'drapeaux:monde'], questions: [['geographie', 'monde']] },
    continent('europe', 'L’Europe'),
    continent('afrique', 'L’Afrique'),
    continent('asie', 'L’Asie'),
    continent('amerique-nord', 'L’Amérique du Nord', 'ameriqueNord'),
    continent('amerique-sud', 'L’Amérique du Sud', 'ameriqueSud'),
    continent('oceanie', 'L’Océanie'),
    { id: 'france', nom: 'La France', activites: ['cartes:departements', 'cartes:villes', 'cartes:visites', 'cartes:relief'], questions: [['geographie', 'france']] },
    { id: 'paysages', nom: 'Paysages et climats', activites: ['fiche-paysage', 'fiche-volcan'], questions: [['geographie', 'climats']] },
    { id: 'reperer', nom: 'Se repérer', activites: [], questions: [['geographie', 'reperes']], art: '🧭 🗺️' },
  ] },
  { id: 'sciences', nom: 'Sciences', im: '🔬', c: '#0f7588', clair: '#d3eef4', niv: 'Sciences', themes: [
    { id: 'corps', nom: 'Le corps humain', activites: ['corps:explorer', 'corps:oxygene', 'corps:tartine', 'corps:trouve'], questions: [['sciences', 'corps']] },
    { id: 'animaux', nom: 'Les animaux', activites: ['animaux:arbre', 'animaux:ranger', 'animaux:qui'], questions: [['sciences', 'animaux']] },
    { id: 'espace', nom: 'L’espace et le ciel', activites: ['espace:voyage', 'espace:tailles', 'espace:ordre'], questions: [['sciences', 'ciel']] },
    { id: 'matiere', nom: 'L’eau et la matière', activites: ['fiche-eau'], questions: [['sciences', 'matiere']] },
    { id: 'plantes', nom: 'Les plantes et la mer', activites: [], questions: [['sciences', 'plantes'], ['sciences', 'mer']], art: '🌻 🐚' },
  ] },
  { id: 'anglais', nom: 'Anglais', im: '💬', c: '#b85a12', clair: '#fde4cf', niv: 'Anglais', themes: [
    { id: 'mots', nom: 'Les mots', activites: ['mots:en-familles', 'mots:en-contraires'], questions: [['anglais', 'mots'], ['anglais', 'nombres'], ['anglais', 'jours']] },
    { id: 'ecouter', nom: 'Écouter', activites: ['mots:maison'], questions: [['ecoute', 'image'], ['ecoute', 'sens'], ['ecoute', 'mots'], ['ecoute', 'phrases']], art: '🎧 🔊' },
    { id: 'phrases', nom: 'Petites phrases', activites: [], questions: [['anglais', 'phrases'], ['anglais', 'culture']], art: '💬 👋' },
  ] },
  { id: 'vie', nom: 'Vie quotidienne', im: '🏠', c: '#7a5236', clair: '#efe2d6', niv: 'Quotidien', themes: [
    { id: 'heure', nom: 'L’heure', niv: 'Heure', activites: 'heure', questions: [{ kinds: ['clockHour', 'clockDemi', 'clockHalf', 'clockFive', 'clockLater', 'seconds'] }] },
    { id: 'marche', nom: 'Le marché', niv: 'Monnaie', activites: 'marche', questions: [{ kinds: ['moneyCoins', 'moneySmall', 'moneyNotes', 'moneyChange', 'moneyCents', 'moneyMissing'] }] },
    { id: 'jours', nom: 'Jours et saisons', activites: [], questions: [['quotidien', 'temps']], art: '📅 🍂' },
    { id: 'sante', nom: 'Santé et sécurité', activites: [], questions: [['quotidien', 'securite']], art: '🪥 🚸' },
    { id: 'ensemble', nom: 'Vivre ensemble', activites: [], questions: [['quotidien', 'citoyen'], ['quotidien', 'maison']], art: '🤝 🏘️' },
  ] },
];
for (const m of PLAN) for (const t of m.themes) { t.mat = m; t.niv ??= m.niv; }

/** La matière d'une question du Quiz, d'après sa partie (« dictee », « ecoute », « images »…) ou sa matière. */
export const matiereDe = (q) => PLAN.find((m) => m.themes.some((t) => t.questions.some((z) => z[0] === q.part || z[0] === q.subject))) ?? PLAN[0];
/** Le niveau caché que cette question fait bouger. */
export const nivDe = (q) => q.niv ?? matiereDe(q).niv;

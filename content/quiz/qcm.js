// MODE QUIZ : toutes les questions de la banque, rangées par matière et par thème, toujours en choix multiples.
// Une question à écrire (ou une dictée) devient un QCM grâce aux mauvaises réponses ci-dessous,
// ou à celles qu'on calcule (nombres) ou qu'on prend à ses voisines (images à nommer, capitales).
import { MODE_PAYS } from './pays.js';
import { fmt, makeKind, MATHS_KINDS } from './maths.js';
import { IMAGES_GENERATOR } from './images.js';
import { englishOf } from '../../gameplay/quiz/english.js';
import { parseNumber } from '../../gameplay/quiz/answers.js';

// Mauvaises réponses écrites à la main : « id = mauvaise 1|mauvaise 2 ».
const WRONG = new Map(
  `
fr-apres-m = l|o
fr-avant-d = e|b
fr-apres-b = a|d
fr-apres-s = r|u
fr-avant-j = k|h
fr-derniere = a|y
fr-nb-lettres = 20|30
fr-contr-grand = gros|haut
fr-contr-chaud = tiède|sec
fr-contr-jour = matin|soleil
fr-contr-monter = grimper|sauter
fr-contr-rapide = pressé|fort
fr-contraire-petit = fin|court
fr-contraire-froid = glacé|mouillé
fr-contraire-nuit = lune|soir
fr-contraire-haut = loin|devant
fr-contraire-oui = peut-être|merci
fr-contraire-ouvert = cassé|vide
fr-contraire-triste = fatigué|fâché
fr-contraire-propre = lavé|neuf
fr-contraire-lourd = gros|solide
fr-contraire-plein = rempli|grand
fr-contraire-dedans = dessus|devant
fr-contraire-avant = pendant|devant
fr-contraire-gentil = poli|timide
fr-contraire-facile = simple|rapide
fr-contraire-long = large|étroit
fr-contraire-commencer = débuter|essayer
fr-contraire-jeune = petit|neuf
fr-contraire-acheter = payer|choisir
fr-contraire-entrer = rentrer|courir
fr-contraire-premier = deuxième|meilleur
fr-contraire-accepter = recevoir|demander
fr-contraire-ancien = vieux|usé
fr-contraire-gagner = jouer|réussir
fr-contraire-augmenter = grandir|ajouter
fr-contraire-courageux = brave|calme
fr-pluriel-cheval = chevals|chevaus
fr-pluriel-journal = journals|journeaux
fr-pluriel-oeil = œils|yeus
fr-pluriel-bijou = bijous|bijou
fr-pluriel-chats = chat|chatx
fr-pluriel-fleurs = fleur|fleurx
fr-pluriel-oiseaux = oiseau|oiseaus
fr-pluriel-bateaux = bateaus|bateau
fr-pluriel-animaux = animals|animeaux
fr-pluriel-ga-teaux = gâteaus|gâteau
fr-pluriel-jeux = jeus|jeu
fr-pluriel-cheveux = cheveus|chevaux
fr-pluriel-souris = souri|souriss
fr-pluriel-ho-pitaux = hôpitals|hôpiteaux
fr-pluriel-travaux = travails|traveaux
fr-pluriel-cailloux = caillous|caillou
fr-pluriel-nez = nezs|nés
fr-pluriel-genoux = genous|genou
fr-pluriel-pneus = pneux|pneu
fr-pluriel-bals = baux|bal
fr-pluriel-vitraux = vitrails|vitreaux
fr-pluriel-festivals = festivaux|festival
fr-feminin-acteur = acteuse|acteure
fr-fem-lion = lione|lionesse
fr-fem-boulanger = boulangeuse|boulangesse
fr-fem-chien = chiene|chiot
fr-feminin-amie = amis|amite
fr-feminin-marchande = marchante|marchandise
fr-feminin-chatte = chate|chaton
fr-feminin-princesse = princeuse|prince
fr-feminin-reine = royaume|roite
fr-feminin-coiffeuse = coiffeure|coiffrice
fr-feminin-fermie-re = fermeuse|fermiette
fr-feminin-directrice = directeuse|directeure
fr-feminin-jument = poulain|chevale
fr-feminin-poule = coque|poussin
fr-feminin-tigresse = tigreuse|tigrette
fr-feminin-impe-ratrice = empereuse|princesse
fr-feminin-nie-ce = cousine|neveuse
fr-feminin-he-roi-ne = héroïque|hérosse
conj-etre-je = es|est
conj-avoir-tu = a|ai
conj-chanter-nous = chantez|chantent
conj-finir-ils = finit|finisse
conj-faire-vous = faisez|font
conj-aller-futur = allerai|vais
conj-manger-pc = mangeons|sommes mangés
conj2-0-es = est|et
conj2-1-a = as|à
conj2-2-sommes = sont|êtes
conj2-3-chante = chantes|chantent
conj2-4-ont = sont|on
conj2-5-e-tes = été|sommes
conj2-6-joues = joue|jouent
conj2-7-sont = son|est
conj2-8-avons = avez|avont
conj2-9-regardez = regarder|regardé
conj2-10-vais = va|vas
conj2-11-finit = finis|finie
conj2-12-mangeons = mangons|mangez
conj2-13-vont = va|allent
conj2-14-fais = fait|faites
conj2-15-peux = peut|peus
conj2-16-seras = sera|serais
conj2-17-aurons = auront|avons
conj2-18-jouais = jouait|jouerai
conj2-19-a-fini = a finit|est fini
conj2-20-habitaient = habitait|habiteront
conj2-21-viendrez = venez|viendrai
conj2-22-prenons = prendons|prenez
conj2-23-veulent = veut|voulent
prog-futur-chanter = chantera|chantais
prog-futur-jouer = jouerons|jouaient
prog-imparfait-etre = était|es
prog-imparfait-avoir = avais|aura
prog-pc-jouer = a joué|as jouer
prog-pc-regarder = as regardé|a regarder
prog-imparfait-aller = allons|irons
prog-imparfait-faire = faisais|fera
prog-futur-faire = fera|faisais
prog-futur-voir = verra|voiras
prog-pc-prendre = as prendu|a pris
prog-pc-faire = avons faits|faisons
prog-present-dire = disez|disent
prog-present-voir = voit|voyent
prog-present-choisir = choisons|choisissez
prog-imparfait-finir = finissais|finira
prog-futur-grandir = grandira|grandissais
prog-present-lancer = lancons|lancez
prog-present-nettoyer = nettoye|nettoies
prog-pc-venir = ont venu|sont venus
prog-ps-prendre = prena|prenait
prog-ps-faire = faisa|faisait
prog-ps-venir = vena|venait
prog-pqp-manger = avons mangé|aurons mangé
prog-pqp-finir = a fini|aura fini
fr-petit-chat = chiot|chatte
fr-petit-chien = chaton|chienne
fr-petit-vache = agneau|poulain
fr-petit-poule = canard|coq
fr-petit-cheval = veau|jument
fr-petit-mouton = chevreau|brebis
fr-cri-chien = ronronne|chante
fr-maison-abeille = niche|terrier
fr-maison-oiseau = niche|terrier
geo-capitale-fr = Lyon|Marseille
hist-pyramides = Italie|Grèce
hist-bastille = 1492|1914
hist-marianne = Jeanne d’Arc|Cléopâtre
hist-millenaire = 100|10
hist-1492 = 1789|1515
geo-mont-blanc = Everest|Puy de Dôme
geo-nb-continents-2 = 3|10
sci-araignee = 6|10
sci-insecte = 8|4
sci-pattes-chat = 2|6
sci-pattes-oiseau = 4|6
sci-sens-nb = 3|10
sci-doigts = 4|10
vq-weekend = 1|3
vq-vendredi = jeudi|dimanche
vq-mars = février|mai
vq-heures = 12|60
vq-minutes = 24|100
vq-jours-semaine = 5|10
vq-mois-annee = 10|7
vq-saisons-nb = 3|12
vq-apres-lundi = mercredi|dimanche
vq-apres-mercredi = mardi|vendredi
vq-apres-dimanche = samedi|mardi
vq-avant-samedi = jeudi|dimanche
vq-apres-juin = mai|août
vq-apres-decembre = novembre|février
vq-avant-octobre = novembre|août
vq-secondes = 24|100
dict-chat = cha|chas
dict-lune = lunne|lun
dict-vélo = vélot|vello
dict-moto = mauto|motau
dict-lit = li|lis
dict-robe = robbe|robbes
dict-tomate = tomatte|taumate
dict-livre = livr|livrre
dict-pomme = pome|paume
dict-ami = amit|hami
dict-papa = pappa|papat
dict-domino = dominot|dommino
dict-vache = vach|vashe
dict-rat = ras|ra
dict-sac = sak|saque
dict-nid = nit|ni
dict-bébé = bébée|bebé
dict-banane = bananne|bannane
dict-salade = sallade|saladde
dict-mur = murre|murt
dict-été = étée|aité
dict-mari = marit|mahri
dict-petit = peti|petie
dict-samedi = samdi|sammedi
dict-maison = maizon|méson
dict-école = écolle|aicole
dict-poisson = poison|poiçon
dict-oiseau = oisau|oizeau
dict-lapin = lapain|lappin
dict-cheval = chevale|jeval
dict-bateau = batau|batteau
dict-fleur = fleure|flleur
dict-soleil = soleille|solleil
dict-jouet = jouais|jouer
dict-jardin = jardain|gardin
dict-chemin = chemain|chemein
dict-mouton = moutont|mouttond
dict-cochon = cochont|coshon
dict-gâteau = gatau|gâtau
dict-ballon = balon|ballont
dict-table = tabl|tabe
dict-forêt = forest|foraît
dict-étoile = étoille|aitoile
dict-souris = souri|sourit
dict-cadeau = cadau|cadaut
dict-lundi = lundit|lindi
dict-matin = mattin|matain
dict-dimanche = dimenche|dimanshe
dict-pantalon = pentalon|pantalont
dict-chocolat = chocola|chocolas
dict-éléphant = éléfant|éléphan
dict-crayon = craillon|créyon
dict-cahier = caïer|cayer
dict-montagne = montanne|montaigne
dict-garçon = garson|garcon
dict-feuille = feuile|feille
dict-château = chatau|chatteau
dict-fenêtre = fenêttre|fenaitre
dict-boulanger = boulangé|boulenger
dict-sorcière = sorsière|sorcierre
dict-girafe = girraffe|jirafe
dict-fromage = fromaje|frommage
dict-guitare = gitare|guitarre
dict-fraise = fraize|frèse
dict-tortue = tortu|torture
dict-pompier = ponpier|pompié
dict-voiture = voitture|voature
dict-mercredi = mercredit|mèrcredi
dict-janvier = janvié|jenvier
dict-famille = famile|fammille
dict-cuisine = cuizine|quisine
dict-histoire = istoire|histoir
dict-papillon = papiyon|papilon
dict-parapluie = paraplui|parrapluie
dict-escargot = escargo|éscargot
dict-citrouille = citrouile|sitrouille
dict-grenouille = grenouile|grennouille
dict-ordinateur = ordinnateur|ordinater
dict-beaucoup = beaucou|baucoup
dict-toujours = toujour|toujourd
dict-longtemps = lontemps|longtemp
dict-maintenant = maintenent|mintenant
dict-souvent = souvant|souvan
dict-quelquefois = quelquefoi|quelquefoit
dict-crocodile = crocodille|crocaudile
dict-hérisson = hérison|érisson
dict-perroquet = peroquet|perroqué
dict-bibliothèque = bibliotèque|biblioteque
dict-fusée = fusé|fuzée
dict-pharmacie = farmacie|pharmacit
dict-pourquoi = pourquois|pourqoi
dict-parce que = parceque|parsque
dict-pendant = pandent|pandant
dict-bientôt = bientot|bientôs
dict-quelqu’un = quelqun|quelqu’uns
dict-février = févrié|fevrier
dict-hélicoptère = élicoptère|hélicoptaire
dict-téléphone = téléfone|télèphone
dict-dinosaure = dinausore|dinosore
dict-champignon = chanpignon|champinion
dict-abeille = abeile|habeille
dict-automne = autonne|automme
dict-aujourd’hui = aujourdhui|aujourd’huit
dict-plusieurs = plusieur|plussieurs
dict-autrefois = autrefoi|autrefoit
dict-printemps = printemp|printant
dict-cependant = cependent|sependant
dict-désormais = désormai|désormé
dict-kangourou = kangouroux|cangourou
dict-rhinocéros = rinocéros|rhinocéro
dict-pyramide = piramide|pyramyde
dict-thermomètre = termomètre|thermometre
dict-bicyclette = biciclette|bicyclète
dict-orchestre = orquestre|orchèstre
dict-nécessaire = nécéssaire|necessaire
dict-quelques-uns = quelqu’uns|quelques-un
dict-malheureusement = malheureusemant|malheureusment
dict-aussitôt = aussitot|aussitos
dict-davantage = davantaje|davantages
dict-exactement = exactemant|exatement
`
    .trim()
    .split('\n')
    .map((l) => l.split(' = ')).map(([id, list]) => [id, list.split('|')]),
);

const shuffle = (rng, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Deux nombres proches du bon : une unité ou une dizaine d'écart, ou un zéro de trop. */
function nearNumbers(rng, answer) {
  const text = String(answer).replace(/\s/g, '');
  const places = text.includes(',') ? text.split(',')[1].length : 0;
  const unit = 10 ** places;
  const n = Math.round(parseNumber(text) * unit); // calcul en entiers : pas d'erreur d'arrondi
  const show = (v) => (places ? (v / unit).toFixed(places).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',') : fmt(v));
  const near = shuffle(rng, n >= 20 ? [n - 10, n + 10, n - 1, n + 1, n + 2] : [n - 1, n + 1, n + 2, n - 2]);
  if (!places && n >= 100 && n % 10 === 0) near.unshift(n * 10, n / 10);
  const good = show(n);
  return [...new Set(near.filter((v) => v >= 0).map(show))].filter((v) => v !== good).slice(0, 2);
}

/** Des questions du même genre servent de mauvaises réponses : images à nommer, capitales. */
const FAMILY = /^(img-|en-img|geo-capitale-)/;

/**
 * La même question, en choix multiples. Un QCM reste tel quel.
 * @param {object} q
 * @param {{ rng: Function, questions?: object[] }} o  questions : la banque, pour les réponses voisines
 */
export function toChoice(q, { rng, questions = [] }) {
  if (q.type === 'choice') return q;
  let wrong = WRONG.get(q.id);
  const family = q.id?.match(FAMILY)?.[0];
  if (!wrong && family) {
    const mates = questions.filter((o) => o.type !== 'choice' && o.subject === q.subject && o.id.startsWith(family) && o.answer !== q.answer && Math.abs(o.ages[0] - q.ages[0]) <= 1);
    wrong = shuffle(rng, new Set(mates.map((o) => o.answer))).slice(0, 2);
  }
  if (!wrong && parseNumber(q.answer) !== null) wrong = nearNumbers(rng, q.answer);
  if (!wrong || wrong.length < 2) return null;
  const prompt = q.type !== 'dictation' ? q.prompt : q.image ? 'Comment s’écrit ce mot ?' : 'Quel mot est bien écrit ?';
  return { ...q, type: 'choice', prompt, choices: [q.answer, ...wrong] };
}

// ---------------------------------------------------------------- thèmes
// Chaque thème : un nom, et ses questions (début de l'identifiant). Le dernier thème d'une matière prend le reste.
export const TOPICS = {
  maths: [
    { id: 'calcul', label: 'Additions et soustractions', kinds: ['add10', 'sub10', 'add20', 'hole20', 'complement10', 'add100', 'sub100', 'hundreds', 'add1000', 'sub1000', 'add10000', 'addBig', 'tens'] },
    { id: 'tables', label: 'Multiplier et diviser', kinds: ['table9', 'timesHole', 'double', 'half', 'smallDouble', 'smallHalf', 'div', 'divBig', 'times10', 'bigMul', 'mulTwo', 'remainder'] },
    { id: 'nombres', label: 'Les nombres', kinds: ['count', 'compare100', 'compare1000', 'compare10000', 'compareBig', 'compareHuge', 'digit1000', 'digit10000', 'digitBig', 'sequence'] },
    { id: 'fractions', label: 'Fractions et décimaux', kinds: ['addFraction', 'compareFraction', 'equalFraction', 'addFractionBig', 'fraction', 'fractionDecimal', 'fractionOf', 'addTenths', 'addHundredths', 'compareHundredths', 'compareThousandths', 'decimalTimes', 'decimalOver', 'halfOdd', 'divDecimal'] },
    { id: 'problemes', label: 'Problèmes', kinds: ['problemAdd', 'problemSub', 'problemMul', 'problemShare', 'problemSteps', 'proportion'] },
    { id: 'monnaie', label: 'L’heure et la monnaie', kinds: ['clockHour', 'clockDemi', 'clockHalf', 'clockFive', 'clockLater', 'seconds', 'moneyCoins', 'moneySmall', 'moneyNotes', 'moneyChange', 'moneyCents', 'moneyMissing'] },
    { id: 'images', label: 'Lire un graphique', images: true },
    { id: 'figures', label: 'Figures et mesures', kinds: ['measures', 'perimeter', 'area'], ids: /./ },
    { id: 'hasard', label: 'Le hasard' },
  ],
  francais: [
    { id: 'images', label: 'Nommer une image', ids: /^img-/ },
    { id: 'conjugaison', label: 'Conjugaison', ids: /^(conj|prog-(futur|imparfait|pc|present|ps|pqp|temps|infinitif)|fr-(infinitif|groupe|temps))/ },
    { id: 'accords', label: 'Pluriel, féminin, accords', ids: /^(fr-(pluriel|fem|accord)|prog-(un-une|pluriel|petite))/ },
    { id: 'vocabulaire', label: 'Vocabulaire', ids: /^(fr-(contr|syn|famille|prefixe|intrus|petit|cri|maison)|prog-(figure|niveau))/ },
    { id: 'homophones', label: 'a ou à, et ou est…', ids: /^fr-(homo|ces|ou)-/ },
    { id: 'sons', label: 'Lettres et sons', ids: /^fr-(voyelle|syll|son|rime|muette|consonne|apres|avant|derniere|nb|ordre|dico|lettre)/ },
    { id: 'grammaire', label: 'Grammaire', ids: /./ },
  ],
  dictee: [{ id: 'mots', label: 'Mots bien écrits', ids: /./ }],
  histoire: [
    { id: 'temps', label: 'Le temps qui passe', ids: /^(img-(frise|avant)|hist-(siecle|millenaire|passe|autrefois|ordre|prog-(generations|parents|decennie|epoque|traces)))/ },
    { id: 'prehistoire', label: 'La Préhistoire', ids: /^hist-(grottes|feu|dino|grotte|mammouth|silex|chasse|lascaux|agriculture|ecriture|prog-(paleo|neo|otzi))/ },
    { id: 'antiquite', label: 'L’Antiquité', ids: /^(lieu-antiquite|hist-(pyramides|gaulois|romains|pharaon|hieroglyphes|momie|gaule|cesar|alesia|gallo|prog-(auguste|thermes|amphi)))/ },
    { id: 'moyen-age', label: 'Le Moyen Âge', ids: /^hist-(chateau|charlemagne|jeanne|chevalier|roi-chateau|couronne|clovis|moyen|paysans|cathedrale|800|vikings|prog-(476|hugues|sacre|philippe|alienor|blanche|cent-ans|seigneurie|roman))/ },
    { id: 'rois', label: 'Rois et grands voyages', ids: /^hist-(roi-soleil|imprimerie|1492|colomb|francois|renaissance|versailles|prog-(chambord|magellan|edit|traite|absolu))/ },
    { id: 'republique', label: 'De la Révolution à nos jours', ids: /./ },
  ],
  geographie: [
    { id: 'france', label: 'La France', ids: /^(img-(ville|fleuve|montagne|mer)|geo-(capitale-fr|loire|ocean-ouest|mer-sud|regions|rennes|marseille|ile$|seine|hexagone|voisin|pays$|pyrenees|alpes|manche|rhone|garonne|lyon|outre-mer|mont-blanc|prog-(rhin|maroni|guyane|prefecture|departements|martinique|occitanie|grand-est|hauts|mayotte)))/ },
    { id: 'europe', label: 'Capitales, drapeaux, Europe', ids: /^(?!(img-drapeau-(le-japon|la-chine|les-etats-unis|la-cote-d-ivoire|le-mali|la-guinee|la-colombie)|geo-capitale-(tokyo|pekin|washington))$)(img-drapeau|geo-(drapeau|capitale|botte|ue|prog-ue))/ }, // les pays des autres continents : « Le monde »,
    { id: 'climats', label: 'Climats et paysages', ids: /^(lieu-deserts|geo-(climat|desert|littoral|montagne|ile-def|mer-eau|fleuve|ville|ferme|prog-(polaire|tempere|tropical|source|affluent|eau|epuration)))/ },
    { id: 'reperes', label: 'Carte et boussole', ids: /^(img-boussole|geo-(soleil|plan$|boussole|points|coucher|equateur|prog-(globe|planisphere|oppose|bleu)))/ },
    { id: 'monde', label: 'Le monde', ids: /./ },
  ],
  sciences: [
    { id: 'mer', label: 'La mer', ids: /^(lieu-mer|img-chaine-mer)/ },
    { id: 'corps', label: 'Le corps humain', ids: /^sci-(coeur|sens|doigts|dents|squelette|poumons|digestion|cerveau|muscles|oxygene|prog-(coude|genou|incisives|molaires))/ },
    { id: 'ciel', label: 'Le ciel et la météo', ids: /^sci-(terre|mercure|nuit|jour|lune|soleil|saisons|planetes|jupiter|mars|prog-(pleine|nouvelle|lunaison|pluvio|anemo|ombre|meteo|ordre))/ },
    { id: 'matiere', label: 'Matière et énergie', ids: /^sci-(glace|glacon|renouvelable|conducteur|pile|etats|vapeur|aimant|ombre|ebullition|eolienne|tri|melange|flotte|thermometre|prog-(interrupteur|pile|congelateur|verre|filtration|decantation|heterogene|mains|isolant|fossiles))/ },
    { id: 'plantes', label: 'Les plantes et la forêt', ids: /^(lieu-foret|sci-(plante|graine|automne|racines|photo))/ },
    { id: 'animaux', label: 'Les animaux', ids: /./ },
  ],
  quotidien: [
    { id: 'temps', label: 'Jours, mois, saisons', ids: /^vq-(weekend|vendredi|mars|hiver|heures|minutes|semaines|jours|mois|saison|apres|avant|secondes|noel|matin|soir|fevrier|premier|dernier|rentree|trimestre|bissextile|quart|demi|midi|minuit)/ },
    { id: 'securite', label: 'Santé et sécurité', ids: /^vq-(pieton|passage|casque|112|pompiers|samu|mains|dents|ceinture|feu|dodo|eau-boire|inconnu|prise|trottoir|police|incendie|medicament|ecran|fruits-legumes|medecin|dentiste|internet)/ },
    { id: 'citoyen', label: 'Vivre ensemble' },
    { id: 'maison', label: 'À la maison et en ville', ids: /./ },
  ],
  anglais: [
    { id: 'nombres', label: 'Nombres et couleurs', ids: /^en-(red|three|colors|number|(fr|en)-(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twenty|hundred|blue|yellow|green|black|white|pink|orange)$)/ },
    { id: 'jours', label: 'Jours et saisons', ids: /^en-(days|(fr|en)-(\w+day|summer|winter|spring|autumn)$)/ },
    { id: 'phrases', label: 'Petites phrases', ids: /^en-(prog|hello|iam|weather|thanks|bye|please|yes|no$|morning|night|name|old|how|like|heis|theyare|ihave|sunny)/ },
    { id: 'culture', label: 'Fêtes et pays anglophones' },
    { id: 'mots', label: 'Mots de tous les jours', ids: /./ },
  ],
};

/** Thème d'une question de la banque : le sien s'il est écrit (`topic`), sinon d'après son identifiant. */
export const topicOf = (q) => TOPICS[q.subject]?.find((t) => (q.topic ? t.id === q.topic : t.ids?.test(q.id))) ?? null;

/** Fabrique une question de maths de ce thème pour cet âge, ou null si la classe n'a rien dans ce thème. */
export function makeFor(topic, rng, age) {
  if (topic.images) return IMAGES_GENERATOR.make(rng, age);
  const kinds = MATHS_KINDS[age].filter((k) => topic.kinds?.includes(k));
  return kinds.length ? makeKind(rng.pick(kinds), rng) : null;
}

// ---------------------------------------------------------------- modes : « En images » et « Écoute l'anglais »
const has = (...keys) => (q) => typeof q.image === 'object' && keys.some((k) => q.image[k] != null);

/** Questions en images : chaque classe a les siennes, de plus en plus difficiles dans un même thème. */
const imageMode = (bank) => ({
  label: 'En images',
  questions: bank.questions.filter((q) => q.image && typeof q.image === 'object'),
  topics: [
    { id: 'monde', label: 'Carte du monde', test: (q) => q.image.map === 'monde' },
    { id: 'france', label: 'Carte de France', test: (q) => q.image.map === 'france' },
    { id: 'drapeaux', label: 'Drapeaux et boussole', test: has('flag', 'compass') },
    { id: 'frises', label: 'Frises du temps', test: has('timeline') },
    { id: 'chaines', label: 'Qui mange qui ?', test: has('chain') },
    { id: 'figures', label: 'Figures', test: has('shape') },
    { id: 'horloges', label: 'L’heure et les pièces', kinds: ['clockHour', 'clockDemi', 'clockHalf', 'clockFive', 'clockLater', 'moneyCoins', 'moneySmall', 'moneyNotes', 'moneyCents', 'moneyMissing'], test: has('clock', 'money') },
    { id: 'graphiques', label: 'Graphiques et fractions', images: true, test: has('bars', 'line', 'fraction') },
  ],
});

/** Une question d'anglais à l'oreille : `listen` est dit par la voix, et n'est écrit qu'à la correction. */
function toListen(q, spoken) {
  if (!spoken) return null; // rien à prononcer (repères culturels)
  const { text } = spoken;
  const base = { ...q, id: `ecoute:${q.id}`, listen: text, image: undefined };
  if (q.type === 'text') return { ...base, ages: [Math.max(6, q.ages[0] - 1), q.ages[1]], kind: 'image', prompt: 'Touche l’image du mot entendu.', answer: q.image, explain: `« ${text} »` };
  if (spoken.now) return { ...base, kind: text.includes(' ') ? 'phrases' : 'sens', prompt: 'Que veut dire ce que tu entends ?', explain: `« ${text} »` };
  const french = q.prompt.match(/^Comment dit-on « (.+?) »/)?.[1];
  return french ? { ...base, kind: 'mots', prompt: 'Quel mot entends-tu ?', explain: `En français : ${french}.` } : null;
}

/** CM1, CM2 : une phrase entière à comprendre, puis l'image à toucher. */
const SENTENCES = [
  [9, 'It lives in the water.', ['🐟', '🐦', '🐴'], 'Il vit dans l’eau.'],
  [9, 'It has got long ears.', ['🐰', '🐟', '🐔'], 'Il a de longues oreilles.'],
  [9, 'You can read it.', ['📖', '🍞', '🌳'], 'On peut le lire.'],
  [9, 'You can drink it.', ['🥛', '🍎', '🧀'], 'On peut le boire.'],
  [9, 'It can fly.', ['🐦', '🐶', '🐷'], 'Il peut voler.'],
  [9, 'It is red and you can eat it.', ['🍎', '🧀', '🌳'], 'C’est rouge et ça se mange.'],
  [10, 'We go there to learn.', ['🏫', '🏠', '🌳'], 'On y va pour apprendre.'],
  [10, 'It gives us milk.', ['🐮', '🐔', '🐶'], 'Elle nous donne du lait.'],
  [10, 'The cat is under the table, not the dog.', ['🐱', '🐶', '🐰'], 'Le chat est sous la table, pas le chien.'],
  [10, 'You wear them on your feet.', ['👟', '🧤', '🎩'], 'On les porte aux pieds.'],
  [10, 'You need it when it rains.', ['☂️', '🕶️', '🚲'], 'On en a besoin quand il pleut.'],
  [10, 'It is faster than a car.', ['✈️', '🚲', '🐢'], 'C’est plus rapide qu’une voiture.'],
].map(([age, listen, choices, french], i) => ({ id: `ecoute:phrase-${i}`, subject: 'anglais', type: 'choice', ages: [age, 10], kind: 'image', listen, prompt: 'Écoute, puis touche la bonne image.', choices, answer: choices[0], explain: `« ${listen} » ${french}` }));

const listenMode = (bank) => {
  const said = new Set();
  const list = [...bank.questions.filter((q) => q.subject === 'anglais').map((q) => toListen(q, englishOf(q))), ...SENTENCES];
  const questions = list.filter((q) => q && !said.has(`${q.kind} ${q.listen}`) && said.add(`${q.kind} ${q.listen}`));
  const pictures = questions.filter((q) => q.kind === 'image' && !q.choices);
  pictures.forEach((q, i) => {
    q.type = 'choice';
    q.choices = [0, 5, 11].map((d) => pictures[(i + d) % pictures.length].answer);
  });
  return {
    label: 'Écoute l’anglais',
    questions,
    topics: [
      { id: 'image', label: 'Trouve l’image' },
      { id: 'sens', label: 'Trouve en français' },
      { id: 'mots', label: 'Trouve le mot anglais' },
      { id: 'phrases', label: 'Petites phrases' },
    ].map((t) => ({ ...t, test: (q) => q.kind === t.id })),
  };
};

/** Les modes à part, à côté des matières. */
export const makeModes = (bank) => ({ images: imageMode(bank), ecoute: listenMode(bank), pays: MODE_PAYS });

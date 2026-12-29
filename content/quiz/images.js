import { CITIES, RIVERS, MOUNTAINS, SEAS, OCEANS, CONTINENT_NAMES, FLAGS } from '../../gameplay/quiz/pictures.js';
import { fmt } from './maths.js';

// QUESTIONS EN IMAGES : cartes, frise du temps, chaînes alimentaires, figures, drapeaux, boussole.
// Images dessinées par le jeu : gameplay/quiz/pictures.js. Les choix : la bonne réponse d'abord.

const out = [];
const add = (id, subject, ages, image, prompt, choices, explain) => out.push({ id: `img-${id}`, subject, ages, type: 'choice', image, prompt, choices, answer: choices[0], explain });
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

// ------------------------------------------------------------ géographie : carte de France
const city = (name, ages, others, explain) => (CITIES[name], add(`ville-${slug(name)}`, 'geographie', ages, { map: 'france', city: name }, 'Quelle ville est au point rouge ?', [name, ...others], explain));
city('Paris', [7, 8], ['Marseille', 'Lyon', 'Lille'], 'Paris, la capitale, est au nord du pays, sur la Seine.');
city('Marseille', [8, 9], ['Lille', 'Strasbourg', 'Nantes'], 'Marseille est un grand port, au bord de la Méditerranée.');
city('Lyon', [8, 10], ['Bordeaux', 'Rennes', 'Lille'], 'Lyon est à l’est, là où la Saône rejoint le Rhône.');
city('Lille', [8, 10], ['Toulouse', 'Nice', 'Lyon'], 'Lille est tout au nord, près de la Belgique.');
city('Brest', [9, 10], ['Strasbourg', 'Nice', 'Dijon'], 'Brest est au bout de la Bretagne, à l’ouest.');
city('Toulouse', [9, 10], ['Paris', 'Strasbourg', 'Rennes'], 'Toulouse est au sud-ouest. On l’appelle « la Ville rose ».');
city('Bordeaux', [9, 10], ['Lyon', 'Nice', 'Lille'], 'Bordeaux est au sud-ouest, sur la Garonne.');
city('Strasbourg', [9, 10], ['Brest', 'Bordeaux', 'Toulouse'], 'Strasbourg est à l’est, tout près de l’Allemagne.');
city('Nice', [9, 10], ['Nantes', 'Lille', 'Paris'], 'Nice est au sud-est, au bord de la mer, près de l’Italie.');
city('Nantes', [10, 10], ['Dijon', 'Marseille', 'Lille'], 'Nantes est à l’ouest, sur la Loire, près de l’océan.');

const river = (name, explain) => add(`fleuve-${slug(name)}`, 'geographie', [9, 10], { map: 'france', river: name }, 'Quel fleuve est en rouge ?', [name, ...Object.keys(RIVERS).filter((n) => n !== name)], explain);
river('la Loire', 'La Loire est le plus long fleuve de France : environ 1 000 kilomètres.');
river('la Seine', 'La Seine traverse Paris et se jette dans la Manche.');
river('le Rhône', 'Le Rhône passe à Lyon et se jette dans la Méditerranée.');
river('la Garonne', 'La Garonne passe à Toulouse et à Bordeaux.');

const mountain = (name, ages, explain) => add(`montagne-${slug(name)}`, 'geographie', ages, { map: 'france', mountain: name }, 'Quelles montagnes sont en rouge ?', [name, ...Object.keys(MOUNTAINS).filter((n) => n !== name).slice(0, 3)], explain);
mountain('les Alpes', [8, 10], 'Les Alpes sont à l’est. Le mont Blanc en est le plus haut sommet.');
mountain('les Pyrénées', [8, 10], 'Les Pyrénées séparent la France de l’Espagne.');
mountain('le Massif central', [9, 10], 'Le Massif central est au centre du pays. On y trouve d’anciens volcans.');
mountain('les Vosges', [10, 10], 'Les Vosges sont au nord-est, près de l’Alsace.');
mountain('le Jura', [10, 10], 'Le Jura est à l’est, le long de la Suisse.');

const sea = (name, explain) => add(`mer-${slug(name)}`, 'geographie', [8, 10], { map: 'france', sea: name }, 'Quel est le nom de cette mer ou de cet océan ?', [name, ...Object.keys(SEAS).filter((n) => n !== name)], explain);
sea('la Manche', 'La Manche sépare la France de l’Angleterre.');
sea('l’océan Atlantique', 'L’océan Atlantique borde toute la côte ouest de la France.');
sea('la mer Méditerranée', 'La mer Méditerranée borde le sud de la France et la Corse.');

// ------------------------------------------------------------ géographie : carte du monde, boussole, drapeaux
const continent = (name, ages, others, explain) => add(`continent-${CONTINENT_NAMES[name]}`, 'geographie', ages, { map: 'monde', continent: name }, 'Quel continent est en rouge ?', [name, ...others], explain);
continent('l’Afrique', [7, 9], ['l’Europe', 'l’Asie', 'l’Océanie'], 'L’Afrique est au sud de l’Europe. L’équateur passe en son milieu.');
continent('l’Europe', [7, 9], ['l’Afrique', 'l’Océanie', 'l’Amérique du Sud'], 'La France est en Europe.');
continent('l’Asie', [8, 10], ['l’Europe', 'l’Afrique', 'l’Océanie'], 'L’Asie est le plus grand continent et le plus peuplé.');
continent('l’Océanie', [8, 10], ['l’Asie', 'l’Afrique', 'l’Europe'], 'L’Océanie regroupe l’Australie et de très nombreuses îles.');
continent('l’Amérique du Sud', [8, 10], ['l’Amérique du Nord', 'l’Afrique', 'l’Asie'], 'Le Brésil et la forêt amazonienne sont en Amérique du Sud.');
continent('l’Amérique du Nord', [8, 10], ['l’Amérique du Sud', 'l’Europe', 'l’Asie'], 'Le Canada et les États-Unis sont en Amérique du Nord.');
continent('l’Antarctique', [9, 10], ['l’Océanie', 'l’Afrique', 'l’Europe'], 'L’Antarctique, au pôle Sud, est couvert de glace.');

const ocean = (name, explain) => add(`ocean-${slug(name)}`, 'geographie', [9, 10], { map: 'monde', ocean: name }, 'Comment s’appelle cet océan ?', [name, ...Object.keys(OCEANS).filter((n) => n !== name)], explain);
ocean('l’océan Atlantique', 'L’Atlantique est entre l’Amérique, l’Europe et l’Afrique.');
ocean('l’océan Pacifique', 'Le Pacifique est le plus grand océan du monde.');
ocean('l’océan Indien', 'L’océan Indien est entre l’Afrique, l’Asie et l’Australie.');

const DIRS = { nord: 'La flèche du haut, sur une carte, montre presque toujours le nord.', est: 'L’est est à droite du nord. C’est de ce côté que le Soleil se lève.', sud: 'Le sud est à l’opposé du nord.', ouest: 'L’ouest est à gauche du nord. C’est de ce côté que le Soleil se couche.' };
for (const [d, explain] of Object.entries(DIRS)) add(`boussole-${d}`, 'geographie', [7, 9], { compass: d }, 'Quelle direction montre la flèche rouge ?', [d, ...Object.keys(DIRS).filter((x) => x !== d)], explain);

const flag = (name, ages, others, explain) => (FLAGS[name], add(`drapeau-${slug(name)}`, 'geographie', ages, { flag: name }, 'À quel pays est ce drapeau ?', [name, ...others], explain));
flag('la France', [6, 7], ['l’Italie', 'la Suisse'], 'Bleu, blanc, rouge : c’est le drapeau français.');
flag('l’Italie', [7, 9], ['la France', 'l’Allemagne'], 'Vert, blanc, rouge : c’est le drapeau italien.');
flag('la Suisse', [7, 9], ['la France', 'le Japon'], 'Une croix blanche sur fond rouge. Le drapeau suisse est carré.');
flag('le Japon', [7, 9], ['la Suisse', 'la Belgique'], 'Le rond rouge représente le Soleil.');
flag('l’Allemagne', [8, 10], ['la Belgique', 'l’Italie'], 'Trois bandes couchées : noir, rouge et jaune d’or.');
flag('la Belgique', [8, 10], ['l’Allemagne', 'la France'], 'Trois bandes debout : noir, jaune et rouge.');
flag('la Suède', [9, 10], ['la Suisse', 'l’Irlande'], 'Une croix jaune sur fond bleu.');
flag('l’Irlande', [9, 10], ['l’Italie', 'les Pays-Bas'], 'Vert, blanc, orange. À ne pas confondre avec l’Italie !');

// ------------------------------------------------------------ histoire : frise du temps
const PERIODS = [['🦣', 'Préhistoire'], ['🏛️', 'Antiquité'], ['🏰', 'Moyen Âge'], ['⛵', 'Temps modernes'], ['🚂', 'Notre époque']];
const NAMES = ['la Préhistoire', 'l’Antiquité', 'le Moyen Âge', 'les Temps modernes', 'l’Époque contemporaine'];
const WHEN = ['La Préhistoire vient en premier : on ne savait pas encore écrire.', 'L’Antiquité commence avec l’écriture : Égyptiens, Grecs, Romains.', 'Le Moyen Âge suit l’Antiquité : châteaux forts et chevaliers.', 'Les Temps modernes : les grands voyages, puis les rois comme Louis XIV.', 'L’Époque contemporaine commence avec la Révolution de 1789. Nous y sommes !'];
NAMES.forEach((name, i) => add(`frise-${slug(name)}`, 'histoire', i < 3 ? [8, 10] : [9, 10], { timeline: PERIODS, ask: i }, 'Quelle période manque sur la frise ?', [name, ...NAMES.filter((_, k) => k !== i).slice(0, 3)], WHEN[i]));
const life = (id, row, ask, answer, others, explain) => add(`avant-${id}`, 'histoire', [6, 8], { timeline: row, ask }, 'Du plus ancien au plus récent : que faut-il mettre ?', [answer, ...others], explain);
life('eclairage', [['🔥', 'le feu'], ['🕯️', 'la bougie'], ['💡', 'l’ampoule']], 1, 'la bougie', ['le téléphone', 'la fusée'], 'On s’est éclairé avec le feu, puis la bougie, puis l’électricité.');
life('transport', [['🐎', 'le cheval'], ['🚂', 'le train à vapeur'], ['✈️', 'l’avion']], 2, 'l’avion', ['le cheval', 'la charrette'], 'L’avion est le plus récent : il a un peu plus de 100 ans.');
life('grandir', [['👶', 'bébé'], ['🧒', 'enfant'], ['🧑', 'adulte'], ['👵', 'grand-mère']], 1, 'enfant', ['bébé', 'grand-mère'], 'On est bébé, puis enfant, puis adulte.');

// ------------------------------------------------------------ sciences : chaînes alimentaires
const ARROW = 'La flèche veut dire « est mangé par ». Qui manque ?';
const chain = (id, ages, list, ask, answer, others, explain) => add(`chaine-${id}`, 'sciences', ages, { chain: list, ask }, ARROW, [answer, ...others], explain);
chain('herbe', [7, 9], ['🌿', '🐇', '🦊'], 1, 'le lapin', ['le loup', 'le requin'], 'Le lapin mange l’herbe, et le renard mange le lapin.');
chain('ble', [7, 9], ['🌾', '🐭', '🦉'], 2, 'le hibou', ['la vache', 'le papillon'], 'La souris mange les grains, et le hibou chasse la souris.');
chain('feuille', [8, 10], ['🍃', '🐛', '🐦', '🦅'], 1, 'la chenille', ['l’aigle', 'le poisson'], 'La chenille mange la feuille, le petit oiseau mange la chenille.');
chain('mer', [8, 10], ['🦐', '🐟', '🦭'], 1, 'le poisson', ['le lapin', 'l’herbe'], 'Le poisson mange les crevettes, et le phoque mange le poisson.');
chain('debut', [9, 10], ['🌿', '🦗', '🐸', '🐍'], 0, 'une plante', ['un lion', 'un serpent'], 'Une chaîne alimentaire commence presque toujours par une plante.');
chain('savane', [8, 10], ['🌿', '🦓', '🦁'], 2, 'le lion', ['la girafe', 'le mouton'], 'Le zèbre mange de l’herbe, et le lion mange le zèbre.');

// ------------------------------------------------------------ maths : figures
const shape = (name, ages, others, explain) => add(`figure-${slug(name)}`, 'maths', ages, { shape: name }, 'Comment s’appelle cette figure ?', [name === 'triangle rectangle' ? 'un triangle rectangle' : `un ${name}`, ...others.map((o) => `un ${o}`)], explain);
shape('cercle', [6, 7], ['carré', 'triangle'], 'Un cercle n’a ni côté ni coin.');
shape('triangle', [6, 7], ['carré', 'rectangle'], 'Un triangle a 3 côtés.');
shape('carré', [6, 8], ['triangle', 'rectangle'], 'Un carré a 4 côtés égaux et 4 angles droits.');
shape('rectangle', [6, 8], ['carré', 'cercle'], 'Un rectangle a 4 angles droits, et ses côtés sont égaux deux à deux.');
shape('losange', [8, 10], ['rectangle', 'pentagone'], 'Un losange a 4 côtés égaux.');
shape('pentagone', [8, 10], ['hexagone', 'losange'], 'Un pentagone a 5 côtés.');
shape('hexagone', [8, 10], ['pentagone', 'losange'], 'Un hexagone a 6 côtés, comme les alvéoles des abeilles.');
shape('triangle rectangle', [9, 10], ['losange', 'rectangle'], 'Il a 3 côtés et un angle droit, comme le coin d’une feuille.');

export const QUESTIONS_IMAGES = out;

// ------------------------------------------------------------ maths : images fabriquées (questions sans fin)
const range = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const shuffled = (rng, list) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

export const IMAGES_GENERATOR = {
  subject: 'maths',
  ages: [6, 10],
  make(rng, age) {
    const kind = rng.pick(age >= 7 ? ['line', 'bars', 'fraction'] : ['line', 'bars']);
    if (kind === 'fraction') {
      const d = rng.pick(age <= 8 ? [2, 3, 4] : [3, 4, 5, 6, 8]);
      const n = range(rng, 1, d - 1);
      const f = (a, b) => `${a}/${b}`;
      const wrong = [f(d - n, d), f(n, d + 1), f(d, n), f(n, d - n)].filter((x, i, l) => x !== f(n, d) && l.indexOf(x) === i && !(n * 2 === d && x === f(1, 2)));
      return { id: `gen:img-fraction-${n}-${d}`, subject: 'maths', type: 'choice', image: { fraction: [n, d] }, prompt: 'Quelle part de la tarte est orange ?', choices: [f(n, d), ...wrong.slice(0, 2)], answer: f(n, d), explain: `${n} part${n > 1 ? 's' : ''} orange sur ${d} parts égales : ${n}/${d}.` };
    }
    if (kind === 'line') {
      const [from, step] = rng.pick({ 6: [[0, 1], [10, 1]], 7: [[0, 10], [0, 100], [50, 5]], 8: [[0, 1000], [2000, 100], [100, 10]], 9: [[0, 10000], [1000, 100], [0, 50]], 10: [[0, 100000], [5000, 500], [0, 25]] }[age] ?? [[0, 10]]);
      const k = range(rng, 2, 8);
      const v = from + k * step;
      return { id: `gen:img-ligne-${from}-${step}-${k}`, subject: 'maths', type: 'text', image: { line: [from, from + 10 * step, step], ask: v }, prompt: 'Quel nombre est au point rouge ?', answer: fmt(v), explain: `Chaque trait vaut ${fmt(step)}. ${from ? `On part de ${fmt(from)} et on avance` : 'On avance'} de ${k} traits.` };
    }
    const names = shuffled(rng, ['Léa', 'Tom', 'Zoé', 'Sam', 'Lou']).slice(0, age >= 8 ? 4 : 3);
    const vals = shuffled(rng, age >= 8 ? [2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6]).slice(0, names.length);
    const bars = names.map((n, i) => [n, vals[i]]);
    const id = `gen:img-barres-${bars.map((b) => b.join('')).join('-')}`;
    const base = { subject: 'maths', image: { bars } };
    const what = rng.pick(age >= 8 ? ['diff', 'total', 'max'] : ['max', 'read']);
    if (what === 'max') {
      const best = bars.reduce((a, b) => (b[1] > a[1] ? b : a));
      return { ...base, id: `${id}-max`, type: 'choice', prompt: 'Qui a ramassé le plus de coquillages ?', choices: names, answer: best[0], explain: `La barre la plus haute est celle de ${best[0]} : ${best[1]} coquillages.` };
    }
    if (what === 'read') return { ...base, id: `${id}-lire`, type: 'text', prompt: `Combien de coquillages a ramassés ${bars[1][0]} ?`, answer: String(bars[1][1]), explain: `La barre de ${bars[1][0]} monte jusqu’à ${bars[1][1]}.` };
    if (what === 'total') return { ...base, id: `${id}-total`, type: 'text', prompt: `Combien de coquillages ont ${bars[0][0]} et ${bars[1][0]} ensemble ?`, answer: String(bars[0][1] + bars[1][1]), explain: `${bars[0][1]} + ${bars[1][1]} = ${bars[0][1] + bars[1][1]}.` };
    const [hi, lo] = bars[0][1] > bars[1][1] ? [bars[0], bars[1]] : [bars[1], bars[0]];
    return { ...base, id: `${id}-diff`, type: 'text', prompt: `Combien de coquillages de plus que ${lo[0]} a ramassés ${hi[0]} ?`, answer: String(hi[1] - lo[1]), explain: `${hi[1]} − ${lo[1]} = ${hi[1] - lo[1]}.` };
  },
};

import { CITIES, RIVERS, MOUNTAINS, SEAS, OCEANS, CONTINENT_NAMES, FLAGS } from '../../gameplay/quiz/pictures.js';
import { fmt } from './maths.js';

// QUESTIONS EN IMAGES : cartes, frise du temps, chaînes alimentaires, figures, drapeaux, boussole.
// Images dessinées par le jeu : gameplay/quiz/pictures.js. Les choix : la bonne réponse d'abord.

const out = [];
const add = (id, subject, ages, image, prompt, choices, explain) => out.push({ id: `img-${id}`, subject, ages, type: 'choice', image, prompt, choices, answer: choices[0], explain });
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

// ------------------------------------------------------------ géographie : carte de France
const city = (name, ages, others, explain) => (CITIES[name], add(`ville-${slug(name)}`, 'geographie', ages, { map: 'france', city: name }, 'Quelle ville est au point violet ?', [name, ...others], explain));
city('Paris', [7, 8], ['Marseille', 'Lyon', 'Lille'], 'Paris, la capitale, est au nord du pays, sur la Seine.');
city('Marseille', [8, 9], ['Lille', 'Strasbourg', 'Nantes'], 'Marseille est un grand port, au bord de la Méditerranée.');
city('Lyon', [8, 9], ['Bordeaux', 'Rennes', 'Lille'], 'Lyon est à l’est, là où la Saône rejoint le Rhône.');
city('Lille', [8, 9], ['Toulouse', 'Nice', 'Lyon'], 'Lille est tout au nord, près de la Belgique.');
city('Brest', [9, 9], ['Strasbourg', 'Nice', 'Dijon'], 'Brest est au bout de la Bretagne, à l’ouest.');
city('Toulouse', [9, 10], ['Paris', 'Strasbourg', 'Rennes'], 'Toulouse est au sud-ouest. On l’appelle « la Ville rose ».');
city('Bordeaux', [9, 10], ['Lyon', 'Nice', 'Lille'], 'Bordeaux est au sud-ouest, sur la Garonne.');
city('Strasbourg', [9, 9], ['Brest', 'Bordeaux', 'Toulouse'], 'Strasbourg est à l’est, tout près de l’Allemagne.');
city('Nice', [9, 9], ['Nantes', 'Lille', 'Paris'], 'Nice est au sud-est, au bord de la mer, près de l’Italie.');
city('Nantes', [9, 10], ['Dijon', 'Marseille', 'Lille'], 'Nantes est à l’ouest, sur la Loire, près de l’océan.');

const river = (name, explain) => add(`fleuve-${slug(name)}`, 'geographie', [8, 9], { map: 'france', river: name }, 'Quel fleuve est en violet ?', [name, ...Object.keys(RIVERS).filter((n) => n !== name)], explain);
river('la Loire', 'La Loire est le plus long fleuve de France : environ 1 000 kilomètres.');
river('la Seine', 'La Seine traverse Paris et se jette dans la Manche.');
river('le Rhône', 'Le Rhône passe à Lyon et se jette dans la Méditerranée.');
river('la Garonne', 'La Garonne passe à Toulouse et à Bordeaux.');

const mountain = (name, ages, explain) => add(`montagne-${slug(name)}`, 'geographie', ages, { map: 'france', mountain: name }, 'Quelles montagnes sont en violet ?', [name, ...Object.keys(MOUNTAINS).filter((n) => n !== name).slice(0, 3)], explain);
mountain('les Alpes', [8, 9], 'Les Alpes sont à l’est. Le mont Blanc en est le plus haut sommet.');
mountain('les Pyrénées', [8, 9], 'Les Pyrénées séparent la France de l’Espagne.');
mountain('le Massif central', [8, 9], 'Le Massif central est au centre du pays. On y trouve d’anciens volcans.');
mountain('les Vosges', [8, 9], 'Les Vosges sont au nord-est, près de l’Alsace.');
mountain('le Jura', [8, 9], 'Le Jura est à l’est, le long de la Suisse.');

const sea = (name, explain) => add(`mer-${slug(name)}`, 'geographie', [8, 9], { map: 'france', sea: name }, 'Quel est le nom de cette mer ou de cet océan ?', [name, ...Object.keys(SEAS).filter((n) => n !== name)], explain);
sea('la Manche', 'La Manche sépare la France de l’Angleterre.');
sea('l’océan Atlantique', 'L’océan Atlantique borde toute la côte ouest de la France.');
sea('la mer Méditerranée', 'La mer Méditerranée borde le sud de la France et la Corse.');

// ------------------------------------------------------------ géographie : carte du monde, boussole, drapeaux
const continent = (name, ages, others, explain) => add(`continent-${CONTINENT_NAMES[name]}`, 'geographie', ages, { map: 'monde', continent: name }, 'Quel est le nom de ce continent ?', [name, ...others], explain);
continent('l’Afrique', [6, 7], ['l’Europe', 'l’Asie', 'l’Océanie'], 'L’Afrique est au sud de l’Europe. L’équateur passe en son milieu.');
continent('l’Europe', [6, 7], ['l’Afrique', 'l’Océanie', 'l’Amérique du Sud'], 'La France est en Europe. Les monts Oural la séparent de l’Asie.');
continent('l’Asie', [6, 7], ['l’Europe', 'l’Afrique', 'l’Océanie'], 'L’Asie est le plus grand continent et le plus peuplé.');
continent('l’Océanie', [6, 7], ['l’Asie', 'l’Afrique', 'l’Europe'], 'L’Océanie regroupe l’Australie et de très nombreuses îles.');
continent('l’Amérique du Sud', [6, 7], ['l’Amérique du Nord', 'l’Afrique', 'l’Asie'], 'Le Brésil et la forêt amazonienne sont en Amérique du Sud.');
continent('l’Amérique du Nord', [6, 7], ['l’Amérique du Sud', 'l’Europe', 'l’Asie'], 'Le Canada et les États-Unis sont en Amérique du Nord.');
continent('l’Antarctique', [6, 7], ['l’Océanie', 'l’Afrique', 'l’Europe'], 'L’Antarctique, au pôle Sud, est couvert de glace.');

const ocean = (name, explain) => add(`ocean-${slug(name)}`, 'geographie', [6, 7], { map: 'monde', ocean: name }, 'Comment s’appelle cet océan ?', [name, ...Object.keys(OCEANS).filter((n) => n !== name)], explain);
ocean('l’océan Atlantique', 'L’Atlantique est entre l’Amérique, l’Europe et l’Afrique.');
ocean('l’océan Pacifique', 'Le Pacifique est le plus grand océan du monde.');
ocean('l’océan Indien', 'L’océan Indien est entre l’Afrique, l’Asie et l’Australie.');

const DIRS = { nord: 'La flèche du haut, sur une carte, montre presque toujours le nord.', est: 'L’est est à droite du nord. C’est de ce côté que le Soleil se lève.', sud: 'Le sud est à l’opposé du nord.', ouest: 'L’ouest est à gauche du nord. C’est de ce côté que le Soleil se couche.' };
for (const [d, explain] of Object.entries(DIRS)) add(`boussole-${d}`, 'geographie', [6, 7], { compass: d }, 'Quelle direction montre la flèche violette ?', [d, ...Object.keys(DIRS).filter((x) => x !== d)], explain);

// Drapeaux : du plus connu au plus rare, avec des voisins de plus en plus ressemblants.
const flag = (name, ages, others, explain) => (FLAGS[name], add(`drapeau-${slug(name)}`, 'geographie', ages, { flag: name }, 'À quel pays est ce drapeau ?', [name, ...others], explain));
flag('la France', [6, 6], ['l’Italie', 'la Suisse'], 'Bleu, blanc, rouge : c’est le drapeau français.');
flag('le Japon', [6, 6], ['la Chine', 'l’Inde'], 'Le rond rouge représente le Soleil.');
flag('l’Italie', [6, 7], ['la France', 'l’Allemagne'], 'Vert, blanc, rouge : c’est le drapeau italien.');
flag('la Suisse', [6, 7], ['la France', 'l’Italie'], 'Une croix blanche sur fond rouge. Le drapeau suisse est carré.');
flag('les États-Unis', [6, 7], ['le Canada', 'le Mexique'], 'Il y a 50 étoiles : une pour chaque État du pays.');
flag('le Royaume-Uni', [7, 8], ['l’Allemagne', 'la France'], 'Ses croix réunissent celles de l’Angleterre, de l’Écosse et de l’Irlande.');
flag('l’Allemagne', [7, 8], ['la Belgique', 'l’Italie'], 'Trois bandes couchées : noir, rouge et jaune d’or.');
flag('la Belgique', [7, 8], ['l’Allemagne', 'la France'], 'Trois bandes debout : noir, jaune et rouge.');
flag('l’Espagne', [7, 8], ['l’Italie', 'la Belgique'], 'Rouge, jaune, rouge, avec les armoiries de l’Espagne. La bande jaune est deux fois plus large.');
flag('la Suède', [8, 9], ['la Suisse', 'l’Irlande'], 'Une croix jaune sur fond bleu.');
flag('l’Irlande', [8, 9], ['l’Italie', 'les Pays-Bas'], 'Vert, blanc, orange. À ne pas confondre avec l’Italie !');
flag('les Pays-Bas', [8, 9], ['la France', 'l’Autriche', 'la Belgique'], 'Rouge, blanc, bleu, comme la France, mais les bandes sont couchées.');
flag('l’Autriche', [8, 9], ['la Suisse', 'l’Espagne', 'la Pologne'], 'Rouge, blanc, rouge : trois bandes couchées.');
flag('la Chine', [8, 9], ['le Japon', 'l’Inde', 'le Viêt Nam'], 'Une grande étoile et quatre petites, jaunes sur fond rouge.');
flag('le Danemark', [9, 9], ['la Suède', 'la Norvège', 'la Finlande'], 'Croix blanche sur fond rouge. Les pays du nord de l’Europe ont tous une croix.');
flag('la Finlande', [9, 9], ['le Danemark', 'la Suède', 'la Norvège'], 'Une croix bleue sur fond blanc, comme les lacs et la neige.');
flag('la Pologne', [9, 9], ['l’Autriche', 'l’Ukraine', 'le Danemark'], 'Deux bandes couchées : blanc en haut, rouge en bas.');
flag('l’Ukraine', [9, 9], ['la Suède', 'la Pologne', 'la Roumanie'], 'Le bleu du ciel au-dessus du jaune des champs de blé.');
flag('la Roumanie', [9, 10], ['la Belgique', 'la France', 'l’Ukraine'], 'Bleu, jaune, rouge, en bandes debout.');
flag('la Norvège', [9, 10], ['le Danemark', 'la Finlande', 'le Royaume-Uni'], 'Une croix bleue bordée de blanc, sur fond rouge.');
flag('la Russie', [9, 10], ['les Pays-Bas', 'la France', 'la Bulgarie'], 'Blanc, bleu, rouge, en bandes couchées.');
flag('la Hongrie', [10, 10], ['l’Italie', 'la Bulgarie', 'l’Irlande'], 'Rouge, blanc, vert, couchés. L’Italie a les bandes debout.');
flag('la Bulgarie', [10, 10], ['la Hongrie', 'la Russie', 'l’Italie'], 'Blanc, vert, rouge, en bandes couchées.');
flag('la Côte d’Ivoire', [10, 10], ['le Mali', 'le Cameroun', 'le Nigeria'], 'Orange, blanc, vert : c’est l’Irlande, mais à l’envers !');
flag('le Mali', [10, 10], ['la Guinée', 'le Bénin', 'la Côte d’Ivoire'], 'Vert, jaune, rouge. La Guinée a les mêmes couleurs dans l’autre sens.');
flag('la Guinée', [10, 10], ['le Mali', 'le Bénin', 'le Nigeria'], 'Rouge, jaune, vert. Le Mali a les mêmes couleurs dans l’autre sens.');
flag('la Colombie', [10, 10], ['le Brésil', 'le Pérou', 'la Bolivie'], 'Jaune, bleu, rouge : la bande jaune prend la moitié du drapeau.');
// CM2 : reconnaître le pays, puis trouver sa capitale.
const CAPITALS = [['l’Italie', 'Rome'], ['l’Allemagne', 'Berlin'], ['l’Espagne', 'Madrid'], ['la Belgique', 'Bruxelles'], ['l’Irlande', 'Dublin'], ['l’Autriche', 'Vienne'], ['la Pologne', 'Varsovie'], ['la Suède', 'Stockholm'], ['le Royaume-Uni', 'Londres']];
CAPITALS.forEach(([name, town], i) => add(`drapeau-capitale-${slug(town)}`, 'geographie', [10, 10], { flag: name }, 'Quelle est la capitale du pays de ce drapeau ?', [town, ...[1, 3, 5].map((k) => CAPITALS[(i + k) % CAPITALS.length][1])], `C’est le drapeau de ${name} : la capitale est ${town}.`.replace('de le ', 'du ')));

// Boussole : nommer une direction (CP, CE1), l'opposé (CE1), tourner (CE2), huit directions (CM).
const ROSE = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
const facing = (d, by) => ROSE[(ROSE.indexOf(d) + by + 8) % 8];
const turn = (id, d, by, ages, prompt, explain) => {
  const answer = facing(d, by);
  const wrong = ROSE.filter((x) => x.includes('-') === answer.includes('-') && x !== answer);
  add(`boussole-${id}-${d}`, 'geographie', ages, { compass: d, turn: true }, prompt, [answer, ...wrong], explain(answer));
};
for (const d of ['nord', 'est', 'ouest']) turn('oppose', d, 4, [7, 7], 'Quelle direction est à l’opposé de la flèche violette ?', (a) => `La flèche montre ${d === 'nord' ? 'le ' : 'l’'}${d}. De l’autre côté, c’est ${a === 'sud' ? 'le ' : 'l’'}${a}.`);
for (const d of ['nord', 'est', 'sud', 'ouest']) {
  turn('droite', d, 2, [8, 8], 'Tu suis la flèche violette, puis tu tournes à droite. Vers où vas-tu ?', (a) => `En allant vers ${d}, la droite est du côté ${a}. Tourne la tête comme la flèche !`.replace(`vers ${d}`, d === 'nord' || d === 'sud' ? `vers le ${d}` : `vers l’${d}`));
  turn('gauche', d, -2, [8, 8], 'Tu suis la flèche violette, puis tu tournes à gauche. Vers où vas-tu ?', (a) => `En allant vers ${d}, la gauche est du côté ${a}. Tourne la tête comme la flèche !`.replace(`vers ${d}`, d === 'nord' || d === 'sud' ? `vers le ${d}` : `vers l’${d}`));
}
for (const d of ROSE.filter((x) => x.includes('-'))) {
  add(`boussole-${d}`, 'geographie', [9, 9], { compass: d }, 'Quelle direction montre la flèche violette ?', [d, ...ROSE.filter((x) => x.includes('-') && x !== d)], `Entre le ${d.split('-')[0]} et l’${d.split('-')[1]}, c’est le ${d}.`);
  turn('demi-tour', d, 4, [10, 10], 'Un bateau suit la flèche violette, puis fait demi-tour. Vers où va-t-il ?', (a) => `L’opposé du ${d}, c’est le ${a} : on change les deux mots.`);
  turn('quart', d, 2, [10, 10], 'Un bateau suit la flèche violette, puis tourne d’un quart de tour à droite. Vers où va-t-il ?', (a) => `Un quart de tour à droite depuis le ${d} mène au ${a}.`);
}

// Carte du monde, classe après classe : animaux (CE1, CE2), pays (CM1), capitales et fleuves (CM2).
const onLand = (kind, ages, prompt, list, say) => list.forEach(([place, answer], i) => {
  const wrong = [1, 2, 4].map((k) => list[(i + k) % list.length][1]);
  add(`continent-${kind}-${CONTINENT_NAMES[place]}`, 'geographie', ages, { map: 'monde', continent: place }, prompt, [answer, ...wrong], say(place, answer));
});
const In = (p) => (p === 'l’Antarctique' ? 'En Antarctique' : p.replace(/^l’/, 'En '));
onLand('animal', [7, 8], 'Quel animal sauvage vit sur ce continent ?', [['l’Afrique', 'la girafe'], ['l’Océanie', 'le kangourou'], ['l’Asie', 'le panda géant'], ['l’Antarctique', 'le manchot empereur'], ['l’Amérique du Sud', 'l’anaconda']], (p, a) => `${In(p)}, on peut voir ${a}.`);
onLand('merveille', [8, 8], 'Que peut-on visiter sur ce continent ?', [['l’Afrique', 'les pyramides de Gizeh'], ['l’Asie', 'la Grande Muraille de Chine'], ['l’Europe', 'la tour Eiffel'], ['l’Amérique du Nord', 'la statue de la Liberté'], ['l’Amérique du Sud', 'le Machu Picchu']], (p, a) => `${In(p)}, on peut visiter ${a}.`);
onLand('pays', [9, 9], 'Quel pays est sur ce continent ?', [['l’Afrique', 'le Sénégal'], ['l’Asie', 'l’Inde'], ['l’Europe', 'la Grèce'], ['l’Amérique du Nord', 'le Mexique'], ['l’Amérique du Sud', 'le Pérou'], ['l’Océanie', 'la Nouvelle-Zélande']], (p, a) => `${In(p)}, on trouve ${a}.`);
onLand('fleuve', [9, 10], 'Quel fleuve coule sur ce continent ?', [['l’Afrique', 'le Nil'], ['l’Asie', 'le Gange'], ['l’Europe', 'le Danube'], ['l’Amérique du Nord', 'le Mississippi'], ['l’Amérique du Sud', 'l’Amazone']], (p, a) => `${In(p)} coule ${a}.`);
onLand('capitale', [10, 10], 'Quelle capitale est sur ce continent ?', [['l’Afrique', 'Nairobi'], ['l’Asie', 'Tokyo'], ['l’Europe', 'Athènes'], ['l’Amérique du Nord', 'Ottawa'], ['l’Amérique du Sud', 'Buenos Aires'], ['l’Océanie', 'Canberra']], (p, a) => `${a} est la capitale ${{ Nairobi: 'du Kenya', Tokyo: 'du Japon', Athènes: 'de la Grèce', Ottawa: 'du Canada', 'Buenos Aires': 'de l’Argentine', Canberra: 'de l’Australie' }[a]}.`);

// Carte de France : trois grandes villes et les mers en CE1, puis les régions et les pays voisins en CM2.
const first = (id, img, prompt, choices, explain) => add(id, 'geographie', [7, 7], { map: 'france', ...img }, prompt, choices, explain);
first('ville-ce1-marseille', { city: 'Marseille' }, 'Paris est au nord. Quelle grande ville est au point violet ?', ['Marseille', 'Lille'], 'Marseille est tout au sud, au bord de la Méditerranée.');
first('ville-ce1-lille', { city: 'Lille' }, 'Quelle ville du nord est au point violet ?', ['Lille', 'Nice'], 'Lille est tout au nord, près de la Belgique.');
first('mer-ce1-atlantique', { sea: 'l’océan Atlantique' }, 'Qu’y a-t-il à la place du « ? » ?', ['un océan', 'une montagne', 'un lac'], 'C’est l’océan Atlantique, à l’ouest de la France.');
first('montagne-ce1-alpes', { mountain: 'les Alpes' }, 'Que montrent les triangles violets ?', ['des montagnes', 'des lacs', 'des forêts'], 'Ce sont les Alpes, les plus hautes montagnes de France.');
first('fleuve-ce1-loire', { river: 'la Loire' }, 'Que montre la ligne violette ?', ['un fleuve', 'une route', 'une frontière'], 'C’est la Loire. Un fleuve se jette dans la mer.');
const REGIONS = [['Lille', 'les Hauts-de-France'], ['Strasbourg', 'le Grand Est'], ['Brest', 'la Bretagne'], ['Toulouse', 'l’Occitanie'], ['Lyon', 'l’Auvergne-Rhône-Alpes'], ['Bordeaux', 'la Nouvelle-Aquitaine'], ['Dijon', 'la Bourgogne-Franche-Comté'], ['Nantes', 'les Pays de la Loire']];
REGIONS.forEach(([town, region], i) => add(`ville-region-${slug(town)}`, 'geographie', [10, 10], { map: 'france', city: town }, 'Dans quelle région est la ville au point violet ?', [region, ...[1, 3, 4].map((k) => REGIONS[(i + k) % REGIONS.length][1])], `C’est ${town}. Sa région : ${region}.`));
for (const [m, land, others] of [['les Alpes', 'l’Italie', ['l’Espagne', 'la Belgique']], ['les Pyrénées', 'l’Espagne', ['l’Italie', 'l’Allemagne']], ['le Jura', 'la Suisse', ['l’Espagne', 'le Luxembourg']]]) add(`montagne-voisin-${slug(m)}`, 'geographie', [10, 10], { map: 'france', mountain: m }, 'Quel pays est de l’autre côté de ces montagnes ?', [land, ...others], `Ce sont ${m} : de l’autre côté, c’est ${land}.`.replace('Ce sont le ', 'C’est le '));
for (const [f, town, others] of [['la Loire', 'Nantes', ['Lyon', 'Lille']], ['le Rhône', 'Lyon', ['Paris', 'Rennes']], ['la Garonne', 'Bordeaux', ['Marseille', 'Strasbourg']]]) add(`fleuve-ville-${slug(f)}`, 'geographie', [10, 10], { map: 'france', river: f }, 'Quelle ville est au bord du fleuve en violet ?', [town, ...others], `Ce fleuve est ${f} : il passe à ${town}.`.replace('la Loire : il', 'la Loire, qui').replace('la Garonne : il', 'la Garonne, qui').replace('le Rhône : il', 'le Rhône, qui'));

// ------------------------------------------------------------ histoire : frise du temps
const PERIODS = [['🦣', 'Préhistoire'], ['🏛️', 'Antiquité'], ['🏰', 'Moyen Âge'], ['⛵', 'Temps modernes'], ['🚂', 'Époque contemporaine']];
const NAMES = ['la Préhistoire', 'l’Antiquité', 'le Moyen Âge', 'les Temps modernes', 'l’Époque contemporaine'];
const WHEN = ['La Préhistoire vient en premier : on ne savait pas encore écrire.', 'L’Antiquité commence avec l’écriture : Égyptiens, Grecs, Romains.', 'Le Moyen Âge suit l’Antiquité : châteaux forts et chevaliers.', 'Les Temps modernes : les grands voyages, puis les rois comme Louis XIV.', 'L’Époque contemporaine commence avec la Révolution de 1789. Nous y sommes !'];
NAMES.forEach((name, i) => add(`frise-${slug(name)}`, 'histoire', [7, 8], { timeline: PERIODS, ask: i }, 'Quelle période manque sur la frise ?', [name, ...NAMES.filter((_, k) => k !== i).slice(0, 3)], WHEN[i]));
const life = (id, row, ask, answer, others, explain, ages = [6, 6]) => add(`avant-${id}`, 'histoire', ages, { timeline: row, ask }, 'Du plus ancien au plus récent : que faut-il mettre ?', [answer, ...others], explain);
life('eclairage', [['🔥', 'le feu'], ['🕯️', 'la bougie'], ['💡', 'l’ampoule']], 1, 'la bougie', ['le téléphone', 'la fusée'], 'On s’est éclairé avec le feu, puis la bougie, puis l’électricité.');
life('transport', [['🐎', 'le cheval'], ['🚂', 'le train à vapeur'], ['✈️', 'l’avion']], 2, 'l’avion', ['le cheval', 'la charrette'], 'L’avion est le plus récent : il a un peu plus de 100 ans.');
life('grandir', [['👶', 'bébé'], ['🧒', 'enfant'], ['🧑', 'adulte'], ['👵', 'grand-mère']], 1, 'enfant', ['bébé', 'grand-mère'], 'On est bébé, puis enfant, puis adulte.');

life('poule', [['🥚', 'l’œuf'], ['🐣', 'le poussin'], ['🐔', 'la poule']], 1, 'le poussin', ['le chat', 'l’arbre'], 'Le poussin sort de l’œuf, puis il devient une poule ou un coq.');
life('journee', [['🌅', 'le matin'], ['☀️', 'le midi'], ['🌙', 'la nuit']], 2, 'la nuit', ['le matin', 'le midi'], 'Après le jour vient la nuit.');
life('ecrire', [['✒️', 'la plume'], ['🖊️', 'le stylo'], ['⌨️', 'l’ordinateur']], 0, 'la plume', ['la tablette', 'le téléphone'], 'Autrefois, on écrivait avec une plume trempée dans l’encre.', [7, 7]);
life('communiquer', [['✉️', 'la lettre'], ['☎️', 'le téléphone fixe'], ['📱', 'le téléphone portable']], 1, 'le téléphone fixe', ['la télévision', 'la fusée'], 'La lettre d’abord, puis le téléphone fixe, enfin le portable.', [7, 7]);
life('maison', [['🕳️', 'la grotte'], ['🏰', 'le château fort'], ['🏢', 'l’immeuble']], 1, 'le château fort', ['la gare', 'l’aéroport'], 'Les châteaux forts datent du Moyen Âge.', [7, 7]);
// La même frise, avec d'autres questions : objets (CE2), événements (CM1), débuts et dates (CM1, CM2).
const period = (kind, ages, prompt, answers, from = 0) => answers.forEach(([answer, explain], k) => add(`frise-${kind}-${k + from}`, 'histoire', ages, { timeline: PERIODS, ask: k + from }, prompt, [answer, ...answers.filter((_, j) => j !== k).map((a) => a[0]).slice(0, 3)], explain));
period('objet', [8, 8], 'Que fabrique-t-on pendant la période cachée ?', [['des outils en silex', 'Préhistoire : on taille des silex pour couper et chasser.'], ['des aqueducs romains', 'Antiquité : les Romains construisent routes, arènes et aqueducs.'], ['des châteaux forts', 'Moyen Âge : les seigneurs vivent dans des châteaux forts.'], ['le château de Versailles', 'Temps modernes : Louis XIV fait agrandir Versailles.'], ['des trains et des avions', 'Époque contemporaine : le train au 19e siècle, l’avion au 20e.']]);
period('evenement', [9, 9], 'Que se passe-t-il pendant la période cachée ?', [['On peint la grotte de Lascaux.', 'Lascaux a été peinte à la Préhistoire, il y a environ 20 000 ans.'], ['Jules César fait la guerre aux Gaulois.', 'Alésia, en 52 avant Jésus-Christ : c’est l’Antiquité.'], ['Jeanne d’Arc délivre Orléans.', 'Jeanne d’Arc, en 1429 : c’est la fin du Moyen Âge.'], ['Louis XIV règne à Versailles.', 'Louis XIV, le Roi-Soleil, règne pendant les Temps modernes.'], ['On construit la tour Eiffel.', 'La tour Eiffel date de 1889 : Époque contemporaine.']]);
period('debut', [9, 10], 'Quel événement ouvre la période cachée ?', [['l’invention de l’écriture', 'L’écriture, il y a plus de 5 000 ans, fait entrer dans l’Antiquité.'], ['la fin de l’Empire romain d’Occident', 'En 476, l’Empire romain d’Occident disparaît : le Moyen Âge commence.'], ['le voyage de Colomb en Amérique', '1492 marque souvent le début des Temps modernes.'], ['la Révolution française', '1789 ouvre l’Époque contemporaine.']], 1);
const DATES = [['🇫🇷', '1789', 'la Révolution française', 'La Révolution commence en 1789 : prise de la Bastille.'], ['👑', '1804', 'Napoléon devient empereur', 'Napoléon Ier est sacré empereur en 1804.'], ['🏫', '1882', 'l’école devient obligatoire', 'En 1882, une loi de Jules Ferry rend l’école obligatoire.'], ['⚔️', '1914', 'la Première Guerre mondiale', 'La Première Guerre mondiale dure de 1914 à 1918.'], ['🗳️', '1944', 'le droit de vote des femmes', 'Les Françaises obtiennent ce droit en 1944 et votent en 1945.']];
DATES.forEach(([, , answer, explain], i) => add(`frise-date-${i}`, 'histoire', [10, 10], { timeline: DATES.map(([pic, year]) => [pic, year]), ask: i }, 'Quel événement va à la place du « ? » ?', [answer, ...[1, 2, 3].map((k) => DATES[(i + k) % DATES.length][2])], explain));

// ------------------------------------------------------------ sciences : chaînes alimentaires
const ARROW = 'La flèche veut dire « est mangé par ». Qui manque ?';
const chain = (id, ages, list, ask, answer, others, explain) => add(`chaine-${id}`, 'sciences', ages, { chain: list, ask }, ARROW, [answer, ...others], explain);
chain('herbe', [7, 8], ['🌿', '🐇', '🦊'], 1, 'le lapin', ['le loup', 'le requin'], 'Le lapin mange l’herbe, et le renard mange le lapin.');
chain('ble', [8, 8], ['🌾', '🐭', '🦉'], 2, 'le hibou', ['la vache', 'le papillon'], 'La souris mange les grains, et le hibou chasse la souris.');
chain('feuille', [8, 9], ['🍃', '🐛', '🐦', '🦅'], 1, 'la chenille', ['l’aigle', 'le poisson'], 'La chenille mange la feuille, le petit oiseau mange la chenille.');
chain('mer', [8, 9], ['🦐', '🐟', '🦭'], 1, 'le poisson', ['le lapin', 'l’herbe'], 'Le poisson mange les crevettes, et le phoque mange le poisson.');
chain('debut', [9, 9], ['🌿', '🦗', '🐸', '🐍'], 0, 'une plante', ['un lion', 'un serpent'], 'Une chaîne alimentaire commence presque toujours par une plante.');
chain('savane', [7, 8], ['🌿', '🦓', '🦁'], 2, 'le lion', ['la girafe', 'le mouton'], 'Le zèbre mange de l’herbe, et le lion mange le zèbre.');

// CP, CE1 : deux êtres vivants seulement, puis trois. CM : quatre maillons, et le rôle de chacun.
chain('carotte', [6, 7], ['🥕', '🐇'], 1, 'le lapin', ['le lion', 'le requin'], 'Le lapin mange la carotte.');
chain('vache', [6, 6], ['🌿', '🐄'], 1, 'la vache', ['le chat', 'le loup'], 'La vache broute l’herbe.');
chain('souris', [6, 7], ['🐭', '🐱'], 1, 'le chat', ['la vache', 'le mouton'], 'Le chat attrape la souris.');
chain('banane', [6, 6], ['🍌', '🐒'], 1, 'le singe', ['le lion', 'le requin'], 'Le singe mange des fruits.');
chain('fleur', [6, 6], ['🌸', '🐝'], 1, 'l’abeille', ['le chien', 'le poisson'], 'L’abeille se nourrit du nectar des fleurs.');
chain('ver', [7, 7], ['🍃', '🐛', '🐦'], 2, 'l’oiseau', ['la vache', 'le lapin'], 'La chenille mange la feuille, et l’oiseau mange la chenille.');
chain('escargot', [7, 7], ['🥬', '🐌', '🦔'], 1, 'l’escargot', ['le lion', 'le cheval'], 'L’escargot mange la salade, et le hérisson mange l’escargot.');
chain('champ', [9, 9], ['🌾', '🐭', '🐍', '🦅'], 2, 'le serpent', ['le mouton', 'l’abeille', 'le lapin'], 'Le serpent mange la souris, et l’aigle mange le serpent.');
chain('ocean', [9, 9], ['🦐', '🐟', '🦭', '🦈'], 3, 'le requin', ['la crevette', 'la vache', 'le hareng'], 'Le grand requin chasse le phoque, qui mange des poissons.');
const role = (id, ages, list, ask, prompt, choices, explain) => add(`chaine-${id}`, 'sciences', ages, { chain: list, ask }, prompt, choices, explain);
const WHAT = 'Dans cette chaîne, l’être vivant caché est…';
role('role-plante', [10, 10], ['🌿', '🦗', '🐸', '🐍'], 0, WHAT, ['un producteur', 'un carnivore', 'un herbivore'], 'La plante fabrique elle-même sa matière, grâce à la lumière : c’est un producteur.');
role('role-herbivore', [10, 10], ['🌿', '🦗', '🐸', '🐍'], 1, WHAT, ['un herbivore', 'un carnivore', 'un producteur'], 'Il mange la plante : c’est un herbivore.');
role('role-carnivore', [10, 10], ['🌿', '🐇', '🦊'], 2, WHAT, ['un carnivore', 'un herbivore', 'un producteur'], 'Il mange un autre animal : ici, c’est un carnivore.');
const GONE = 'Si l’être vivant caché disparaît, qui ne trouve plus à manger dans cette chaîne ?';
role('sans-lapin', [10, 10], ['🌿', '🐇', '🦊'], 1, GONE, ['le renard', 'l’herbe', 'personne'], 'Le renard mangeait le lapin. L’herbe, elle, pousserait davantage.');
role('sans-crevette', [10, 10], ['🦐', '🐟', '🦭'], 0, GONE, ['le poisson, puis le phoque', 'le phoque seulement', 'personne'], 'Sans crevettes, le poisson a faim, puis le phoque qui mange le poisson.');
role('sans-lion', [10, 10], ['🌿', '🦓', '🦁'], 2, 'Si l’être vivant caché disparaît, que se passe-t-il d’abord ?', ['il y a plus de zèbres', 'il y a moins de zèbres', 'il y a plus d’herbe'], 'Plus personne ne chasse les zèbres : ils deviennent plus nombreux.');

// ------------------------------------------------------------ maths : figures
const shape = (name, ages, others, explain) => add(`figure-${slug(name)}`, 'maths', ages, { shape: name }, 'Comment s’appelle cette figure ?', [name === 'triangle rectangle' ? 'un triangle rectangle' : `un ${name}`, ...others.map((o) => `un ${o}`)], explain);
shape('cercle', [6, 6], ['carré', 'triangle'], 'Un cercle n’a ni côté ni coin.');
shape('triangle', [6, 6], ['carré', 'rectangle'], 'Un triangle a 3 côtés.');
shape('carré', [6, 7], ['triangle', 'cercle'], 'Un carré a 4 côtés égaux et 4 angles droits.');
shape('rectangle', [6, 7], ['carré', 'cercle'], 'Un rectangle a 4 angles droits, et ses côtés sont égaux deux à deux.');
shape('losange', [8, 9], ['rectangle', 'pentagone'], 'Un losange a 4 côtés égaux.');
shape('pentagone', [8, 9], ['hexagone', 'losange'], 'Un pentagone a 5 côtés.');
shape('hexagone', [8, 9], ['pentagone', 'losange'], 'Un hexagone a 6 côtés, comme les alvéoles des abeilles.');
shape('triangle rectangle', [8, 9], ['losange', 'rectangle'], 'Il a 3 côtés et un angle droit, comme le coin d’une feuille.');

// La même figure, avec des questions plus difficiles : côtés (CE1), angles (CE2), périmètre (CM1), symétrie et aire (CM2).
shape('trapèze', [10, 10], ['parallélogramme', 'losange'], 'Un trapèze a deux côtés parallèles.');
shape('parallélogramme', [10, 10], ['losange', 'rectangle'], 'Un parallélogramme a ses côtés parallèles deux à deux.');
shape('octogone', [10, 10], ['hexagone', 'pentagone'], 'Un octogone a 8 côtés, comme le panneau « Stop ».');
const about = (kind, ages, name, prompt, answer, others, explain) => add(`figure-${kind}-${slug(name)}`, 'maths', ages, { shape: name }, prompt, [answer, ...others].map(String), explain);
for (const [name, n] of [['triangle', 3], ['carré', 4], ['pentagone', 5], ['hexagone', 6]]) about('cotes', [7, 7], name, 'Combien de côtés a cette figure ?', n, [n - 1, n + 1], `Compte les traits un par un : il y en a ${n}.`);
for (const [name, n] of [['carré', 4], ['rectangle', 4], ['triangle rectangle', 1], ['hexagone', 0]]) about('angles', [8, 8], name, 'Combien d’angles droits a cette figure ?', n, [0, 1, 2, 4].filter((k) => k !== n), n ? `Un angle droit, c’est le coin d’une équerre. Il y en a ${n}.` : 'Aucun coin n’a la forme du coin d’une équerre.');
for (const [name, n, side] of [['carré', 4, 6], ['losange', 4, 5], ['pentagone', 5, 3], ['hexagone', 6, 4]]) about('perimetre', [9, 9], name, `Tous les côtés mesurent ${side} cm. Quel est le périmètre ?`, `${n * side} cm`, [`${n + side} cm`, `${(n + 1) * side} cm`, `${(n - 1) * side} cm`], `Il y a ${n} côtés égaux : ${n} × ${side} = ${n * side} cm.`);
for (const [name, n] of [['carré', 4], ['rectangle', 2], ['losange', 2], ['pentagone', 5]]) about('symetrie', [10, 10], name, 'Combien d’axes de symétrie a cette figure ?', n, [0, 1, 2, 4, 5].filter((k) => k !== n).slice(-3), `On peut la plier de ${n} façons pour que les deux moitiés se superposent.`);
about('aire', [10, 10], 'carré', 'Le côté de ce carré mesure 7 cm. Quelle est son aire ?', '49 cm²', ['28 cm²', '14 cm²', '77 cm²'], 'Aire du carré : côté × côté, 7 × 7 = 49 cm².');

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
      const d = rng.pick({ 7: [2, 3, 4], 8: [3, 4, 5, 6], 9: [5, 6, 7, 8], 10: [8, 9, 10, 12] }[age] ?? [2, 3, 4]);
      const n = range(rng, 1, d - 1);
      const f = (a, b) => `${a}/${b}`;
      const wrong = [f(d - n, d), f(n, d + 1), f(d, n), f(n, d - n)].filter((x, i, l) => x !== f(n, d) && l.indexOf(x) === i && !(n * 2 === d && x === f(1, 2)));
      return { id: `gen:img-fraction-${n}-${d}`, subject: 'maths', type: 'choice', image: { fraction: [n, d] }, prompt: 'Quelle part de la tarte est orange ?', choices: [f(n, d), ...wrong.slice(0, 2)], answer: f(n, d), explain: `${n} part${n > 1 ? 's' : ''} orange sur ${d} parts égales : ${n}/${d}.` };
    }
    if (kind === 'line') {
      const [from, step] = rng.pick({ 6: [[0, 1], [10, 1]], 7: [[0, 10], [0, 100], [50, 5]], 8: [[0, 1000], [2000, 100], [100, 10]], 9: [[0, 10000], [1000, 100], [0, 50]], 10: [[0, 100000], [5000, 500], [0, 25]] }[age] ?? [[0, 10]]);
      const k = range(rng, 2, 8);
      const v = from + k * step;
      return { id: `gen:img-ligne-${from}-${step}-${k}`, subject: 'maths', type: 'text', image: { line: [from, from + 10 * step, step], ask: v }, prompt: 'Quel nombre est au point violet ?', answer: fmt(v), explain: `Chaque trait vaut ${fmt(step)}. ${from ? `On part de ${fmt(from)} et on avance` : 'On avance'} de ${k} traits.` };
    }
    const names = shuffled(rng, ['Léa', 'Tom', 'Zoé', 'Sam', 'Lou']).slice(0, age >= 8 ? 4 : 3);
    const vals = shuffled(rng, age >= 10 ? [6, 7, 8, 9, 11, 12, 13, 14, 15] : age === 9 ? [3, 4, 5, 6, 7, 8, 9, 11, 12] : age === 8 ? [2, 3, 4, 5, 6, 7, 8, 9] : age === 7 ? [2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5]).slice(0, names.length);
    const bars = names.map((n, i) => [n, vals[i]]);
    const id = `gen:img-barres-${bars.map((b) => b.join('')).join('-')}`;
    const base = { subject: 'maths', image: { bars } };
    const what = rng.pick({ 6: ['max', 'read'], 7: ['read', 'total'], 8: ['diff', 'total', 'max'], 9: ['diff', 'total'], 10: ['all', 'diff'] }[age] ?? ['max', 'read']);
    if (what === 'max') {
      const best = bars.reduce((a, b) => (b[1] > a[1] ? b : a));
      return { ...base, id: `${id}-max`, type: 'choice', prompt: 'Qui a ramassé le plus de coquillages ?', choices: names, answer: best[0], explain: `La barre la plus haute est celle de ${best[0]} : ${best[1]} coquillages.` };
    }
    if (what === 'read') return { ...base, id: `${id}-lire`, type: 'text', prompt: `Combien de coquillages a ramassés ${bars[1][0]} ?`, answer: String(bars[1][1]), explain: `La barre de ${bars[1][0]} monte jusqu’à ${bars[1][1]}.` };
    const all = vals.reduce((a, b) => a + b, 0);
    if (what === 'all') return { ...base, id: `${id}-tous`, type: 'text', prompt: 'Combien de coquillages ont les quatre enfants ensemble ?', answer: String(all), explain: `${vals.join(' + ')} = ${all}.` };
    if (what === 'total') return { ...base, id: `${id}-total`, type: 'text', prompt: `Combien de coquillages ont ${bars[0][0]} et ${bars[1][0]} ensemble ?`, answer: String(bars[0][1] + bars[1][1]), explain: `${bars[0][1]} + ${bars[1][1]} = ${bars[0][1] + bars[1][1]}.` };
    const [hi, lo] = bars[0][1] > bars[1][1] ? [bars[0], bars[1]] : [bars[1], bars[0]];
    return { ...base, id: `${id}-diff`, type: 'text', prompt: `Combien de coquillages de plus que ${lo[0]} a ramassés ${hi[0]} ?`, answer: String(hi[1] - lo[1]), explain: `${hi[1]} − ${lo[1]} = ${hi[1] - lo[1]}.` };
  },
};

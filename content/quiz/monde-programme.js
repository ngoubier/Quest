// GÉOGRAPHIE, SCIENCES, ANGLAIS — sujets des programmes 2026 qui manquaient au jeu (voir docs/04).
//   Géographie : CP continents, océans, points cardinaux · CE1 climats, grands fleuves du monde
//                CE2 relief, fleuves et départements de France · CM1 modes de vie · CM2 régions, eau douce, Union européenne
//   Sciences   : CP vivant, articulations · CE1 états de l'eau, dents, circuit simple · CE2 croissance, chaînes alimentaires
//                CM1 Lune, mélanges, mesures du temps qu'il fait · CM2 système solaire, météo et climat, électricité
//   Anglais    : alphabet, se présenter, goûts, date, décrire quelqu'un
// La bonne réponse d'abord, puis les pièges, puis l'explication (110 caractères au plus).

const GEOGRAPHIE = [
  // ------------------------------------------------------------ CP
  ['globe', [6, 7], 'Quel objet rond représente la Terre ?', ['un globe', 'une boussole', 'un ballon'], 'Le globe est rond comme la Terre. On peut le faire tourner.'],
  ['planisphere', [6, 8], 'Comment s’appelle une carte à plat de toute la Terre ?', ['un planisphère', 'un plan de la classe', 'un globe'], 'Le planisphère montre tous les continents et tous les océans d’un seul coup.'],
  ['oppose-nord', [6, 8], 'Quelle direction est à l’opposé du nord ?', ['le sud', 'l’est', 'l’ouest'], 'Le nord et le sud sont opposés. L’est et l’ouest aussi.'],
  ['ocean-amerique', [6, 8], 'Quel océan y a-t-il entre l’Europe et l’Amérique ?', ['l’océan Atlantique', 'l’océan Indien', 'l’océan Pacifique'], 'Pour aller de France en Amérique, on traverse l’océan Atlantique.'],
  ['bleu-carte', [6, 7], 'Sur un globe, que montre le plus souvent la couleur bleue ?', ['les mers et les océans', 'les forêts', 'les villes'], 'Il y a plus de bleu que de terres : l’eau couvre la plus grande partie de la Terre.'],

  // ------------------------------------------------------------ CE1
  ['amazone', [7, 9], 'Quel très grand fleuve traverse la forêt amazonienne ?', ['l’Amazone', 'la Seine', 'le Nil'], 'L’Amazone coule en Amérique du Sud et se jette dans l’océan Atlantique.'],
  ['mississippi', [7, 9], 'Dans quel pays coule le Mississippi ?', ['les États-Unis', 'la France', 'la Chine'], 'Le Mississippi traverse les États-Unis du nord au sud.'],
  ['yangzi', [7, 9], 'Sur quel continent coule le Yangzi, un des plus longs fleuves du monde ?', ['l’Asie', 'l’Afrique', 'l’Europe'], 'Le Yangzi coule en Chine. Il mesure environ 6 300 kilomètres.'],
  ['polaire', [7, 9], 'Comment s’appelle le climat très froid des pôles ?', ['le climat polaire', 'le climat tropical', 'le climat désertique'], 'Près des pôles, il fait froid toute l’année, et la mer peut geler.'],
  ['tempere', [7, 9], 'En France métropolitaine, il ne fait ni très chaud ni très froid. Le climat est…', ['tempéré', 'polaire', 'désertique'], 'Dans un climat tempéré, on voit bien passer les quatre saisons.'],
  ['tropical', [7, 9], 'Dans un climat tropical, il y a une saison sèche et une saison…', ['des pluies', 'des neiges', 'des glaces'], 'Il fait chaud toute l’année, mais la pluie tombe surtout pendant quelques mois.'],

  // ------------------------------------------------------------ CE2
  ['rhin', [8, 10], 'Quel fleuve sépare en partie la France et l’Allemagne ?', ['le Rhin', 'la Loire', 'la Garonne'], 'Le Rhin passe à Strasbourg. De l’autre côté, c’est l’Allemagne.'],
  ['maroni', [8, 10], 'Où coule le Maroni, un grand fleuve français ?', ['en Guyane', 'en Bretagne', 'en Corse'], 'Le Maroni sépare la Guyane et le Suriname, en Amérique du Sud.'],
  ['guyane', [8, 10], 'Sur quel continent se trouve la Guyane, un territoire français ?', ['l’Amérique du Sud', 'l’Europe', 'l’Asie'], 'La Guyane est couverte presque partout par la forêt amazonienne.'],
  ['source', [8, 10], 'Comment appelle-t-on l’endroit où naît un cours d’eau ?', ['la source', 'l’embouchure', 'le port'], 'Le fleuve naît à sa source et finit à son embouchure, dans la mer.'],
  ['affluent', [8, 10], 'Comment appelle-t-on une rivière qui se jette dans une autre rivière ou un fleuve ?', ['un affluent', 'un océan', 'un canal'], 'La Marne, par exemple, est un affluent de la Seine.'],
  ['prefecture', [8, 10], 'Comment appelle-t-on la ville principale d’un département ?', ['la préfecture', 'la capitale', 'la mairie'], 'Par exemple, Lille est la préfecture du département du Nord.'],
  ['departements', [8, 10], 'La France est découpée en 101…', ['départements', 'pays', 'continents'], 'Il y en a 96 en Europe et 5 outre-mer.'],
  ['martinique', [8, 10], 'La Guadeloupe et la Martinique sont…', ['des îles', 'des montagnes', 'des fleuves'], 'Ces deux îles françaises se trouvent aux Antilles, près de l’Amérique.'],

  // ------------------------------------------------------------ CM1
  ['riz', [9, 10], 'Quelle céréale est la base de beaucoup de repas en Asie ?', ['le riz', 'l’avoine', 'le seigle'], 'Le riz pousse souvent dans des champs couverts d’eau : les rizières.'],
  ['vivriere', [9, 10], 'Une famille cultive surtout pour se nourrir elle-même. C’est une agriculture…', ['vivrière', 'industrielle', 'touristique'], '« Vivrière » vient de « vivres », qui veut dire « nourriture ».'],
  ['exporter', [9, 10], 'Que veut dire « exporter » un produit ?', ['le vendre à un autre pays', 'le jeter', 'le garder chez soi'], 'Le contraire est « importer » : acheter un produit à un autre pays.'],
  ['cargo', [9, 10], 'Comment voyagent la plupart des marchandises entre les continents ?', ['par bateau', 'par avion', 'à vélo'], 'D’immenses navires transportent des milliers de conteneurs.'],
  ['cables', [9, 10], 'Par où passent presque toutes les données d’Internet entre les continents ?', ['des câbles au fond de la mer', 'des camions', 'des pigeons voyageurs'], 'Des centaines de câbles relient les continents sous les océans.'],
  ['inegalites', [9, 10], 'Certains pays ont peu d’écoles et de médecins, d’autres beaucoup. On parle…', ['d’inégalités', 'de climats', 'de frontières'], 'Une inégalité : tout le monde n’a pas accès aux mêmes choses.'],
  ['transport-commun', [9, 10], 'Lequel est un transport en commun ?', ['le tramway', 'la voiture', 'la trottinette'], 'Bus, métro, tramway et train transportent beaucoup de personnes à la fois.'],

  // ------------------------------------------------------------ CM2
  ['ue-27', [10, 10], 'Combien de pays y a-t-il dans l’Union européenne ?', ['27', '12', '50'], 'Ils étaient 28 avant le départ du Royaume-Uni, en 2020.'],
  ['ue-suisse', [10, 10], 'Lequel de ces pays n’est pas dans l’Union européenne ?', ['la Suisse', 'l’Espagne', 'la Belgique'], 'La Suisse est au milieu de l’Europe, mais elle n’est pas membre de l’Union.'],
  ['ue-strasbourg', [10, 10], 'Dans quelle ville française siège le Parlement européen ?', ['Strasbourg', 'Marseille', 'Nantes'], 'Les députés européens y votent des lois pour toute l’Union européenne.'],
  ['ue-drapeau', [10, 10], 'Que voit-on sur le drapeau européen ?', ['12 étoiles jaunes', '27 étoiles rouges', 'un soleil'], 'Le cercle de 12 étoiles représente l’union. Le nombre ne change jamais.'],
  ['occitanie', [10, 10], 'Dans quelle région se trouve Toulouse ?', ['l’Occitanie', 'la Bretagne', 'le Grand Est'], 'L’Occitanie va des Pyrénées à la Méditerranée.'],
  ['grand-est', [10, 10], 'Dans quelle région se trouve Strasbourg ?', ['le Grand Est', 'la Normandie', 'la Corse'], 'Le Grand Est touche la Belgique, le Luxembourg, l’Allemagne et la Suisse.'],
  ['hauts-de-france', [10, 10], 'Lille est la grande ville de quelle région ?', ['les Hauts-de-France', 'l’Occitanie', 'le Centre-Val de Loire'], 'C’est la région la plus au nord de la France.'],
  ['mayotte', [10, 10], 'Laquelle est une région française d’outre-mer ?', ['Mayotte', 'la Corse', 'la Bretagne'], 'Les cinq : Guadeloupe, Martinique, Guyane, La Réunion et Mayotte.'],
  ['eau-douce', [10, 10], 'Sur la Terre, l’eau douce est…', ['bien plus rare que l’eau salée', 'plus abondante que l’eau salée', 'absente'], 'Environ 3 % seulement de l’eau est douce, et une grande partie est gelée.'],
  ['epuration', [10, 10], 'Où nettoie-t-on les eaux sales avant de les rendre à la rivière ?', ['à la station d’épuration', 'au château d’eau', 'au barrage'], 'Le château d’eau, lui, garde l’eau propre avant qu’elle arrive au robinet.'],
];

const SCIENCES = [
  // ------------------------------------------------------------ CP
  ['coude', [6, 7], 'À quel endroit ton bras se plie-t-il au milieu ?', ['au coude', 'au genou', 'à la cheville'], 'Le coude est une articulation, comme le genou, l’épaule ou le poignet.'],
  ['genou', [6, 8], 'Le genou, le coude et l’épaule sont des…', ['articulations', 'dents', 'cheveux'], 'Une articulation relie des os et permet de bouger.'],
  ['non-vivant', [6, 7], 'Lequel n’est pas un être vivant ?', ['un caillou', 'un ver de terre', 'une fleur'], 'Un être vivant naît, se nourrit, grandit et meurt. Pas un caillou.'],

  // ------------------------------------------------------------ CE1
  ['interrupteur', [7, 9], 'Sur quoi appuie-t-on pour allumer ou éteindre une lampe ?', ['l’interrupteur', 'l’ampoule', 'le fil'], 'L’interrupteur ouvre ou ferme le circuit électrique.'],
  ['pile-role', [7, 9], 'Dans une lampe de poche, qu’est-ce qui donne l’électricité ?', ['la pile', 'l’ampoule', 'le bouton'], 'La pile fournit l’électricité, et l’ampoule la transforme en lumière.'],
  ['congelateur', [7, 8], 'On met de l’eau au congélateur. Elle devient…', ['solide', 'gazeuse', 'sucrée'], 'L’eau liquide devient de la glace : c’est la solidification.'],
  ['incisives', [7, 9], 'Quelles dents servent à couper les aliments ?', ['les incisives', 'les molaires', 'les gencives'], 'Les incisives sont devant. Les molaires, au fond, écrasent.'],
  ['molaires', [7, 9], 'Quelles dents, au fond de la bouche, écrasent les aliments ?', ['les molaires', 'les incisives', 'les canines'], 'Les incisives coupent, les canines déchirent, les molaires écrasent.'],

  // ------------------------------------------------------------ CE2
  ['mue', [8, 10], 'Pour grandir, une sauterelle change plusieurs fois de peau. Comment dit-on ?', ['elle mue', 'elle hiberne', 'elle fond'], 'Sa peau est dure et ne grandit pas : elle doit en changer. C’est la mue.'],
  ['omnivore', [8, 10], 'Un animal qui mange des plantes et des animaux est…', ['omnivore', 'herbivore', 'carnivore'], 'Le cochon, l’ours et l’être humain sont omnivores.'],
  ['verre-gradue', [8, 9], 'Quel objet mesure un volume de liquide ?', ['un verre gradué', 'une règle', 'une balance'], 'Ses traits indiquent le volume, par exemple en centilitres.'],
  ['predateur', [8, 10], 'Un animal qui en chasse un autre pour le manger est un…', ['prédateur', 'végétal', 'herbivore'], 'L’animal chassé s’appelle la proie.'],

  // ------------------------------------------------------------ CM1
  ['pleine-lune', [9, 10], 'On voit la Lune toute ronde. Quelle phase est-ce ?', ['la pleine lune', 'la nouvelle lune', 'le premier quartier'], 'À la pleine lune, le Soleil éclaire toute la face que nous voyons.'],
  ['nouvelle-lune', [9, 10], 'À quelle phase ne voit-on pas la Lune dans le ciel ?', ['à la nouvelle lune', 'à la pleine lune', 'au premier quartier'], 'Sa face éclairée est alors tournée de l’autre côté.'],
  ['lunaison', [9, 10], 'Combien de temps y a-t-il entre deux pleines lunes ?', ['environ un mois', 'environ une semaine', 'environ un an'], 'Un cycle complet dure 29 jours et demi : c’est une lunaison.'],
  ['filtration', [9, 10], 'Comment enlever les grains de sable d’une eau sale ?', ['en la filtrant', 'en la salant', 'en la colorant'], 'Le filtre laisse passer l’eau et retient les grains. C’est la filtration.'],
  ['decantation', [9, 10], 'On laisse reposer de l’eau boueuse. Que fait la terre ?', ['elle tombe au fond', 'elle s’évapore', 'elle devient de l’eau'], 'C’est la décantation : ce qui est plus lourd se dépose au fond.'],
  ['heterogene', [9, 10], 'Dans un mélange d’eau et d’huile, on voit deux parties. Ce mélange est…', ['hétérogène', 'homogène', 'solide'], 'L’eau sucrée, où l’on ne voit qu’une seule partie, est un mélange homogène.'],
  ['pluviometre', [9, 10], 'Quel instrument mesure la quantité de pluie tombée ?', ['le pluviomètre', 'le thermomètre', 'la boussole'], 'Il recueille la pluie. On lit ensuite la hauteur d’eau en millimètres.'],
  ['anemometre', [9, 10], 'Que mesure un anémomètre ?', ['la vitesse du vent', 'la température', 'la pluie'], 'Le vent fait tourner ses petites coupelles : plus il est fort, plus elles vont vite.'],
  ['ombre-midi', [9, 10], 'Quand ton ombre est-elle la plus courte ?', ['quand le Soleil est au plus haut', 'au lever du Soleil', 'au coucher du Soleil'], 'Le matin et le soir, le Soleil est bas : les ombres s’allongent.'],

  // ------------------------------------------------------------ CM2
  ['meteo-climat', [10, 10], '« Il pleuvra demain à Lyon. » De quoi parle-t-on ?', ['de la météo', 'du climat', 'du relief'], 'La météo : le temps de quelques jours. Le climat se calcule sur 30 ans ou plus.'],
  ['ordre-planetes', [10, 10], 'Quelle est la troisième planète à partir du Soleil ?', ['la Terre', 'Mars', 'Jupiter'], 'Dans l’ordre : Mercure, Vénus, la Terre, Mars, Jupiter, Saturne, Uranus, Neptune.'],
  ['mains-mouillees', [10, 10], 'Pourquoi ne faut-il pas toucher une prise avec les mains mouillées ?', ['on risque de s’électrocuter', 'cela éteint le soleil', 'la prise va rouiller'], 'L’eau du robinet laisse passer l’électricité. Une prise est toujours dangereuse.'],
  ['isolant', [10, 10], 'Pourquoi les fils électriques sont-ils entourés de plastique ?', ['le plastique est un isolant', 'le plastique est un conducteur', 'pour les rendre lourds'], 'Un isolant ne laisse pas passer l’électricité : il nous protège.'],
  ['fossiles', [10, 10], 'Laquelle de ces sources d’énergie n’est pas renouvelable ?', ['le pétrole', 'le vent', 'le soleil'], 'Le pétrole a mis des millions d’années à se former : on ne peut pas le remplacer.'],
];

// Trois formes de phrase, pour que le bouton « Écouter » trouve toujours l'anglais (gameplay/quiz/english.js) :
// « Que veut dire », « Comment dit-on … en anglais », « Complète ».
const ANGLAIS = [
  // ------------------------------------------------------------ CP
  ['my-name', [6, 8], 'Que veut dire « My name is Tom » ?', ['Je m’appelle Tom', 'J’aime Tom', 'Au revoir Tom'], 'My name is … : on dit son prénom après.'],
  ['abc', [6, 8], 'Complète : « A, B, C, … »', ['D', 'E', 'F'], 'L’alphabet anglais a les mêmes 26 lettres, mais on les prononce autrement.'],
  ['six-years', [6, 8], 'Que veut dire « I am six » ?', ['J’ai six ans', 'J’ai six chats', 'Il est six heures'], 'En anglais, on dit « je suis six » pour donner son âge.'],

  // ------------------------------------------------------------ CE1
  ['like-cats', [7, 9], 'Que veut dire « I like cats » ?', ['J’aime les chats', 'J’ai un chat', 'Je suis un chat'], 'I like … = j’aime …'],
  ['dont-like', [7, 9], 'Que veut dire « I don’t like milk » ?', ['Je n’aime pas le lait', 'J’aime le lait', 'Je bois du lait'], 'I like = j’aime. I don’t like = je n’aime pas.'],
  ['xyz', [7, 8], 'Complète : « W, X, Y, … »', ['Z', 'V', 'A'], 'Écoute bien : la dernière lettre se dit « zed » en Angleterre et « zi » en Amérique.'],
  ['this-is', [7, 9], 'Que veut dire « This is my brother » ?', ['Voici mon frère', 'Où est mon frère ?', 'J’aime mon frère'], 'This is … sert à présenter quelqu’un ou à montrer quelque chose.'],

  // ------------------------------------------------------------ CE2
  ['do-you-like', [8, 10], 'Que veut dire « Do you like chocolate? »', ['Aimes-tu le chocolat ?', 'As-tu du chocolat ?', 'Où est le chocolat ?'], 'On répond : « Yes, I do » ou « No, I don’t ».'],
  ['live-in', [8, 10], 'Que veut dire « I live in France » ?', ['J’habite en France', 'J’aime la France', 'Je pars en France'], 'I live in … : on ajoute un pays ou une ville.'],
  ['monday', [8, 10], 'Que veut dire « Today is Monday » ?', ['Aujourd’hui, c’est lundi', 'Demain, c’est lundi', 'J’aime le lundi'], 'Today = aujourd’hui. Les jours prennent une majuscule en anglais.'],
  ['blue-eyes', [8, 10], 'Que veut dire « I have blue eyes » ?', ['J’ai les yeux bleus', 'J’aime le bleu', 'J’ai un pull bleu'], 'En anglais, la couleur se place avant le nom : blue eyes.'],
  ['can-swim', [8, 10], 'Que veut dire « I can swim » ?', ['Je sais nager', 'Je veux nager', 'Je n’aime pas nager'], 'I can … = je sais, ou je peux, faire quelque chose.'],

  // ------------------------------------------------------------ CM1
  ['birthday', [9, 10], 'Que veut dire « My birthday is in May » ?', ['Mon anniversaire est en mai', 'Je pars en mai', 'J’ai neuf ans en mars'], 'Birthday = anniversaire. Les mois prennent une majuscule en anglais.'],
  ['she-has', [9, 10], 'Complète : « She … long hair. »', ['has', 'have', 'am'], 'She has long hair = elle a les cheveux longs. I have, mais she has.'],
  ['he-is-tall', [9, 10], 'Que veut dire « He is tall » ?', ['Il est grand', 'Il est petit', 'Elle est grande'], 'He = il, she = elle. Tall = grand, pour la taille d’une personne.'],
  ['favourite', [9, 10], 'Que veut dire « My favourite colour is red » ?', ['Ma couleur préférée est le rouge', 'Mon pull est rouge', 'Je n’aime pas le rouge'], 'Favourite = préféré. On peut dire aussi : my favourite sport, my favourite animal.'],
  ['where-live', [9, 10], 'Que veut dire « Where do you live? »', ['Où habites-tu ?', 'Quand pars-tu ?', 'Qui es-tu ?'], 'Where = où, when = quand, who = qui.'],

  // ------------------------------------------------------------ CM2
  ['she-likes', [10, 10], 'Complète : « She … apples. »', ['likes', 'like', 'liking'], 'Avec he ou she, on ajoute un « s » au verbe : she likes.'],
  ['there-are', [10, 10], 'Complète : « There … three cats. »', ['are', 'is', 'am'], 'There is a cat (un seul), there are three cats (plusieurs).'],
  ['he-wears', [10, 10], 'Que veut dire « He is wearing a hat » ?', ['Il porte un chapeau', 'Il achète un chapeau', 'Il a perdu son chapeau'], 'Is wearing : ce qu’il porte en ce moment.'],
  ['first-june', [10, 10], 'Que veut dire « It’s the first of June » ?', ['C’est le 1er juin', 'C’est le 1er juillet', 'C’est le 4 juin'], 'First = premier. June = juin, July = juillet.'],
  ['get-up', [10, 10], 'Que veut dire « I get up at seven » ?', ['Je me lève à sept heures', 'Je dors sept heures', 'Je mange à sept heures'], 'I get up = je me lève. At seven = à sept heures.'],
];

const make = (prefix, subject, rows) => rows.map(([id, ages, prompt, choices, explain]) => ({ id: `${prefix}-prog-${id}`, subject, ages, type: 'choice', prompt, choices, answer: choices[0], explain }));
export const QUESTIONS_MONDE_PROGRAMME = [...make('geo', 'geographie', GEOGRAPHIE), ...make('sci', 'sciences', SCIENCES), ...make('en', 'anglais', ANGLAIS)];

// DÉCOUVRIR LE MONDE : textes du corps humain, de l'espace, des animaux et de la rue, et surprises du passeport.
// Faits comparés à une source (Wikipédia le plus souvent). Écrans : game/apprendre/decouvrir.js.
// ================= LE CORPS. Région : [nom, rôle, texte, niveau]. Le numéro est celui de la carte des régions (images *_id.png).
export const PEAU = {
  2: ['la peau', 'Elle protège tout le corps', 'C’est l’organe le plus grand et le plus lourd : environ 2 m² chez un adulte. Elle sent le chaud, le froid et les caresses.', 0],
  3: ['les cheveux', 'Ils protègent la tête', 'Ils poussent d’environ 1 cm par mois. Les couper ne fait pas mal : ils ne sentent rien.', 0],
  4: ['l’œil', 'Il sert à voir', 'Le rond noir, c’est la pupille : un trou qui laisse entrer la lumière. Il rétrécit quand il y a du soleil.', 0],
  6: ['la bouche', 'Elle sert à manger et à parler', 'Un adulte a 32 dents. Un enfant a d’abord 20 dents de lait.', 0],
  7: ['l’oreille', 'Elle sert à entendre', 'Elle sert aussi à tenir en équilibre. Tout au fond se cache l’étrier, le plus petit os du corps.', 0],
  20: ['le nez', 'Il sert à sentir et à respirer', 'Ses petits poils arrêtent une partie des poussières de l’air.', 0],
  21: ['la main', 'Elle sert à attraper et à toucher', 'Le bout des doigts a des dessins, les empreintes. Même deux vrais jumeaux n’ont pas les mêmes.', 0],
};
export const MUSCLES = {
  2: ['le biceps', 'Il plie le bras', 'Plie le coude très fort : la bosse en haut du bras, c’est lui.', 0],
  3: ['le triceps', 'Il tend le bras', 'Il travaille à l’inverse du biceps : quand l’un tire, l’autre se relâche.', 2],
  4: ['le deltoïde', 'Il lève le bras sur le côté', 'C’est le muscle arrondi de l’épaule.', 2],
  5: ['le pectoral', 'Il ramène le bras devant', 'C’est le grand muscle du haut de la poitrine.', 1],
  6: ['les abdominaux', 'Ils plient le ventre', 'Ils protègent aussi l’estomac et les intestins.', 0],
  7: ['le quadriceps', 'Il tend la jambe', 'Il est fait de quatre muscles. Il te sert à chaque pas.', 1],
  8: ['le mollet', 'Il lève le talon', 'Mets-toi sur la pointe des pieds : tu le sens devenir dur.', 0],
  9: ['le grand fessier', 'Il aide à se lever', 'On le considère comme le muscle le plus puissant du corps.', 0],
  10: ['les ischio-jambiers', 'Ils plient le genou', 'Ils sont derrière la cuisse, à l’opposé du quadriceps.', 3],
  11: ['le trapèze', 'Il hausse les épaules', 'Il va du cou jusqu’au milieu du dos.', 2],
  12: ['le muscle du cou', 'Il tourne la tête', 'Son vrai nom est bien long : le sterno-cléido-mastoïdien !', 2],
  13: ['le couturier', 'Il croise les jambes', 'Il part de la hanche et va jusque sous le genou. C’est le muscle le plus long du corps.', 3],
  14: ['le tendon d’Achille', 'Il attache le mollet au talon', 'Un tendon relie un muscle à un os. Celui-ci est le plus gros du corps.', 2],
};
export const SQUELETTE = {
  2: ['le crâne', 'Il protège le cerveau', 'Il est fait de plusieurs os soudés. Seule la mâchoire du bas bouge.', 0],
  3: ['la colonne vertébrale', 'Elle tient le dos', 'Elle est faite de petits os empilés, les vertèbres. Grâce à eux, le dos peut se plier.', 0],
  4: ['les côtes', 'Elles protègent le cœur et les poumons', 'Il y en a douze paires, et elles bougent quand tu respires.', 0],
  5: ['la clavicule', 'Elle relie l’épaule au torse', 'Pose un doigt en haut de ta poitrine : tu la sens sous la peau.', 2],
  6: ['l’omoplate', 'Elle tient l’épaule', 'C’est un os plat, en forme de triangle, dans le haut du dos.', 1],
  7: ['l’humérus', 'C’est l’os du bras', 'Il va de l’épaule au coude.', 2],
  8: ['le radius et le cubitus', 'Ce sont les os de l’avant-bras', 'Quand tu tournes la main, le radius tourne autour du cubitus. Le cubitus s’appelle aussi l’ulna.', 3],
  9: ['le bassin', 'Il relie le dos aux jambes', 'Il forme un bol, qui porte les organes du ventre.', 1],
  10: ['le fémur', 'C’est l’os de la cuisse', 'C’est l’os le plus long et le plus solide du corps.', 1],
  11: ['la rotule', 'Elle protège le genou', 'C’est un petit os rond. Son autre nom est la patella.', 1],
  12: ['le tibia et le péroné', 'Ce sont les os de la jambe', 'Le tibia est le gros, devant. Le péroné est le fin, sur le côté. Il s’appelle aussi la fibula.', 2],
  13: ['les os de la main', 'Ils permettent d’attraper', 'Il y a 27 os dans une seule main.', 0],
  14: ['les os du pied', 'Ils portent tout le corps', 'Les mains et les pieds réunis ont la moitié des os du corps.', 0],
};
// l'ordre est celui du dessin : du fond vers l'avant. b : place dans l'image du corps (878 × 2100)
export const ORGANES = {
  reins: { b: [335, 678, 547, 1009], t: ['les reins', 'Ils nettoient le sang', 'On en a deux, dans le dos. Ils retirent du sang ce qui est en trop, et cela devient l’urine.', 1] },
  oesophage: { b: [428, 322, 467, 648], t: ['l’œsophage', 'Il descend la nourriture', 'C’est un tuyau de 25 cm environ, de la gorge à l’estomac. Ses muscles poussent la nourriture vers le bas.', 2] },
  trachee: { b: [379, 274, 525, 544], t: ['la trachée', 'C’est le tuyau de l’air', 'Elle se sépare en deux : une branche pour chaque poumon. Des anneaux de cartilage la renforcent.', 2] },
  poumons: { b: [297, 359, 585, 626], t: ['les poumons', 'Ils servent à respirer', 'L’air y entre, et l’oxygène passe dans le sang. Le poumon gauche est plus petit : il laisse une place au cœur.', 0] },
  coeur: { b: [396, 409, 534, 578], t: ['le cœur', 'Il fait circuler le sang', 'C’est un muscle, un peu plus gros que ton poing. Il bat jour et nuit, même quand tu dors.', 0] },
  colon: { b: [288, 708, 578, 996], t: ['le gros intestin', 'Il récupère l’eau', 'Il mesure entre 1 m et 1,50 m. Il entoure l’intestin grêle. Ce qui reste à la fin devient les selles.', 2] },
  grele: { b: [335, 693, 566, 1017], t: ['l’intestin grêle', 'Il fait passer la nourriture dans le sang', 'Déplié, il mesure environ 6 mètres : plus long qu’une voiture !', 1] },
  vessie: { b: [398, 987, 478, 1035], t: ['la vessie', 'Elle garde l’urine', 'C’est une poche qui se gonfle. Quand elle se remplit, tu sens qu’il faut aller aux toilettes.', 1] },
  estomac: { b: [404, 599, 565, 738], t: ['l’estomac', 'Il mélange la nourriture', 'C’est une poche en forme de J. Son jus très acide transforme les aliments en bouillie.', 0] },
  foie: { b: [302, 568, 551, 752], t: ['le foie', 'C’est une usine', 'Il fabrique la bile, qui aide à digérer, et il garde des réserves. Il pèse environ 1,5 kg chez un adulte.', 1] },
  cerveau: { b: [356, 37, 521, 235], t: ['le cerveau', 'Il commande tout le corps', 'C’est avec lui que tu penses, que tu te souviens et que tu bouges. Il pèse entre 1,3 et 1,4 kg chez un adulte.', 0] },
};
// Le voyage d'une tartine : [titre, texte, organe montré, points du trajet dans l'image du corps]
export const TARTINE = [
  ['Dans la bouche', 'Les dents coupent la tartine. La salive la mouille, et elle devient facile à avaler.', '', [[439, 205]]],
  ['Dans l’œsophage', 'Hop, avalée ! Ce tuyau la pousse vers le bas. Même la tête en bas, cela marcherait.', 'oesophage', [[439, 250], [447, 330], [447, 500], [450, 610]]],
  ['Dans l’estomac', 'Elle est brassée pendant 2 à 4 heures avec un jus acide. La tartine devient une bouillie.', 'estomac', [[500, 625], [520, 670], [480, 715]]],
  ['Dans l’intestin grêle', 'C’est l’étape la plus importante : les bonnes choses de la tartine passent dans le sang, et vont nourrir tout le corps.', 'grele', [[420, 740], [520, 780], [380, 815], [520, 850], [380, 885], [500, 920], [400, 950], [350, 945]]],
  ['Dans le gros intestin', 'Il récupère l’eau. Ce que le corps n’utilise pas sortira aux toilettes. Fin du voyage !', 'colon', [[318, 930], [310, 840], [325, 750], [440, 748], [550, 738], [560, 840], [545, 930], [470, 965], [438, 985]]],
];

// Le voyage de l'oxygène, avec le sang : [titre, texte]. Les dessins sont dans game/apprendre/sang.js, dans le même ordre.
export const OXYGENE = [
  ['Tu inspires', 'L’air entre par le nez et descend vers les poumons. Il contient un gaz précieux : l’oxygène. Tout ton corps en a besoin.'],
  ['Dans les poumons', 'Ils ont des millions de minuscules sacs d’air. C’est là que l’oxygène passe dans le sang. Il s’accroche aux globules rouges.'],
  ['Vers le cœur', 'Avec l’oxygène, le sang est rouge vif. Il arrive au cœur, qui le pousse plus loin à chaque battement.'],
  ['Dans tout le corps', 'Le sang file dans des tuyaux, les artères. Il apporte l’oxygène partout : au cerveau, aux mains, et jusqu’aux pieds.'],
  ['Dans un muscle', 'Le muscle prend l’oxygène et s’en sert pour avoir de l’énergie. Il rejette un autre gaz : le gaz carbonique.'],
  ['Le retour', 'Le sang revient au cœur par les veines. Il est rouge sombre, jamais bleu ! C’est ta peau qui fait paraître les veines bleues.'],
  ['Tu souffles', 'Le cœur envoie ce sang aux poumons. Il y laisse le gaz carbonique, et tu le souffles. Puis tu inspires, et tout recommence !'],
  ['La grande boucle', 'Tout cela se passe en même temps. Au repos, le sang fait le tour du corps en une minute environ.'],
];
/** La dernière étape, quand on court. */
export const OXYGENE_COURSE = ['Tu cours !', 'Tes muscles ont besoin de plus d’oxygène. Tu respires plus vite, et ton cœur bat plus vite.'];

// ================= L'ESPACE. an et tour en jours ; d : diamètre en Terres ; pente : inclinaison de l'axe
export const ASTRES = [
  { id: 'soleil', im: 'sun', nom: 'le Soleil', role: 'Notre étoile', d: 109, pente: 7, f: [['Taille', '109 Terres côte à côte'], ['Chaleur', '5 500 °C en surface']], t: 'Ce n’est pas une planète : c’est une étoile, une énorme boule de gaz brûlante. Toutes les planètes tournent autour de lui.', soleil: 1, r: .66 },
  { id: 'mercure', im: 'mercury', nom: 'Mercure', role: '1re planète, la plus proche du Soleil', an: 87.969, d: .383, pente: 0, f: [['Une année', '88 jours'], ['Tour sur elle-même', '59 jours']], t: 'C’est la plus petite des planètes. Il y fait 427 °C au plus chaud, et −183 °C au plus froid.', r: .5 },
  { id: 'venus', im: 'venus_atmosphere', nom: 'Vénus', role: '2e planète', an: 224.667, d: .949, pente: 177, sens: -1, f: [['Une année', '225 jours'], ['Tour sur elle-même', '243 jours']], t: 'C’est la planète la plus chaude : 464 °C. Elle tourne à l’envers, et son tour dure plus longtemps que son année !', r: .68 },
  { id: 'terre', im: 'earth_daymap', nom: 'la Terre', role: '3e planète, la nôtre', an: 365.256, d: 1, pente: 23, air: 1, f: [['Une année', '365 jours et 6 heures'], ['Tour sur elle-même', '24 heures']], t: 'L’eau couvre presque les trois quarts de la Terre. C’est le seul endroit connu où il y a de la vie.', r: .7 },
  { id: 'lune', im: 'moon', nom: 'la Lune', role: 'Elle tourne autour de la Terre', d: .273, pente: 7, f: [['Un tour de la Terre', '27 jours'], ['Distance', '384 400 km']], t: 'Elle nous montre toujours la même face. Douze astronautes ont marché dessus, entre 1969 et 1972.', r: .46 },
  { id: 'mars', im: 'mars', nom: 'Mars', role: '4e planète, la planète rouge', an: 686.885, d: .533, pente: 25, f: [['Une année', '687 jours'], ['Tour sur elle-même', '24 h 37 min']], t: 'Elle est rouge, car son sol contient de la rouille. Elle a le plus haut volcan connu : le mont Olympe.', r: .54 },
  { id: 'jupiter', im: 'jupiter', nom: 'Jupiter', role: '5e planète, la plus grosse', an: 4332, d: 11.2, pente: 3, f: [['Une année', 'presque 12 ans'], ['Tour sur elle-même', 'moins de 10 heures']], t: 'C’est une géante de gaz : on ne peut pas s’y poser. Sa Grande Tache rouge est une tempête aussi large que la Terre.', r: .88 },
  { id: 'saturne', im: 'saturn', nom: 'Saturne', role: '6e planète, celle aux grands anneaux', an: 10754, d: 9.4, pente: 26.700, anneau: 1, f: [['Une année', '29 ans et demi'], ['Tour sur elle-même', '10 heures et demie']], t: 'Ses anneaux sont faits de morceaux de glace et de poussière. On lui connaît plus de 290 lunes.', r: .43 },
  { id: 'uranus', im: 'uranus', nom: 'Uranus', role: '7e planète, la planète couchée', an: 30698, d: 4, pente: 97.800, f: [['Une année', '84 ans'], ['Tour sur elle-même', '17 heures']], t: 'Elle est penchée sur le côté : on dirait qu’elle roule autour du Soleil.', r: .64 },
  { id: 'neptune', im: 'neptune', nom: 'Neptune', role: '8e planète, la plus lointaine', an: 60216.800, d: 3.880, pente: 28, f: [['Une année', '165 ans'], ['Tour sur elle-même', '16 heures']], t: 'Ses vents sont les plus rapides du Système solaire : jusqu’à 2 100 km/h.', r: .62 },
];
export const PLANETES = ASTRES.filter((a) => a.an);
export const TAILLE = { mercure: 'Il faut un peu plus de 2 Mercure et demi pour faire la largeur de la Terre.', venus: 'Vénus est presque aussi large que la Terre.', terre: 'La Terre mesure 12 756 km de large à l’équateur.', mars: 'Mars est environ deux fois moins large que la Terre.', jupiter: 'Onze Terres tiennent côte à côte devant Jupiter.', saturne: 'Plus de neuf Terres tiennent côte à côte devant Saturne, sans compter les anneaux.', uranus: 'Quatre Terres tiennent côte à côte devant Uranus.', neptune: 'Presque quatre Terres tiennent côte à côte devant Neptune.', soleil: 'Il faudrait 109 Terres côte à côte pour traverser le Soleil. Ici, on ne voit que son bord !' };

// ================= LES ANIMAUX
export const GROUPES = {
  mammiferes: { q: 'des poils', nom: 'Les mammifères', s: 1, t: 'Ils ont des poils, et les petits boivent le lait de leur mère.' },
  oiseaux: { q: 'des plumes', nom: 'Les oiseaux', s: 1, t: 'Ils ont des plumes, un bec et deux ailes. Ils pondent des œufs.' },
  reptiles: { q: 'des écailles soudées', nom: 'Les reptiles', s: 1, t: 'Leur peau est sèche et couverte d’écailles qui se tiennent entre elles.' },
  amphibiens: { q: 'une peau nue et humide', nom: 'Les amphibiens', s: 1, t: 'Pas de poils, pas de plumes, pas d’écailles. Les jeunes vivent presque toujours dans l’eau.' },
  poissons: { q: 'des nageoires, et des branchies pour respirer', nom: 'Les poissons', s: 1, t: 'Ils respirent dans l’eau, grâce à leurs branchies.' },
  insectes: { q: 'six pattes', nom: 'Les insectes', s: 0, t: 'Six pattes et deux antennes. Beaucoup ont aussi des ailes.' },
  arachnides: { q: 'huit pattes', nom: 'Les arachnides', s: 0, t: 'Huit pattes et pas d’antennes : une araignée n’est pas un insecte !' },
  mollusques: { q: 'un corps mou, sans pattes articulées', nom: 'Les mollusques', s: 0, t: 'Leur corps est mou. Beaucoup ont une coquille, mais pas tous.' },
};
// c : ce qu'on peut demander : p plumes, i poils, o pond des œufs, v vole, e vit surtout dans l'eau, 0 2 4 6 8 pattes, q coquille ou carapace
export const ANIMAUX = [
  ['lion', 'mammiferes', 'le lion', 'Seul le mâle porte une grande crinière.', 'i4', 0],
  ['dauphin', 'mammiferes', 'le dauphin', 'Ce n’est pas un poisson : il respire avec des poumons et allaite son petit. Ses poils, eux, ont presque disparu.', 'ie0', 2],
  ['herisson', 'mammiferes', 'le hérisson', 'Ses 5 000 à 7 500 piquants sont des poils devenus durs.', 'i4', 0],
  ['pipistrelle', 'mammiferes', 'la chauve-souris', 'C’est un mammifère qui vole ! Cette pipistrelle pèse moins de 10 grammes.', 'iv', 1],
  ['ornithorynque', 'mammiferes', 'l’ornithorynque', 'Il a un bec et il pond des œufs, mais il a des poils et donne du lait : c’est bien un mammifère.', 'ioe4', 4],
  ['manchot', 'oiseaux', 'le manchot empereur', 'Il ne vole pas, mais il plonge à plus de 500 mètres.', 'po2', 1],
  ['autruche', 'oiseaux', 'l’autruche', 'Le plus grand des oiseaux. Elle ne vole pas, mais elle court à 70 km/h.', 'po2', 0],
  ['flamant', 'oiseaux', 'le flamant rose', 'Il devient rose grâce à ce qu’il mange : des petits crustacés et des algues.', 'pov2', 0],
  ['mesange', 'oiseaux', 'la mésange bleue', 'Elle pèse 11 grammes, et elle pond 7 à 16 œufs.', 'pov2', 0],
  ['tortue', 'reptiles', 'la tortue d’Hermann', 'En France, elle vit dans le Var et en Corse. L’hiver, elle dort sous la terre.', 'o4q', 1],
  ['crocodile', 'reptiles', 'le crocodile du Nil', 'Quand il perd une dent, une autre repousse.', 'oe4', 0],
  ['couleuvre', 'reptiles', 'la couleuvre à collier', 'Ce serpent n’a pas de venin. En danger, elle fait semblant d’être morte.', 'o0', 1],
  ['salamandre', 'amphibiens', 'la salamandre tachetée', 'Elle ressemble à un lézard, mais sa peau est lisse et sans écailles. Cette peau fabrique un poison.', '4', 3],
  ['triton', 'amphibiens', 'le triton alpestre', 'Son ventre est orange vif. Au printemps, il va pondre dans les mares.', 'o4', 3],
  ['rainette', 'amphibiens', 'la rainette verte', 'Cette petite grenouille grimpe aux plantes, grâce aux ventouses de ses doigts.', 'o4', 1],
  ['clown', 'poissons', 'le poisson-clown', 'Il vit caché dans une anémone de mer, qui pique les autres poissons mais pas lui.', 'oe0', 0],
  ['requin', 'poissons', 'le requin-tigre', 'Son squelette n’est pas en os, mais en cartilage, comme le bout de ton nez.', 'e0', 1],
  ['hippocampe', 'poissons', 'l’hippocampe', 'C’est bien un poisson ! Et c’est le papa qui porte les œufs dans sa poche.', 'oe0', 2],
  ['saumon', 'poissons', 'le saumon', 'Il naît dans une rivière, part en mer, puis revient dans sa rivière pour pondre.', 'oe0', 1],
  ['abeille', 'insectes', 'l’abeille', 'Elle récolte le nectar des fleurs pour en faire du miel.', 'ov6', 0],
  ['coccinelle', 'insectes', 'la coccinelle', 'Elle mange jusqu’à 100 pucerons par jour.', 'ov6', 0],
  ['machaon', 'insectes', 'le machaon', 'Ce grand papillon a d’abord été une chenille, puis une chrysalide.', 'ov6', 0],
  ['fourmi', 'insectes', 'la fourmi rousse', 'Pour se défendre, elle projette de l’acide.', 'o6', 0],
  ['argiope', 'arachnides', 'l’argiope frelon', 'Cette araignée jaune et noir ressemble à une guêpe. Elle tisse une toile ronde.', 'o8', 1],
  ['scorpion', 'arachnides', 'le scorpion', 'Compte bien : huit pattes, et deux pinces en plus. Son dard est au bout de la queue.', '8', 2],
  ['escargot', 'mollusques', 'l’escargot de Bourgogne', 'Il porte sa coquille toute sa vie, et elle grandit avec lui.', 'o0q', 0],
  ['pieuvre', 'mollusques', 'la pieuvre', 'Elle a huit bras couverts de ventouses. Des bras, pas des pattes !', 'oe0', 2],
  ['moule', 'mollusques', 'la moule', 'Sa coquille a deux parties qui se ferment. Elle vit accrochée aux rochers.', 'oe0q', 2],
].map(([id, g, nom, t, c, n]) => ({ id, g, nom, t, c, n }));
export const QUESTIONS = [['p', 'Il a des plumes ?', 'des plumes'], ['i', 'Il a des poils ?', 'des poils'], ['v', 'Il vole ?'], ['e', 'Il vit surtout dans l’eau ?'], ['o', 'Il pond des œufs ?'], ['4', 'Il a quatre pattes ?'], ['6', 'Il a six pattes ?'], ['8', 'Il a huit pattes ?'], ['0', 'Il n’a pas de pattes ?'], ['q', 'Il a une coquille ou une carapace ?']];

// ================= LA RUE. [repère, titre, sous-titre]
export const EPOQUES = [['150', 'Vers 150', 'Au temps des Gallo-Romains'], ['1300', 'Vers 1300', 'Au Moyen Âge'], ['1750', 'Vers 1750', 'Au temps des rois'], ['1900', 'Vers 1900', 'Au temps des premières autos'], ['Auj.', 'Aujourd’hui', 'Ta rue, peut-être ?']];
export const CHOSES = {
  maison: [['Une maison romaine', 'Les murs sont peints et le toit est en tuiles. Les familles riches ont une cour intérieure, avec des colonnes.'], ['Une maison à colombages', 'Des poutres de bois, et de la terre mélangée à de la paille pour boucher les trous. L’étage dépasse au-dessus de la rue.'], ['Une maison en pierre', 'Ses fenêtres sont divisées en beaucoup de petits carreaux de verre.'], ['Un immeuble', 'Plusieurs familles y habitent, les unes au-dessus des autres. Une rangée de cheminées dépasse du toit.'], ['Le même immeuble', 'Il a plus de 100 ans ! On a changé les fenêtres et posé des panneaux solaires sur le toit.']],
  magasin: [['Le marchand de plats chauds', 'Les plats attendent dans de grands pots, dans le comptoir. Beaucoup de gens n’ont pas de cuisine chez eux.'], ['Le boulanger', 'Il vend par la fenêtre : son volet se baisse et devient une table.'], ['La boutique', 'On voit les pains derrière des petits carreaux de verre, comme ceux des fenêtres.'], ['L’épicerie', 'Derrière une grande vitre, des bocaux et des boîtes. Dehors, des fruits et des légumes.'], ['La boulangerie', 'Les portes s’ouvrent toutes seules, et on peut payer avec une carte. Des plantes poussent sur le toit.']],
  monument: [['Le temple', 'Les Gallo-Romains y honorent leurs dieux. Des temples comme celui-ci existent encore, à Nîmes et à Vienne.'], ['L’église en chantier', 'Construire une grande église prend des dizaines d’années. Une grue en bois monte les pierres.'], ['L’église terminée', 'Avec son clocher pointu, on la voit de loin. Ses cloches donnent l’heure.'], ['L’église', 'Elle a déjà 600 ans, et toute la rue a changé autour d’elle.'], ['L’église nettoyée', 'Elle a plus de 700 ans. On a nettoyé ses pierres, devenues noires avec le temps.']],
  transport: [['Le chariot à bœufs', 'Il porte des amphores, de grands pots pleins de vin ou d’huile. Il avance au pas.'], ['La charrette de foin', 'Un cheval la tire. La rue est en terre : quand il pleut, il y a de la boue partout.'], ['Le carrosse', 'Il est réservé aux gens riches. Des lanières de cuir le suspendent, pour moins sentir les bosses.'], ['L’automobile', 'Les premières roulent depuis une quinzaine d’années seulement. Il y a encore beaucoup de chevaux.'], ['Le bus électrique', 'Il transporte des dizaines de personnes, sans fumée et presque sans bruit.']],
  lumiere: [['La lampe à huile', 'Une mèche trempe dans l’huile et brûle au bout. Elle éclaire à peu près comme une bougie.'], ['La torche', 'La nuit, il n’y a pas de lampes dans la rue. Dehors, on s’éclaire avec une torche.'], ['La lanterne', 'Elle est suspendue au-dessus de la rue, avec une flamme à l’intérieur. Chaque soir, il faut aller l’allumer.'], ['Le bec de gaz', 'Le gaz arrive par un tuyau sous la rue. L’allumeur de réverbères passe chaque soir.'], ['Le lampadaire', 'Il marche à l’électricité et s’allume tout seul quand la nuit tombe.']],
  eau: [['La fontaine', 'L’eau vient d’une source lointaine, par un aqueduc. Tout le monde vient s’y servir.'], ['Le puits', 'On descend un seau au bout d’une corde, et on le remonte à la force des bras.'], ['Le porteur d’eau', 'Il remplit ses seaux à la fontaine, puis il monte l’eau dans les maisons. C’est un métier.'], ['La fontaine Wallace', 'Les premières sont installées à Paris en 1872, pour que chacun boive de l’eau propre sans payer.'], ['La fontaine à boire', 'On y remplit sa gourde. À la maison, il suffit d’ouvrir le robinet.']],
  habits: [['Des tuniques', 'Presque tout le monde porte une tunique de laine ou de lin. La toge, c’est pour les grandes occasions.'], ['Des habits de laine', 'L’homme a une tunique et un capuchon. La femme a une robe longue et un voile.'], ['Des habits de fête', 'Perruque poudrée et culotte pour lui, robe large pour elle. Les pauvres ont des habits tout simples.'], ['Chapeau pour tous', 'On ne sort pas tête nue. Ici, l’homme a un haut-de-forme et l’enfant un costume de marin.'], ['Jeans et tee-shirts', 'Filles et garçons peuvent s’habiller pareil, et les tissus viennent du monde entier.']],
};
export const INTRUS = {
  montgolfiere: 'La première montgolfière a volé en 1783, à Annonay, en Ardèche.', avion: 'Les premiers avions ont volé au début des années 1900.', velo: 'Le tout premier vélo, sans pédales, date de 1817.', parabole: 'Elle reçoit la télévision envoyée par des satellites : c’est un objet de la fin du 20e siècle.',
  solaire: 'En France, on en voit beaucoup sur les toits depuis les années 2000 seulement.', portable: 'Les premiers ordinateurs portables datent des années 1980.', scooter: 'On en voit partout depuis les années 2010.', telephone: 'Les premiers téléphones mobiles datent des années 1970 et 1980.' };

// ================= LE PASSEPORT
export const SURPRISES = [
  ['🪐', 'Sur Vénus, la planète met plus de temps à tourner sur elle-même qu’à faire le tour du Soleil.', 'espace:voyage'],
  ['🦴', 'Un bébé a environ 270 os. Un adulte en a 206 : en grandissant, certains os se soudent.', 'corps:explorer'],
  ['🥚', 'L’ornithorynque a des poils, et pourtant il pond des œufs.', 'animaux:arbre'],
  ['⛲', 'Les fontaines Wallace ont été offertes à Paris, en 1872, par Richard Wallace, un riche Anglais.', 'rue:promenade'],
  ['🌪️', 'Sur Neptune, le vent souffle jusqu’à 2 100 km/h.', 'espace:voyage'],
  ['🍝', 'Ton intestin grêle est un tuyau de plusieurs mètres, tout replié dans ton ventre.', 'corps:tartine'],
  ['🦇', 'Une pipistrelle, petite chauve-souris, pèse entre 3 et 8 grammes : à peu près comme une pièce de monnaie.', 'animaux:arbre'],
  ['🎈', 'Les premiers voyageurs en montgolfière étaient un mouton, un coq et un canard.', 'rue:intrus'],
  ['🌕', 'La Lune nous montre toujours la même face.', 'espace:voyage'],
  ['🐞', 'Une coccinelle peut manger 100 pucerons en un jour.', 'animaux:qui'],
];

// Photos des animaux, de Wikimedia Commons : [auteur, licence, page d'origine, lien de la licence]
export const PHOTOS_ANIMAUX = {
  lion: ["Giles Laurent", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:011_The_lion_king_Tryggve_in_the_Serengeti_National_Park_Photo_by_Giles_Laurent.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  dauphin: ["NASA", "domaine public", "https://commons.wikimedia.org/wiki/File:Tursiops_truncatus_01-cropped.jpg", ""],
  herisson: ["Jörg Hempel", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Erinaceus_europaeus_LC0119.jpg", "https://creativecommons.org/licenses/by-sa/2.0/de/"],
  pipistrelle: ["Barracuda1983", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Pipistrellus_flight2.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ornithorynque: ["Dr. Philip Bethge", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Ornithorhynchus.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  manchot: ["Samuel Blanc", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Emperor_Penguin_Manchot_empereur.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  autruche: ["H. Zell", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Struthio_camelus_-_R%C3%A9serve_africaine_de_Sigean_05.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  flamant: ["Alexandre Benbrik", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Flamant_Rose_Villeneuve-l%C3%A8s-Maguelone.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  mesange: ["Dion Art", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%D0%9B%D0%B0%D0%B7%D0%BE%D1%80%D0%B5%D0%B2%D0%BA%D0%B0_%28Cyanistes_caeruleus%29%2C_%D0%91%D0%B8%D1%82%D1%86%D0%B5%D0%B2%D1%81%D0%BA%D0%B8%D0%B9_%D0%BB%D0%B5%D1%81.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  tortue: ["Orchi", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Testudo_hermanni_hermanni_Mallorca_02.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  crocodile: ["Dewet", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:NileCrocodile.jpg", "https://creativecommons.org/licenses/by-sa/2.0/"],
  couleuvre: ["Danny S.", "CC0", "https://commons.wikimedia.org/wiki/File:Natrix-helvetica-089.jpg", "https://creativecommons.org/publicdomain/zero/1.0/"],
  salamandre: ["Didier Descouens", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Salamandra_salamandra_MHNT_1.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  triton: ["Joxerra Aihartza", "Art libre", "https://commons.wikimedia.org/wiki/File:Uhandre_goimenditarra.jpg", "https://artlibre.org/licence/lal/en/"],
  rainette: ["FelixReimann", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Laubfrosch_Macro.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  clown: ["Nick Hobgood", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Anemone_purple_anemonefish.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  requin: ["Albert Kok", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Tiger_shark.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  hippocampe: ["Stevenj", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Seahorse-aquarium.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  saumon: ["Hans-Petter Fjeld", "CC BY-SA 2.5", "https://commons.wikimedia.org/wiki/File:Salmo_salar-Atlantic_Salmon-Atlanterhavsparken_Norway_%28cropped%29.JPG", "https://creativecommons.org/licenses/by-sa/2.5/"],
  abeille: ["Didier Descouens", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%28MHNT%29_Apis_mellifera_%28female%29_-_on_viburnum_tinus_flowers.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  coccinelle: ["Darius Baužys", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:P1170487_Coccinella_septempunctata.jpg", "https://creativecommons.org/licenses/by/3.0/"],
  machaon: ["Ermell", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Papilio_machaon_-_Schwalbenschwanz_auf_Gew%C3%B6hnlichem_Natternkopf_-20190629-RM-163802.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  fourmi: ["Michael Hanselmann", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Formica_rufa_on_patrol.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
  argiope: ["Didier Descouens", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%28MHNT%29_Argiope_bruennichi_female_dorsal.jpg", "https://creativecommons.org/licenses/by-sa/4.0/"],
  scorpion: ["Bernard Dupont", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Common_Yellow_Scorpion_%28Buthus_occitanus%29_%2836043322670%29.jpg", "https://creativecommons.org/licenses/by-sa/2.0/"],
  escargot: ["H. Zell", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Helix_pomatia_002.JPG", "https://creativecommons.org/licenses/by-sa/3.0/"],
  pieuvre: ["Albert Kok", "domaine public", "https://commons.wikimedia.org/wiki/File:Octopus_vulgaris_2.jpg", ""],
  moule: ["Lamiot", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Moules_Miesmuscheln_mussel.jpg", "https://creativecommons.org/licenses/by-sa/3.0/"],
};

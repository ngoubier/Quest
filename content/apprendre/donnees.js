// LE MODE APPRENDRE : tout le contenu (les écrans sont dans game/apprendre/).
// Le premier nombre de chaque ligne (ou `cl`) est le niveau à partir duquel les jeux la demandent : 0 = CP, 1 = CE1, 2 = CE2, 3 = CM1, 4 = CM2.
// Tout est visible à tout âge : seuls les jeux suivent le niveau. Frise : `role` dit qui c'est, `fait` ce que marque la date.
export const ROUE = '<svg viewBox="0 0 24 24" width="1em" height="1em"><circle cx="12" cy="12" r="10.5" fill="#a9713f" stroke="#5a3518" stroke-width="1.5"/><path d="M7.5 2.6v18.8M16.5 2.6v18.8" stroke="#5a3518"/><circle cx="12" cy="12" r="2.4" fill="#f3e6cf" stroke="#5a3518"/></svg>'; // trois planches, comme les premières roues
export const EIFFEL = '<svg viewBox="0 0 24 24" width="1em" height="1em"><path fill="#8b5e34" d="M11.700 .3h.6v2h.5v1.300h-.3c.1 4.600.7 8 1.700 11h-4.400c1-3 1.600-6.400 1.700-11h-.3V2.300h.5z"/><path fill="#8b5e34" fill-rule="evenodd" d="M9.700 14.400h4.600c.9 3.500 2.700 6.700 5.400 9.300h-4.200c-.3-2.300-1.600-3.700-3.500-3.700s-3.200 1.400-3.500 3.700H4.300c2.700-2.600 4.500-5.800 5.400-9.300zM11.200 15.600c-.3 1.200-.6 2-1 2.800h3.600c-.4-.8-.7-1.600-1-2.800z"/><path fill="#5f3d1e" d="M9 13.600h6v1.200H9zM7 18.400h10v1.300H7zM11 3h2v.8h-2z"/><path d="M11.600 7.500l1.100 2.200-1.700 2 2.300 1.900M12.400 7.500l-1.100 2.200 1.700 2-2.300 1.900M6.800 23l2.300-2.600M17.200 23l-2.300-2.600" stroke="#d9b184" stroke-width=".45" fill="none"/></svg>';
export const PYRAMIDE = '<svg viewBox="0 0 24 24" width="1em" height="1em"><path d="M1 21L12 3l11 18z" fill="#efc466"/><path d="M12 3l11 18h-7z" fill="#c8953f"/><path d="M8 10h7M5 15h11" stroke="#a87c38" stroke-width=".8"/></svg>';
export const PONT = '<svg viewBox="0 0 24 24" width="1em" height="1em"><path fill="#d9b27a" fill-rule="evenodd" d="M0 3h24v18H0zM1.5 21v-4a2.5 2.5 0 0 1 5 0v4zM8.5 21v-5a3.5 3.5 0 0 1 7 0v5zM17.500 21v-4a2.500 2.500 0 0 1 5 0v4zM1.500 12v-2a2.500 2.500 0 0 1 5 0v2zM8.500 11.500v-1a3.500 3.500 0 0 1 7 0v1zM17.500 12v-2a2.500 2.500 0 0 1 5 0v2z"/><path d="M0 3h24M0 13.200h24" stroke="#8a6432"/></svg>'; // des arches, comme le vrai pont romain
// le chapeau de Napoléon, porté en travers, avec sa cocarde
export const BICORNE = '<svg viewBox="0 0 24 24" width="1em" height="1em"><path d="M1 17.500Q2 14 5 11.500Q8 4.500 12 4.500T19 11.500Q22 14 23 17.500Q18 15.500 12 15.500T1 17.500z" fill="#2b2b33" stroke="#15151b"/><path d="M1 17.500Q12 11 23 17.500Q18 15.500 12 15.500T1 17.500z" fill="#4a4a57"/><circle cx="15.500" cy="10" r="2.600" fill="#d8362f"/><circle cx="15.500" cy="10" r="1.800" fill="#fff"/><circle cx="15.500" cy="10" r="1" fill="#2a5ba6"/></svg>';
// dessins des contraires : un verre (plein ou vide), un crayon (raccourci de n), une file qui va vers le drapeau (qui est en jaune ?)
const VERRE = (plein) => `<svg viewBox="0 0 24 24" width="1em" height="1em">${plein ? '<path d="M5.700 6h12.600l-1.200 15H6.900z" fill="#4aa3e0"/>' : ''}<path d="M5 2h14l-1.700 20H6.700z" fill="${plein ? 'none' : '#eef5fb'}" stroke="#22304f" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
const CRAYON = (n) => `<svg viewBox="${n / 2} 0 24 24" width="1em" height="1em"><path d="M${1 + n} 9h3v6h-3z" fill="#e58aa8"/><path d="M${4 + n} 9H18v6H${4 + n}z" fill="#f0a92e"/><path d="M18 9l5 3-5 3z" fill="#f3ddb8"/><path d="M21 10.800l2 1.200-2 1.200z" fill="#22304f"/><path d="M${1 + n} 9H18l5 3-5 3H${1 + n}z" fill="none" stroke="#22304f" stroke-linejoin="round"/></svg>`;
const FILE = (q) => `<svg viewBox="0 0 24 24" width="1em" height="1em">${[0, 1, 2].map((i) => `<g fill="${i === q ? '#ffc53d' : '#b9c9e6'}" stroke="#22304f" stroke-width=".9"><path d="M${.8 + i * 6.100} 20v-4a2.400 2.400 0 0 1 4.800 0v4z"/><circle cx="${3.200 + i * 6.100}" cy="11" r="2.200"/></g>`).join('')}<path d="M20 21V4" stroke="#22304f" stroke-width="1.400"/><path d="M20.500 4l3.300 2.300-3.300 2.300z" fill="#6d35e0"/></svg>`;
export const PERIODES = [
  { nom: 'Préhistoire', c: '#b9855a', de: 'des premiers outils à l’écriture' },
  { nom: 'Antiquité', c: '#e2b02f', de: 'vers −3300 à 476' },
  { nom: 'Moyen Âge', c: '#8d6bdc', de: '476 à 1492' },
  { nom: 'Temps modernes', c: '#3d86d6', de: '1492 à 1789' },
  { nom: 'Époque contemporaine', c: '#ee8a3c', de: '1789 à aujourd’hui' },
];
// La frise. [classe, période, genre (p personnage, i invention, e événement), année (nombre), image,
//  fonction (ce que c'est ou qui c'est, affiché en premier), nom, ce que marque la date, texte, dates de vie ou de règne]
export const FRISE = [
  [0, 0, 'i', -3300000, '🔨', 'Outils', 'Les premiers outils', 'les plus anciens retrouvés, au Kenya', 'En Afrique, on casse des pierres pour obtenir des bords coupants.'],
  [0, 0, 'i', -400000, '🔥', 'Découverte', 'Le feu apprivoisé', 'les premiers foyers bien aménagés', 'On sait l’allumer et le garder. Il chauffe, il éclaire et il cuit la viande.'],
  [0, 0, 'e', -18000, '🐂', 'Peintures', 'La grotte de Lascaux', 'les animaux sont peints', 'En Dordogne, des artistes peignent des taureaux et des chevaux sur les murs d’une grotte.'],
  [2, 0, 'i', -9000, '🌾', 'Nouvelle façon de vivre', 'L’agriculture', 'les premiers champs', 'Au Proche-Orient, on sème du blé et on élève des animaux. On vit dans des villages.'],
  [1, 0, 'i', -3500, ROUE, 'Moyen de transport', 'La roue', 'les premiers chariots', 'Elle sert à transporter de lourdes charges. Les premières roues sont pleines, en planches de bois.'],
  [1, 1, 'i', -3300, '✍️', 'Moyen de communiquer', 'L’écriture', 'les premières tablettes', 'En Mésopotamie, on trace des signes sur de l’argile, d’abord pour compter les récoltes et les troupeaux.'],
  [0, 1, 'e', -2600, PYRAMIDE, 'Tombeau de pharaon', 'La grande pyramide', 'la construction, en Égypte', 'À Gizeh, les Égyptiens bâtissent un tombeau géant pour le pharaon Khéops.'],
  [1, 1, 'e', -776, '🏃', 'Concours de sport', 'Les Jeux olympiques', 'les premiers Jeux connus', 'Ils ont lieu à Olympie, en Grèce, en l’honneur du dieu Zeus.'],
  [0, 1, 'p', -52, '🛡️', 'Chef gaulois', 'Vercingétorix', 'la défaite d’Alésia', 'Il unit des peuples gaulois contre le Romain Jules César. Il gagne à Gergovie, puis il est vaincu à Alésia.', 'mort en −46'],
  [2, 1, 'p', -51, '👑', 'Reine d’Égypte', 'Cléopâtre', 'le début de son règne', 'C’est la dernière reine d’Égypte. Après sa mort, le pays devient romain.', 'règne de −51 à −30'],
  [2, 1, 'e', 50, PONT, 'Aqueduc romain', 'Le pont du Gard', 'la construction, en Gaule', 'Les Romains construisent ce pont pour apporter l’eau jusqu’à la ville de Nîmes.'],
  [2, 1, 'i', 105, '📜', 'Support pour écrire', 'Le papier', 'la recette de Cai Lun', 'En Chine, Cai Lun, qui travaille pour l’empereur, améliore le papier avec de l’écorce et de vieux tissus.'],
  [2, 2, 'p', 500, '🤴', 'Roi des Francs', 'Clovis', 'son baptême, à Reims', 'Il unit les Francs et conquiert une grande partie de la Gaule. Il devient chrétien.', 'règne de 481 à 511'],
  [1, 2, 'p', 800, '👑', 'Roi puis empereur', 'Charlemagne', 'il devient empereur', 'Ce roi des Francs est couronné empereur à Rome, le jour de Noël. Il gouverne une grande partie de l’Europe.', 'empereur de 800 à 814'],
  [2, 2, 'i', 1100, '🧭', 'Instrument de navigation', 'La boussole en mer', 'les premiers récits de marins', 'Des marins chinois s’en servent pour trouver leur route, même par temps couvert.'],
  [0, 2, 'e', 1163, '⛪', 'Cathédrale', 'Notre-Dame de Paris', 'le début du chantier', 'Cette grande église est construite à Paris. Le chantier durera près de deux siècles.'],
  [3, 2, 'i', 1290, '👓', 'Objet pour mieux voir', 'Les lunettes', 'les premières paires, en Italie', 'Deux verres bombés aident à lire quand la vue baisse.'],
  [0, 2, 'p', 1429, '⚔️', 'Cheffe de guerre', 'Jeanne d’Arc', 'la délivrance d’Orléans', 'Pendant la guerre de Cent Ans, cette jeune paysanne de 17 ans environ aide l’armée du roi à délivrer Orléans.', 'vers 1412 à 1431'],
  [1, 2, 'i', 1450, '📖', 'Machine à faire des livres', 'L’imprimerie', 'les premiers essais de Gutenberg', 'À Mayence, en Allemagne, Gutenberg imprime avec des lettres de métal. Les livres deviennent moins rares.'],
  [1, 3, 'p', 1492, '⛵', 'Navigateur', 'Christophe Colomb', 'son arrivée en Amérique', 'Parti d’Espagne, il traverse l’Atlantique et arrive en Amérique, où vivent déjà des millions de gens.', '1451 à 1506'],
  [0, 3, 'p', 1503, '🎨', 'Peintre et savant', 'Léonard de Vinci', 'il commence la Joconde', 'Cet Italien peint la Joconde, le tableau le plus célèbre du monde. Il dessine aussi des machines volantes.', '1452 à 1519'],
  [3, 3, 'e', 1522, '🌍', 'Exploration', 'Le premier tour du monde', 'le retour en Espagne', 'Le bateau Victoria rentre après trois ans. Le chef de l’expédition, Magellan, est mort en route.'],
  [3, 3, 'p', 1598, '🕊️', 'Roi de France', 'Henri IV', 'l’édit de Nantes', 'Catholiques et protestants se faisaient la guerre. Par l’édit de Nantes, il permet aux protestants de pratiquer leur religion.', 'règne de 1589 à 1610'],
  [2, 3, 'p', 1610, '🔭', 'Astronome', 'Galilée', 'il voit les lunes de Jupiter', 'Cet Italien observe le ciel avec une lunette. Il découvre quatre lunes qui tournent autour de Jupiter.', '1564 à 1642'],
  [0, 3, 'p', 1682, '☀️', 'Roi de France', 'Louis XIV', 'il s’installe à Versailles', 'On le surnomme le « Roi-Soleil ». Il décide seul, et toute sa cour vit autour de lui dans son grand château.', 'règne de 1643 à 1715'],
  [4, 3, 'p', 1759, '⚗️', 'Mathématicienne', 'Émilie du Châtelet', 'son grand livre paraît', 'Elle a traduit en français le livre du savant Newton. Il paraît dix ans après sa mort, et on le lit encore.', '1706 à 1749'],
  [3, 3, 'p', 1762, '🎼', 'Compositeur', 'Mozart', 'il joue devant l’impératrice', 'À six ans, il joue déjà du clavecin et du violon devant l’impératrice d’Autriche. Il écrira plus de 600 œuvres.', '1756 à 1791'],
  [1, 3, 'i', 1783, '🎈', 'Ballon à air chaud', 'La montgolfière', 'le premier vol avec des humains', 'Le ballon des frères Montgolfier emporte deux hommes dans le ciel de Paris. Avant eux, un mouton, un canard et un coq avaient volé.'],
  [1, 4, 'e', 1789, '🇫🇷', 'Changement de pouvoir', 'La Révolution française', 'la prise de la Bastille', 'Le 14 juillet, des Parisiens prennent la prison de la Bastille. Le roi va perdre son pouvoir.'],
  [2, 4, 'p', 1804, BICORNE, 'Empereur des Français', 'Napoléon Ier', 'il devient empereur', 'Ce général prend le pouvoir, puis il se fait couronner empereur à Notre-Dame de Paris.', 'de 1804 à 1814, et en 1815'],
  [1, 4, 'p', 1825, '⠿', 'Inventeur et professeur', 'Louis Braille', 'il invente son écriture', 'Aveugle depuis l’enfance, il invente à 16 ans une écriture en points, qui se lit avec les doigts.', '1809 à 1852'],
  [2, 4, 'i', 1827, '📷', 'Technique d’image', 'La photographie', 'la plus ancienne conservée', 'En Bourgogne, Nicéphore Niépce garde l’image de ce qu’il voit par sa fenêtre.'],
  [2, 4, 'i', 1829, '🚂', 'Moyen de transport', 'La locomotive', 'la victoire de la « Fusée »', 'En Angleterre, la « Fusée » de Stephenson gagne un concours. Elle peut atteindre 48 km/h.'],
  [4, 4, 'e', 1848, '⛓️', 'Loi', 'La fin de l’esclavage', 'le décret du 27 avril', 'La France abolit l’esclavage pour toujours. Victor Schœlcher a préparé le texte.'],
  [1, 4, 'i', 1876, '☎️', 'Moyen de communiquer', 'Le téléphone', 'le premier appel', 'En Amérique, Graham Bell parle à son assistant, installé dans une autre pièce.'],
  [0, 4, 'i', 1879, '💡', 'Éclairage électrique', 'L’ampoule', 'l’ampoule d’Edison', 'Aux États-Unis, l’ampoule de Thomas Edison éclaire pendant des heures.'],
  [1, 4, 'e', 1882, '🏫', 'Loi', 'L’instruction obligatoire', 'la loi de Jules Ferry', 'Le ministre Jules Ferry fait voter la loi : tous les enfants de 6 à 13 ans doivent s’instruire.'],
  [2, 4, 'p', 1885, '💉', 'Savant', 'Louis Pasteur', 'le vaccin contre la rage', 'Ce savant français étudie les microbes. Son vaccin contre la rage protège un enfant de neuf ans, Joseph Meister.', '1822 à 1895'],
  [0, 4, 'e', 1889, EIFFEL, 'Monument', 'La tour Eiffel', 'son ouverture, à Paris', 'L’entreprise de Gustave Eiffel la construit en un peu plus de deux ans pour une grande exposition.'],
  [1, 4, 'i', 1895, '🎬', 'Spectacle', 'Le cinéma', 'la première séance payante', 'À Paris, les frères Lumière montrent leurs films au public.'],
  [1, 4, 'p', 1903, '🧪', 'Physicienne et chimiste', 'Marie Curie', 'son premier prix Nobel', 'Elle étudie la radioactivité. C’est la première femme à recevoir un prix Nobel. Elle en aura un deuxième en 1911.', '1867 à 1934'],
  [0, 4, 'i', 1903, '🛩️', 'Moyen de transport', 'L’avion', 'le premier vol à moteur', 'Aux États-Unis, l’avion des frères Wright vole pendant 12 secondes.'],
  [3, 4, 'e', 1914, '🎖️', 'Guerre', 'La Première Guerre mondiale', 'le début de la guerre', 'Elle dure quatre ans, de 1914 à 1918, et fait des millions de morts.'],
  [3, 4, 'e', 1944, '🗳️', 'Nouveau droit', 'Le vote des femmes', 'le texte est signé', 'En France, les femmes obtiennent le droit de vote. Elles votent pour la première fois en 1945.'],
  [3, 4, 'e', 1945, '☮️', 'Retour de la paix', 'La fin de la guerre', 'la Seconde Guerre mondiale s’arrête', 'Elle finit le 8 mai en Europe et en septembre en Asie, après six années terribles.'],
  [0, 4, 'e', 1969, '👨‍🚀', 'Exploration', 'Le premier pas sur la Lune', 'la mission Apollo 11', 'L’astronaute américain Neil Armstrong marche sur la Lune, le 21 juillet à l’heure de Paris.'],
  [2, 4, 'i', 1989, '🌐', 'Moyen de communiquer', 'Le Web', 'l’idée de Tim Berners-Lee', 'Près de Genève, cet informaticien anglais imagine des pages reliées entre elles.'],
  [3, 4, 'p', 1994, '🤝', 'Président', 'Nelson Mandela', 'il est élu en Afrique du Sud', 'Il a lutté pour que les Noirs et les Blancs aient les mêmes droits. Après 27 ans de prison, il devient président.', 'président de 1994 à 1999'],
  [1, 4, 'e', 2002, '💶', 'Monnaie', 'L’euro', 'les premières pièces', 'On paie avec les mêmes pièces et billets dans douze pays d’Europe.'],
  [0, 4, 'i', 2007, '📱', 'Moyen de communiquer', 'Le téléphone tactile', 'le premier iPhone', 'Il se commande avec le doigt. Il y avait déjà eu quelques essais avant lui.'],
  [0, 4, 'p', 2016, '🚀', 'Astronaute', 'Thomas Pesquet', 'son premier départ', 'Ce Français part vivre six mois dans la Station spatiale internationale.', 'né en 1978'],
].map(([cl, per, g, an, im, role, nom, fait, txt, vie]) => ({ cl, per, g, an, im, role, nom, fait, txt, vie }));

export const TERRES = {
  afrique: ['#bd8a5c', [20, 8], 'Afrique', 'l’Afrique', 'L’équateur passe en son milieu. On y trouve le Sahara, le plus grand désert chaud du monde.'],
  europe: ['#9a78e6', [27, 53], 'Europe', 'l’Europe', 'La France est ici. Les monts Oural séparent l’Europe de l’Asie.'],
  asie: ['#f7cf3e', [96, 48], 'Asie', 'l’Asie', 'C’est le plus grand continent. Plus d’un humain sur deux y habite.'],
  oceanie: ['#3f6fd0', [134, -25], 'Océanie', 'l’Océanie', 'C’est le plus petit continent : l’Australie et des milliers d’îles.'],
  ameriqueNord: ['#f59a3c', [-101, 47], 'Amérique du Nord', 'l’Amérique du Nord', 'On y trouve le Canada, les États-Unis et le Mexique.'],
  ameriqueSud: ['#ee8cc0', [-59, -13], 'Amérique du Sud', 'l’Amérique du Sud', 'La plus grande forêt tropicale du monde, l’Amazonie, pousse ici.'],
  antarctique: ['#ffffff', [20, -76], 'Antarctique', 'l’Antarctique', 'Un continent de glace, au pôle Sud. Aucun pays : on y croise surtout des scientifiques.'],
};
// [classe, longitude, latitude, image, nom, texte]
export const MONDE = {
  animaux: [
    [0, 35, -2, '🦒', 'la girafe', 'C’est l’animal le plus haut du monde : jusqu’à 5 mètres et demi.'],
    [0, 27, -18, '🐘', 'l’éléphant d’Afrique', 'Le plus gros animal terrestre. Ses oreilles lui servent à se rafraîchir.'],
    [0, 4, 24, '🐪', 'le dromadaire', 'Une seule bosse, remplie de graisse : une réserve pour les longs voyages.'],
    [0, 134, -25, '🦘', 'le kangourou', 'Il vit en Australie. Le petit grandit dans la poche de sa mère.'],
    [0, 104, 31, '🐼', 'le panda géant', 'Il vit en Chine et passe jusqu’à 14 heures par jour à manger du bambou.'],
    [0, 10, -74, '🐧', 'le manchot empereur', 'Le papa garde l’œuf au chaud sur ses pattes, deux mois en plein hiver. Il ne vole pas, mais il nage très bien.'],
    [0, 20, 10, '🦁', 'le lion', 'Il vit en famille, dans une troupe. Ce sont surtout les lionnes qui chassent.'],
    [0, -95, 71, '🐻‍❄️', 'l’ours polaire', 'Il chasse les phoques sur la glace. Sous sa fourrure claire, sa peau est noire.'],
    [0, 24, 45, '🐺', 'le loup', 'Il vit et chasse en meute, c’est-à-dire en famille. Il y en a beaucoup en Roumanie.'],
    [0, 151, -31, '🐨', 'le koala', 'Il mange des feuilles d’eucalyptus et peut dormir vingt heures par jour.'],
    [0, 2, 13, '🦛', 'l’hippopotame', 'Il passe la journée dans l’eau et sort la nuit pour manger de l’herbe.'],
    [0, 15, -20, '🦓', 'le zèbre', 'Deux zèbres n’ont jamais exactement les mêmes rayures.'],
    [0, 32, 20, '🐊', 'le crocodile du Nil', 'Ce grand reptile peut ouvrir la gueule sous l’eau sans se noyer.'],
    [0, 0, 47, '🦔', 'le hérisson', 'En danger, il se roule en boule, piquants dressés. Il dort tout l’hiver : il hiberne.'],
    [1, 79, 21, '🐅', 'le tigre', 'Le plus grand des félins. Chaque tigre a des rayures différentes.'],
    [1, -60, -7, '🐆', 'le jaguar', 'Il vit surtout en Amazonie, et il aime nager.'],
    [1, 24, 67, '🦌', 'le renne', 'Chez les rennes, les femelles aussi portent des bois.'],
    [1, -150, 63, '🦅', 'le pygargue à tête blanche', 'Ce grand rapace pêche des poissons. Il est nombreux en Alaska. C’est l’emblème des États-Unis.'],
    [1, -140, 8, '🐋', 'la baleine à bosse', 'Elle parcourt des milliers de kilomètres chaque année, et les mâles chantent.'],
    [1, 13, -2, '🦍', 'le gorille', 'C’est le plus grand des singes. Chez les vieux mâles, le dos devient gris argenté.'],
    [1, 104, 45, '🐫', 'le chameau', 'Il a deux bosses, et le dromadaire une seule. Il vit dans les steppes froides d’Asie.'],
    [1, -104, 43, '🦬', 'le bison d’Amérique', 'C’est le plus grand animal terrestre d’Amérique du Nord.'],
    [1, 114, 1, '🦧', 'l’orang-outan', 'Il vit dans les arbres, à Bornéo et à Sumatra. Chaque soir, il se fabrique un nid.'],
    [1, -69, -21, '🦙', 'le lama', 'On l’élève dans les Andes, pour sa laine et pour porter des charges. Fâché, il crache !'],
    [1, 158, 56, '🐻', 'l’ours brun', 'Ici, au Kamtchatka, il pêche des saumons dans les rivières. L’hiver, il dort.'],
    [1, 18, -38, '🦈', 'le grand requin blanc', 'Ses grandes dents triangulaires sont dentelées, comme une scie.'],
    [1, -91, -1, '🐢', 'la tortue des Galápagos', 'C’est une tortue géante : un mâle peut peser 250 kilos.'],
    [2, -82, 35, '🦝', 'le raton laveur', 'Il sort surtout la nuit. Avec ses pattes habiles, il sait ouvrir des bocaux !'],
    [2, -75, 52, '🦫', 'le castor', 'Il coupe des arbres avec ses dents et construit des barrages. C’est l’emblème du Canada.'],
    [2, -84.5, 12.5, '🦥', 'le paresseux', 'Il vit suspendu dans les arbres, la tête en bas, et se déplace très lentement.'],
    [2, 81, 7, '🦚', 'le paon bleu', 'Le mâle fait la roue avec ses longues plumes pour plaire aux femelles.'],
    [2, 138, 37, '🐒', 'le macaque japonais', 'On l’appelle « singe des neiges ». L’hiver, certains se baignent dans des sources chaudes.'],
    [3, 47, -19, '🦎', 'le caméléon', 'Ses deux yeux bougent chacun de leur côté, et sa longue langue attrape les insectes. Il y en a beaucoup à Madagascar.'],
    [3, 165, -76, '🦭', 'le phoque de Weddell', 'Il vit en Antarctique. Il peut plonger à 600 mètres, pendant près d’une heure.'],
  ],
  monuments: [
    [0, 2.3, 48.9, EIFFEL, 'la tour Eiffel', 'À Paris, en France. Terminée en 1889, elle mesure 330 mètres.'],
    [0, 31, 30, PYRAMIDE, 'les pyramides de Gizeh', 'En Égypte. La plus grande a environ 4 600 ans.'],
    [1, -74, 40.7, '🗽', 'la statue de la Liberté', 'À New York. C’est un cadeau de la France aux États-Unis, installé en 1886.'],
    [1, 116.6, 40.4, '🧱', 'la Grande Muraille', 'En Chine. Ses murs, construits pendant des siècles, font des milliers de kilomètres.'],
    [2, 78, 27.2, '🕌', 'le Taj Mahal', 'En Inde. Un empereur l’a fait construire pour sa femme, qui venait de mourir.'],
    [2, -72.5, -13.2, '⛰️', 'Machu Picchu', 'Au Pérou. Une cité inca bâtie dans la montagne, à plus de 2 400 mètres.'],
    [2, 151.2, -33.9, '🎭', 'l’opéra de Sydney', 'En Australie. Ses toits blancs font penser à des voiles de bateau.'],
    [3, -109.4, -27.1, '🗿', 'les statues de l’île de Pâques', 'Environ 900 géants de pierre, appelés moaï, au milieu du Pacifique.'],
  ],
  capitales: [
    [2, 2.35, 48.9, '', 'Paris', 'Capitale de la France.'], [2, -77, 38.9, '', 'Washington', 'Capitale des États-Unis. La plus grande ville du pays est New York.'],
    [2, 116.4, 39.9, '', 'Pékin', 'Capitale de la Chine. Les Chinois disent « Beijing ».'], [2, 139.7, 35.7, '', 'Tokyo', 'Capitale du Japon.'],
    [3, 31.2, 30, '', 'Le Caire', 'Capitale de l’Égypte, au bord du Nil.'], [3, 77.2, 28.6, '', 'New Delhi', 'Capitale de l’Inde.'],
    [3, 37.6, 55.8, '', 'Moscou', 'Capitale de la Russie.'], [3, -47.9, -15.8, '', 'Brasilia', 'Capitale du Brésil. Elle a été construite en quelques années, et inaugurée en 1960.'],
    [4, 149.1, -35.3, '', 'Canberra', 'Capitale de l’Australie. Attention, ce n’est pas Sydney !'], [4, 36.8, -1.3, '', 'Nairobi', 'Capitale du Kenya.'],
    [4, -58.4, -34.6, '', 'Buenos Aires', 'Capitale de l’Argentine.'], [4, -99.1, 19.4, '', 'Mexico', 'Capitale du Mexique, à plus de 2 200 mètres d’altitude.'],
  ],
};
export const VILLES = { Paris: [0, 2.35, 48.86, 'La capitale de la France, traversée par la Seine.'], Marseille: [0, 5.37, 43.3, 'Un grand port sur la Méditerranée, fondé par des Grecs il y a 2 600 ans.'], Lyon: [1, 4.84, 45.76, 'Ici, la Saône rejoint le Rhône.'], Toulouse: [1, 1.44, 43.6, '« La Ville rose », où l’on assemble de grands avions.'], Nice: [2, 7.26, 43.7, 'Au bord de la Méditerranée, près de l’Italie.'], Nantes: [2, -1.55, 47.22, 'Une ville de l’ouest, sur la Loire. Jules Verne y est né.'], Strasbourg: [1, 7.75, 48.58, 'Tout près de l’Allemagne. Le Parlement européen s’y réunit.'], Bordeaux: [1, -0.58, 44.84, 'Sur la Garonne, au milieu des vignes.'], Lille: [0, 3.06, 50.63, 'Tout au nord, près de la Belgique.'], Rennes: [2, -1.68, 48.11, 'La capitale de la Bretagne.'], Brest: [2, -4.49, 48.39, 'Un port tout au bout de la Bretagne.'], Dijon: [3, 5.04, 47.32, 'En Bourgogne, ville célèbre pour sa moutarde.'] };
export const FLEUVES = {
  'la Loire': ['Le plus long fleuve de France : environ 1 000 kilomètres.', [[4.2, 44.85], [4, 45.6], [4.05, 46.2], [3.16, 46.99], [2.63, 47.69], [1.9, 47.9], [1.33, 47.59], [.69, 47.39], [-.5, 47.42], [-1.55, 47.21], [-2.15, 47.28]], [.1, 46.95]],
  'la Seine': ['Elle traverse Paris et se jette dans la Manche.', [[4.72, 47.49], [4.08, 48.3], [3.2, 48.5], [2.66, 48.54], [2.35, 48.86], [1.7, 49], [1.09, 49.44], [.15, 49.45]], [1.3, 49.85]],
  'le Rhône': ['Il naît dans un glacier, en Suisse, et se jette dans la Méditerranée.', [[6.15, 46.2], [5.8, 45.85], [5.4, 45.8], [4.84, 45.76], [4.89, 44.93], [4.8, 43.95], [4.62, 43.68], [4.85, 43.35]], [5.95, 44.05]],
  'la Garonne': ['Elle naît dans les Pyrénées, en Espagne, et passe à Toulouse et à Bordeaux.', [[.7, 42.85], [1.44, 43.6], [.62, 44.2], [-.57, 44.84], [-1.05, 45.55]], [-.45, 43.95]],
};
export const MONTS = { 'les Alpes': ['Les plus hautes montagnes de France, près de l’Italie. Le mont Blanc dépasse 4 800 mètres.', [[6.6, 45.3], [6.9, 44.6], [6.2, 44.7], [6.8, 46]]], 'les Pyrénées': ['Elles séparent la France de l’Espagne.', [[-.7, 42.95], [.2, 42.75], [1.1, 42.75], [2, 42.5]]], 'le Massif central': ['De vieilles montagnes, avec des volcans endormis ou éteints.', [[2.8, 45.1], [3.3, 44.5], [2.5, 45.7], [3.6, 45.3]]], 'le Jura': ['Le long de la Suisse. Il a donné son nom au Jurassique, le temps des dinosaures.', [[5.8, 46.5], [6.3, 46.95]]], 'les Vosges': ['Des montagnes aux sommets arrondis, appelés « ballons ».', [[6.9, 48.3], [7, 47.9]]] };
export const VISITES = [
  [0, 2.3, 48.86, EIFFEL, 'la tour Eiffel', 'Elle mesure 330 mètres. On la repeint environ tous les sept ans.'],
  [0, 6.86, 45.83, '🏔️', 'le mont Blanc', 'Le plus haut sommet des Alpes, toujours couvert de neige.'],
  [1, -1.51, 48.64, '⛪', 'le Mont-Saint-Michel', 'Une abbaye sur un rocher. Aux très grandes marées, la mer l’entoure.'],
  [1, 1.52, 47.62, '🏰', 'le château de Chambord', 'François Ier l’a fait construire. Son grand escalier a deux rampes qui ne se croisent jamais.'],
  [1, -1.21, 44.59, '🏖️', 'la dune du Pilat', 'La plus haute dune d’Europe : environ 100 mètres de sable.'],
  [2, 1.17, 45.05, '🐂', 'la grotte de Lascaux', 'Quatre adolescents l’ont découverte en 1940. On visite maintenant sa copie.'],
  [2, 4.54, 43.95, PONT, 'le pont du Gard', 'Ce pont romain portait l’eau jusqu’à Nîmes.'],
  [2, 2.96, 45.77, '🌋', 'le puy de Dôme', 'Un volcan éteint. Sa seule éruption date d’environ 11 000 ans.'],
  [3, 2.36, 43.21, '🏰', 'la cité de Carcassonne', 'Une ville fortifiée, avec 52 tours et deux enceintes.'],
];
export const MERS = [['la Manche', -2.2, 50], ['océan Atlantique', -3.45, 45.9], ['mer Méditerranée', 6.4, 42.15]];

// Familles : mot de départ, [mot, sens], intrus et pourquoi. t : mots groupés par thème.
export const FAMILLES = {
  fr: [
    { cl: 0, im: '🌊', m: 'la mer', mots: [['marin', 'quelqu’un qui travaille sur la mer'], ['marée', 'la mer qui monte et qui descend'], ['sous-marin', 'un bateau qui va sous la mer'], ['amerrir', 'se poser sur la mer']], non: ['merci', 'Ce mot commence pareil, mais il ne parle pas de la mer.'] },
    { cl: 0, im: '🌸', m: 'la fleur', mots: [['fleuriste', 'la personne qui vend des fleurs'], ['fleurir', 'se couvrir de fleurs'], ['fleuri', 'plein de fleurs'], ['refleurir', 'fleurir encore']], non: ['fleuve', 'Un fleuve est un grand cours d’eau : rien à voir avec les fleurs.'] },
    { cl: 1, im: '🦷', m: 'la dent', mots: [['dentiste', 'la personne qui soigne les dents'], ['dentifrice', 'la pâte pour se laver les dents'], ['dentaire', 'qui concerne les dents'], ['édenté', 'qui a perdu des dents']], non: ['accident', 'On entend « dent », mais un accident est un événement qui arrive par hasard.'] },
    { cl: 1, im: '🎤', m: 'le chant', mots: [['chanteuse', 'une femme qui chante'], ['chanson', 'un texte que l’on chante'], ['chantonner', 'chanter tout bas'], ['chanter', 'faire de la musique avec sa voix']], non: ['chantier', 'Un chantier est un endroit où l’on construit.'] },
    { cl: 2, im: '🌍', m: 'la terre', mots: [['enterrer', 'mettre sous la terre'], ['atterrir', 'se poser sur la terre'], ['terrier', 'le trou du lapin, dans la terre'], ['souterrain', 'qui est sous la terre'], ['terrain', 'un morceau de terre']], non: ['terrible', '« terrible » vient d’un mot qui veut dire « faire peur ».'] },
    { cl: 2, im: '💨', m: 'le vent', mots: [['venteux', 'où il y a beaucoup de vent'], ['ventilateur', 'un appareil qui fait du vent'], ['éventail', 'on l’agite pour se faire du vent'], ['paravent', 'il protège du vent et des regards']], non: ['ventre', 'Le ventre est une partie du corps.'] },
    { cl: 3, im: '💪', m: 'le bras', mots: [['bracelet', 'un bijou pour le bras'], ['brassard', 'une bande portée autour du bras'], ['embrasser', 'd’abord : serrer dans ses bras'], ['avant-bras', 'du coude au poignet']], non: ['brasier', '« brasier » est de la famille de « braise ».'] },
    { cl: 3, im: '🔢', m: 'le nombre', mots: [['nombreux', 'en grand nombre'], ['dénombrer', 'compter combien il y en a'], ['innombrable', 'si nombreux qu’on ne peut pas compter'], ['surnombre', 'un nombre trop grand']], non: ['ombre', 'L’ombre est la zone sans lumière.'] },
  ],
  en: [
    { cl: 0, t: 1, im: '🐾', m: 'animals', f: 'les animaux', mots: [['dog', 'le chien'], ['cat', 'le chat'], ['horse', 'le cheval'], ['bird', 'l’oiseau']], non: ['table', '« table » veut dire la table : ce n’est pas un animal.'] },
    { cl: 0, t: 1, im: '🎨', m: 'colours', f: 'les couleurs', mots: [['blue', 'bleu'], ['yellow', 'jaune'], ['pink', 'rose'], ['black', 'noir']], non: ['milk', '« milk » veut dire le lait.'] },
    { cl: 1, t: 1, im: '🍎', m: 'food', f: 'la nourriture', mots: [['bread', 'le pain'], ['cheese', 'le fromage'], ['apple', 'la pomme'], ['egg', 'l’œuf']], non: ['chair', '« chair » veut dire la chaise.'] },
    { cl: 2, im: '☀️', m: 'sun', f: 'le soleil', mots: [['sunny', 'ensoleillé'], ['sunflower', 'le tournesol'], ['sunglasses', 'les lunettes de soleil'], ['sunrise', 'le lever du soleil']], non: ['sugar', '« sugar » veut dire le sucre.'] },
    { cl: 2, im: '❄️', m: 'snow', f: 'la neige', mots: [['snowman', 'le bonhomme de neige'], ['snowball', 'la boule de neige'], ['snowflake', 'le flocon'], ['snowy', 'enneigé']], non: ['snake', '« snake » veut dire le serpent.'] },
    { cl: 3, im: '⚽', m: 'play', f: 'jouer', mots: [['player', 'le joueur, la joueuse'], ['playground', 'la cour de récréation'], ['playful', 'joueur, qui aime s’amuser'], ['replay', 'rejouer']], non: ['plane', '« plane » veut dire l’avion.'] },
  ],
};
// Contraires : [classe, image, mot, image, contraire, (en français, pour l'anglais)]
export const CONTRAIRES = {
  fr: [[0, '🐘', 'grand', '🐭', 'petit'], [0, '🔥', 'chaud', '❄️', 'froid'], [0, '☀️', 'le jour', '🌙', 'la nuit'], [0, '😀', 'content', '😢', 'triste'], [0, '🐇', 'rapide', '🐢', 'lent'], [0, '🔓', 'ouvert', '🔒', 'fermé'],
    [1, '👶', 'jeune', '👵', 'vieux'], [1, '🎈', 'léger', '🧱', 'lourd'], [1, '🛁', 'propre', '🗑️', 'sale'], [1, '🥁', 'bruyant', '🤫', 'silencieux'],
    [2, '🧗', 'monter', '🪂', 'descendre'], [2, '🧶', 'faire', '✂️', 'défaire'], [2, '👀', 'visible', '👻', 'invisible'], [2, '🍀', 'heureux', '🌧️', 'malheureux'],
    [3, '✅', 'possible', '⛔', 'impossible'], [3, '📖', 'lisible', '✍️', 'illisible'], [3, '🤝', 'accepter', '🙅', 'refuser'], [4, '🎁', 'généreux', '💰', 'avare'], [4, '📏', 'régulier', '〰️', 'irrégulier'], [4, '🏆', 'la victoire', '🏳️', 'la défaite'],
    [0, '⬆️', 'haut', '⬇️', 'bas'], [0, '👍', 'oui', '👎', 'non'], [1, VERRE(1), 'plein', VERRE(0), 'vide'], [1, '🏠', 'dedans', '🌳', 'dehors'], [1, '⏪', 'avant', '⏩', 'après'], [1, '😇', 'gentil', '😈', 'méchant'],
    [1, '🧸', 'facile', '🤯', 'difficile'], [2, CRAYON(0), 'long', CRAYON(11), 'court'], [2, '🚦', 'commencer', '🏁', 'finir'], [2, '🛒', 'acheter', '🏷️', 'vendre'], [2, '🚪', 'entrer', '🏃', 'sortir'],
    [3, FILE(2), 'premier', FILE(0), 'dernier'], [3, '🏺', 'ancien', '✨', 'nouveau'], [3, '🎉', 'gagner', '😞', 'perdre'], [4, '📈', 'augmenter', '📉', 'diminuer'], [4, '🦁', 'courageux', '🐰', 'peureux']],
  en: [[0, '🐘', 'big', '🐭', 'small', 'grand, petit'], [0, '🔥', 'hot', '❄️', 'cold', 'chaud, froid'], [0, '☀️', 'day', '🌙', 'night', 'le jour, la nuit'], [0, '😀', 'happy', '😢', 'sad', 'content, triste'], [0, '👍', 'yes', '👎', 'no', 'oui, non'],
    [1, '🐇', 'fast', '🐢', 'slow', 'rapide, lent'], [1, '🔓', 'open', '🔒', 'closed', 'ouvert, fermé'], [1, '👶', 'young', '👵', 'old', 'jeune, vieux'], [1, '⬆️', 'up', '⬇️', 'down', 'en haut, en bas'],
    [2, '🎈', 'light', '🧱', 'heavy', 'léger, lourd'], [2, '🛁', 'clean', '🗑️', 'dirty', 'propre, sale'], [2, '🥁', 'noisy', '🤫', 'quiet', 'bruyant, silencieux'],
    [3, '🌅', 'early', '🌃', 'late', 'tôt, tard'], [3, '🏠', 'near', '🏝️', 'far', 'près, loin'], [3, '🛒', 'buy', '🏷️', 'sell', 'acheter, vendre'], [4, '♾️', 'always', '🚫', 'never', 'toujours, jamais'], [4, '🏆', 'win', '🏳️', 'lose', 'gagner, perdre']],
};
// Fiches : une scène à explorer (scenes.js). points : [x, y, nom, texte] dans une image de 400 × 260.
export const FICHES = [
  { id: 'chateau', quiz: { subject: 'histoire', topic: 'moyen-age', ids: /^hist-(chateau|moyen-age$|chevalier|paysans|roi-chateau|couronne|prog-seigneurie|prog26-moyen-age)/ }, cl: 0, mat: 'Histoire', im: '🏰', nom: 'Le château fort', intro: 'Nous sommes au Moyen Âge. Touche les ronds pour visiter.', points: [
    [205, 62, 'le donjon', 'La tour la plus haute et la plus solide. On s’y réfugie quand le château est attaqué.'], [96, 112, 'les créneaux', 'Entre deux blocs de pierre, le soldat tire. Derrière le bloc, il se protège.'], [205, 192, 'le pont-levis', 'On le relève avec des chaînes : plus personne ne peut entrer.'], [60, 228, 'les douves', 'Un fossé tout autour des murs, parfois rempli d’eau.'], [318, 150, 'les meurtrières', 'Des fentes très étroites, pour tirer des flèches sans être touché.']],
    q: ['Le château est attaqué. Où se réfugie-t-on ?', ['dans le donjon', 'dans les douves', 'sur le pont-levis']] },
  { id: 'paysage', quiz: { subject: 'geographie', topic: 'climats', ids: /^geo-(fleuve|littoral|montagne-haut|mer-eau|classe-climats-(une-plaine|l-embouchure|baisse)|prog-(source|affluent))/ }, cl: 0, mat: 'Géographie', im: '🏞️', nom: 'De la montagne à la mer', intro: 'Suis l’eau depuis la montagne. Touche les ronds.', points: [
    [84, 60, 'la montagne', 'Un endroit très haut. En haut, il fait plus froid et la neige reste longtemps.'], [150, 128, 'la colline', 'Plus petite que la montagne, avec un sommet arrondi.'], [212, 196, 'le fleuve', 'Un grand cours d’eau qui se jette dans la mer.'], [250, 140, 'la plaine', 'Une grande étendue plate. On y cultive souvent du blé.'], [352, 204, 'le littoral', 'L’endroit où la terre rencontre la mer. On dit aussi la côte.']],
    q: ['Où se jette un fleuve ?', ['dans la mer', 'dans la montagne', 'dans la plaine']] },
  { id: 'eau', quiz: { subject: 'sciences', topic: 'matiere', ids: /^(sci-(vapeur|etats|glacon|glace|ebullition|prog-(congelateur|pluviometre))|geo-(prog26-climats|prog-(eau-douce|epuration)))/ }, cl: 2, mat: 'Sciences', im: '💧', nom: 'Le voyage de l’eau', intro: 'L’eau voyage sans jamais s’arrêter. Suis les numéros.', points: [
    [330, 196, 'l’évaporation', 'Le Soleil chauffe la mer. Un peu d’eau devient de la vapeur, invisible, et monte.'], [268, 62, 'la condensation', 'En haut, il fait froid. La vapeur redevient de minuscules gouttes : voilà un nuage.'], [112, 92, 'les précipitations', 'Les gouttes grossissent et tombent : pluie, neige ou grêle.'], [180, 186, 'le ruissellement', 'L’eau coule dans les rivières, puis retourne à la mer.'], [70, 226, 'l’infiltration', 'Une partie entre dans le sol. Elle forme des réserves : les nappes souterraines.']],
    q: ['Qu’y a-t-il dans un nuage ?', ['de minuscules gouttes d’eau', 'du coton', 'de la fumée']] },
  { id: 'pyramide', quiz: { subject: 'histoire', topic: 'antiquite', ids: /^(hist-(pyramides|pharaon|momie|hieroglyphes)|lieu-antiquite-(bandelettes|chat|papyrus))/ }, cl: 1, mat: 'Histoire', im: PYRAMIDE, nom: 'La pyramide de Khéops', intro: 'Entre dans le tombeau du pharaon. Touche les ronds.', points: [
    [200, 44, 'le sommet', 'La pyramide mesurait environ 146 mètres. Elle était couverte de pierres blanches et lisses.'], [200, 128, 'la chambre du roi', 'Une pièce de granit, avec le sarcophage du pharaon. On l’a retrouvé vide.'], [150, 172, 'la grande galerie', 'Un couloir en pente, haut de plus de 8 mètres.'], [318, 196, 'les blocs', 'Plus de deux millions de pierres, tirées sur des traîneaux.'], [50, 232, 'le Nil', 'Des bateaux apportaient les pierres sur ce grand fleuve.']],
    q: ['À quoi servait la pyramide ?', ['à être le tombeau du pharaon', 'à ranger le blé', 'à regarder les étoiles']] },
  { id: 'volcan', quiz: { subject: 'geographie', topic: 'climats', ids: /^geo-classe-climats-(la-lave|le-cratere|le-magma)/ }, cl: 2, mat: 'Géographie', im: '🌋', nom: 'Dans un volcan', intro: 'Ce volcan est coupé en deux. Touche les ronds.', points: [
    [200, 232, 'la chambre magmatique', 'Un réservoir de roche fondue, le magma, à plusieurs kilomètres sous nos pieds.'], [200, 160, 'la cheminée', 'Le magma monte par ce passage.'], [200, 82, 'le cratère', 'L’ouverture en haut du volcan.'], [282, 142, 'la lave', 'Le magma qui est sorti. Elle peut dépasser 1 000 degrés.'], [128, 38, 'les cendres', 'De la roche en poussière. Le vent peut les porter très loin.']],
    q: ['Comment s’appelle la roche fondue une fois sortie du volcan ?', ['la lave', 'le cratère', 'la neige']] },
];

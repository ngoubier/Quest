// LES PAYS DU MONDE, continent par continent (l'Europe est dans details.js). Cartes : continents-pays.js. Écrans : « cartes:afrique »…, « drapeaux ».
// 193 membres de l'ONU, et trois pays que la France reconnaît aussi : le Kosovo, la Palestine et le Vatican.
// [niveau, nom, drapeau, capitale, Union européenne, habitants, langue, monnaie, le savais-tu, page Wikipédia, page Vikidia]
// Niveau : 0 (les plus connus) à 4 ; 5 : montré, mais jamais demandé sur la carte (île minuscule). Habitants : ONU, estimation pour 2025, arrondie.
import { PAYS } from './details.js';

const AFRIQUE = {
  MAR: [0, 'le Maroc', 'ma', 'Rabat', 0, '38 millions', 'arabe et amazighe', 'dirham marocain', 'Le désert du Sahara et des montagnes enneigées en hiver se trouvent dans ce même pays.'],
  DZA: [0, 'l’Algérie', 'dz', 'Alger', 0, '47 millions', 'arabe et amazighe', 'dinar algérien', 'C’est le plus grand pays d’Afrique. Le Sahara en couvre la plus grande partie.'],
  EGY: [0, 'l’Égypte', 'eg', 'Le Caire', 0, '118 millions', 'arabe', 'livre égyptienne', 'Presque tous les habitants vivent le long du Nil, car le reste du pays est un désert.'],
  MDG: [0, 'Madagascar', 'mg', 'Antananarivo', 0, '33 millions', 'malgache et français', 'ariary', 'À l’état sauvage, les lémuriens vivent presque uniquement sur cette île.'],
  ZAF: [0, 'l’Afrique du Sud', 'za', 'Pretoria', 0, '65 millions', '12 langues officielles, dont le zoulou, l’afrikaans et l’anglais', 'rand', 'Elle a trois capitales : Pretoria pour le gouvernement, Le Cap pour le Parlement et Bloemfontein pour la justice.'],
  SEN: [1, 'le Sénégal', 'sn', 'Dakar', 0, '19 millions', 'français, et aussi wolof', 'franc CFA', 'La pointe des Almadies, à Dakar, est l’endroit le plus à l’ouest du continent africain.'],
  TUN: [1, 'la Tunisie', 'tn', 'Tunis', 0, '12 millions', 'arabe', 'dinar tunisien', 'L’endroit le plus au nord de l’Afrique est en Tunisie.'],
  CIV: [1, 'la Côte d’Ivoire', 'ci', 'Yamoussoukro', 0, '33 millions', 'français', 'franc CFA', 'C’est le premier producteur de cacao du monde.'],
  CMR: [1, 'le Cameroun', 'cm', 'Yaoundé', 0, '30 millions', 'français et anglais', 'franc CFA', 'On le surnomme « l’Afrique en miniature », car on y trouve des plages, des montagnes, de la forêt et de la savane.'],
  MLI: [1, 'le Mali', 'ml', 'Bamako', 0, '25 millions', 'bambara, et 12 autres langues', 'franc CFA', 'La grande mosquée de Djenné est entièrement bâtie en terre. Chaque année, les habitants la réparent ensemble.'],
  COD: [1, 'la RD Congo', 'cd', 'Kinshasa', 0, '113 millions', 'français, et aussi lingala, swahili…', 'franc congolais', 'L’okapi, un cousin de la girafe aux pattes rayées, ne vit que dans ce pays. Son nom entier est « République démocratique du Congo ».', 'République démocratique du Congo', 'République démocratique du Congo'],
  KEN: [1, 'le Kenya', 'ke', 'Nairobi', 0, '58 millions', 'swahili et anglais', 'shilling kényan', 'Un parc avec des lions et des girafes se trouve juste à côté de la capitale.'],
  ETH: [2, 'l’Éthiopie', 'et', 'Addis-Abeba', 0, '135 millions', 'amharique, et d’autres langues', 'birr', 'Son calendrier a 13 mois : 12 mois de 30 jours, et un tout petit mois.'],
  NGA: [1, 'le Nigeria', 'ng', 'Abuja', 0, '238 millions', 'anglais, et aussi haoussa, yoruba, igbo…', 'naira', 'C’est le pays d’Afrique qui a le plus d’habitants.'],
  LBY: [2, 'la Libye', 'ly', 'Tripoli', 0, '7 millions', 'arabe', 'dinar libyen', 'Presque tout le pays est un désert.'],
  MRT: [2, 'la Mauritanie', 'mr', 'Nouakchott', 0, '5 millions', 'arabe', 'ouguiya', 'Un train de minerai de fer y traverse le désert. Il mesure plus de 2 kilomètres de long.'],
  NER: [2, 'le Niger', 'ne', 'Niamey', 0, '28 millions', 'haoussa, zarma et d’autres langues', 'franc CFA', 'Les dernières girafes d’Afrique de l’Ouest vivent ici.'],
  TCD: [2, 'le Tchad', 'td', 'N’Djamena', 0, '21 millions', 'français et arabe', 'franc CFA', 'Le pays porte le nom d’un grand lac, qui a beaucoup rétréci depuis les années 1960.'],
  SDN: [3, 'le Soudan', 'sd', 'Khartoum', 0, '52 millions', 'arabe et anglais', 'livre soudanaise', 'On y trouve plus de pyramides qu’en Égypte, mais elles sont plus petites.'],
  SSD: [3, 'le Soudan du Sud', 'ss', 'Djouba', 0, '12 millions', 'anglais', 'livre sud-soudanaise', 'C’est un des pays les plus jeunes du monde : il existe depuis 2011.'],
  ERI: [4, 'l’Érythrée', 'er', 'Asmara', 0, 'moins de 4 millions', 'tigrigna, arabe et anglais', 'nakfa', 'Sa capitale est à plus de 2 300 mètres d’altitude.'],
  DJI: [4, 'Djibouti', 'dj', 'Djibouti', 0, '1 million', 'français et arabe', 'franc de Djibouti', 'Le lac Assal est l’endroit le plus bas d’Afrique. Son eau est bien plus salée que la mer.', 'Djibouti'],
  SOM: [2, 'la Somalie', 'so', 'Mogadiscio', 0, '20 millions', 'somali et arabe', 'shilling somalien', 'Ce pays a la forme d’un 7. On appelle cette région « la Corne de l’Afrique ».'],
  UGA: [3, 'l’Ouganda', 'ug', 'Kampala', 0, '51 millions', 'anglais et swahili', 'shilling ougandais', 'Près de la moitié des gorilles de montagne du monde vivent dans ses forêts.'],
  RWA: [3, 'le Rwanda', 'rw', 'Kigali', 0, '15 millions', 'kinyarwanda, anglais, français et swahili', 'franc rwandais', 'On le surnomme « le pays des mille collines ».'],
  BDI: [4, 'le Burundi', 'bi', 'Gitega', 0, '14 millions', 'kirundi, français et anglais', 'franc burundais', 'Ses grands tambours, joués par des groupes de danseurs, sont célèbres dans le monde entier.'],
  TZA: [2, 'la Tanzanie', 'tz', 'Dodoma', 0, '71 millions', 'swahili et anglais', 'shilling tanzanien', 'Le Kilimandjaro, la plus haute montagne d’Afrique, mesure 5 895 mètres.'],
  MOZ: [3, 'le Mozambique', 'mz', 'Maputo', 0, '36 millions', 'portugais', 'metical', 'Des dugongs nagent près de ses côtes : ces gros mammifères broutent l’herbe au fond de la mer.'],
  COM: [5, 'les Comores', 'km', 'Moroni', 0, '900 000', 'comorien, français et arabe', 'franc comorien', 'Le cœlacanthe, un poisson que l’on croyait disparu, vit autour de ces îles.'],
  MUS: [5, 'l’île Maurice', 'mu', 'Port-Louis', 0, '1 million', 'créole, français et anglais', 'roupie mauricienne', 'Le dodo, un gros oiseau qui ne volait pas, vivait seulement ici. Il a disparu au XVIIe siècle.', 'Maurice (pays)', 'Maurice (pays)'],
  SYC: [5, 'les Seychelles', 'sc', 'Victoria', 0, 'plus de 120 000', 'créole, anglais et français', 'roupie seychelloise', 'La plus grosse graine du monde vient d’ici : le coco de mer peut peser plus de 15 kilos.'],
  MWI: [4, 'le Malawi', 'mw', 'Lilongwe', 0, '22 millions', 'anglais et chichewa', 'kwacha malawien', 'Son grand lac abrite des centaines d’espèces de poissons.'],
  ZMB: [3, 'la Zambie', 'zm', 'Lusaka', 0, '22 millions', 'anglais', 'kwacha zambien', 'Les chutes Victoria, plus de 100 mètres de haut, sont à la frontière avec le Zimbabwe.'],
  ZWE: [3, 'le Zimbabwe', 'zw', 'Harare', 0, '17 millions', '16 langues officielles, dont le shona et l’anglais', 'ZiG et dollar américain', 'Son nom vient d’une ancienne cité de pierre, le Grand Zimbabwe.'],
  BWA: [3, 'le Botswana', 'bw', 'Gaborone', 0, '2,5 millions', 'anglais et tswana', 'pula', 'Sa monnaie s’appelle « pula », ce qui veut dire « pluie ». Ici, la pluie est précieuse !'],
  NAM: [2, 'la Namibie', 'na', 'Windhoek', 0, '3 millions', 'anglais', 'dollar namibien', 'Dans le désert du Namib, des dunes de sable dépassent 300 mètres.'],
  LSO: [4, 'le Lesotho', 'ls', 'Maseru', 0, '2 millions', 'sotho et anglais', 'loti', 'Il est entièrement entouré par un seul pays : l’Afrique du Sud.'],
  SWZ: [4, 'l’Eswatini', 'sz', 'Mbabane', 0, '1 million', 'swati et anglais', 'lilangeni', 'Jusqu’en 2018, ce royaume s’appelait le Swaziland.'],
  AGO: [3, 'l’Angola', 'ao', 'Luanda', 0, '39 millions', 'portugais', 'kwanza', 'Une grande antilope noire aux longues cornes, la palanca negra, ne vit que dans ce pays.'],
  COG: [3, 'le Congo', 'cg', 'Brazzaville', 0, '6 millions', 'français, et aussi lingala et kituba', 'franc CFA', 'Brazzaville est face à Kinshasa, une autre capitale. Seul le fleuve Congo les sépare.', 'République du Congo', 'République du Congo'],
  GAB: [3, 'le Gabon', 'ga', 'Libreville', 0, '3 millions', 'français', 'franc CFA', 'La forêt couvre presque tout le pays.'],
  GNQ: [4, 'la Guinée équatoriale', 'gq', 'Ciudad de la Paz', 0, '2 millions', 'espagnol, français et portugais', 'franc CFA', 'Sa capitale a changé en janvier 2026. Avant, c’était Malabo, sur une île.'],
  CAF: [3, 'la Centrafrique', 'cf', 'Bangui', 0, '5 millions', 'français et sango', 'franc CFA', 'Son vrai nom est « République centrafricaine ». Elle est au centre de l’Afrique, loin de la mer.', 'République centrafricaine', 'République centrafricaine'],
  BEN: [2, 'le Bénin', 'bj', 'Porto-Novo', 0, '15 millions', 'français', 'franc CFA', 'À Ganvié, les maisons sont construites sur l’eau d’un lac. On s’y déplace en pirogue.'],
  TGO: [2, 'le Togo', 'tg', 'Lomé', 0, '10 millions', 'français', 'franc CFA', 'Ce pays est très étroit : sa côte mesure moins de 60 kilomètres.'],
  GHA: [2, 'le Ghana', 'gh', 'Accra', 0, '35 millions', 'anglais', 'cedi', 'Le lac Volta est un des plus grands lacs construits par les humains.'],
  BFA: [2, 'le Burkina Faso', 'bf', 'Ouagadougou', 0, '24 millions', 'mooré, dioula, peul et bissa', 'franc CFA', 'Son nom veut dire « le pays des hommes intègres », c’est-à-dire honnêtes.'],
  LBR: [4, 'le Liberia', 'lr', 'Monrovia', 0, '6 millions', 'anglais', 'dollar libérien', 'D’anciens esclaves venus des États-Unis ont fondé ce pays. Son drapeau ressemble au drapeau américain.'],
  SLE: [4, 'la Sierra Leone', 'sl', 'Freetown', 0, '9 millions', 'anglais, et aussi krio', 'leone', 'Son nom veut dire « la montagne du lion ».'],
  GIN: [2, 'la Guinée', 'gn', 'Conakry', 0, '15 millions', 'français', 'franc guinéen', 'Le Niger, un des plus grands fleuves d’Afrique, commence dans ses montagnes.'],
  GNB: [4, 'la Guinée-Bissau', 'gw', 'Bissau', 0, '2 millions', 'portugais', 'franc CFA', 'Dans ses îles Bijagos, des hippopotames se baignent dans la mer.'],
  GMB: [4, 'la Gambie', 'gm', 'Banjul', 0, '3 millions', 'anglais', 'dalasi', 'C’est le plus petit pays du continent, sans compter les îles. Il suit un fleuve, au milieu du Sénégal.'],
  CPV: [5, 'le Cap-Vert', 'cv', 'Praia', 0, '500 000', 'portugais', 'escudo cap-verdien', 'Ce pays est fait de dix îles nées de volcans.'],
  STP: [5, 'Sao Tomé-et-Principe', 'st', 'São Tomé', 0, '240 000', 'portugais', 'dobra', 'L’équateur passe par ce pays de deux îles.', 'Sao Tomé-et-Principe', 'Sao Tomé-et-Principe'],
};

const ASIE = {
  CHN: [0, 'la Chine', 'cn', 'Pékin', 0, '1,4 milliard', 'mandarin', 'yuan', 'Le panda géant ne vit, à l’état sauvage, que dans ce pays.'],
  IND: [0, 'l’Inde', 'in', 'New Delhi', 0, 'presque 1,5 milliard', 'hindi, anglais, et beaucoup d’autres', 'roupie indienne', 'C’est le pays qui a le plus d’habitants au monde.'],
  JPN: [0, 'le Japon', 'jp', 'Tokyo', 0, '123 millions', 'japonais', 'yen', 'Il est fait de milliers d’îles. Le rond rouge de son drapeau est le Soleil.'],
  TUR: PAYS.TUR, RUS: PAYS.RUS,
  VNM: [1, 'le Viêt Nam', 'vn', 'Hanoï', 0, '102 millions', 'vietnamien', 'dong', 'Dans la baie d’Halong, près de 2 000 îles de roche sortent de l’eau.'],
  KOR: [1, 'la Corée du Sud', 'kr', 'Séoul', 0, '52 millions', 'coréen', 'won', 'Son alphabet, le hangeul, a été créé au XVe siècle par le roi Sejong.'],
  PRK: [2, 'la Corée du Nord', 'kp', 'Pyongyang', 0, '27 millions', 'coréen', 'won nord-coréen', 'Les habitants n’ont presque jamais le droit de quitter leur pays.'],
  MNG: [1, 'la Mongolie', 'mn', 'Oulan-Bator', 0, '3,5 millions', 'mongol', 'tugrik', 'Il y a plus de chevaux que d’habitants. Beaucoup de familles vivent dans des yourtes.'],
  THA: [1, 'la Thaïlande', 'th', 'Bangkok', 0, '72 millions', 'thaï', 'baht', 'L’éléphant est l’animal du pays. Il était dessiné sur son ancien drapeau.'],
  IDN: [1, 'l’Indonésie', 'id', 'Jakarta', 0, '286 millions', 'indonésien', 'roupie indonésienne', 'Ce pays a environ 17 000 îles. Une nouvelle capitale, Nusantara, est en construction.'],
  SAU: [1, 'l’Arabie saoudite', 'sa', 'Riyad', 0, '35 millions', 'arabe', 'riyal saoudien', 'Aucun fleuve ne coule toute l’année dans ce grand pays de désert.'],
  IRN: [1, 'l’Iran', 'ir', 'Téhéran', 0, '92 millions', 'persan', 'rial iranien', 'Ce pays s’appelait autrefois la Perse. On y tisse de célèbres tapis.'],
  PHL: [2, 'les Philippines', 'ph', 'Manille', 0, '117 millions', 'filipino et anglais', 'peso philippin', 'Ce pays est fait de plus de 7 000 îles.'],
  NPL: [1, 'le Népal', 'np', 'Katmandou', 0, '30 millions', 'népalais', 'roupie népalaise', 'Son drapeau est le seul du monde qui n’est ni un rectangle ni un carré. L’Everest est à sa frontière avec la Chine.'],
  PAK: [2, 'le Pakistan', 'pk', 'Islamabad', 0, '255 millions', 'ourdou et anglais', 'roupie pakistanaise', 'Le K2, la deuxième plus haute montagne du monde, est à sa frontière avec la Chine.'],
  BGD: [2, 'le Bangladesh', 'bd', 'Dacca', 0, '176 millions', 'bengali', 'taka', 'Des tigres du Bengale vivent dans sa forêt des Sundarbans, au bord de la mer.'],
  LKA: [2, 'le Sri Lanka', 'lk', 'Sri Jayawardenapura Kotte', 0, '23 millions', 'cingalais et tamoul', 'roupie srilankaise', 'Cette île produit beaucoup de thé. Un lion qui tient une épée est dessiné sur son drapeau.'],
  MDV: [5, 'les Maldives', 'mv', 'Malé', 0, '530 000', 'maldivien', 'rufiyaa', 'C’est le pays le plus plat du monde : presque tout est à moins de 2 mètres au-dessus de la mer.'],
  BTN: [4, 'le Bhoutan', 'bt', 'Thimphou', 0, '800 000', 'dzongkha', 'ngultrum', 'Ce pays mesure le « bonheur national brut » de ses habitants. Un dragon est dessiné sur son drapeau.'],
  MMR: [3, 'la Birmanie', 'mm', 'Naypyidaw', 0, '55 millions', 'birman', 'kyat', 'On l’appelle aussi Myanmar. À Bagan, plus de 2 000 temples et pagodes sont encore debout.'],
  LAO: [3, 'le Laos', 'la', 'Vientiane', 0, '8 millions', 'lao', 'kip', 'C’est le seul pays d’Asie du Sud-Est qui n’a pas de mer.'],
  KHM: [2, 'le Cambodge', 'kh', 'Phnom Penh', 0, '18 millions', 'khmer', 'riel', 'Le temple d’Angkor Vat est dessiné sur son drapeau.'],
  MYS: [3, 'la Malaisie', 'my', 'Kuala Lumpur', 0, '36 millions', 'malais', 'ringgit', 'Le pays est en deux morceaux, séparés par la mer.'],
  SGP: [4, 'Singapour', 'sg', 'Singapour', 0, '6 millions', 'anglais, malais, mandarin et tamoul', 'dollar de Singapour', 'C’est à la fois une ville et un pays.'],
  BRN: [4, 'le Brunei', 'bn', 'Bandar Seri Begawan', 0, '470 000', 'malais', 'dollar de Brunei', 'Ce petit pays est sur l’île de Bornéo. Il est dirigé par un sultan.', 'Brunei', 'Brunei'],
  TLS: [4, 'le Timor oriental', 'tl', 'Dili', 0, '1 million', 'tétoum et portugais', 'dollar américain', 'Ce pays est devenu indépendant en 2002.'],
  AFG: [2, 'l’Afghanistan', 'af', 'Kaboul', 0, '44 millions', 'pachto et dari', 'afghani', 'Les talibans, au pouvoir depuis 2021, utilisent un autre drapeau. Ils interdisent aux filles d’aller au collège.'],
  IRQ: [2, 'l’Irak', 'iq', 'Bagdad', 0, '47 millions', 'arabe et kurde', 'dinar irakien', 'L’écriture est née ici, il y a plus de 5 000 ans, entre deux fleuves : le Tigre et l’Euphrate.'],
  SYR: [2, 'la Syrie', 'sy', 'Damas', 0, '26 millions', 'arabe', 'livre syrienne', 'Son drapeau a changé en 2025. Damas est une des plus vieilles villes du monde.'],
  LBN: [3, 'le Liban', 'lb', 'Beyrouth', 0, '6 millions', 'arabe', 'livre libanaise', 'L’arbre vert de son drapeau est un cèdre.'],
  ISR: [3, 'Israël', 'il', 'Jérusalem', 0, '9,5 millions', 'hébreu', 'shekel', 'Israël a choisi Jérusalem, mais la France et beaucoup de pays ne la reconnaissent pas comme capitale : leurs ambassades sont à Tel-Aviv.'],
  PSE: [3, 'la Palestine', 'ps', 'Jérusalem-Est', 0, '5,5 millions', 'arabe', 'shekel', 'Jérusalem-Est est la capitale que demande la Palestine ; son gouvernement travaille à Ramallah. La France la reconnaît comme un pays depuis 2025.', 'État de Palestine', 'Palestine'],
  JOR: [3, 'la Jordanie', 'jo', 'Amman', 0, '12 millions', 'arabe', 'dinar jordanien', 'À Pétra, des monuments ont été taillés dans la roche, il y a environ 2 000 ans.'],
  YEM: [3, 'le Yémen', 'ye', 'Sanaa', 0, '42 millions', 'arabe', 'rial yéménite', 'Sur l’île de Socotra poussent des dragonniers, des arbres en forme de parapluie.'],
  OMN: [3, 'Oman', 'om', 'Mascate', 0, '5,5 millions', 'arabe', 'rial omanais', 'Des tortues vertes viennent pondre sur ses plages.'],
  ARE: [3, 'les Émirats arabes unis', 'ae', 'Abou Dabi', 0, '11 millions', 'arabe', 'dirham des Émirats', 'La plus haute tour du monde, le Burj Khalifa, est à Dubaï. Elle mesure 828 mètres.'],
  QAT: [4, 'le Qatar', 'qa', 'Doha', 0, '3 millions', 'arabe', 'riyal qatarien', 'Son drapeau est le plus allongé du monde : il est plus de deux fois plus large que haut.'],
  BHR: [4, 'Bahreïn', 'bh', 'Manama', 0, '1,6 million', 'arabe', 'dinar bahreïni', 'Ce petit pays est fait d’îles. Un long pont le relie à l’Arabie saoudite.'],
  KWT: [4, 'le Koweït', 'kw', 'Koweït', 0, '5 millions', 'arabe', 'dinar koweïtien', 'Dans ce désert, il a déjà fait plus de 53 degrés.'],
  GEO: [4, 'la Géorgie', 'ge', 'Tbilissi', 0, '4 millions', 'géorgien', 'lari', 'Sa langue a son propre alphabet, de 33 lettres.', 'Géorgie (pays)', 'Géorgie (pays)'],
  ARM: [4, 'l’Arménie', 'am', 'Erevan', 0, '3 millions', 'arménien', 'dram', 'En 2011, c’est le premier pays à avoir mis les échecs au programme de ses écoles.'],
  AZE: [4, 'l’Azerbaïdjan', 'az', 'Bakou', 0, '10 millions', 'azéri', 'manat', 'Près de Bakou, du gaz sort du sol et brûle sans s’arrêter : on l’appelle « la montagne de feu ».'],
  KAZ: [2, 'le Kazakhstan', 'kz', 'Astana', 0, '21 millions', 'kazakh et russe', 'tenge', 'Les pommes que tu manges ont pour ancêtre un pommier sauvage de ses montagnes.'],
  UZB: [3, 'l’Ouzbékistan', 'uz', 'Tachkent', 0, '37 millions', 'ouzbek', 'sum', 'Les marchands de la route de la soie s’arrêtaient à Samarcande, une ville aux dômes bleus.'],
  TKM: [4, 'le Turkménistan', 'tm', 'Achgabat', 0, '8 millions', 'turkmène', 'manat turkmène', 'Des motifs de tapis sont dessinés sur son drapeau.'],
  KGZ: [4, 'le Kirghizistan', 'kg', 'Bichkek', 0, '7 millions', 'kirghize et russe', 'som', 'Au milieu de son drapeau, on voit le toit d’une yourte, vu de l’intérieur.'],
  TJK: [4, 'le Tadjikistan', 'tj', 'Douchanbé', 0, '11 millions', 'tadjik', 'somoni', 'Les montagnes couvrent plus de 90 % du pays.'],
};

const AMERIQUE_NORD = {
  USA: [0, 'les États-Unis', 'us', 'Washington', 0, '347 millions', 'anglais', 'dollar américain', 'Les 50 étoiles de son drapeau représentent ses 50 États. L’un d’eux, Hawaï, est au milieu du Pacifique.'],
  CAN: [0, 'le Canada', 'ca', 'Ottawa', 0, '40 millions', 'anglais et français', 'dollar canadien', 'C’est le deuxième plus grand pays du monde. La feuille rouge de son drapeau est une feuille d’érable.'],
  MEX: [0, 'le Mexique', 'mx', 'Mexico', 0, '132 millions', 'espagnol', 'peso mexicain', 'Sur son drapeau, un aigle tient un serpent. Il est posé sur un cactus.'],
  CUB: [0, 'Cuba', 'cu', 'La Havane', 0, '11 millions', 'espagnol', 'peso cubain', 'Le colibri-abeille, le plus petit oiseau du monde, ne vit que dans ce pays.', 'Cuba'],
  PAN: [1, 'le Panama', 'pa', 'Panama', 0, '4,6 millions', 'espagnol', 'balboa et dollar américain', 'Son canal laisse passer les bateaux d’un océan à l’autre.'],
  HTI: [1, 'Haïti', 'ht', 'Port-au-Prince', 0, '12 millions', 'créole et français', 'gourde', 'En 1804, d’anciens esclaves en révolte y ont gagné leur liberté et fondé leur propre pays.'],
  DOM: [2, 'la République dominicaine', 'do', 'Saint-Domingue', 0, '11,5 millions', 'espagnol', 'peso dominicain', 'Elle partage son île avec Haïti.'],
  JAM: [1, 'la Jamaïque', 'jm', 'Kingston', 0, '3 millions', 'anglais', 'dollar jamaïcain', 'Le reggae est né ici, et le coureur Usain Bolt aussi.'],
  GTM: [2, 'le Guatemala', 'gt', 'Guatemala', 0, '19 millions', 'espagnol', 'quetzal', 'Sa monnaie porte le nom d’un oiseau vert et rouge, le quetzal. Il est aussi sur le drapeau.'],
  CRI: [2, 'le Costa Rica', 'cr', 'San José', 0, '5 millions', 'espagnol', 'colón', 'Ce pays n’a plus d’armée depuis 1948.'],
  NIC: [3, 'le Nicaragua', 'ni', 'Managua', 0, '7 millions', 'espagnol', 'córdoba', 'Des requins bouledogues remontent un fleuve jusqu’à son grand lac d’eau douce.'],
  HND: [3, 'le Honduras', 'hn', 'Tegucigalpa', 0, '11 millions', 'espagnol', 'lempira', 'À Copán, on peut voir les ruines d’une ancienne cité maya.'],
  SLV: [3, 'le Salvador', 'sv', 'San Salvador', 0, '6 millions', 'espagnol', 'dollar américain', 'C’est le plus petit pays d’Amérique centrale. Il a beaucoup de volcans.'],
  BLZ: [3, 'le Belize', 'bz', 'Belmopan', 0, '420 000', 'anglais', 'dollar bélizien', 'Le Grand Trou bleu, un immense puits dans la mer, mesure environ 300 mètres de large.'],
  BHS: [3, 'les Bahamas', 'bs', 'Nassau', 0, '400 000', 'anglais', 'dollar bahaméen', 'Sur une de ses îles, des cochons nagent dans la mer.'],
  TTO: [4, 'Trinité-et-Tobago', 'tt', 'Port-d’Espagne', 0, '1,5 million', 'anglais', 'dollar de Trinité-et-Tobago', 'Un instrument de musique fait avec des bidons, le steel-drum, a été inventé ici.'],
  ATG: [5, 'Antigua-et-Barbuda', 'ag', 'Saint John’s', 0, '94 000', 'anglais', 'dollar des Caraïbes orientales', 'Ce pays porte le nom de ses deux îles principales.'],
  BRB: [5, 'la Barbade', 'bb', 'Bridgetown', 0, '280 000', 'anglais', 'dollar barbadien', 'C’est le pays de la chanteuse Rihanna.'],
  DMA: [5, 'la Dominique', 'dm', 'Roseau', 0, '66 000', 'anglais', 'dollar des Caraïbes orientales', 'Elle est entre la Guadeloupe et la Martinique. Un perroquet violet et vert est dessiné sur son drapeau.', 'Dominique (pays)', 'Dominique (pays)'],
  GRD: [5, 'la Grenade', 'gd', 'Saint-Georges', 0, '117 000', 'anglais', 'dollar des Caraïbes orientales', 'On l’appelle « l’île aux épices ». Une noix de muscade est dessinée sur son drapeau.', 'Grenade (pays)', 'Grenade (pays)'],
  KNA: [5, 'Saint-Christophe-et-Niévès', 'kn', 'Basseterre', 0, '47 000', 'anglais', 'dollar des Caraïbes orientales', 'C’est le plus petit pays de toute l’Amérique.'],
  LCA: [5, 'Sainte-Lucie', 'lc', 'Castries', 0, '180 000', 'anglais', 'dollar des Caraïbes orientales', 'C’est un des rares pays qui portent le nom d’une femme : sainte Lucie.', 'Sainte-Lucie', 'Sainte-Lucie'],
  VCT: [5, 'Saint-Vincent-et-les-Grenadines', 'vc', 'Kingstown', 0, '100 000', 'anglais', 'dollar des Caraïbes orientales', 'Son volcan, la Soufrière, est entré en éruption en 2021.'],
};

const AMERIQUE_SUD = {
  BRA: [0, 'le Brésil', 'br', 'Brasília', 0, '213 millions', 'portugais', 'réal', 'C’est le plus grand pays d’Amérique du Sud. La plus grande partie de la forêt amazonienne s’y trouve.'],
  ARG: [0, 'l’Argentine', 'ar', 'Buenos Aires', 0, '46 millions', 'espagnol', 'peso argentin', 'Le tango, une danse à deux, est né au bord du Rio de la Plata, ici et en Uruguay.'],
  CHL: [0, 'le Chili', 'cl', 'Santiago', 0, '20 millions', 'espagnol', 'peso chilien', 'Il est très long et très étroit : environ 4 300 kilomètres du nord au sud.'],
  PER: [0, 'le Pérou', 'pe', 'Lima', 0, '35 millions', 'espagnol, quechua et aymara', 'sol', 'Le Machu Picchu, une cité des Incas, est dans ses montagnes.'],
  COL: [1, 'la Colombie', 'co', 'Bogota', 0, '53 millions', 'espagnol', 'peso colombien', 'Ce pays porte le nom de Christophe Colomb, qui n’y est pourtant jamais allé.'],
  VEN: [1, 'le Venezuela', 've', 'Caracas', 0, '29 millions', 'espagnol', 'bolivar', 'Le Salto Ángel, la plus haute cascade du monde, tombe de 979 mètres.'],
  BOL: [1, 'la Bolivie', 'bo', 'Sucre', 0, '13 millions', 'espagnol, quechua, aymara et d’autres', 'boliviano', 'Sucre est la capitale, mais le gouvernement travaille à La Paz. On y trouve le plus grand désert de sel du monde.'],
  ECU: [2, 'l’Équateur', 'ec', 'Quito', 0, '18 millions', 'espagnol', 'dollar américain', 'Ses îles Galápagos abritent des tortues géantes. L’équateur passe près de sa capitale.', 'Équateur (pays)', 'Équateur (pays)'],
  PRY: [2, 'le Paraguay', 'py', 'Asuncion', 0, '7 millions', 'espagnol et guarani', 'guarani', 'Son drapeau n’a pas le même dessin au milieu des deux côtés.'],
  URY: [2, 'l’Uruguay', 'uy', 'Montevideo', 0, '3 millions', 'espagnol', 'peso uruguayen', 'Ce pays a organisé et gagné la première Coupe du monde de football, en 1930.'],
  GUY: [3, 'le Guyana', 'gy', 'Georgetown', 0, '830 000', 'anglais', 'dollar guyanien', 'À ne pas confondre avec la Guyane, qui est en France.', 'Guyana', 'Guyana'],
  SUR: [3, 'le Suriname', 'sr', 'Paramaribo', 0, '640 000', 'néerlandais', 'dollar surinamais', 'C’est le plus petit pays d’Amérique du Sud. Il touche la Guyane française.'],
};

const OCEANIE = {
  AUS: [0, 'l’Australie', 'au', 'Canberra', 0, '27 millions', 'anglais', 'dollar australien', 'On y trouve des kangourous, des koalas et la Grande Barrière de corail.'],
  NZL: [0, 'la Nouvelle-Zélande', 'nz', 'Wellington', 0, '5 millions', 'anglais et maori', 'dollar néo-zélandais', 'Le kiwi, un oiseau qui ne vole pas, est son emblème.'],
  PNG: [1, 'la Papouasie-Nouvelle-Guinée', 'pg', 'Port Moresby', 0, '11 millions', 'tok pisin, hiri motu et anglais', 'kina', 'C’est le pays où l’on parle le plus de langues : plus de 800 !'],
  FJI: [2, 'les Fidji', 'fj', 'Suva', 0, '930 000', 'anglais, fidjien et hindi', 'dollar fidjien', 'Ce pays a plus de 300 îles. Le rugby à sept y est le sport préféré.'],
  SLB: [3, 'les Salomon', 'sb', 'Honiara', 0, '840 000', 'anglais', 'dollar des Îles Salomon', 'Les cinq étoiles de son drapeau représentent ses groupes d’îles.', 'Îles Salomon', 'Îles Salomon'],
  VUT: [3, 'le Vanuatu', 'vu', 'Port-Vila', 0, '335 000', 'bichelamar, anglais et français', 'vatu', 'Sur l’île de Pentecôte, des hommes sautent d’une tour, des lianes aux pieds. C’est l’ancêtre du saut à l’élastique.'],
  WSM: [5, 'les Samoa', 'ws', 'Apia', 0, '220 000', 'samoan et anglais', 'tala', 'En 2011, ce pays a sauté le 30 décembre, pour avoir la même date que l’Australie.', 'Samoa', 'Samoa'],
  TON: [5, 'les Tonga', 'to', 'Nuku’alofa', 0, '104 000', 'tongien et anglais', 'pa’anga', 'C’est le seul pays d’Océanie qui a son propre roi sur place.', 'Tonga', 'Tonga'],
  KIR: [5, 'les Kiribati', 'ki', 'Tarawa-Sud', 0, '136 000', 'anglais et gilbertin', 'dollar australien', 'C’est un des premiers pays à fêter la nouvelle année.', 'Kiribati', 'Kiribati'],
  FSM: [5, 'la Micronésie', 'fm', 'Palikir', 0, '113 000', 'anglais', 'dollar américain', 'À Nan Madol, une ancienne cité est bâtie sur des îlots construits par les humains.', 'États fédérés de Micronésie', 'États fédérés de Micronésie'],
  MHL: [5, 'les îles Marshall', 'mh', 'Majuro', 0, 'environ 40 000', 'marshallais et anglais', 'dollar américain', 'Autrefois, leurs marins fabriquaient des cartes des vagues avec des baguettes et des coquillages.', 'Îles Marshall', 'Îles Marshall'],
  PLW: [5, 'les Palaos', 'pw', 'Ngerulmud', 0, '18 000', 'paluan et anglais', 'dollar américain', 'Dans un de ses lacs, on peut nager au milieu de millions de méduses.', 'Palaos', 'Palaos'],
  NRU: [5, 'Nauru', 'nr', 'Yaren', 0, '12 000', 'nauruan et anglais', 'dollar australien', 'C’est la plus petite île qui soit un pays. Elle n’a pas de capitale officielle : le gouvernement est à Yaren.', 'Nauru', 'Nauru'],
  TUV: [5, 'les Tuvalu', 'tv', 'Funafuti', 0, 'environ 10 000', 'tuvaluan et anglais', 'dollar australien', 'Ses îles sont si basses que la montée de la mer les menace.', 'Tuvalu', 'Tuvalu'],
};

/** Les cinq tout petits pays d'Europe : dans l'album des drapeaux, pas sur la carte (choix de Nicolas). */
const PETITS = {
  AND: [4, 'Andorre', 'ad', 'Andorre-la-Vieille', 0, 'plus de 80 000', 'catalan', 'euro', 'Ce pays est dans les Pyrénées, entre la France et l’Espagne.'],
  LIE: [4, 'le Liechtenstein', 'li', 'Vaduz', 0, '40 000', 'allemand', 'franc suisse', 'Il est si petit qu’on le traverse à pied en une journée. Il est entre la Suisse et l’Autriche.'],
  MCO: [4, 'Monaco', 'mc', 'Monaco', 0, '38 000', 'français', 'euro', 'Ce pays est au bord de la Méditerranée, tout contre la France. Un prince le dirige.'],
  SMR: [4, 'Saint-Marin', 'sm', 'Saint-Marin', 0, '34 000', 'italien', 'euro', 'Ce pays est tout entier à l’intérieur de l’Italie.'],
  VAT: [4, 'le Vatican', 'va', 'Cité du Vatican', 0, 'moins de 1 000', 'italien et latin', 'euro', 'C’est le plus petit pays du monde. Il est dans la ville de Rome, et le pape y habite.'],
};

/**
 * Les continents qui ont une carte de pays. `boite` : ce que montre la carte, en kilomètres (x min, x max, y min, y max).
 * L'Antarctique n'a pas de pays. La Turquie et la Russie sont sur deux continents : elles sont sur les deux cartes.
 */
export const REGIONS = {
  europe: { nom: 'l’Europe', de: 'd’Europe', im: '🇪🇺', pays: PAYS, petits: PETITS, boite: [-2110, 2060, -2110, 2250] },
  afrique: { nom: 'l’Afrique', de: 'd’Afrique', im: '🌍', pays: AFRIQUE, boite: [-4850, 4650, -4050, 4250] },
  asie: { nom: 'l’Asie', de: 'd’Asie', im: '🌏', pays: ASIE, boite: [-5400, 5350, -4750, 4900] },
  ameriqueNord: { nom: 'l’Amérique du Nord', de: 'd’Amérique du Nord', im: '🌎', pays: AMERIQUE_NORD, boite: [-4050, 4050, -4250, 4250] },
  ameriqueSud: { nom: 'l’Amérique du Sud', de: 'd’Amérique du Sud', im: '🌎', pays: AMERIQUE_SUD, boite: [-2700, 3000, -4150, 3700] },
  oceanie: { nom: 'l’Océanie', de: 'd’Océanie', im: '🌏', pays: OCEANIE, boite: [-5050, 4450, -4000, 3100] },
};

/** Tous les pays, une seule fois chacun : { id: pays }. */
export const TOUS = Object.assign({}, ...Object.values(REGIONS).map((r) => ({ ...r.pays, ...r.petits })));
/** Les continents d'un pays : « asie », « europe »… */
export const regionsDe = (id) => Object.keys(REGIONS).filter((r) => REGIONS[r].pays[id] || REGIONS[r].petits?.[id]);

/** Pas de question sur ces capitales : les pays ne sont pas d'accord, ou il n'y en a pas d'officielle. */
export const CAPITALE_DISCUTEE = ['ISR', 'PSE', 'NRU'];

/** Nom court, pour la carte. */
export const COURT = { ARE: 'Émirats arabes unis', KNA: 'St-Christophe-et-Niévès', VCT: 'St-Vincent', DOM: 'Rép. dominicaine', PNG: 'Papouasie-N.-Guinée', LKA: 'Sri Lanka' };
export const CAPITALE_COURTE = { LKA: 'Kotte' };

/** Ce qui est en gris : pas un pays à part. [nom, explication] */
export const AUTRES = {
  GUF: ['la Guyane', 'C’est un morceau de la France en Amérique du Sud. Regarde la carte des départements !'],
  GRL: ['le Groenland', 'C’est la plus grande île du monde. Elle fait partie du Danemark, qui est en Europe.'],
  TWN: ['Taïwan', 'Cette île a son gouvernement, mais la Chine dit qu’elle lui appartient. La France ne la reconnaît pas comme un pays.'],
  SAH: ['le Sahara occidental', 'Ce territoire est surtout contrôlé par le Maroc. Les pays du monde ne sont pas d’accord sur lui.'],
  PRI: ['Porto Rico', 'Cette île fait partie des États-Unis, mais elle n’est pas un État.'],
  NCL: ['la Nouvelle-Calédonie', 'Cette île du Pacifique fait partie de la France.'],
};

/** Largeur d'un drapeau pour une hauteur de 1, quand ce n'est pas 1,5 : chaque drapeau garde ses vraies proportions. */
const LARGEURS = { ch: 1, gb: 2, ie: 2, pl: 1.6, de: 1.667, se: 1.6, no: 1.375, be: 1.154, lu: 1.667, is: 1.389, hu: 2, fi: 1.636, dk: 1.321, si: 2, ba: 2, ee: 1.571, by: 2, md: 2, mk: 2, hr: 2, bg: 1.667, lv: 2, me: 2, al: 1.4, lt: 1.667, li: 1.667, mc: 1.25, ad: 1.429, va: 1, sm: 1.333, cd: 1.333, et: 2, xk: 1.4, ng: 2, sd: 2, ne: 1.167, ly: 2, er: 2, ss: 2, sc: 2, km: 1.667, bi: 1.667, zw: 2, ga: 1.333, gw: 2, st: 2, lr: 1.9, kp: 2, tg: 1.618, mn: 2, ph: 2, cv: 1.7, lk: 2, ir: 1.75, my: 2, bn: 2, tl: 2, bd: 1.667, kh: 1.563, il: 1.375, ps: 2, jo: 2, ae: 2, kw: 2, om: 2, qa: 2.545, am: 2, uz: 2, kz: 2, bh: 1.667, az: 2, ca: 2, cu: 2, tj: 2, jm: 2, np: 0.828, kg: 1.667, us: 1.9, gt: 1.6, mx: 1.75, hn: 2, bs: 2, ht: 1.667, tt: 1.667, ni: 1.667, cr: 1.667, dm: 2, lc: 2, ar: 1.6, bz: 1.667, gd: 1.667, sv: 1.772, br: 1.429, au: 2, nz: 2, pg: 1.333, sb: 2, fj: 2, ws: 2, to: 2, py: 1.818, gy: 1.667, nr: 2, fm: 1.9, tv: 2, ki: 2, vu: 1.667, pw: 1.6, bo: 1.47, mh: 1.9 };
export const largeur = (code) => LARGEURS[code] ?? 1.5;
/** Ces drapeaux se ressemblent trop pour être dans la même question. */
export const SOSIES = [['ROU', 'TCD'], ['IDN', 'MCO', 'POL'], ['NLD', 'LUX'], ['IRL', 'CIV'], ['AUS', 'NZL'], ['MLI', 'GIN', 'SEN'], ['COL', 'ECU', 'VEN'], ['SVN', 'SVK', 'RUS'], ['SLV', 'NIC', 'HND'], ['NOR', 'ISL']];

/** « du Maroc », « de l’Inde », « des Fidji », « d’Haïti ». */
export const du = (nom) => (/^le /.test(nom) ? `du ${nom.slice(3)}` : /^les /.test(nom) ? `des ${nom.slice(4)}` : /^(Oman|Israël|Andorre|Antigua|Haïti)/.test(nom) ? `d’${nom}` : `de ${nom}`);

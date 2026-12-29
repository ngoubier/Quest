// HISTOIRE — sujets du programme 2026 qui manquaient au jeu (BO n° 22 du 28/05/2026, voir docs/04).
//   CP  : générations, avant / après
//   CE1 : décennie, siècle, millénaire ; les cinq grandes périodes ; traces du passé
//   CE2 : Paléolithique et Néolithique, Rome et la Gaule romaine, la construction du royaume (Xe – XVe siècle)
//   CM1 : vivre au Moyen Âge, Renaissance et grands voyages, Henri IV, Louis XIV, 1789
//   CM2 : de 1792 à aujourd'hui (République, âge industriel, guerres mondiales, Europe)
// La bonne réponse d'abord, puis les pièges, puis l'explication (110 caractères au plus).

export const QUESTIONS_HISTOIRE_PROGRAMME = [
  // ------------------------------------------------------------ CP
  ['generations', [6, 7], 'Qui est né en premier ?', ['ta grand-mère', 'ta mère', 'toi'], 'Ta grand-mère est la maman de ta mère ou de ton père : elle est née avant eux.'],
  ['parents-enfants', [6, 7], 'Le papa de ton papa, c’est…', ['ton grand-père', 'ton oncle', 'ton cousin'], 'Grands-parents, parents, enfants : cela fait trois générations.'],

  // ------------------------------------------------------------ CE1
  ['decennie', [7, 8], 'Une décennie, c’est combien d’années ?', ['10 ans', '100 ans', '1000 ans'], 'Une décennie = 10 ans. Un siècle = 100 ans. Un millénaire = 1000 ans.'],
  ['476', [7, 9], 'Quelle période commence après la fin de l’Empire romain, en 476 ?', ['le Moyen Âge', 'la Préhistoire', 'l’époque contemporaine'], 'On place en 476 la fin de l’Antiquité et le début du Moyen Âge.'],
  ['epoque-actuelle', [7, 8], 'Dans quelle période vivons-nous ?', ['l’époque contemporaine', 'les Temps modernes', 'l’Antiquité'], 'L’époque contemporaine a commencé avec la Révolution française, en 1789.'],
  ['traces', [7, 8], 'Laquelle de ces choses est une trace du passé ?', ['un vieux château', 'un nuage', 'un arc-en-ciel'], 'Monuments, objets, lettres, photos : ces traces aident à connaître le passé.'],

  // ------------------------------------------------------------ CE2
  ['paleolithique', [8, 9], 'Au Paléolithique, les humains se déplaçaient souvent. On dit qu’ils étaient…', ['nomades', 'sédentaires', 'agriculteurs'], 'Ils suivaient les animaux qu’ils chassaient. Ils n’avaient pas de village fixe.'],
  ['neolithique', [8, 9], 'Au Néolithique, les humains sont devenus sédentaires. Que cela veut-il dire ?', ['ils vivent au même endroit', 'ils voyagent sans cesse', 'ils vivent sur l’eau'], 'Ils cultivent la terre et élèvent des animaux : ils s’installent dans des villages.'],
  ['otzi', [8, 9], 'Ötzi, un homme du Néolithique, a été retrouvé en 1991. Où était-il ?', ['dans la glace des Alpes', 'dans une pyramide', 'au fond d’un lac'], 'La glace l’a conservé plus de 5000 ans, avec ses vêtements et ses outils.'],
  ['auguste', [8, 9], 'Qui fut le premier empereur romain ?', ['Auguste', 'Vercingétorix', 'Clovis'], 'Auguste devient empereur en 27 avant Jésus-Christ, après Jules César.'],
  ['thermes', [8, 9], 'Où les Romains allaient-ils se laver et se détendre ?', ['aux thermes', 'au forum', 'à l’amphithéâtre'], 'Les thermes étaient des bains publics, avec de l’eau chaude et de l’eau froide.'],
  ['amphitheatre', [8, 9], 'Dans quel bâtiment romain voyait-on les combats de gladiateurs ?', ['l’amphithéâtre', 'les thermes', 'l’aqueduc'], 'Il y en a encore un très beau à Nîmes. On l’appelle aussi « les arènes ».'],
  ['hugues-capet', [8, 9], 'Quel roi, choisi en 987, est l’ancêtre d’une longue famille de rois ?', ['Hugues Capet', 'Louis XIV', 'Jules César'], 'Hugues Capet est élu roi en 987. Les Capétiens agrandissent peu à peu le royaume.'],
  ['sacre', [8, 9], 'Dans quelle ville la plupart des rois de France étaient-ils sacrés ?', ['Reims', 'Marseille', 'Bordeaux'], 'Le sacre avait lieu dans la cathédrale de Reims. Le roi y recevait sa couronne.'],
  ['philippe-auguste', [8, 9], 'Quel roi a gagné la bataille de Bouvines, en 1214 ?', ['Philippe Auguste', 'François Ier', 'Louis XVI'], 'Philippe Auguste a beaucoup agrandi le royaume de France.'],
  ['alienor', [8, 9], 'Aliénor d’Aquitaine a été reine de France, puis reine de quel pays ?', ['l’Angleterre', 'l’Égypte', 'la Russie'], 'Elle épouse d’abord le roi de France, puis le futur roi d’Angleterre.'],
  ['blanche-castille', [8, 9], 'Qui a gouverné le royaume quand Louis IX était encore un enfant ?', ['sa mère, Blanche de Castille', 'Jeanne d’Arc', 'Aliénor d’Aquitaine'], 'Louis IX, dit Saint Louis, avait 12 ans : sa mère a gouverné pour lui.'],
  ['cent-ans', [8, 9], 'La guerre de Cent Ans opposait la France et…', ['l’Angleterre', 'l’Espagne', 'l’Italie'], 'Elle a duré de 1337 à 1453, avec des trêves : plus de cent ans !'],

  // ------------------------------------------------------------ CM1
  ['seigneurie', [9, 10], 'Au Moyen Âge, comment appelle-t-on les terres d’un seigneur ?', ['la seigneurie', 'la mairie', 'la région'], 'Les paysans y travaillent et donnent au seigneur une partie des récoltes.'],
  ['roman-gothique', [9, 10], 'Grandes fenêtres, vitraux et murs très hauts : c’est l’art…', ['gothique', 'préhistorique', 'romain'], 'Les églises romanes, plus anciennes, ont des murs épais et de petites fenêtres.'],
  ['chambord', [9, 10], 'Quel roi a fait construire le château de Chambord ?', ['François Ier', 'Louis XVI', 'Hugues Capet'], 'François Ier aimait les arts. Il a fait venir Léonard de Vinci en France.'],
  ['magellan', [9, 10], 'En 1519, quel navigateur part pour ce qui sera le premier tour du monde ?', ['Magellan', 'Christophe Colomb', 'Jacques Cartier'], 'Magellan meurt en route. Un de ses bateaux termine le tour du monde en 1522.'],
  ['edit-nantes', [9, 10], 'Quel roi signe l’édit de Nantes, en 1598 ?', ['Henri IV', 'Louis XIV', 'François Ier'], 'Ce texte permet aux protestants de pratiquer leur religion : il ramène la paix.'],
  ['traite', [9, 10], 'Comment appelle-t-on l’achat et la vente d’êtres humains réduits en esclavage ?', ['la traite', 'la croisade', 'la récolte'], 'Des millions d’Africains ont été déportés de force en Amérique pour y travailler.'],
  ['absolu', [9, 10], 'Louis XIV décidait seul de tout. On dit que c’était un roi…', ['absolu', 'élu', 'prisonnier'], 'Dans une monarchie absolue, le roi a tous les pouvoirs.'],
  ['privileges', [9, 10], 'Que décide-t-on dans la nuit du 4 août 1789 ?', ['la fin des privilèges', 'le retour de l’Empire', 'la construction de Versailles'], 'La noblesse et le clergé ne sont plus au-dessus des autres.'],
  ['marche-femmes', [9, 10], 'En octobre 1789, des milliers de femmes marchent de Paris à Versailles. Que veulent-elles ?', ['du pain', 'des bijoux', 'des bateaux'], 'Le pain manquait. Elles ramènent le roi et sa famille à Paris.'],

  // ------------------------------------------------------------ CM2
  ['republique-1792', [10, 10], 'Que se passe-t-il en France en septembre 1792 ?', ['la République est proclamée', 'Louis XIV devient roi', 'la tour Eiffel est construite'], 'Il n’y a plus de roi : c’est la Première République.'],
  ['code-civil', [10, 10], 'Quel recueil de lois Napoléon fait-il publier en 1804 ?', ['le Code civil', 'le Code de la route', 'l’édit de Nantes'], 'Le Code civil donne les mêmes lois à tout le pays. Il existe encore, modifié.'],
  ['abolition-1848', [10, 10], 'Qu’est-ce que la France abolit pour toujours en 1848 ?', ['l’esclavage', 'l’école', 'le mariage'], 'Aboli en 1794, puis rétabli par Napoléon, il est supprimé en 1848 avec Schœlcher.'],
  ['suffrage-1848', [10, 10], 'En 1848, qui obtient le droit de vote en France ?', ['tous les hommes adultes', 'toutes les femmes', 'les enfants'], 'On parle de suffrage « universel », mais les femmes devront attendre 1944.'],
  ['stephenson', [10, 10], 'Quelle machine à vapeur, sur des rails, a transformé les voyages au XIXe siècle ?', ['la locomotive', 'la bicyclette', 'l’avion'], 'L’Anglais George Stephenson a construit des locomotives célèbres.'],
  ['laicite-1905', [10, 10], 'Que sépare la loi de 1905 ?', ['les Églises et l’État', 'la France et l’Espagne', 'les filles et les garçons'], 'C’est la laïcité : l’État est neutre, et chacun est libre de croire ou non.'],
  ['poilus', [10, 10], 'Comment surnommait-on les soldats français de la Première Guerre mondiale ?', ['les poilus', 'les mousquetaires', 'les gladiateurs'], 'Ils ont vécu dans les tranchées, dans la boue et le froid, de 1914 à 1918.'],
  ['18-juin', [10, 10], 'Qui appelle les Français à continuer le combat, à la radio, le 18 juin 1940 ?', ['le général de Gaulle', 'Napoléon', 'Jules Ferry'], 'Il parle depuis Londres, à la radio anglaise : c’est l’appel du 18 juin.'],
  ['jean-moulin', [10, 10], 'Qui a réuni les mouvements de la Résistance pendant la Seconde Guerre mondiale ?', ['Jean Moulin', 'Louis Pasteur', 'Gustave Eiffel'], 'Arrêté en 1943, il est mort sans trahir ses camarades. On l’honore au Panthéon.'],
  ['debarquement', [10, 10], 'Où les Alliés débarquent-ils le 6 juin 1944 ?', ['en Normandie', 'en Alsace', 'en Corse'], 'Ce débarquement aide à libérer la France, puis l’Europe, de l’armée nazie.'],
  ['rome-1957', [10, 10], 'En 1957, six pays signent le traité de Rome. Que construisent-ils ensemble ?', ['l’Europe', 'la tour Eiffel', 'un empire romain'], 'France, Allemagne, Italie, Belgique, Pays-Bas et Luxembourg : les six fondateurs.'],
  ['cinquieme', [10, 10], 'Dans quelle République vivons-nous depuis 1958 ?', ['la Cinquième', 'la Première', 'la Troisième'], 'La Ve République a été fondée avec le général de Gaulle.'],
].map(([id, ages, prompt, choices, explain]) => ({ id: `hist-prog-${id}`, subject: 'histoire', ages, type: 'choice', prompt, choices, answer: choices[0], explain }));

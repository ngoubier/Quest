// QUESTIONS LIÉES AUX LIEUX DU JEU — un habitant les pose dans le monde qui leur correspond :
//   'antiquite' (histoire)   : Clio, au Labyrinthe des Mille Portes
//   'deserts'   (géographie) : Idris, au Désert des Mirages
//   'mer'       (sciences)   : Océane, sur la plage des Marées
// Elles font aussi partie de la banque générale : partout ailleurs, elles sortent avec leur matière.
// Une question à choix par ligne : [identifiant, âges, question, choix (la bonne réponse d'abord), explication].

const THEMES = {
  antiquite: ['histoire', [
    ['minotaure', [6, 8], 'Dans la légende grecque, quel monstre vivait dans le Labyrinthe ?', ['le Minotaure', 'un dragon', 'une licorne'], 'Le Minotaure avait un corps d’homme et une tête de taureau.'],
    ['bouclier', [6, 7], 'Dans l’Antiquité, avec quoi les soldats se protégeaient-ils des flèches ?', ['un bouclier', 'un parapluie', 'un coussin'], 'Les soldats grecs et romains portaient un bouclier et un casque.'],
    ['char', [6, 7], 'Quel animal tirait les chars de course des Romains ?', ['le cheval', 'le chat', 'la poule'], 'Un char de course était souvent tiré par quatre chevaux.'],
    ['bandelettes', [6, 8], 'Dans l’Égypte ancienne, comment appelle-t-on un corps entouré de bandelettes ?', ['une momie', 'un fantôme', 'une statue'], 'Les Égyptiens voulaient conserver le corps pour une autre vie après la mort.'],
    ['chat', [6, 8], 'Quel animal de la maison était très respecté dans l’Égypte ancienne ?', ['le chat', 'le hamster', 'le poisson rouge'], 'La déesse égyptienne Bastet avait une tête de chat.'],
    ['archeologue', [6, 8], 'Que cherchent les archéologues en creusant le sol ?', ['des traces du passé', 'des bonbons', 'des nuages'], 'Vases, outils, murs, os : ces traces racontent la vie d’autrefois.'],
    ['sablier', [6, 8], 'Quel objet mesure le temps avec du sable qui coule ?', ['un sablier', 'une boussole', 'une balance'], 'Quand tout le sable est descendu, on retourne le sablier.'],
    ['ariane', [7, 9], 'Dans la légende, que donne Ariane à Thésée pour ressortir du Labyrinthe ?', ['une bobine de fil', 'une carte', 'une lampe'], 'Thésée déroule le fil en entrant et le suit pour revenir.'],
    ['cadran', [7, 9], 'Dans l’Antiquité, quel objet donnait l’heure grâce au Soleil ?', ['le cadran solaire', 'le réveil', 'la montre'], 'L’ombre d’une tige se déplace sur le cadran et montre l’heure.'],
    ['gladiateur', [7, 9], 'Comment appelait-on un combattant dans les arènes romaines ?', ['un gladiateur', 'un mousquetaire', 'un chevalier'], 'Les gladiateurs se battaient devant le public, par exemple au Colisée.'],
    ['papyrus', [8, 10], 'Avec quelle plante les Égyptiens fabriquaient-ils des feuilles pour écrire ?', ['le papyrus', 'le blé', 'la vigne'], 'Le papyrus pousse au bord du Nil. Notre mot « papier » vient de lui.'],
    ['olympiques', [8, 10], 'Quels jeux sportifs sont nés dans la Grèce antique ?', ['les Jeux olympiques', 'la Coupe du monde', 'le Tour de France'], 'Ils avaient lieu à Olympie, tous les quatre ans.'],
    ['latin', [8, 10], 'Quelle langue parlaient les Romains ?', ['le latin', 'l’anglais', 'l’italien'], 'Le français vient en grande partie du latin.'],
    ['parthenon', [9, 10], 'Dans quelle ville se trouve le Parthénon, un temple de la Grèce antique ?', ['Athènes', 'Rome', 'Paris'], 'Il était dédié à la déesse Athéna, qui a donné son nom à la ville.'],
    ['aqueduc', [9, 10], 'À quoi servait un aqueduc romain ?', ['à apporter l’eau en ville', 'à garder les lions', 'à ranger le blé'], 'Le pont du Gard, en France, faisait partie d’un aqueduc.'],
    ['chiffre-x', [9, 10], 'Quel nombre les Romains écrivaient-ils « X » ?', ['10', '5', '100'], 'En chiffres romains : I = 1, V = 5, X = 10, C = 100.'],
    ['zeus', [9, 10], 'Qui était le roi des dieux dans la Grèce antique ?', ['Zeus', 'Poséidon', 'Hercule'], 'Zeus lançait la foudre. Les Romains l’appelaient Jupiter.'],
    ['forum', [10, 10], 'Comment s’appelait la grande place au centre d’une ville romaine ?', ['le forum', 'le donjon', 'la pyramide'], 'On venait au forum pour le marché, la politique et les discussions.'],
  ]],
  deserts: ['geographie', [
    ['chameau', [6, 7], 'Quel animal du désert a une ou deux bosses sur le dos ?', ['le chameau', 'le cheval', 'la girafe'], 'Le chameau a deux bosses. Son cousin le dromadaire en a une seule.'],
    ['eau', [6, 7], 'Dans un désert, qu’est-ce qui manque le plus ?', ['l’eau', 'le sable', 'le soleil'], 'Un désert est un endroit où il ne pleut presque jamais.'],
    ['dune', [6, 8], 'Comment appelle-t-on une colline de sable ?', ['une dune', 'une vague', 'un volcan'], 'C’est le vent qui pousse le sable et forme les dunes.'],
    ['oasis', [6, 8], 'Comment appelle-t-on un endroit du désert où il y a de l’eau et des arbres ?', ['une oasis', 'une île', 'une forêt'], 'L’eau vient du sous-sol. On y fait pousser des palmiers et des légumes.'],
    ['froid', [6, 8], 'Où fait-il le plus froid ?', ['au pôle Sud', 'dans le désert du Sahara', 'sur une plage en été'], 'L’Antarctique, autour du pôle Sud, est la région la plus froide du monde.'],
    ['datte', [6, 8], 'Quel arbre des oasis donne des dattes ?', ['le palmier', 'le sapin', 'le chêne'], 'Les dattes poussent en grappes, tout en haut du palmier dattier.'],
    ['habits', [6, 8], 'Dans le désert, comment se protège-t-on du soleil et du sable ?', ['avec un foulard et des habits longs', 'avec un maillot de bain', 'avec des bottes de ski'], 'Les habits longs et légers protègent la peau des brûlures.'],
    ['cactus', [7, 9], 'Quelle plante piquante garde de l’eau dans sa tige ?', ['le cactus', 'la tulipe', 'le lierre'], 'Ses épines remplacent les feuilles : il perd ainsi moins d’eau.'],
    ['nuit', [7, 9], 'Dans le désert du Sahara, comment est la nuit ?', ['bien plus froide que la journée', 'aussi chaude que la journée', 'toujours pluvieuse'], 'Sans nuages pour la retenir, la chaleur s’échappe vite la nuit.'],
    ['nomades', [8, 10], 'Comment appelle-t-on les gens qui se déplacent avec leurs troupeaux ?', ['des nomades', 'des citadins', 'des marins'], 'Les Touaregs, au Sahara, sont un peuple de tradition nomade.'],
    ['sahara', [8, 10], 'Quel est le plus grand désert chaud du monde ?', ['le Sahara', 'le Kalahari', 'le Namib'], 'Le Sahara est plus de dix fois plus grand que la France.'],
    ['climat', [8, 10], 'Comment appelle-t-on le temps qu’il fait d’habitude dans une région ?', ['le climat', 'le relief', 'la marée'], 'La météo change chaque jour. Le climat se mesure sur de longues années.'],
    ['mirage', [8, 10], 'Dans le désert, qu’est-ce qu’un mirage ?', ['une image trompeuse', 'une tempête', 'un village'], 'L’air très chaud dévie la lumière : on croit voir de l’eau au loin.'],
    ['mediterraneen', [9, 10], 'Quel climat a des étés chauds et secs, comme à Marseille ?', ['le climat méditerranéen', 'le climat polaire', 'le climat océanique'], 'Il doit son nom à la mer Méditerranée.'],
    ['oceanique', [9, 10], 'Quel climat est doux et humide, comme à Brest ?', ['le climat océanique', 'le climat désertique', 'le climat polaire'], 'L’océan Atlantique adoucit les hivers et apporte la pluie.'],
    ['equatorial', [9, 10], 'Quel paysage trouve-t-on souvent près de l’équateur ?', ['la forêt tropicale', 'la banquise', 'la forêt de sapins'], 'Il y fait chaud et il y pleut beaucoup : les plantes poussent toute l’année.'],
    ['gobi', [9, 10], 'Sur quel continent se trouve le désert de Gobi ?', ['l’Asie', 'l’Afrique', 'l’Océanie'], 'Il s’étend en Chine et en Mongolie. L’hiver, il y fait très froid.'],
    ['antarctique', [10, 10], 'Quel continent est un immense désert de glace ?', ['l’Antarctique', 'l’Europe', 'l’Afrique'], 'Il y tombe très peu de neige : c’est un désert, même couvert de glace.'],
  ]],
  mer: ['sciences', [
    ['pieuvre', [6, 7], 'Combien de bras a une pieuvre ?', ['8', '4', '6'], 'La pieuvre a huit bras, couverts de ventouses.'],
    ['crabe', [6, 7], 'Quel animal de la plage a des pinces et marche de côté ?', ['le crabe', 'la mouette', 'la moule'], 'Ses pattes se plient sur le côté : il avance plus vite ainsi.'],
    ['requin', [6, 7], 'Quel poisson a plusieurs rangées de dents pointues ?', ['le requin', 'le poisson rouge', 'la sardine'], 'Quand une dent tombe, une autre prend sa place.'],
    ['tortue', [6, 8], 'Quel animal marin a une carapace et pond ses œufs dans le sable ?', ['la tortue de mer', 'le dauphin', 'la méduse'], 'Dès qu’ils sortent du sable, les bébés tortues courent vers la mer.'],
    ['maree', [6, 8], 'Comment s’appelle le mouvement de la mer qui monte et qui descend ?', ['la marée', 'la tempête', 'la cascade'], 'À marée basse, la plage est grande. À marée haute, la mer la recouvre.'],
    ['baleine-bleue', [6, 8], 'Quel est le plus gros animal du monde ?', ['la baleine bleue', 'l’éléphant', 'la girafe'], 'Une baleine bleue peut mesurer 30 mètres et peser autant que 25 éléphants.'],
    ['etoile', [6, 8], 'Combien de bras a le plus souvent une étoile de mer ?', ['5', '2', '8'], 'Si elle perd un bras, il peut repousser.'],
    ['branchies', [7, 9], 'Avec quoi les poissons respirent-ils sous l’eau ?', ['avec des branchies', 'avec des poumons', 'avec leurs nageoires'], 'Les branchies prennent l’oxygène qui se trouve dans l’eau.'],
    ['dauphin', [7, 9], 'Le dauphin est…', ['un mammifère', 'un poisson', 'un reptile'], 'Il respire de l’air avec des poumons et allaite ses petits.'],
    ['huitre', [7, 9], 'Quel animal peut fabriquer une perle ?', ['l’huître', 'le crabe', 'l’hippocampe'], 'Elle entoure de nacre un petit intrus entré dans sa coquille.'],
    ['abysses', [8, 10], 'Comment appelle-t-on les zones les plus profondes des océans ?', ['les abysses', 'les marais', 'les falaises'], 'Il y fait froid et tout noir. Certains poissons y fabriquent leur lumière.'],
    ['corail', [8, 10], 'Qu’est-ce que le corail ?', ['un groupe de petits animaux', 'une plante', 'une pierre'], 'Ces animaux, les polypes, construisent des squelettes de calcaire : les récifs.'],
    ['lune', [8, 10], 'Qu’est-ce qui provoque surtout les marées ?', ['l’attraction de la Lune', 'le vent', 'les gros poissons'], 'La Lune attire l’eau des océans. Le Soleil aussi, mais moins fort.'],
    ['plastique', [8, 10], 'Quel déchet reste le plus longtemps dans la mer ?', ['une bouteille en plastique', 'une peau de banane', 'une feuille d’arbre'], 'Le plastique met des centaines d’années à se casser en tout petits morceaux.'],
    ['plancton', [9, 10], 'Comment appelle-t-on les minuscules êtres vivants qui flottent dans la mer ?', ['le plancton', 'le gravier', 'le corail'], 'Beaucoup d’animaux marins se nourrissent de plancton.'],
    ['noir', [9, 10], 'Pourquoi fait-il noir au fond des océans ?', ['la lumière du Soleil n’y arrive pas', 'il y fait toujours nuit', 'l’eau y est sale'], 'L’eau absorbe la lumière : après 1 000 mètres, il n’y en a plus.'],
    ['baleine-krill', [9, 10], 'Que mange surtout la baleine bleue ?', ['de minuscules crevettes', 'des requins', 'des tortues'], 'Elle avale des tonnes de krill, en filtrant l’eau avec ses fanons.'],
    ['part-eau', [10, 10], 'Quelle part de la surface de la Terre est couverte par les mers et les océans ?', ['environ 70 %', 'environ 30 %', 'environ 10 %'], 'C’est pour cela qu’on appelle la Terre « la planète bleue ».'],
  ]],
};

export const QUESTIONS_LIEUX = Object.entries(THEMES).flatMap(([theme, [subject, rows]]) =>
  rows.map(([id, ages, prompt, choices, explain]) => ({ id: `lieu-${theme}-${id}`, subject, theme, ages, type: 'choice', prompt, choices, answer: choices[0], explain })),
);

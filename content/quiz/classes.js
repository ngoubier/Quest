// UNE MARCHE DE PLUS PAR CLASSE : dans chaque thème du mode Quiz, chaque classe découvre des questions
// que la classe d'avant n'avait pas (vérifié par tests/practice.test.js). Ici, celles qui manquaient.
// [thème, âges, question, [bonne réponse, mauvaises...], explication, image?] ; le thème est celui de qcm.js.

const LIST = {
  francais: [
    ['images', [10, 10], 'Comment s’écrit le nom de cet oiseau ?', ['paon', 'pan', 'paont'], 'Un paon : le « o » ne s’entend pas.', '🦚'],
    ['images', [10, 10], 'Comment s’écrit le nom de cet instrument ?', ['trompette', 'trompète', 'tronpette'], 'Devant un « p », on écrit « m » : trompette.', '🎺'],
    ['images', [10, 10], 'Comment s’écrit le nom de cet objet ?', ['boussole', 'bousole', 'boussolle'], 'Deux « s » pour faire le son « ss » entre deux voyelles, et un seul « l ».', '🧭'],
    ['images', [10, 10], 'Comment s’écrit le nom de cet animal ?', ['dauphin', 'dofin', 'dauphain'], 'Un dauphin : « au », puis « ph », puis « in ».', '🐬'],
    ['images', [10, 10], 'Comment s’écrit le nom de cet animal ?', ['éléphant', 'éléfant', 'éléphand'], 'Le son « f » s’écrit « ph », et il y a un « t » muet : éléphant.', '🐘'],
    ['homophones', [7, 8], 'Complète : « Le chat ... noir. »', ['est', 'et', 'ai'], 'On peut dire « était » : le chat était noir. C’est donc le verbe être.'],
    ['homophones', [9, 10], 'Complète : « ... enfants jouent dehors. »', ['Leurs', 'Leur', 'L’heure'], '« Leurs » prend un « s » devant un nom au pluriel : leurs enfants.'],
    ['homophones', [9, 10], 'Complète : « Je ne sais pas ... tu vas. »', ['où', 'ou', 'août'], '« Où » avec un accent parle d’un lieu.'],
    ['sons', [8, 9], 'Dans quel mot le « g » se prononce-t-il comme un « j » ?', ['girafe', 'gâteau', 'guitare'], 'Devant « e » et « i », le « g » fait « j ».'],
    ['sons', [9, 10], 'Dans quel mot « ch » se prononce-t-il « k » ?', ['chorale', 'chemise', 'machine'], 'Chorale, orchestre, écho : ces mots viennent du grec.'],
    ['sons', [9, 10], 'Combien de syllabes entend-on dans « crocodile » ?', ['3', '4', '5'], 'Cro-co-dile : le « e » de la fin ne s’entend pas.'],
    ['sons', [10, 10], 'Quel mot vient en dernier dans le dictionnaire ?', ['transporter', 'transformer', 'transparent'], 'Dans l’ordre : transformer, transparent, transporter. On compare lettre par lettre.'],
    ['sons', [10, 10], 'Dans quel mot le « x » se prononce-t-il « gz » ?', ['examen', 'taxi', 'texte'], 'Examen se dit « egzamen ». Dans taxi et texte, on entend « ks ».'],
    ['sons', [10, 10], 'Dans quel mot la dernière lettre s’entend-elle ?', ['ours', 'souris', 'tapis'], 'On entend le « s » à la fin de « ours ». Dans souris et tapis, il est muet.'],
    ['grammaire', [9, 10], 'Dans « Le chien de Léa dort », quel est le sujet du verbe ?', ['Le chien de Léa', 'Léa', 'dort'], 'Qui est-ce qui dort ? Le chien de Léa.'],
  ],
  histoire: [
    ['prehistoire', [9, 9], 'Quelle période vient juste après le Paléolithique ?', ['le Néolithique', 'le Moyen Âge', 'la Renaissance'], 'Paléolithique : pierre taillée. Néolithique : agriculture et élevage.'],
    ['prehistoire', [9, 9], 'Quelle espèce humaine a vécu en Europe avant et avec Homo sapiens ?', ['Néandertal', 'les Gaulois', 'les Vikings'], 'L’homme de Néandertal a disparu il y a environ 40 000 ans.'],
    ['prehistoire', [9, 9], 'Comment appelle-t-on un grand bloc de pierre dressé, comme à Carnac ?', ['un menhir', 'une pyramide', 'un donjon'], 'Les menhirs de Carnac ont été dressés au Néolithique.'],
    ['prehistoire', [9, 9], 'Quel métier consiste à fouiller le sol pour étudier le passé ?', ['archéologue', 'astronome', 'géomètre'], 'L’archéologue étudie les traces laissées par les humains.'],
    ['antiquite', [10, 10], 'Quel nombre les Romains écrivaient-ils « XIV » ?', ['14', '16', '24'], 'X = 10, et IV = 5 − 1 = 4. En tout : 14.'],
    ['antiquite', [10, 10], 'Quelle année est la plus ancienne ?', ['52 avant Jésus-Christ', '27 avant Jésus-Christ', '14 après Jésus-Christ'], 'Avant Jésus-Christ, les années se comptent à l’envers.'],
    ['antiquite', [10, 10], 'Dans quelle cité grecque la démocratie est-elle née ?', ['Athènes', 'Rome', 'Alexandrie'], 'À Athènes, les citoyens votaient. Les femmes et les esclaves n’en avaient pas le droit.'],
    ['antiquite', [10, 10], 'Quelle était la capitale de la Gaule romaine, aujourd’hui Lyon ?', ['Lugdunum', 'Lutèce', 'Massalia'], 'Lugdunum est devenue Lyon, Lutèce est devenue Paris, Massalia Marseille.'],
    ['moyen-age', [10, 10], 'En quelle année Jeanne d’Arc délivre-t-elle Orléans ?', ['1429', '1789', '800'], 'En 1429, pendant la guerre de Cent Ans.'],
    ['moyen-age', [10, 10], 'Quelle maladie a tué une grande partie des Européens vers 1348 ?', ['la peste noire', 'la grippe', 'la rougeole'], 'La peste noire a tué environ un Européen sur trois.'],
    ['rois', [10, 10], 'Quel roi a révoqué l’édit de Nantes en 1685 ?', ['Louis XIV', 'Henri IV', 'François Ier'], 'Henri IV l’avait signé en 1598, Louis XIV l’a supprimé.'],
    ['rois', [10, 10], 'Quel artiste italien François Ier a-t-il invité en France ?', ['Léonard de Vinci', 'Pablo Picasso', 'Claude Monet'], 'Léonard de Vinci a fini sa vie près d’Amboise, en 1519.'],
    ['rois', [10, 10], 'Quel ministre de Louis XIV a développé les manufactures ?', ['Colbert', 'Robespierre', 'Jules Ferry'], 'Colbert a soutenu les manufactures, comme celle des Gobelins.'],
    ['republique', [7, 9], 'Quel jour est la fête nationale française ?', ['le 14 juillet', 'le 25 décembre', 'le 1er janvier'], 'Le 14 juillet rappelle 1789 et la fête de 1790.'],
    ['republique', [8, 10], 'Quelle est la devise de la République française ?', ['Liberté, Égalité, Fraternité', 'Un pour tous, tous pour un', 'Travail, Jeux, Repos'], 'On la lit sur les mairies et les écoles.'],
  ],
  geographie: [
    ['climats', [8, 10], 'Comment s’appelle la roche fondue qui sort d’un volcan ?', ['la lave', 'le cratère', 'la cendre'], 'Sous la terre, on l’appelle le magma. Dehors, c’est la lave.'],
    ['climats', [8, 10], 'Comment s’appelle l’ouverture en haut d’un volcan ?', ['le cratère', 'la cheminée', 'la caverne'], 'Le magma monte par la cheminée et sort par le cratère.'],
    ['climats', [8, 10], 'Comment s’appelle la roche fondue, tant qu’elle est sous la terre ?', ['le magma', 'la lave', 'le granit'], 'Il attend dans un réservoir, la chambre magmatique, à plusieurs kilomètres sous nos pieds.'],
    ['climats', [9, 10], 'Comment appelle-t-on l’endroit où un fleuve se jette dans la mer ?', ['l’embouchure', 'la source', 'la rive'], 'Le fleuve naît à la source et finit à l’embouchure.'],
    ['climats', [9, 10], 'Quel climat a des hivers froids et des étés chauds, comme à Strasbourg ?', ['le climat semi-continental', 'le climat océanique', 'le climat tropical'], 'Loin de la mer, les hivers sont plus froids et les étés plus chauds.'],
    ['climats', [9, 10], 'En montagne, quand on monte, la température…', ['baisse', 'augmente', 'ne change pas'], 'On perd environ 6 degrés tous les 1 000 mètres.'],
    ['climats', [9, 10], 'Comment appelle-t-on une grande étendue plate et basse ?', ['une plaine', 'un sommet', 'une falaise'], 'La plaine est plate. Un plateau est plat aussi, mais plus haut.'],
    ['climats', [10, 10], 'Pourquoi la température moyenne de la Terre augmente-t-elle ?', ['à cause des gaz à effet de serre', 'à cause de la Lune', 'à cause des vagues'], 'Le pétrole, le charbon et le gaz que l’on brûle réchauffent le climat.'],
  ],
  sciences: [
    ['mer', [10, 10], 'Qu’est-ce que le plancton ?', ['de minuscules êtres vivants qui flottent dans l’eau', 'une algue géante', 'un poisson des profondeurs'], 'Le plancton nourrit beaucoup d’animaux, même la baleine bleue.'],
    ['mer', [10, 10], 'Qu’est-ce qui provoque surtout les marées ?', ['l’attraction de la Lune', 'le vent', 'les bateaux'], 'La Lune, et un peu le Soleil, attirent l’eau des océans.'],
    ['corps', [8, 9], 'À quoi servent les os ?', ['à soutenir le corps', 'à digérer', 'à respirer'], 'Les os forment le squelette, qui nous tient debout.'],
    ['corps', [8, 9], 'Combien de dents a un enfant avec toutes ses dents de lait ?', ['20', '10', '32'], '20 dents de lait. Un adulte a jusqu’à 32 dents.'],
    ['corps', [10, 10], 'Où l’air que tu respires donne-t-il son oxygène au sang ?', ['dans les poumons', 'dans l’estomac', 'dans le cœur'], 'Dans les poumons, l’oxygène passe dans le sang.'],
    ['corps', [10, 10], 'Dans quel organe les aliments digérés passent-ils dans le sang ?', ['l’intestin grêle', 'les poumons', 'les reins'], 'Les nutriments traversent la paroi de l’intestin grêle.'],
    ['ciel', [7, 8], 'Quelle étoile éclaire la Terre pendant le jour ?', ['le Soleil', 'la Lune', 'Mars'], 'Le Soleil est une étoile. La Lune n’en est pas une.'],
    ['ciel', [7, 8], 'Que faut-il pour voir un arc-en-ciel ?', ['du soleil et de la pluie', 'de la neige et du vent', 'la nuit et la Lune'], 'La lumière du Soleil traverse les gouttes de pluie.'],
    ['ciel', [7, 8], 'De quoi sont faits les nuages ?', ['de petites gouttes d’eau', 'de fumée', 'de coton'], 'Ce sont des gouttelettes d’eau, ou de petits cristaux de glace.'],
    ['ciel', [8, 9], 'En combien de temps la Terre fait-elle un tour sur elle-même ?', ['environ un jour', 'environ un mois', 'environ un an'], 'C’est ce tour qui fait le jour et la nuit.'],
    ['ciel', [8, 9], 'Pourquoi voit-on la Lune briller ?', ['elle est éclairée par le Soleil', 'elle est en feu', 'elle a des lampes'], 'La Lune renvoie la lumière du Soleil.'],
    ['ciel', [8, 9], 'Avec quel instrument mesure-t-on la température de l’air ?', ['un thermomètre', 'une balance', 'une boussole'], 'Le thermomètre donne la température en degrés.'],
    ['plantes', [10, 10], 'Quel gaz les plantes prennent-elles dans l’air pour grandir ?', ['le dioxyde de carbone', 'l’hélium', 'la fumée'], 'Avec la lumière, l’eau et ce gaz, la plante fabrique sa matière.'],
    ['plantes', [10, 10], 'Que devient la fleur après la pollinisation ?', ['un fruit avec des graines', 'une racine', 'une feuille'], 'Le fruit contient les graines, qui donneront de nouvelles plantes.'],
  ],
  quotidien: [
    ['temps', [10, 10], 'Un film commence à 14 h 40 et dure 1 h 30. À quelle heure finit-il ?', ['16 h 10', '15 h 70', '15 h 10'], '14 h 40 + 1 h = 15 h 40, puis + 30 min = 16 h 10.'],
    ['temps', [10, 10], 'Il est midi à Paris. Quelle heure est-il à New York ?', ['6 h du matin', 'midi aussi', '6 h du soir'], 'Le Soleil s’y lève plus tard : il y a 6 heures de moins presque toute l’année.'],
    ['securite', [9, 10], 'Un camarade reçoit des messages méchants tous les jours. Que faire ?', ['en parler à un adulte', 'répondre des méchancetés', 'ne rien dire'], 'C’est du harcèlement. En France, le 3018 aide les enfants gratuitement.'],
    ['securite', [10, 10], 'Quel est le meilleur mot de passe ?', ['un mélange long de lettres, chiffres et signes', 'son prénom', '1234'], 'Plus il est long et mélangé, plus il est difficile à deviner.'],
    ['securite', [10, 10], 'Quelqu’un s’est brûlé la main. Que fait-on en premier ?', ['on passe la main sous l’eau tempérée', 'on met du beurre', 'on frotte'], 'On refroidit sous l’eau pendant au moins 10 minutes, et on appelle un adulte.'],
    ['securite', [10, 10], 'Quel numéro peut-on joindre par SMS si on ne peut pas parler ou entendre ?', ['le 114', 'le 100', 'le 3000'], 'Le 114 reçoit les SMS et prévient les secours.'],
    ['maison', [9, 10], 'Un pull à 20 € est à moitié prix. Combien coûte-t-il ?', ['10 €', '15 €', '5 €'], 'La moitié de 20, c’est 10.'],
    ['maison', [10, 10], 'Que veut dire « à consommer jusqu’au 12 mai » sur un yaourt ?', ['il faut le manger avant la fin du 12 mai', 'il est vendu à partir du 12 mai', 'il a été fabriqué le 12 mai'], 'C’est la date limite de consommation.'],
    ['maison', [10, 10], 'Une recette pour 4 personnes demande 200 g de farine. Et pour 8 personnes ?', ['400 g', '200 g', '208 g'], 'Deux fois plus de personnes : deux fois plus de farine.'],
    ['maison', [10, 10], 'Quel appareil consomme le plus d’électricité quand il marche ?', ['le four', 'une ampoule LED', 'un réveil'], 'Tout ce qui chauffe consomme beaucoup : four, radiateur, bouilloire.'],
  ],
  anglais: [
    ['mots', [7, 8], 'Comment dit-on « garçon » en anglais ?', ['boy', 'girl', 'man'], 'Un garçon : a boy. Une fille : a girl.'],
    ['mots', [7, 8], 'Comment dit-on « ami » en anglais ?', ['friend', 'family', 'father'], 'Mon ami : my friend.'],
    ['mots', [7, 8], 'Comment dit-on « maman » en anglais ?', ['mum', 'dad', 'baby'], 'Maman : mum. Papa : dad.'],
    ['nombres', [10, 10], 'Comment dit-on « 13 » en anglais ?', ['thirteen', 'thirty', 'three'], 'De 13 à 19, les nombres finissent par « teen ».'],
    ['nombres', [10, 10], 'Comment dit-on « 50 » en anglais ?', ['fifty', 'fifteen', 'five'], 'Les dizaines finissent par « ty » : fifty. Et 15 se dit « fifteen ».'],
  ],
};

const PREFIX = { maths: 'math', francais: 'fr', histoire: 'hist', geographie: 'geo', sciences: 'sci', quotidien: 'vq', anglais: 'en' };
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);

/** Transforme une liste { matière: [[thème, âges, question, réponses, explication, image?]] } en questions. */
export const build = (list, tag) => Object.entries(list).flatMap(([subject, rows]) => rows.map(([topic, ages, prompt, choices, explain, image]) => ({
  id: `${PREFIX[subject]}-${tag}-${topic}-${slug(choices[0])}`, subject, topic, ages, type: 'choice', prompt, choices, answer: choices[0], explain, ...(image && { image }),
})));

export const QUESTIONS_CLASSES = build(LIST, 'classe');

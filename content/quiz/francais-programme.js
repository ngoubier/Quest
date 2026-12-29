// FRANÇAIS — notions des programmes 2025 qui manquaient au jeu, de la grammaire du CP au passé simple du CM2.
// Repères (textes officiels, voir docs/04-programme-scolaire.md) :
//   CP  : masculin / féminin, singulier / pluriel, types de phrases, être et avoir au présent
//   CE1 : présent, imparfait, futur, passé composé d'être, avoir et des verbes en -er
//   CE2 : les mêmes temps pour faire, aller, dire, venir, pouvoir, voir, vouloir, prendre ; adverbe ; sens figuré
//   CM1 : 2e groupe, verbes en -cer, -ger, -yer ; négation au passé composé ; accord avec être
//   CM2 : passé simple, plus-que-parfait ; COD, COI, attribut, compléments circonstanciels ; phrase complexe
// Explications : 110 caractères au plus.

const C = (id, ages, prompt, choices, answer, explain) => ({ id: `prog-${id}`, subject: 'francais', ages, type: 'choice', prompt, choices, answer, explain });
// Conjugaison à écrire : l'orthographe compte, accents compris.
const V = (id, ages, prompt, answer, explain, accept) => ({ id: `prog-${id}`, subject: 'francais', ages, type: 'text', prompt, answer, accept, strictAccents: true, explain });

export const QUESTIONS_FRANCAIS_PROGRAMME = [
  // ------------------------------------------------------------ CP
  C('un-une-pomme', [6, 6], '… pomme', ['une', 'un', 'des'], 'une', 'On dit une pomme : c’est un mot féminin.'),
  C('un-une-velo', [6, 6], '… vélo', ['un', 'une', 'des'], 'un', 'On dit un vélo : c’est un mot masculin.'),
  C('pluriel-lapins', [6, 7], 'Il y en a plusieurs : deux …', ['lapins', 'lapin'], 'lapins', 'Il y en a deux : on ajoute un « s » au pluriel.'),
  C('petite-fille', [6, 7], 'Une … fille', ['petite', 'petit', 'petits'], 'petite', 'On dit une fille : c’est féminin. Petit devient petite.'),
  C('phrase-negative', [6, 7], 'Quelle phrase dit le contraire de « Il pleut » ?', ['Il ne pleut pas.', 'Il pleut beaucoup.', 'Pleut-il ?'], 'Il ne pleut pas.', 'Avec « ne … pas », la phrase dit non : c’est la forme négative.'),
  C('phrase-question', [6, 7], 'Quelle phrase pose une question ?', ['Où vas-tu ?', 'Tu vas au parc.', 'Va au parc !'], 'Où vas-tu ?', 'Une question se termine par un point d’interrogation.'),

  // ------------------------------------------------------------ CE1
  V('futur-chanter', [7, 9], 'Demain, je (chanter) … avec toi. (au futur)', 'chanterai', 'Chanter au futur : je chanterai, tu chanteras, il chantera.'),
  V('futur-jouer', [7, 9], 'Demain, ils (jouer) … au ballon. (au futur)', 'joueront', 'Au futur, avec « ils », le verbe finit par -ront : ils joueront.'),
  V('imparfait-etre', [7, 9], 'Avant, tu (être) … petit. (à l’imparfait)', 'étais', 'Être à l’imparfait : j’étais, tu étais, il était, nous étions, ils étaient.'),
  V('imparfait-avoir', [7, 9], 'Avant, elle (avoir) … un vélo rouge. (à l’imparfait)', 'avait', 'Avoir à l’imparfait : j’avais, tu avais, il avait, nous avions, ils avaient.'),
  V('pc-jouer', [7, 9], 'Hier, tu (jouer) … dehors. (au passé composé)', 'as joué', 'Passé composé : avoir au présent + joué. Tu as joué.'),
  V('pc-regarder', [7, 9], 'Hier, il (regarder) … un film. (au passé composé)', 'a regardé', 'Passé composé : avoir au présent + regardé. Il a regardé.'),
  C('temps-pc', [7, 9], '« J’ai mangé une pomme. » Quand cela se passe-t-il ?', ['avant (passé)', 'maintenant (présent)', 'plus tard (futur)'], 'avant (passé)', '« J’ai mangé » : c’est déjà fait. Le verbe est au passé composé.'),
  C('temps-chantera', [7, 8], '« Elle chantera. » Quand cela se passe-t-il ?', ['plus tard (futur)', 'maintenant (présent)', 'avant (passé)'], 'plus tard (futur)', '« Elle chantera » : ce n’est pas encore fait. Le verbe est au futur.'),
  C('infinitif-chantons', [7, 8], 'Quel est l’infinitif du verbe dans « nous chantons » ?', ['chanter', 'chanson', 'chantons'], 'chanter', 'L’infinitif est le nom du verbe : chanter.'),
  C('nom-propre', [7, 8], 'Lequel de ces mots est un nom propre ?', ['Marseille', 'ville', 'maison'], 'Marseille', 'Un nom propre désigne une personne ou un lieu précis, avec une majuscule.'),
  C('ordre', [7, 8], 'Quelle phrase donne un ordre ?', ['Range ta chambre.', 'Tu ranges ta chambre.', 'Ranges-tu ta chambre ?'], 'Range ta chambre.', 'Pour donner un ordre, on ne dit pas « tu » : Range ! C’est l’impératif.'),

  // ------------------------------------------------------------ CE2
  V('imparfait-aller', [8, 10], 'Avant, nous (aller) … à la mer. (à l’imparfait)', 'allions', 'Aller à l’imparfait : j’allais, tu allais, nous allions, ils allaient.'),
  V('imparfait-faire', [8, 10], 'Avant, il (faire) … du judo. (à l’imparfait)', 'faisait', 'Faire à l’imparfait : je faisais, tu faisais, il faisait. On écrit « fai- ».'),
  V('futur-faire', [8, 10], 'Demain, je (faire) … un gâteau. (au futur)', 'ferai', 'Faire au futur : je ferai, tu feras, il fera, nous ferons, ils feront.'),
  V('futur-voir', [8, 10], 'Demain, tu (voir) … la mer. (au futur)', 'verras', 'Voir au futur prend deux « r » : je verrai, tu verras, il verra.'),
  V('pc-prendre', [8, 10], 'Hier, tu (prendre) … le train. (au passé composé)', 'as pris', 'Prendre au passé composé : j’ai pris, tu as pris, il a pris.'),
  V('pc-faire', [8, 10], 'Hier, nous (faire) … un dessin. (au passé composé)', 'avons fait', 'Faire au passé composé : j’ai fait, tu as fait, nous avons fait.'),
  V('present-dire', [8, 10], 'Vous (dire) … la vérité. (au présent)', 'dites', 'Attention : vous dites, vous faites, vous êtes. Ces trois verbes n’ont pas -ez.'),
  V('present-voir', [8, 10], 'Ils (voir) … un oiseau. (au présent)', 'voient', 'Voir au présent : je vois, tu vois, il voit, nous voyons, ils voient.'),
  C('adverbe-phrase', [8, 9], 'Dans « Léa court vite », quel mot est un adverbe ?', ['vite', 'court', 'Léa'], 'vite', '« Vite » dit comment Léa court, et ne change jamais : c’est un adverbe.'),
  C('exclamative', [8, 9], 'Quelle phrase est exclamative ?', ['Quel beau château !', 'Le château est beau.', 'Le château est-il beau ?'], 'Quel beau château !', 'Une phrase exclamative montre une émotion et finit par « ! ».'),
  C('figure-lune', [8, 10], '« Être dans la lune », cela veut dire…', ['être distrait', 'voyager en fusée', 'dormir dehors'], 'être distrait', 'C’est une image : on parle de sens figuré.'),
  C('figure-pluie', [8, 10], '« Il pleut des cordes », cela veut dire…', ['il pleut très fort', 'des cordes tombent', 'il ne pleut plus'], 'il pleut très fort', 'Les cordes sont une image pour une grosse pluie : c’est le sens figuré.'),
  C('figure-propre', [8, 10], 'Dans quelle phrase « dévorer » est-il au sens figuré ?', ['Il dévore un livre.', 'Le lion dévore sa proie.', 'Il dévore son goûter.'], 'Il dévore un livre.', 'On ne mange pas un livre : on le lit très vite. C’est le sens figuré.'),
  C('niveau-langue', [8, 10], 'Quel mot est familier ?', ['une bagnole', 'une voiture', 'une automobile'], 'une bagnole', '« Bagnole » est familier : on le dit entre amis, pas dans une dictée.'),

  // ------------------------------------------------------------ CM1
  V('present-choisir', [9, 10], 'Nous (choisir) … un livre. (au présent)', 'choisissons', 'Verbes du 2e groupe, comme finir : nous finissons, nous choisissons.'),
  V('imparfait-finir', [9, 10], 'Avant, elle (finir) … toujours première. (à l’imparfait)', 'finissait', 'Finir à l’imparfait : je finissais, tu finissais, elle finissait.'),
  V('futur-grandir', [9, 10], 'L’an prochain, tu (grandir) … encore. (au futur)', 'grandiras', 'Grandir au futur : je grandirai, tu grandiras, il grandira.'),
  V('present-lancer', [9, 10], 'Nous (lancer) … la balle. (au présent)', 'lançons', 'Devant « o », le « c » prend une cédille pour garder le son [s] : nous lançons.'),
  V('present-nettoyer', [9, 10], 'Il (nettoyer) … la table. (au présent)', 'nettoie', 'Le « y » devient « i » devant un « e » muet : il nettoie.'),
  V('pc-venir', [9, 10], 'Hier, elles (venir) … à la maison. (au passé composé)', 'sont venues', 'Avec être, le participe s’accorde avec le sujet : elles sont venues.'),
  C('pc-accord-etre', [9, 10], 'Léa est … en vacances.', ['partie', 'parti', 'partis'], 'partie', 'Avec être, le participe s’accorde avec le sujet. Léa : féminin, partie.'),
  C('pc-negation', [9, 10], 'Mets « J’ai fini » à la forme négative.', ['Je n’ai pas fini.', 'Je n’ai fini pas.', 'J’ai ne pas fini.'], 'Je n’ai pas fini.', '« ne » et « pas » entourent l’auxiliaire avoir ou être : je n’ai pas fini.'),
  C('eleve-verbe', [9, 10], 'Dans quelle phrase « élève » est-il un verbe ?', ['Il élève des poules.', 'Cet élève est sage.', 'Une élève lit.'], 'Il élève des poules.', 'On peut dire « il élevait des poules » : il change avec le temps, c’est un verbe.'),
  C('noyau', [9, 10], 'Dans « le petit chat noir », quel est le nom noyau ?', ['chat', 'petit', 'noir'], 'chat', 'Le nom noyau est le mot principal : les autres mots parlent du chat.'),

  // ------------------------------------------------------------ CM2
  C('ps-chanter', [10, 10], 'Le roi (chanter) … toute la nuit. (au passé simple)', ['chanta', 'chantait', 'chantera'], 'chanta', 'Verbes en -er au passé simple : je chantai, tu chantas, il chanta, ils chantèrent.'),
  C('ps-marcher', [10, 10], 'Les soldats (marcher) … longtemps. (au passé simple)', ['marchèrent', 'marchaient', 'marcheront'], 'marchèrent', 'Verbes en -er au passé simple, avec « ils » : -èrent. Ils marchèrent.'),
  C('ps-etre', [10, 10], 'Ce jour-là, il (être) … très courageux. (au passé simple)', ['fut', 'était', 'sera'], 'fut', 'Être au passé simple : je fus, tu fus, il fut, nous fûmes, ils furent.'),
  C('ps-avoir', [10, 10], 'Soudain, elle (avoir) … une idée. (au passé simple)', ['eut', 'avait', 'aura'], 'eut', 'Avoir au passé simple : j’eus, tu eus, elle eut, nous eûmes, ils eurent.'),
  V('ps-prendre', [10, 10], 'Le chevalier (prendre) … son épée. (au passé simple)', 'prit', 'Prendre au passé simple : je pris, tu pris, il prit, ils prirent.'),
  V('ps-faire', [10, 10], 'Elle (faire) … un grand pas. (au passé simple)', 'fit', 'Faire au passé simple : je fis, tu fis, elle fit, ils firent.'),
  V('ps-venir', [10, 10], 'Un messager (venir) … au château. (au passé simple)', 'vint', 'Venir au passé simple : je vins, tu vins, il vint, ils vinrent.'),
  C('temps-ps', [10, 10], '« Le dragon ouvrit les yeux. » À quel temps est le verbe ?', ['passé simple', 'imparfait', 'présent'], 'passé simple', 'Le passé simple raconte une action courte du passé, surtout dans les contes.'),
  V('pqp-manger', [10, 10], 'Nous (manger) … avant ton arrivée. (au plus-que-parfait)', 'avions mangé', 'Plus-que-parfait : avoir à l’imparfait + mangé. Nous avions mangé.'),
  V('pqp-finir', [10, 10], 'Il (finir) … son travail avant midi. (au plus-que-parfait)', 'avait fini', 'Plus-que-parfait : avoir à l’imparfait + fini. Il avait fini.'),
  C('temps-pqp', [10, 10], '« Elle avait perdu sa clé. » À quel temps est le verbe ?', ['plus-que-parfait', 'passé composé', 'imparfait'], 'plus-que-parfait', 'Avoir à l’imparfait + perdu : c’est le plus-que-parfait.'),
  C('coi', [10, 10], 'Dans « Il parle à sa sœur », « à sa sœur » est…', ['le COI', 'le COD', 'le sujet'], 'le COI', 'Il parle à qui ? Il y a « à » : c’est un complément d’objet indirect.'),
  C('cod', [10, 10], 'Dans « Zoé lit un conte », « un conte » est…', ['le COD', 'le COI', 'l’attribut du sujet'], 'le COD', 'Zoé lit quoi ? Un conte. Sans « à » ni « de » : c’est un complément d’objet direct.'),
  C('attribut', [10, 10], 'Dans « Le ciel est bleu », « bleu » est…', ['l’attribut du sujet', 'le COD', 'un adverbe'], 'l’attribut du sujet', 'Après le verbe être, « bleu » dit comment est le sujet : c’est son attribut.'),
  C('cc-lieu', [10, 10], 'Dans « Il dort sous un arbre », « sous un arbre » indique…', ['le lieu', 'le temps', 'la cause'], 'le lieu', 'Il dort où ? Sous un arbre : c’est un complément circonstanciel de lieu.'),
  C('cc-temps', [10, 10], 'Quel est le complément de temps dans « Hier, Tom a vu un lion au zoo » ?', ['Hier', 'un lion', 'au zoo'], 'Hier', 'Tom a vu un lion quand ? Hier. « Au zoo » dit où : c’est le lieu.'),
  C('preposition', [10, 10], 'Lequel de ces mots est une préposition ?', ['sans', 'il', 'grand'], 'sans', 'À, dans, par, pour, en, vers, avec, de, sans, sous, sur… sont des prépositions.'),
  C('phrase-complexe', [10, 10], 'Quelle phrase est complexe ?', ['Il rentre car il pleut.', 'Il rentre chez lui.', 'Le petit chat noir dort.'], 'Il rentre car il pleut.', 'Deux verbes conjugués, rentre et pleut : c’est une phrase complexe.'),
];

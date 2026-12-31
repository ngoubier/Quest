// LA QUÊTE D'ALIA — SYLVELUNE, le royaume des elfes : un monde de magie, à côté des six pierres.
// Il s'ouvre avec trois pierres et n'est jamais obligatoire. Nouvel objet : la baguette d'étoile, et son premier sort, Croissance
// (gameplay/objects/magic.js). Étape 1 : le village et la rivière. Étape 2 : la tour d'Ondin le sorcier (carte `sylve_tour`), le sort
// Lévitation (levitation.js), les potions que l'on mesure soi-même (potions.js, ui/brew.js), la licorne Étoile que l'on monte
// (actors/riding.js) et sa flûte. La carte est déjà à sa taille définitive : la changer déplacerait ce que les parties ont mémorisé.
import { callMount, castSpell, drinkLynx } from '../../gameplay/index.js';
import { FEATHER_RECIPE, MARAIS_ITEMS, MARAIS_MAPS, MARAIS_QUESTS } from './sylve-marais.js'; // étape 3
import { ILES_ITEMS, ILES_MAPS, ILES_QUESTS, PHENIX, STONE_RECIPE } from './sylve-iles.js'; // étape 4
import { CORBIN_HOME, MALOMBRE_HOME, QUEEN_TOUR, TOUR_ITEMS, TOUR_MAPS, TOUR_QUESTS } from './sylve-tour.js'; // étape 5
import { VOL_QUESTS } from './sylve-vol.js';
import { MINUSCULE_QUESTS } from './sylve-minuscule.js';
import { DAUPHIN_MAPS, DAUPHIN_QUESTS } from './sylve-dauphin.js';
import { ARBRES_QUESTS } from './sylve-arbres.js';
import { CITE_QUESTS } from './sylve-cite.js';
import { LIVRE_QUESTS } from './sylve-livre.js';
import { GEANT_QUESTS } from './sylve-geant.js';
import { MAISON_QUESTS } from './sylve-maison.js';
import { FORET_QUESTS } from './sylve-foret.js';
import { OMBRES_QUESTS } from './sylve-ombres.js';

export const SYLVE_ITEMS = {
  spell_grow: {
    icon: 'spell_grow',
    name: 'baguette d’étoile',
    description: 'Lance le sort Croissance ({b:item}) : il fait pousser les plantes magiques.',
    role: 'Fait pousser les plantes magiques',
    family: 'magic',
    quest: true,
    tool: (adv, hero) => castSpell(adv, hero, 'grow'),
  },
  spell_lift: {
    icon: 'spell_lift',
    name: 'baguette de plume',
    description: 'Lance le sort Lévitation ({b:item}) : il soulève les rochers gravés d’une plume et les livres envolés.',
    role: 'Soulève les rochers gravés d’une plume',
    family: 'magic',
    quest: true,
    tool: (adv, hero) => castSpell(adv, hero, 'lift'),
  },
  silver_flute: {
    icon: 'silver_flute',
    name: 'flûte d’argent',
    description: 'Joue un air ({b:item}) : où que tu sois à Sylvelune, Étoile accourt et te prend sur son dos.',
    role: 'Appelle la licorne Étoile',
    family: 'magic',
    quest: true,
    tool: (adv, hero) => callMount(adv, hero, { far: 'La flûte chante doucement... Mais Étoile est trop loin pour l’entendre. Joue dehors, à Sylvelune !' }),
  },
  ...MARAIS_ITEMS,
  ...ILES_ITEMS,
  ...TOUR_ITEMS,
  grimoire: { icon: 'grimoire', name: 'grimoire des potions', description: 'Les recettes d’Ondin. Toutes les mesures y sont, il faut juste savoir compter.', quest: true },
  star_berry: { icon: 'star_berry', name: 'baie d’étoile', plural: 'baies d’étoile', description: 'Une baie violette, avec une étoile dedans. On en presse le jus pour les potions.', max: 12, quest: true },
  moon_shroom: { icon: 'moon_shroom', name: 'champignon de lune', plural: 'champignons de lune', description: 'Il pousse sous les rochers magiques. On le réduit en poudre pour les potions.', max: 6, quest: true },
  friend_potion: { icon: 'friend_potion', name: 'philtre d’amitié', plural: 'philtres d’amitié', description: 'Il rend la lumière aux licornes, et leur confiance.', max: 2, quest: true },
  lynx_potion: { icon: 'lynx_potion', name: 'potion de lynx', plural: 'potions de lynx', description: 'Bois-la, et les trésors cachés autour de toi se mettent à briller. Elle marche dans tous les mondes.', max: 3, use: drinkLynx },
  lost_book: { icon: 'lost_book', name: 'livre envolé', plural: 'livres envolés', description: 'Il s’est échappé de la bibliothèque d’Ondin.', max: 5, quest: true },
  moon_petal: { icon: 'moon_petal', name: 'pétale de lune', plural: 'pétales de lune', description: 'Il brille dans le noir. Brin en fait des colliers.', max: 6, quest: true },
  star_seed: { icon: 'star_seed', name: 'graine d’étoile', description: 'Elle fait pousser un arbre-maison, rien que pour toi.', quest: true },
};

// Drapeaux du niveau
const VINE = 'fill:sylve:27,18'; // la liane de la rivière est poussée
const LAMPS = ['sy_lamp_1', 'sy_lamp_2', 'sy_lamp_3'];

export const SYLVE_QUESTS = [
  {
    id: 'sylve',
    difficulty: 2,
    kind: 'main',
    title: 'Les arbres-lanternes',
    won: 'Tu as réveillé les arbres-lanternes de Sylvelune.',
    steps: [
      {
        goal: 'Faire pousser la graine de liane, au bord de la rivière',
        done: VINE,
        hints: ['La graine est au bout du chemin, au nord-est du village.', 'Mets-toi juste devant la graine, puis lance ton sort : {b:item}.'],
      },
      {
        goal: 'Réveiller les arbres-lanternes ({counter:sy_lamps}/3)',
        done: LAMPS,
        hints: [
          'Un arbre-lanterne est de l’autre côté de la rivière : passe le pont de lianes, monte jusqu’au grand chemin, puis va à gauche. Attention aux feux follets !',
          'Le deuxième est sur l’île du lac de lune, à l’ouest. Une autre graine de liane dort sur la rive.',
          'Le troisième n’a pas encore poussé : sa graine est cachée sous un buisson, tout à l’est. Coupe-le avec l’épée !',
        ],
      },
      { goal: 'Raconter ta rencontre à la reine Elenwë', done: 'sy_told', hints: ['Elle t’attend dans le village, au sud de la rivière.'] },
      {
        goal: 'Planter la graine d’étoile, dans la terre du village',
        done: 'sy_home',
        hints: ['Un carré de bonne terre t’attend à l’ouest du village, entre les deux grands arbres.'],
      },
    ],
    rewards: [{ maxHp: 2 }, { toast: 'Ton arbre-maison a poussé ! Ta vie maximale augmente.' }],
  },
  {
    id: 'moon_petals',
    difficulty: 1,
    kind: 'side',
    title: 'Les colliers de Brin',
    steps: [
      {
        goal: 'Trouver 6 pétales de lune ({item:moon_petal}/6)',
        done: { item: 'moon_petal', count: 6 },
        hints: ['Il y en a trois autour du village, et trois de l’autre côté de la rivière.', 'Au nord, regarde près du chemin, et derrière la tour du sorcier.'],
      },
      { goal: 'Les rapporter à Brin', done: 'sy_petals' },
    ],
  },
  {
    id: 'licornes',
    difficulty: 2,
    kind: 'main',
    title: 'La lumière des licornes',
    won: 'Tu as rendu leur lumière aux licornes.',
    steps: [
      {
        goal: 'Prendre le grimoire, dans la bibliothèque d’Ondin',
        done: { item: 'grimoire' },
        hints: ['La bibliothèque est la deuxième salle de la tour, à droite.', 'Un rocher gravé bouche le passage. Mets-toi devant, puis lance le sort Lévitation : {b:item}.', 'Tu lances le mauvais sort ? Garde appuyé pour choisir l’autre baguette : {b:item}.'],
      },
      {
        goal: 'Cueillir des baies d’étoile ({item:star_berry}/6) et des champignons de lune ({item:moon_shroom}/3)',
        done: [{ item: 'star_berry', count: 6 }, { item: 'moon_shroom', count: 3 }],
        hints: ['Les baies violettes poussent dans l’herbe, au village et de l’autre côté de la rivière.', 'Les champignons de lune poussent sous les rochers gravés d’une plume. Il y en a trois, au nord de la rivière.', 'Il t’en manque ? Tout repousse quand tu reviens.'],
      },
      {
        goal: 'Préparer le philtre d’amitié, dans le chaudron d’Ondin',
        done: { item: 'friend_potion' },
        hints: ['Le chaudron est au milieu de la tour. Lis bien la recette, puis mesure les gouttes et les pincées.', 'Tu te trompes ? Ce n’est pas grave : un nuage vert, et on recommence.'],
      },
      { goal: 'Offrir le philtre à Étoile, la licorne', done: 'sy_etoile', hints: ['Étoile attend au bord du lac de lune, à l’ouest de la tour.'] },
      {
        goal: 'Retrouver le petit d’Étoile, derrière le grand rocher',
        done: 'sy_foal',
        hints: ['Le grand rocher est tout au nord, au-dessus du lac de lune.', 'Mets-toi juste devant le rocher, puis lance le sort Lévitation : {b:item}.', 'Le petit a peur dans le noir. Il aime sûrement le philtre, lui aussi.'],
      },
      { goal: 'Raconter tout cela à Ondin', done: 'sy_ondin', hints: ['Il est dans sa tour. À dos de licorne, on y est vite !'] },
    ],
    rewards: [{ give: 'coin', count: 25 }, { give: 'lynx_potion' }, { toast: 'Nouvelle recette : la potion de lynx !' }],
  },
  {
    id: 'livres',
    difficulty: 1,
    kind: 'side',
    title: 'Les livres envolés',
    steps: [
      {
        goal: 'Faire redescendre les livres envolés ({item:lost_book}/5)',
        done: { item: 'lost_book', count: 5 },
        hints: ['Ils planent dans la tour d’Ondin : un dans la salle des potions, quatre dans la bibliothèque.', 'Mets-toi dessous ou juste devant, puis lance le sort Lévitation : {b:item}.'],
      },
      { goal: 'Les rapporter à Luciole', done: 'sy_books' },
    ],
  },
  ...MARAIS_QUESTS,
  ...ILES_QUESTS,
  ...TOUR_QUESTS,
  ...VOL_QUESTS,
  ...MINUSCULE_QUESTS,
  ...DAUPHIN_QUESTS,
  ...ARBRES_QUESTS,
  ...CITE_QUESTS,
  ...LIVRE_QUESTS,
  ...GEANT_QUESTS,
  ...MAISON_QUESTS,
  ...FORET_QUESTS,
  ...OMBRES_QUESTS,
];

// ----------------------------------------------------------------- potions
// Les fruits deviennent des gouttes et des pincées : c'est elles que l'on mesure. tables : [fioles du grimoire, mesures..., fioles voulues]
const JUICE = { icon: 'star_berry', one: 'goutte de baie', many: 'gouttes de baie' };
const POWDER = { icon: 'moon_shroom', one: 'pincée de poudre', many: 'pincées de poudre' };
export const RECIPES = {
  friend: {
    id: 'friend',
    name: 'Philtre d’amitié',
    icon: 'friend_potion',
    color: '#ff7ac8',
    when: { quest: 'licornes', step: 2 },
    needs: { star_berry: 6, moon_shroom: 3 },
    parts: [JUICE, POWDER],
    tables: { young: [[1, 2, 1, 2]], mid: [[4, 12, 8, 2]], old: [[3, 12, 6, 5]] },
    gives: 'friend_potion',
    count: 2,
    after: [
      {
        if: { age: 10 },
        then: [{ say: 'Ondin garde trois fioles dans son armoire. Les deux autres sont pour toi : une pour Étoile, et une... au cas où !', speaker: 'Ondin, le sorcier' }],
        else: [{ say: 'Deux belles fioles roses : une pour Étoile, et une... au cas où !', speaker: 'Ondin, le sorcier' }],
      },
    ],
  },
  lynx: {
    id: 'lynx',
    name: 'Potion de lynx',
    icon: 'lynx_potion',
    color: '#ffb83a',
    when: 'sy_ondin',
    needs: { star_berry: 3, moon_shroom: 1 },
    parts: [JUICE, POWDER],
    tables: {
      young: [[1, 3, 2, 2], [1, 2, 3, 3], [1, 4, 1, 2], [1, 5, 2, 2]],
      mid: [[2, 10, 6, 4], [6, 18, 12, 3], [3, 9, 6, 6], [8, 16, 10, 4]],
      old: [[4, 12, 8, 6], [5, 15, 10, 3], [2, 8, 6, 5], [6, 18, 12, 4]],
    },
    gives: 'lynx_potion',
    max: 3,
  },
  feather: FEATHER_RECIPE,
  stone: STONE_RECIPE,
};

// ----------------------------------------------------------------- habitants
const QUEEN = {
  type: 'npc',
  name: 'Elenwë, la reine des elfes',
  role: 'quest',
  gives: ['sylve'],
  involved: ['sylve'],
  sprite: 'reine',
  dialogue: [
    {
      when: { quest: 'sylve', status: 'none' },
      do: [
        {
          say: [
            'Bienvenue à Sylvelune, {player}. Ici vivent les elfes, les licornes et les derniers sorciers.',
            'Une nuit, nos arbres-lanternes se sont endormis. Depuis, la forêt a peur du noir, et les licornes se cachent.',
            'Prends cette baguette d’étoile. Elle t’apprend ton premier sort : Croissance. Il réveille les plantes magiques.',
          ],
        },
        { give: 'spell_grow', announce: true },
        { startQuest: 'sylve' },
        { say: 'Le pont est tombé dans la rivière. Mais une graine de liane dort au bout du chemin. Mets-toi devant, et lance ton sort : {b:item}.' },
      ],
    },
    { when: { quest: 'sylve', step: 0 }, do: [{ say: 'La graine de liane est au bord de la rivière, au nord-est. Mets-toi devant, puis lance ton sort : {b:item}.' }] },
    { when: { quest: 'sylve', step: 1 }, do: [{ say: 'Trois arbres-lanternes dorment de l’autre côté de la rivière. Tu en as réveillé {counter:sy_lamps}. La forêt compte sur toi !' }] },
    {
      when: { quest: 'sylve', step: 2 },
      do: [
        {
          say: [
            'Les lanternes brillent, je les vois d’ici ! Mais ce sorcier aux bois de cerf, au bord du chemin... C’était Malombre.',
            'Il vole la lumière, parce qu’il n’en a plus. Il reviendra. Ce jour-là, il te faudra d’autres sorts.',
            'En attendant, voici une graine d’étoile. Elle ne pousse que pour les amis des elfes.',
          ],
        },
        { give: 'star_seed', announce: true },
        { setFlag: 'sy_told' },
        { say: 'Plante-la dans le carré de terre, à l’ouest du village. Elle va te faire une belle surprise.' },
      ],
    },
    { when: { quest: 'sylve', step: 3 }, do: [{ say: 'Le carré de bonne terre est à l’ouest du village, entre les deux grands arbres.' }] },
    {
      when: { quest: 'licornes', status: 'none' },
      do: [{ say: ['Tu as maintenant ta maison chez les elfes. Reviens t’y reposer quand tu veux.', 'Ondin le sorcier vient de rentrer de voyage ! Il connaît d’autres sorts, et les secrets des licornes. Sa tour est au nord de la rivière.'] }],
    },
    { when: { quest: 'licornes', status: 'active' }, do: [{ say: 'Ondin t’a confié nos licornes ? Alors elles sont en de bonnes mains.' }] },
    ...QUEEN_TOUR,
    { when: { quest: 'marais', status: 'done' }, do: [{ say: ['Le marais chante à nouveau, on l’entend jusqu’ici. Merci, {player}.', 'Il ne reste à Malombre que ses îles, et sa tour. Il a peur de toi, maintenant. Repose-toi bien.'] }] },
    { do: [{ say: ['J’ai vu passer Étoile, avec toi sur son dos ! Il y a si longtemps qu’une licorne n’avait plus galopé ici.', 'Mais Malombre a senti toute cette lumière. Il se cache dans le marais, au-delà de la forêt. Va voir Ondin, dans sa tour : il a préparé un nouveau sort.'] }] },
  ],
};

const GUARD = {
  type: 'npc',
  name: 'Faelan, le gardien',
  role: 'quiz',
  sprite: 'elfe',
  dialogue: [
    {
      do: [
        { say: 'Je garde la forêt, et je garde aussi mille questions sur les plantes et les animaux.' },
        {
          ask: 'Tu veux essayer ? Chaque bonne réponse te rapporte 2 {ws:coin}.',
          choices: [
            {
              label: 'Oui',
              do: [
                {
                  quiz: { theme: 'foret', count: 3, pass: 2 },
                  perCorrect: { give: 'coin', count: 2 },
                  success: [{ say: 'Tu connais bien la forêt ! Méfie-toi quand même des feux follets : un coup d’épée, et ils s’envolent.' }],
                  failure: [{ say: 'Regarde bien autour de toi, la forêt t’apprendra tout ça. Reviens me voir !' }],
                },
              ],
            },
            { label: 'Non', do: [{ say: 'Alors ouvre l’œil. Les feux follets brillent, mais ils piquent !' }] },
          ],
        },
      ],
    },
  ],
};

const MUSICIAN = {
  type: 'npc',
  name: 'Liora, la musicienne',
  sprite: 'elfette',
  dialogue: [
    {
      do: [
        { say: 'Écoute... Mes clochettes chantent toutes seules. Je joue un air, et tu le répètes ?' },
        {
          ask: 'Une partie ? L’air devient un peu plus long à chaque tour.',
          choices: [
            {
              label: 'Oui',
              do: [
                {
                  minigame: 'clochettes',
                  win: [
                    {
                      if: { counter: 'game_clochettes_win', gte: 6 },
                      then: [{ say: 'Encore gagné ! Tu as l’oreille d’un elfe !' }],
                      else: [{ say: 'Quelle oreille ! Voici 4 {ws:coin}.' }, { give: 'coin', count: 4, announce: true }],
                    },
                  ],
                  lose: [{ say: 'Presque ! Une astuce : chante l’air dans ta tête avant de le jouer.' }],
                  quit: [{ say: 'À bientôt pour un autre air !' }],
                },
              ],
            },
            { label: 'Non', do: [{ say: 'Une autre fois, alors. On dit qu’une flûte d’argent, cachée au nord, sait appeler les licornes...' }] },
          ],
        },
      ],
    },
  ],
};

// Une question de calcul, selon l'âge : une différence, un partage, puis un problème à deux étapes.
const thanks = [
  { say: 'Bravo, c’est juste ! Tiens, c’est pour toi. Et le plus beau pétale, je le garde dans ma poche.' },
  { take: 'moon_petal', count: 6 },
  { setFlag: 'sy_petals' },
  { give: 'coin', count: 20, announce: true },
  { give: 'hint', count: 2, announce: true },
];
const sum = (ask, good, wrong, help) => ({
  ask,
  choices: [wrong[0], good, wrong[1]].map((label) => ({ label, do: label === good ? thanks : [{ say: help }] })),
});
const KID = {
  type: 'npc',
  name: 'Brin, le petit elfe',
  role: 'quest',
  gives: ['moon_petals'],
  sprite: 'elfion',
  dialogue: [
    {
      when: { quest: 'moon_petals', status: 'none' },
      do: [
        {
          ask: 'Je fais des colliers de lumière ! Il me faut 6 pétales de lune. Tu m’aides ?\nQuête : {level:moon_petals}',
          choices: [
            { label: 'Oui', do: [{ startQuest: 'moon_petals' }, { say: 'Merci ! Il y en a ici, et de l’autre côté de la rivière. Moi, je n’ai pas le droit d’y aller.' }] },
            { label: 'Non', do: [{ say: 'Oh... Je vais compter les lucioles, alors.' }] },
          ],
        },
      ],
    },
    {
      when: { quest: 'moon_petals', step: 1 },
      do: [
        { say: 'Mes 6 pétales ! Mais attends, je suis perdu dans mes calculs...' },
        {
          if: { age: 10 },
          then: [sum('Un collier, c’est 2 pétales et 5 perles. J’utilise mes 6 pétales. Combien de perles il me faut ?', '15 perles', ['10 perles', '30 perles'], 'Compte d’abord les colliers : 6 pétales, 2 par collier, ça fait 3 colliers. Ensuite, 5 perles pour chacun !')],
          else: [
            {
              if: { age: 8 },
              then: [sum('Un collier, c’est 2 pétales. Avec 6 pétales, combien de colliers je peux faire ?', '3 colliers', ['2 colliers', '4 colliers'], 'Fais des paquets de 2 avec les 6 pétales. Combien de paquets ?')],
              else: [sum('J’ai 6 pétales. J’en mets 2 dans mon collier. Combien il m’en reste ?', '4 pétales', ['3 pétales', '8 pétales'], 'Montre 6 doigts, puis cache-en 2. Compte ceux qui restent !')],
            },
          ],
        },
      ],
    },
    { when: { quest: 'moon_petals', status: 'active' }, do: [{ say: 'Tu en as {item:moon_petal} sur 6. Ils brillent, tu ne peux pas les rater !' }] },
    { do: [{ say: 'Regarde mon collier ! La nuit, je n’ai même plus besoin de lanterne.' }] },
  ],
};

/** Ce que dit un animal quand on lui lance le sort Écho. */
const chat = (...say) => [{ do: [{ say }] }];
const animal = (name, sprite, say, more = {}) => ({ type: 'npc', name, sprite, dialogue: [{ do: [{ say }] }], ...more });

// ----------------------------------------------------------------- la tour d'Ondin
const WIZARD = {
  type: 'npc',
  tile: 'house_floor',
  name: 'Ondin, le sorcier',
  role: 'quest',
  gives: ['licornes'],
  involved: ['licornes'],
  sprite: 'sorcier',
  dialogue: [
    {
      when: { quest: 'licornes', status: 'none' },
      do: [
        {
          say: [
            'Entre, {player}, entre ! La reine m’a tout raconté. C’est donc toi qui as réveillé les arbres-lanternes ?',
            'Je suis Ondin, le dernier sorcier de Sylvelune. Ici, on apprend les sorts et les potions. Et j’ai grand besoin d’aide.',
            'Étoile, notre licorne, a perdu sa lumière. Pour la lui rendre, il faut un philtre d’amitié. La recette est dans mon grimoire...',
            '... et mon grimoire est derrière un rocher, dans la bibliothèque. Encore un mauvais tour de Malombre !',
            'Voici ton deuxième sort : Lévitation. Il soulève ce qui est bien trop lourd pour nous.',
          ],
        },
        { give: 'spell_lift', announce: true },
        { startQuest: 'licornes' },
        { say: ['Mets-toi devant le rocher, et lance ton sort : {b:item}. Il s’envolera droit devant toi.', 'Tu as deux baguettes, maintenant. Pour en changer, garde appuyé : {b:item}.'] },
      ],
    },
    { when: { quest: 'licornes', step: 0 }, do: [{ say: 'Le grimoire est dans la bibliothèque, la salle d’à côté. Soulève le rocher avec ta baguette de plume : {b:item}.' }] },
    {
      when: { quest: 'licornes', step: 1 },
      do: [{ say: ['Ah, mon cher grimoire ! Voyons... Philtre d’amitié : du jus de baie d’étoile et de la poudre de champignon de lune.', 'Rapporte 6 baies et 3 champignons. Les baies poussent dans l’herbe. Les champignons, eux, se cachent sous les rochers gravés d’une plume.'] }],
    },
    { when: { quest: 'licornes', step: 2 }, do: [{ say: ['Tu as tout ! J’ai pressé les baies et réduit les champignons en poudre.', 'Le chaudron est chaud. À toi de mesurer, je te regarde. Et si ça fait « pouf », on recommence !'] }] },
    { when: { quest: 'licornes', step: 3 }, do: [{ say: 'Quel beau rose ! Va vite l’offrir à Étoile. Elle attend au bord du lac de lune.' }] },
    { when: { quest: 'licornes', step: 4 }, do: [{ say: 'Étoile avait un petit ? Alors voilà pourquoi elle ne quittait plus le lac... Le grand rocher, au nord, n’est pas là par hasard. Va voir derrière !' }] },
    {
      when: { quest: 'licornes', step: 5 },
      do: [
        { say: ['Étoile et son petit, ensemble, et toute leur lumière revenue ! {player}, tu ferais un sacré sorcier. Ou une sacrée sorcière !', 'Pour te remercier, voici ma recette préférée : la potion de lynx. Tu la bois, et les trésors cachés se mettent à briller.', 'Reviens en préparer quand tu veux : 3 baies et 1 champignon. Le chaudron est à toi.'] },
        { setFlag: 'sy_ondin' },
      ],
    },
    {
      when: { quest: 'marais', status: 'none' },
      do: [
        {
          say: [
            '{player} ! Malombre se cache dans le marais, à l’est. L’eau y est profonde, et mes bottes prennent l’eau.',
            'Alors j’ai cherché un sort pour se changer en grenouille. Ça a presque marché... On devient un petit renard ! C’est encore mieux.',
            'Voici ton troisième sort : Métamorphose. Un renard est si léger qu’il marche sur les nénuphars, et si malin qu’il passe par les terriers.',
          ],
        },
        { give: 'spell_fox', announce: true },
        { startQuest: 'marais' },
        { say: ['Va voir mon amie, Mère Roselle. Sa cabane est à l’entrée du marais, au bout du grand chemin, à l’est de ma tour.', 'Et n’oublie pas : un renard n’a pas d’épée ! Pour redevenir toi, appuie sur Action, sans rien devant.'] },
      ],
    },
    { when: { quest: 'marais', status: 'active' }, do: [{ say: ['Le marais est à l’est, au bout du grand chemin. Mère Roselle t’aidera, elle connaît chaque goutte d’eau.', 'Ici, le chaudron est à toi : 3 baies et 1 champignon pour une potion de lynx.'] }] },
    {
      when: [{ quest: 'marais', status: 'done' }, { quest: 'iles', status: 'none' }, { item: 'phoenix_feather' }],
      do: [
        {
          say: [
            'Le marais est libre, grâce à toi ! Roselle m’a envoyé un pot de sa soupe. Je l’ai donnée aux plantes. Elles ont éternué.',
            'Mais regarde ta plume : elle tire vers le ciel ! J’ai lu qu’un phénix revient toujours chercher ce qu’il a perdu.',
            'Et justement... un grand oiseau de feu vient de se poser au bord du lac de lune, à l’ouest. Je crois qu’il t’attend !',
          ],
        },
        { setFlag: 'sy_feather' },
        { startQuest: 'iles' },
        { say: ['Il t’emmènera sur les îles volantes. Là-haut vit un vieil ami, Zéphyrin. Dis-lui bonjour, et rends-lui son parapluie... Ah non, je l’ai perdu.', 'Et si tu passes devant chez Mamie Zigzag, tiens-toi bien : sa maison a attrapé le hoquet, elle se retourne sans arrêt ! Cherche « La maison à l’envers » sur ta carte.'] },
      ],
    },
    { when: { quest: 'iles', status: 'none' }, do: [{ say: ['Le marais est libre, grâce à toi ! Roselle m’a envoyé un pot de sa soupe. Je crois que je vais la donner aux plantes.', 'Un coffre brillait dans la clairière de Gobe-Lune, m’a-t-elle dit. L’as-tu ouvert ? Rapporte-moi ce qu’il y a dedans !'] }] },
    { when: { quest: 'iles', status: 'active' }, do: [{ say: 'Le phénix t’attend au bord du lac de lune, à l’ouest. Et couvre-toi bien, il y a du vent là-haut !' }] },
    { do: [{ say: ['Des dragons ! J’ai passé ma vie à lire des livres sur eux, et toi, tu leur parles !', 'Avec le sort Écho, va donc bavarder avec le cerf blanc, ou avec Étoile. Ils ont sûrement des choses à dire.'] }] },
  ],
};

// Ranger des livres par ordre alphabétique : la première lettre, puis la deuxième, puis la troisième.
const shelved = [
  { say: 'Oui ! Oh, regarde : ils retournent tout seuls sur leur étagère !' },
  { take: 'lost_book', count: 5 },
  { setFlag: 'sy_books' },
  { give: 'coin', count: 20, announce: true },
  { give: 'hint', count: 2, announce: true },
  { say: ['Tiens, il en reste un par terre... Il est géant, et tout vide ! Ses mots se sont envolés de ses pages.', 'On dirait qu’on peut entrer dedans. Je l’ai posé dehors, près de mon jardin : cherche « Le livre magique » sur ta carte.'] },
];
const order = (ask, good, wrong, tip) => ({
  ask,
  choices: [wrong[0], wrong[1], good].map((label) => ({ label, do: label === good ? shelved : [{ say: tip }] })),
});
const APPRENTICE = {
  type: 'npc',
  tile: 'house_floor',
  name: 'Luciole, l’apprentie',
  role: 'quest',
  gives: ['livres'],
  sprite: 'apprentie',
  dialogue: [
    { when: { quest: 'licornes', status: 'none' }, do: [{ say: 'Bonjour ! Je suis Luciole, l’élève d’Ondin. Parle-lui d’abord, il t’attend avec impatience.' }] },
    {
      when: { quest: 'livres', status: 'none' },
      do: [
        {
          ask: 'J’ai voulu ranger les livres par magie... et ils se sont envolés ! Tu m’aides à les faire redescendre ?\nQuête : {level:livres}',
          choices: [
            { label: 'Oui', do: [{ startQuest: 'livres' }, { say: 'Merci ! Il y en a cinq. Le sort Lévitation marche aussi dans l’autre sens : ils descendent tout doucement.' }] },
            { label: 'Non', do: [{ say: 'Alors je vais essayer avec un filet à papillons...' }] },
          ],
        },
      ],
    },
    {
      when: { quest: 'livres', step: 1 },
      do: [
        { say: 'Tous mes livres ! Il faut les ranger dans l’ordre de l’alphabet, sinon ils se disputent.' },
        {
          if: { age: 10 },
          then: [order('« Licorne », « Lilas », « Liane ». Dans quel ordre ?', 'Liane, Licorne, Lilas', ['Licorne, Liane, Lilas', 'Lilas, Licorne, Liane'], 'Ils commencent tous par LI. Regarde la troisième lettre : A, C ou L ?')],
          else: [
            {
              if: { age: 8 },
              then: [order('« Magie », « Mousse », « Merle ». Dans quel ordre ?', 'Magie, Merle, Mousse', ['Merle, Magie, Mousse', 'Mousse, Merle, Magie'], 'Ils commencent tous par M. Regarde la deuxième lettre : A, O ou E ?')],
              else: [order('« Dragon », « Baguette », « Chat ». Lequel je range en premier ?', 'Baguette', ['Dragon', 'Chat'], 'Chante l’alphabet : A, B, C, D... Quelle lettre arrive en premier ?')],
            },
          ],
        },
      ],
    },
    { when: { quest: 'livres', status: 'active' }, do: [{ say: 'Tu en as {item:lost_book} sur 5. Mets-toi juste dessous, et lance le sort Lévitation !' }] },
    { do: [{ say: ['Plus un seul livre au plafond ! Ondin n’a rien vu. Chut...', 'Tu savais qu’il y a une énigme dans la bibliothèque ? Pose un rocher sur la dalle, et la grille s’ouvre.'] }] },
  ],
};

const flying = { type: 'flybook', tile: 'house_floor', item: 'lost_book', when: { quest: 'livres', status: 'active' } };
const rune = (more) => ({ type: 'boulder', ...more });

const ETOILE = {
  type: 'mount',
  name: 'Étoile, la licorne',
  sprite: 'licorne',
  tame: 'sy_etoile',
  tameSprite: 'licornevive',
  echo: chat('Tu es {g:léger|légère} comme un pétale, tu sais ? Galoper avec toi, c’est ma promenade préférée.', 'Et merci pour mon petit. Une maman n’oublie jamais.'),
  involved: ['licornes'],
  dialogue: [
    {
      when: [{ quest: 'licornes', step: 3 }, { item: 'friend_potion' }],
      do: [
        { say: 'Étoile renifle le philtre. Elle avance d’un pas... puis d’un autre. Elle boit !' },
        { take: 'friend_potion', count: 1 },
        { setFlag: 'sy_etoile' },
        { say: ['Sa crinière s’allume, mèche après mèche ! Étoile pose son museau sur ton épaule.', 'Elle te montre le nord, encore et encore. Là-haut, derrière le grand rocher... Quelqu’un l’attend ?', 'Elle se baisse : tu peux monter sur son dos !'] },
      ],
    },
    { do: [{ say: 'Étoile recule d’un pas. Sa corne est toute grise. Il faudra du temps, et un cadeau, pour gagner sa confiance.' }] },
  ],
};
const FOAL = {
  type: 'npc',
  name: 'Le petit d’Étoile',
  sprite: 'licorneau',
  involved: ['licornes'],
  showWhen: { flag: 'sy_foal', is: false },
  dialogue: [
    {
      when: [{ quest: 'licornes', step: 4 }, { item: 'friend_potion' }],
      do: [
        { say: ['Un tout petit licorneau tremble contre l’arbre. Le rocher l’avait séparé de sa maman !', 'Il lèche la dernière goutte du philtre. Sa corne se met à briller...'] },
        { take: 'friend_potion', count: 1 },
        { setFlag: 'sy_foal' },
        { toast: 'Le licorneau file retrouver Étoile, au bord du lac !' },
      ],
    },
    { do: [{ say: 'Un tout petit licorneau tremble contre l’arbre. Il a l’air de chercher sa maman.' }] },
  ],
};

export const SYLVE_MAPS = {
  ...MARAIS_MAPS,
  ...ILES_MAPS,
  ...TOUR_MAPS,
  // La tour : la salle des potions, puis la bibliothèque. Un rocher ferme la niche du grimoire ; l'autre va sur la dalle, en deux vols.
  sylve_tour: {
    name: 'La tour d’Ondin',
    level: 'sylve',
    region: 'sylve',
    camera: 'rooms',
    legend: { '#': 'house_inwall', _: 'house_floor', k: 'bookshelf', t: 'table', f: 'fireplace', o: 'shelf', p: 'pot' },
    rows: [
      '################################',
      '#oo_kk_ff_oo__p##kkkk_kkkk_#___#',
      '#______________##_1____1___#_G_#',
      '#_tt________tt_##__________R___#',
      '#______C_W_____##__________#___#',
      '#______________##___S______#####',
      '#___A______________________#___#',
      '#___________1______________H_X_#',
      '#______________##_1____P___#___#',
      '#p____________p##p_tt____1_#___#',
      '#######D########################',
    ],
    objects: {
      D: { type: 'warp', tile: 'house_door', to: 'sylve', at: [31, 11], facing: 'down' },
      C: { type: 'cauldron', tile: 'house_floor', recipes: [RECIPES.friend, RECIPES.lynx], idle: 'Un grand chaudron. Il fait des bulles roses, et ça sent la fraise et le tonnerre.' },
      W: WIZARD,
      A: APPRENTICE,
      1: flying,
      R: rune({ tile: 'house_floor', keep: true }),
      G: { type: 'pickup', tile: 'house_floor', item: 'grimoire' },
      S: rune({ tile: 'house_floor' }),
      P: { type: 'plate', tile: 'house_floor', flag: 'sy_plate', sticky: true },
      H: { type: 'gate', tile: 'house_floor', openWhen: 'sy_plate' },
      X: { type: 'chest', tile: 'house_floor', item: 'coin', count: 30 },
    },
  },
  sylve: {
    name: 'Sylvelune, le royaume des elfes',
    level: 'sylve',
    region: 'sylve',
    camera: 'follow',
    worldExit: true,
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'river', b: 'bush' },
    // pas de feu follet près d'Étoile (L) : on s'y arrête pour lui parler et monter
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTT...X.......TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTT........s....TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTRTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTT.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTT.........TTTTTTTTTTTT......b.hTTTTTTTTT',
      'TTTTT....S.....K..TTTTTTT..............uTTTTTT',
      'TTT...~~~........u..TTT.b............p..w.TTTT',
      'TT..~~~~~~~....b....bT...p.....WWO.........TTT',
      'TT.~~B.~~~~2.........a.w......D..........c.TTT',
      'TT.~~..~~~~..U.L........I............S......TT',
      'TT..~~~~~~~.====================......w..H.TTT',
      'TTT..u......=================================Y',
      'TTTTT...S.......b.......u..==.....u.......TTTT',
      'TTTTTTT......b...p.....w...==....w..b....TTTTT',
      'TTTTTTTTTTTT...............==............TTTTT',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'TTTTTTTT..........p........1=..........TTTTTTT',
      'TTTTTTTT.....u.............==..........TTTTTTT',
      'TTTTTTTT.........M.........==..........TTTTTTT',
      'TTTTTT...............Q.....==.j..........TTTTT',
      'TTTTTT.p.........N.........==...k...u..h.TTTTT',
      'TTTTTT....b..E.............==..uF...b....TTTTT',
      'TTTTTT........u.......=======............TTTTT',
      'TTTTTTTT.b............==..........p....TTTTTTT',
      'TTTTTTTTTT............==.G...........TTTTTTTTT',
      'TTTTTTTTTTTTTT........P=Z........TTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTVVTTTTTTTTTTTTTTTTTTTTTT',
    ],
    objects: {
      V: { type: 'warp', tile: 'path', worldMap: true, back: [22, 30] },
      Q: QUEEN,
      j: MALOMBRE_HOME,
      k: CORBIN_HOME,
      E: GUARD,
      F: { ...MUSICIAN, wander: true },
      G: KID,
      Z: { type: 'sign', text: ['SYLVELUNE, village des elfes.', 'Au nord : le lac de lune et la tour d’Ondin, le sorcier.'] },
      D: { type: 'sign', title: 'La tour d’Ondin', text: ['« École de magie. On y apprend les sorts et les potions. Signé : Ondin, sorcier. »', '« Si la porte est fermée, c’est que je suis en voyage. Ne touchez pas à mes chaudrons ! »'] },
      W: { type: 'warp', tile: 'floor', edge: 5, to: 'sylve_tour', at: [7, 9], facing: 'up', requires: { quest: 'sylve' }, lockedText: 'Fermé. Un mot sur la porte : « Je suis en voyage. Réveillez d’abord les lanternes de la reine ! »' },
      Y: { type: 'warp', tile: 'path', to: 'sylve_marais', at: [1, 14], facing: 'right', requires: { item: 'spell_fox' }, lockedText: 'La brume du marais... Impossible d’avancer. Ondin, dans sa tour, connaît peut-être un sort.' },
      H: { type: 'sign', text: ['À l’est : le marais aux chaudrons. Brume, vase et crapauds. Bottes conseillées !'] },
      R: rune({ keep: true }),
      S: rune({ hides: 'moon_shroom' }),
      u: { type: 'pickup', item: 'star_berry', persist: false },
      X: { type: 'chest', item: 'silver_flute' },
      s: FOAL,
      U: animal('Le petit d’Étoile', 'licorneau', 'Le licorneau saute partout autour d’Étoile. Il ne la quitte plus d’un sabot !', { showWhen: 'sy_foal', echo: chat('Quand je serai grand, je te porterai aussi sur mon dos ! Demain, peut-être ?') }),
      L: ETOILE,
      K: PHENIX,
      N: animal('Le renard de lune', 'renardlune', 'Le renard de lune fait trois tours sur lui-même, puis il s’assoit. Sa queue brille.', { wander: true, echo: chat('Il paraît que tu te changes en renard ? Pas mal. Mais ta queue ne brille pas. La mienne, si.', 'Les renards connaissent tous les terriers. Même ceux du ciel. Je dis ça, je ne dis rien.') }),
      O: animal('Le cerf blanc', 'cerf', 'Le cerf blanc te regarde, puis il penche la tête. On dirait qu’il te dit bonjour.', { wander: true, echo: chat('Bonjour ! Je te le dis depuis le premier jour, en penchant la tête. Tu vois, tu avais compris.', 'La nuit, les lanternes de mes bois répondent aux étoiles. Elles se racontent des histoires.') }),
      1: { type: 'sprout', tile: 'path', tiles: [[27, 19], [28, 19], [27, 18], [28, 18]], to: 'vine_bridge' },
      2: { type: 'sprout', tile: 'floor', tiles: [[10, 11], [10, 12], [9, 11], [9, 12], [8, 11], [8, 12], [7, 11], [7, 12]], to: 'vine_bridge' },
      a: { type: 'lamptree', tile: 'floor', flag: 'sy_lamp_1', counter: 'sy_lamps', of: 3 },
      B: { type: 'lamptree', tile: 'floor', flag: 'sy_lamp_2', counter: 'sy_lamps', of: 3 },
      c: { type: 'lamptree', tile: 'bush', flag: 'sy_lamp_3', counter: 'sy_lamps', of: 3, seed: true },
      I: {
        type: 'apparition',
        tile: 'floor',
        sprite: 'malombre',
        name: 'Malombre',
        flag: 'sy_malombre',
        when: LAMPS,
        say: ['Tiens, tiens... Qui ose rallumer mes lanternes ?', 'Garde bien ta petite baguette, {player}. Ta lumière aussi, un jour, je la prendrai !'],
      },
      M: { type: 'starplot', tile: 'floor', seed: 'star_seed', flag: 'sy_home' },
      p: { type: 'pickup', item: 'moon_petal' },
      w: { type: 'enemy', kind: 'wisp', sprite: 'wisp', hp: 1, speed: 30, behavior: 'chase', sight: 62 },
      h: { type: 'pickup', item: 'heart' },
    },
  },
  ...DAUPHIN_MAPS,
};

// LA QUÊTE D'ALIA — SYLVELUNE, le royaume des elfes : un monde de magie, à côté des six pierres.
// Il s'ouvre avec trois pierres et n'est jamais obligatoire. Nouvel objet : la baguette d'étoile, et son premier sort, Croissance
// (gameplay/objects/magic.js). Étape 1 : le village et la rivière. La tour d'Ondin, le rocher du nord et la licorne Étoile
// préparent la suite. La carte est déjà à sa taille définitive : la changer déplacerait ce que les parties ont mémorisé.
import { castSpell } from '../../gameplay/index.js';

export const SYLVE_ITEMS = {
  spell_grow: {
    icon: 'spell_grow',
    name: 'baguette d’étoile',
    description: 'Lance le sort Croissance ({b:item}) : il fait pousser les plantes magiques.',
    quest: true,
    tool: (adv, hero) => castSpell(adv, hero, 'grow'),
  },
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
          'Un arbre-lanterne est tout près de la rivière, au bord du chemin. Attention aux feux follets !',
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
];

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
    { do: [{ say: ['Tu as maintenant ta maison chez les elfes. Reviens t’y reposer quand tu veux.', 'Ondin le sorcier rentrera bientôt de voyage. Il connaît d’autres sorts, et les secrets des licornes.'] }] },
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

const animal = (name, sprite, say, more = {}) => ({ type: 'npc', name, sprite, dialogue: [{ do: [{ say }] }], ...more });

export const SYLVE_MAPS = {
  sylve: {
    name: 'Sylvelune, le royaume des elfes',
    level: 'sylve',
    region: 'sylve',
    camera: 'follow',
    worldExit: true,
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'river', b: 'bush' },
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTT.............TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTRTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTT.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTT.........TTTTTTTTTTTT......b.hTTTTTTTTT',
      'TTTTT.........w...TTTTTTT...............TTTTTT',
      'TTT...~~~...........TTT.b............p..w.TTTT',
      'TT..~~~~~~~....b....bT...p.......O.........TTT',
      'TT.~~B.~~~~2.........a.w......D..........c.TTT',
      'TT.~~..~~~~....L........I...................TT',
      'TT..~~~~~~~.====================......w....TTT',
      'TTT.........==============================.TTT',
      'TTTTT...........b..w.......==.............TTTT',
      'TTTTTTT......b...p.........==....w..b....TTTTT',
      'TTTTTTTTTTTT...............==............TTTTT',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      'TTTTTTTT..........p........1=..........TTTTTTT',
      'TTTTTTTT...................==..........TTTTTTT',
      'TTTTTTTT.........M.........==..........TTTTTTT',
      'TTTTTT...............Q.....==............TTTTT',
      'TTTTTT.p.........N.........==..........h.TTTTT',
      'TTTTTT....b..E.............==...F...b....TTTTT',
      'TTTTTT................=======............TTTTT',
      'TTTTTTTT.b............==..........p....TTTTTTT',
      'TTTTTTTTTT............==.G...........TTTTTTTTT',
      'TTTTTTTTTTTTTT........P=Z........TTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTTTTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTVVTTTTTTTTTTTTTTTTTTTTTT',
    ],
    objects: {
      V: { type: 'warp', tile: 'path', worldMap: true, back: [22, 30] },
      Q: QUEEN,
      E: GUARD,
      F: { ...MUSICIAN, wander: true },
      G: KID,
      Z: { type: 'sign', text: ['SYLVELUNE, village des elfes.', 'Au nord : le lac de lune et la tour d’Ondin, le sorcier.'] },
      D: { type: 'sign', title: 'La porte de la tour', text: ['« Je suis parti chercher des racines dans le marais. Je reviens bientôt. »', '« Ne touchez pas à mes potions ! Signé : Ondin, sorcier. »'] },
      R: { type: 'sign', sprite: 'rune_rock', title: 'Le rocher', verb: 'look', text: ['Un énorme rocher bouche le passage. Un dessin brille dessus : une plume.', 'Il faudrait un autre sort pour le soulever...'] },
      L: animal('Étoile, la licorne', 'licorne', 'Étoile recule d’un pas. Sa corne est toute grise. Il faudra du temps, et un cadeau, pour gagner sa confiance.'),
      N: animal('Le renard de lune', 'renardlune', 'Le renard de lune fait trois tours sur lui-même, puis il s’assoit. Sa queue brille.', { wander: true }),
      O: animal('Le cerf blanc', 'cerf', 'Le cerf blanc te regarde, puis il penche la tête. On dirait qu’il te dit bonjour.', { wander: true }),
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
};

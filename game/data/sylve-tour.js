// SYLVELUNE, étape 5 — la tour de Malombre : la terrasse où Azurine se pose, quatre étages (un par sort), et la cime.
// Chaque étage s'ouvre avec un des sorts appris : Croissance, Lévitation, Métamorphose, Écho. Les potions servent aux salles
// de l'est, où sont enfermées trois petites lumières (quête facultative). En haut, Malombre : un sort par partie du combat.
import { StoryScene, castAny } from '../../gameplay/index.js';
import { READY, fly, later, start } from './sylve-azurine.js';
import { AFTER_TOWER, offerFlight } from './sylve-vol.js';
import { sylveEnd } from './sylve-fin.js';
import { FEATHER_RECIPE } from './sylve-marais.js';
import { STONE_RECIPE } from './sylve-iles.js';

export const TOUR_ITEMS = {
  little_light: { icon: 'little_light', name: 'petite lumière', plural: 'petites lumières', description: 'Elle s’est blottie au creux de ta main. Elle est tiède, et elle chatouille.', max: 3, quest: true },
  star_staff: {
    icon: 'star_staff',
    name: 'bâton des étoiles',
    description: 'Le bâton de Malombre, plein de lumière. Devant quelque chose de magique, il choisit tout seul le bon sort ({b:item}) : Croissance, Lévitation ou Écho.',
    role: 'Choisit tout seul le bon sort',
    family: 'magic',
    quest: true,
    tool: castAny,
  },
};

const PLATES = ['sy_tw_plate_1', 'sy_tw_plate_2'];
const CROWS = ['sy_crow_1', 'sy_crow_2', 'sy_crow_3'];

export const TOUR_QUESTS = [
  {
    id: 'tour',
    difficulty: 3,
    kind: 'main',
    title: 'La tour de Malombre',
    won: 'Tu as rendu la lumière à Sylvelune... et à Malombre.',
    steps: [
      {
        goal: 'Rejoindre la tour de Malombre, sur le dos d’Azurine',
        done: 'sy_tower',
        hints: ['Ouvre ton sac, et utilise l’écaille d’Azurine : elle viendra te chercher.', 'Tu peux aussi aller la voir sur les îles volantes, et lui parler avec le sort Écho.'],
      },
      {
        goal: '1er étage : réveiller l’arbre-lanterne prisonnier',
        done: 'sy_tw_lamp',
        hints: ['Une graine de liane dort au bord du vide, tout au milieu.', 'Mets-toi devant la graine, puis lance le sort Croissance. Fais pareil avec l’arbre-lanterne.'],
      },
      {
        goal: '2e étage : poser un rocher sur chaque dalle ({counter:sy_tw_rocks}/2)',
        done: PLATES,
        hints: [
          'Un rocher s’envole tout droit devant toi, et passe au-dessus du vide. Mets-toi du bon côté !',
          'Le rocher de droite doit voler deux fois : d’abord vers le bas de la salle, puis vers la droite.',
          'Un rocher mal posé ? Sors de la tour et reviens : il sera de nouveau à sa place.',
        ],
      },
      {
        goal: '3e étage : trouver la dalle cachée des renards',
        done: 'sy_tw_fox',
        hints: ['Deux terriers s’ouvrent dans le mur. Un seul n’est pas bouché : entres-y en renard.', 'Derrière le premier terrier, il y en a un deuxième. Il mène à la dalle.'],
      },
      {
        goal: '4e étage : trouver le mot de passe de la Porte bavarde ({counter:sy_crows}/3)',
        done: 'sy_password',
        hints: ['Trois corbeaux connaissent le mot de passe. Parle-leur avec le sort Écho.', 'Range les dessins dans l’ordre, un indice après l’autre. Un corbeau répète volontiers son indice.'],
      },
      {
        goal: 'Affronter Malombre, à la cime de la tour',
        done: 'malombre_defeated',
        hints: ['D’abord, les lianes : elles adorent les bois de cerf. Lance le sort Croissance !', 'Quand il s’accroche au sol, lance le sort Lévitation.', 'À la fin, il vole le tonnerre d’Orageon. Tu sais déjà quoi en faire : le sort Écho !'],
      },
      { goal: 'Parler à Malombre', done: 'sy_freed' },
      { goal: 'Tout raconter à la reine Elenwë', done: 'sy_feast', hints: ['Azurine t’attend à la cime pour te ramener au village des elfes.'] },
    ],
    rewards: [{ maxHp: 2 }, { give: 'coin', count: 60 }, { toast: 'Sylvelune brille de nouveau ! Ta vie maximale augmente.' }],
  },
  {
    id: 'lueurs',
    difficulty: 3,
    kind: 'side',
    title: 'Les petites lumières',
    steps: [
      {
        goal: 'Délivrer les petites lumières ({item:little_light}/3)',
        done: { item: 'little_light', count: 3 },
        hints: [
          'Elles sont dans les salles de l’est, aux 2e, 3e et 4e étages.',
          'Le laboratoire du 1er étage a tout ce qu’il faut pour préparer des potions. Une plume flotte au-dessus du vide...',
          '... et une pierre ne craint pas le vent !',
        ],
      },
      { goal: 'Les ramener à Lueur, au 1er étage', done: 'sy_lights' },
    ],
  },
];

/** Avant la tour, la reine met sur la voie ; après, elle fait la fête (ajouté à ses règles : sylve.js). */
export const QUEEN_TOUR = [
  {
    when: { quest: 'tour', step: 7 },
    do: [
      {
        say: [
          'La Grande Lanterne brille ! Toute la forêt l’a vue, {player}. Et... Malombre ? C’est bien toi, sous cette capuche ?',
          'Il y a longtemps, tu allumais nos lanternes, une par une, tous les soirs. Personne ne te disait merci. Nous aurions dû.',
          'Alors ce soir, nous le disons. À toi, Malombre. Et surtout à toi, {player} !',
        ],
      },
      { setFlag: 'sy_feast' },
      { call: (ctx) => ctx.game.scenes.push(new StoryScene({ pages: sylveEnd(ctx.state), onDone: () => ctx.game.scenes.pop() })) },
    ],
  },
  { when: [AFTER_TOWER, { quest: 'vol', status: 'none' }], do: [{ say: ['Regarde comme tout brille ! Sylvelune n’a jamais été aussi belle.', 'Azurine voudrait te la montrer de là-haut. Souffle sur son écaille : elle te laissera la diriger !'] }, offerFlight] },
  { when: AFTER_TOWER, do: [{ say: ['Regarde comme tout brille ! Sylvelune n’a jamais été aussi belle.', 'Tu seras toujours ici chez toi, {player}. Reviens te promener quand tu veux.'] }] },
  { when: READY, do: [{ say: ['Des dragons dans mon ciel ! Le petit Brin court partout en battant des bras.', 'Malombre n’a plus que sa tour. Souffle sur l’écaille d’Azurine, dans ton sac : elle t’y emmènera.'] }, start] },
  { when: { quest: 'tour', status: 'active' }, do: [{ say: ['Quatre étages, et quatre sorts. Tu es {g:prêt|prête}, {player}, j’en suis sûre.', 'Et si tu vois Malombre... Demande-lui pourquoi. Personne ne le lui a jamais demandé.'] }] },
];

const home = [
  { label: 'Au village des elfes', do: [{ sound: 'lift' }, fly('sylve', [22, 27])] },
  { label: 'Aux îles volantes', do: [{ sound: 'lift' }, fly('sylve_iles', [23, 14])] },
];
const AZURINE_WAITS = {
  type: 'npc',
  name: 'Azurine, la grande dragonne',
  role: 'quest',
  involved: ['tour'],
  sprite: 'dragonne',
  carries: 'sylve',
  dialogue: [
    { when: ['sy_password', { flag: 'malombre_defeated', is: false }], do: [{ ask: 'Azurine lève les yeux vers la cime, puis elle te tend son aile. Où veux-tu aller ?', choices: [{ label: 'Tout en haut', do: [{ sound: 'lift' }, fly('sylve_malombre', [7, 4])] }, ...home, later('Rester ici')] }] },
    { do: [{ ask: 'Azurine s’est posée tout au bord. Elle t’attend. Où veux-tu aller ?', choices: [...home, later('Rester ici')] }] },
  ],
  echo: [
    { when: { quest: 'tour', status: 'done' }, do: [{ say: 'Cette tour me faisait froid aux écailles. Maintenant, on dirait un phare.' }] },
    { do: [{ say: ['Je suis trop grosse pour la porte. Mais je t’attends ici, et je ne bouge pas une griffe.', 'Quatre étages, quatre sorts. Et si tu tombes, je te rattrape !'] }] },
  ],
};
const AZURINE_TOP = { ...AZURINE_WAITS, showWhen: 'sy_freed', dialogue: [{ do: [{ ask: 'Azurine se pose sur la cime, dans la lumière de la Grande Lanterne. On rentre ?', choices: [...home, later('Rester ici')] }] }] };

// ----------------------------------------------------------------- les petites lumières
const thanks = [
  { say: 'Oui ! C’est ça ! Oh, elles sont si contentes qu’elles clignotent !' },
  { take: 'little_light', count: 3 },
  { setFlag: 'sy_lights' },
  { give: 'coin', count: 40, announce: true },
  { give: 'hint', count: 3, announce: true },
];
const count = (ask, good, wrong, help) => [{ ask, choices: [wrong[0], good, wrong[1]].map((label) => ({ label, do: label === good ? thanks : [{ say: help }] })) }];
const LUEUR = {
  type: 'npc',
  name: 'Lueur, la petite lumière',
  role: 'quest',
  gives: ['lueurs'],
  sprite: 'lueur',
  dialogue: [
    {
      when: { quest: 'lueurs', status: 'none' },
      do: [
        {
          ask: 'Psst ! Moi, c’est Lueur. Je me suis échappée ! Mais mes trois sœurs sont enfermées dans les étages. Tu les délivres ?\nQuête : {level:lueurs}',
          choices: [
            { label: 'Oui', do: [{ startQuest: 'lueurs' }, { say: ['Merci ! Elles sont du côté est : une au milieu du vide, une derrière le vent, une dans le noir.', 'Le laboratoire de Malombre est juste à côté. Prends ce que tu veux : il en a volé bien plus !'] }] },
            { label: 'Non', do: [{ say: 'Alors je vais briller très fort, pour qu’elles me voient de loin.' }] },
          ],
        },
      ],
    },
    {
      when: { quest: 'lueurs', step: 1 },
      do: [
        { say: 'Mes sœurs ! Une, deux, trois ! Attends... J’ai une question de lumière, avant de rentrer.' },
        {
          if: { age: 10 },
          then: count('Une lumière éclaire 3 marches. L’escalier a 5 étages de 12 marches. Combien de lumières il nous faut ?', '20 lumières', ['15 lumières', '60 lumières'], 'Compte d’abord toutes les marches : 5 fois 12. Puis fais des paquets de 3 marches !'),
          else: [
            {
              if: { age: 8 },
              then: count('Nous sommes 4 sœurs, et nous éclairons 6 marches chacune. Combien de marches en tout ?', '24 marches', ['10 marches', '18 marches'], 'Compte de 6 en 6, une fois par sœur : 6, 12...'),
              else: count('Tu as délivré 3 lumières, et moi, je suis là aussi ! Combien sommes-nous ?', '4 lumières', ['3 lumières', '5 lumières'], 'Lève 3 doigts pour mes sœurs, puis encore 1 pour moi. Compte-les !'),
            },
          ],
        },
      ],
    },
    { when: { quest: 'lueurs', status: 'active' }, do: [{ say: ['Tu en as {item:little_light} sur 3. La potion de plume te porte au-dessus du vide, et la potion de pierre te tient dans le vent.', 'Le chaudron est dans la salle d’à côté, à l’est.'] }] },
    { do: [{ say: 'Nous sommes toutes les quatre ! Ce soir, on dort dans la même lanterne.' }] },
  ],
};
const light = { type: 'pickup', item: 'little_light' };

// ----------------------------------------------------------------- la Porte bavarde et ses trois corbeaux
// Remettre les dessins dans l'ordre : trois indices, un seul ordre possible.
const ORDERS = {
  6: { clues: ['Le soleil passe en premier !', 'L’étoile passe en dernier !', 'La lune est entre les deux !'], good: 'Soleil, lune, étoile', wrong: ['Lune, soleil, étoile', 'Soleil, étoile, lune'] },
  8: { clues: ['La lune passe avant l’étoile.', 'Le soleil n’est pas en premier.', 'L’étoile n’est pas au milieu.'], good: 'Lune, soleil, étoile', wrong: ['Soleil, lune, étoile', 'Lune, étoile, soleil'] },
  10: { clues: ['Le soleil passe juste après la comète.', 'L’étoile passe avant la comète.', 'La lune passe après tous les autres.'], good: 'Étoile, comète, soleil, lune', wrong: ['Comète, soleil, étoile, lune', 'Étoile, soleil, comète, lune'] },
};
const byAge = (make) => [{ if: { age: 10 }, then: make(ORDERS[10]), else: [{ if: { age: 8 }, then: make(ORDERS[8]), else: make(ORDERS[6]) }] }];
const password = (o) => {
  const no = (label) => ({ label, do: [{ say: ['Pfff ! Raté ! Un des corbeaux ne serait pas d’accord.', `Ils disent toujours la même chose : ${o.clues.map((t) => `« ${t} »`).join(' ')}`] }] });
  const yes = { label: o.good, do: [{ say: ['C’est... c’est juste ! Oh non. Il va être furieux. Il va me repeindre en rose.', 'Bon. Passe. Mais dis-lui que tu as poussé très fort !'] }, { setFlag: 'sy_password' }, { sound: 'gate_open' }] };
  return [{ ask: 'Alors, dans quel ordre sont les dessins ?', choices: [no(o.wrong[0]), no(o.wrong[1]), yes] }];
};
const DOOR = {
  type: 'npc',
  name: 'La Porte bavarde',
  role: 'quest',
  involved: ['tour'],
  sprite: 'porte',
  showWhen: { flag: 'sy_password', is: false },
  dialogue: [
    { when: CROWS, do: byAge(password) },
    {
      do: [
        {
          say: [
            'Halte ! Je suis une porte, et j’en suis fière ! Personne ne passe sans le mot de passe.',
            'C’est une suite de dessins, dans le bon ordre. Je ne dirai rien, même pas que les trois corbeaux la connaissent. Oups.',
          ],
        },
      ],
    },
  ],
};
const crow = (n, name, joke) => ({
  type: 'npc',
  name,
  role: 'quest',
  involved: ['tour'],
  sprite: 'corbeau',
  dialogue: [{ do: [{ say: 'Croâ ! Croâ ! Il penche la tête. Avec le sort Écho, tu saurais ce qu’il raconte.' }] }],
  echo: [
    {
      when: { flag: 'sy_password', is: false },
      do: [
        ...byAge((o) => [{ say: `Le mot de passe ? Je ne sais qu’une chose : ${o.clues[n - 1]}` }]),
        { if: { flag: `sy_crow_${n}`, is: false }, then: [{ setFlag: `sy_crow_${n}` }, { addCounter: 'sy_crows' }] },
      ],
    },
    { do: [{ say: joke }] },
  ],
});

// ----------------------------------------------------------------- Malombre
const MALOMBRE = {
  type: 'boss',
  name: 'Malombre',
  sprite: 'malombre',
  hp: 9,
  flag: 'malombre_defeated',
  shots: 'umbra',
  rest: 1.5,
  shieldText: '« Encore un sort ? Mes ombres ne partiront que si tu réponds juste ! »',
  resistText: 'L’épée passe à travers ses ombres. Il faut un sort !',
  defeatedText: 'Les ombres s’envolent ! Malombre est vaincu.',
  phases: [
    { above: 6, meltWith: 'grow', shots: 'umbra', moves: ['volley', 'decoys'], resistText: 'Ses ombres arrêtent l’épée ! Mais ses grands bois... Les lianes adoreraient s’y accrocher : sort Croissance !', shieldText: '« Des lianes, dans mes bois ? Elles ne serreront que si tu réponds juste ! »' },
    { above: 3, meltWith: 'lift', shots: 'umbra', moves: ['sweep', 'ring'], text: 'Assez de jardinage ! Je m’accroche à ma tour, et plus rien ne me fera bouger !', resistText: 'Il s’accroche au sol de toutes ses forces. Fais-le décoller, avec le sort Lévitation !', shieldText: '« Hé ! Mes pieds ! Repose-moi... ou réponds juste, si tu en es capable ! »' },
    { meltWith: 'echo', shots: 'umbra', moves: ['thunder', 'decoys', 'ring'], text: 'J’ai gardé un bout du tonnerre d’Orageon ! Va-t’en ! Laissez-moi tout seul dans le noir !', resistText: 'Il lance le tonnerre d’Orageon. Renvoie-le-lui, avec le sort Écho !', shieldText: '« Ma propre voix... C’est moi qui crie comme ça ? Réponds, si tu l’oses ! »' },
  ],
};
const FREED = {
  type: 'npc',
  name: 'Malombre',
  role: 'quest',
  involved: ['tour'],
  sprite: 'malombrelfe',
  showWhen: ['malombre_defeated', { flag: 'sy_feast', is: false }],
  dialogue: [
    {
      when: { quest: 'tour', step: 6 },
      do: [
        {
          ask: 'Un vieil elfe aux bois de cerf est assis par terre. Il n’ose pas te regarder.',
          speaker: '',
          choices: [
            { label: 'Pourquoi as-tu fait ça ?', do: [{ say: 'Personne ne me l’avait jamais demandé...' }] },
            { label: 'Tu vas bien ?', do: [{ say: 'Tu... tu me demandes si je vais bien ? À moi ?' }] },
          ],
        },
        {
          say: [
            'Autrefois, j’allumais les lanternes de Sylvelune. Toutes, chaque soir, avec la lumière que je portais en moi.',
            'Un soir, il ne m’en restait plus. J’ai eu si peur du noir que je me suis mis à voler celle des autres.',
            'Mais plus j’en volais, plus il faisait sombre. Une lumière qu’on enferme, ça n’éclaire personne.',
            'Toi, tu en as donné partout où tu passais. Et tu en as toujours autant ! Comment tu fais ?',
          ],
        },
        { say: 'Prends mon bâton. Il est rempli de tout ce que j’ai volé. Avec toi, il saura à qui le rendre.' },
        { give: 'star_staff', announce: true },
        { setFlag: 'sy_freed' },
        { sound: 'secret' },
        { say: ['Regarde ! La Grande Lanterne ! Elle se rallume...', 'J’irai m’excuser auprès de la reine. Tu veux bien y aller en premier ? J’ai un peu honte.'] },
      ],
    },
    { do: [{ say: ['Va, la reine t’attend. Azurine est juste là, elle a tout vu.', 'J’arrive. Je cherche mes mots. « Pardon », c’est un tout petit mot, mais il est lourd.'] }] },
  ],
};
/** Après la fête, il habite au village et il allume de nouveau les lanternes (placé dans sylve.js). */
export const MALOMBRE_HOME = {
  type: 'npc',
  name: 'Malombre, l’allumeur de lanternes',
  sprite: 'malombrelfe',
  showWhen: 'sy_feast',
  dialogue: [{ do: [{ say: ['Bonsoir, {player} ! J’ai déjà allumé douze lanternes. On m’a dit merci onze fois. La douzième, c’était un écureuil.', 'Quand j’ai un peu peur du noir, maintenant, je le dis. Et quelqu’un vient s’asseoir avec moi.'] }] }],
};
export const CORBIN_HOME = {
  type: 'npc',
  name: 'Corbin, le corbeau',
  sprite: 'corbeau',
  showWhen: 'sy_feast',
  dialogue: [{ do: [{ say: 'Croâ ! Il gonfle ses plumes. Il a l’air très content de sa nouvelle branche.' }] }],
  echo: [{ do: [{ say: ['J’ai suivi le patron. Ici, il y a des miettes de gâteau partout. Partout !', 'Et la Porte bavarde ? Elle raconte à tout le monde qu’elle t’a laissé passer par gentillesse.'] }] }],
};

// ----------------------------------------------------------------- les cartes
const F = 'tower_floor';
const on = (o, tile = F) => ({ tile, ...o });
const wisp = on({ type: 'enemy', kind: 'wisp', sprite: 'wisp', hp: 1, speed: 30, behavior: 'chase', sight: 62 });
const stock = (item) => on({ type: 'pickup', item, persist: false });
const caught = 'Hop ! Azurine te rattrape au vol et te repose dans la tour.';

export const TOUR_MAPS = {
  // Du bas vers le haut : la terrasse, puis les étages Croissance, Lévitation, Métamorphose et Écho. À l'est, les salles des potions.
  sylve_malombre: {
    name: 'La tour de Malombre',
    travel: true, // on peut toujours repartir : la carte de Sylvelune permet de voyager
    level: 'sylve_malombre',
    region: 'sylve',
    camera: 'rooms',
    caught,
    darkRooms: [[1, 0]],
    legend: { '#': 'tower_block', _: F, '=': 'tower_rug', O: 'night', ':': 'night_rim', g: 'tower_gale' },
    rows: [
      '#######E########################',
      '#######D########################',
      '#______=_______##______________#',
      '#_1____=_____2_##___w______w___#',
      '#______=_______##______________#',
      '#______=___________________j___#',
      '#______=_______##______________#',
      '#______=___3___##______w_______#',
      '#______=_______##______________#',
      '#_h____=_______##______________#',
      '#######H########################',
      '#######=########################',
      '#5_7#__=___#6_0#################',
      '#___#__=___#___##___ggggg______#',
      '#_X_#__=___#_Q_##___ggggg______#',
      '#___#__=___#___##___ggggg___j__#',
      '#####__=___#####____ggggg______#',
      '#___8__=____9_______ggggg______#',
      '#______=_______##___ggggg______#',
      '#______=_______##___ggggg______#',
      '#______=_______##___ggggg______#',
      '#######=########################',
      '#######G########################',
      '#______=_______##OOOOOOOOOOOOOO#',
      '#______=_______##___OOOOOOOOOOO#',
      '#OOOO__=_S_____##___OOOOOOO___O#',
      '#OPOO_R=____________OOOOOOO_j_O#',
      '#OOOO__=_______##___OOOOOOO___O#',
      '#______=___OOOO##___OOOOOOOOOOO#',
      '#______=___OOpO##___OOOOOOOOOOO#',
      '#______=___OOOO##OOOOOOOOOOOOOO#',
      '#______=_____h_##OOOOOOOOOOOOOO#',
      '#######=########################',
      '#######A########################',
      '#______=_______#################',
      '#______=_______##_a_a_a_a_c_c__#',
      '#___L__=____w__##______________#',
      '#______=_______##_____C________#',
      '#OOOOOOOOOOOOOO##______________#',
      '#OOOOOOOOOOOOOO##______________#',
      '#OOOOOOOOOOOOOO##__I______d_d__#',
      '#__U___V_____________________d_#',
      '#______=_______##__________e_e_#',
      '#######=########################',
      '#######=########################',
      '::____h=_____:::::::::::::::::::',
      ':______=______::::::::::::::::::',
      ':______=___Z__::::::::::::::::::',
      ':__B___=______::::::::::::::::::',
      ':______=______::::::::::::::::::',
      ':______=______::::::::::::::::::',
      ':______=______::::::::::::::::::',
      '::____________::::::::::::::::::',
      ':::__________:::::::::::::::::::',
      '::::::::::::::::::::::::::::::::',
    ],
    objects: {
      E: { type: 'warp', tile: 'tower_door', to: 'sylve_cime', at: [7, 8], facing: 'up' },
      D: on(DOOR, 'tower_rug'),
      1: on(crow(1, 'Plume-Grise, le corbeau', 'Tu as fait rougir la Porte ! C’est du bois, pourtant. Bravo.')),
      2: on(crow(2, 'Bec-Tordu, le corbeau', 'Le patron n’est pas méchant, tu sais. Il laisse une petite lampe allumée, la nuit. Il croit qu’on ne le voit pas.')),
      3: on(crow(3, 'Corbin, le corbeau', 'Avant, le patron allumait des lanternes. Il chantait, même ! Faux, mais il chantait.')),
      H: { type: 'gate', tile: 'tower_rug', openWhen: 'sy_tw_fox' },
      // 3e étage : 8 → 5, 7 → 6, la dalle, puis 0 → 9 (bouché tant qu'on n'est pas passé)
      5: on({ type: 'burrow', link: 'ouest', out: 'down' }),
      8: on({ type: 'burrow', link: 'ouest', out: 'down' }),
      7: on({ type: 'burrow', link: 'secret', out: 'down' }),
      6: on({ type: 'burrow', link: 'secret', out: 'down' }),
      0: on({ type: 'burrow', link: 'sortie', out: 'down' }),
      9: on({ type: 'burrow', link: 'sortie', out: 'down', shutBy: 'sy_tw_way' }),
      Q: on({ type: 'plate', flag: 'sy_tw_fox', sticky: true }),
      X: on({ type: 'chest', item: 'coin', count: 40 }),
      // 2e étage : chaque rocher vole de quatre cases
      G: { type: 'gate', tile: 'tower_rug', openWhen: PLATES },
      R: on({ type: 'boulder', far: 4 }),
      S: on({ type: 'boulder', far: 4 }),
      P: on({ type: 'plate', flag: PLATES[0], sticky: true, counter: 'sy_tw_rocks' }),
      p: on({ type: 'plate', flag: PLATES[1], sticky: true, counter: 'sy_tw_rocks' }),
      // 1er étage
      A: { type: 'gate', tile: 'tower_rug', openWhen: 'sy_tw_lamp' },
      L: on({ type: 'lamptree', flag: 'sy_tw_lamp' }),
      V: on({ type: 'sprout', tiles: [40, 39, 38].flatMap((y) => [[7, y], [8, y]]), to: 'vine_walk' }),
      U: on(LUEUR),
      C: on({ type: 'cauldron', recipes: [{ ...FEATHER_RECIPE, when: null }, { ...STONE_RECIPE, when: null }], idle: 'Le chaudron de Malombre. Une étiquette dit : « NE PAS TOUCHER ». Dessous, en tout petit : « s’il vous plaît ».' }),
      I: on({ type: 'sign', title: 'Le laboratoire de Malombre', text: ['Potion de plume : 4 nénuphars d’argent, 2 mousses d’or. Pour flotter au-dessus du vide.', 'Potion de pierre : 3 laines de nuage, 2 pierres de vent. Pour ne pas s’envoler.'] }),
      a: stock('silver_lily'),
      c: stock('gold_moss'),
      d: stock('cloud_wool'),
      e: stock('wind_stone'),
      // la terrasse
      Z: on(AZURINE_WAITS),
      B: on({ type: 'sign', text: ['« TOUR DE MALOMBRE. Défense d’entrer. Défense de sonner. Défense d’être gentil. »', 'Quelqu’un a ajouté dessous, à la craie : « croâ ».'] }),
      j: on(light),
      w: wisp,
      h: on({ type: 'pickup', item: 'heart' }),
    },
  },
  sylve_cime: {
    name: 'La cime de la tour',
    level: 'sylve_malombre',
    region: 'sylve',
    camera: 'rooms',
    caught,
    legend: { _: F, '=': 'tower_rug', ':': 'night_rim' },
    rows: [
      '::::::::::::::::',
      '::::::::::::::::',
      ':::_________::::',
      '::_N__________::',
      ':______M_______:',
      ':____________Z_:',
      ':h_____________:',
      ':______F______h:',
      '::____________::',
      ':::____==____:::',
      ':::::::SS:::::::',
    ],
    objects: {
      S: { type: 'warp', tile: 'tower_rug', to: 'sylve_malombre', at: [7, 2], facing: 'down' },
      M: on(MALOMBRE),
      F: on(FREED),
      N: on({ type: 'beacon', flag: 'sy_freed' }),
      Z: on(AZURINE_TOP),
      h: on({ type: 'pickup', item: 'heart' }),
    },
  },
};

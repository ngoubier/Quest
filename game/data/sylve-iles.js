// SYLVELUNE, étape 4 — les îles volantes : neuf îles au-dessus des nuages, et le nid où gronde Orageon.
// Nouveau sort : Écho (gameplay/objects/echo.js, et `echo` d'un Npc). Les animaux parlent ; les moutons-nuages soufflent des ponts.
// Nouvelle potion : la pierre, qui rend trop lourd pour le vent. Boss : Orageon, à qui le sort Écho renvoie son propre tonnerre.
import { castSpell, drinkStone } from '../../gameplay/index.js';
import { AZURINE_TOUR, blowScale } from './sylve-azurine.js'; // étape 5

export const ILES_ITEMS = {
  spell_echo: {
    icon: 'spell_echo',
    name: 'baguette d’écho',
    description: 'Lance le sort Écho ({b:item}) : tu comprends les animaux, et ils te comprennent. Essaie-le partout à Sylvelune !',
    role: 'Te fait parler avec les animaux',
    family: 'magic',
    quest: true,
    tool: (adv, hero) => castSpell(adv, hero, 'echo'),
  },
  cloud_wool: { icon: 'cloud_wool', name: 'laine de nuage', plural: 'laines de nuage', description: 'Un flocon perdu par un mouton-nuage. Elle ne pèse rien du tout.', max: 9, quest: true },
  wind_stone: { icon: 'wind_stone', name: 'pierre de vent', plural: 'pierres de vent', description: 'Le vent a essayé de la soulever pendant mille ans. Il a abandonné.', max: 6, quest: true },
  stone_potion: { icon: 'stone_potion', name: 'potion de pierre', plural: 'potions de pierre', description: 'Bois-la, et le vent ne te pousse plus pendant 16 secondes.', max: 3, use: drinkStone },
  dragon_scale: { icon: 'dragon_scale', name: 'écaille d’Azurine', description: 'Un cadeau de la grande dragonne. Souffle dessus, dehors, à Sylvelune : elle vient te chercher.', quest: true, keep: true, use: blowScale },
};

const BABIES = ['sy_baby_1', 'sy_baby_2', 'sy_baby_3'];
const DRAGONS = ['braisille', 'rafale', 'pepin'];
const CLUES = ['sy_clue_1', 'sy_clue_2', 'sy_clue_3'];

export const ILES_QUESTS = [
  {
    id: 'iles',
    difficulty: 3,
    kind: 'main',
    title: 'La voix des dragons',
    won: 'Tu as rendu le ciel aux dragons.',
    steps: [
      {
        goal: 'Rejoindre les îles volantes avec le phénix, et trouver Zéphyrin',
        done: 'sy_zephyrin',
        hints: ['Le phénix t’attend sur la rive, à gauche de la tour d’Ondin. Sur la carte de Sylvelune, choisis « La tour d’Ondin », puis marche vers la gauche.', 'Zéphyrin habite sur la première île, tout près de l’endroit où le phénix te pose.'],
      },
      {
        goal: 'Parler à la grande dragonne, avec le sort Écho',
        done: 'sy_azurine',
        hints: ['Suis le pont de nuages vers le nord. On ne peut pas la rater, elle est énorme !', 'Mets-toi devant elle, puis lance le sort Écho : {b:item}.'],
      },
      {
        goal: 'Retrouver les bébés dragons ({counter:sy_babies}/3)',
        done: BABIES,
        hints: [
          'Un bébé est sur l’île de l’ouest. Le mouton-nuage, au bout du chemin, sait faire des ponts : parle-lui avec le sort Écho.',
          'Un autre est à l’est, derrière le grand vent. La potion de pierre se prépare dans le chaudron de Zéphyrin : 3 laines de nuage et 2 pierres de vent, à cueillir sur les îles du sud.',
          'Le dernier est au nord-ouest, derrière une grille. Un renard y va par le terrier de l’île de l’ouest. Là-haut, fais voler le rocher jusqu’à la dalle, sur la petite île d’en face.',
        ],
      },
      {
        goal: 'Calmer Orageon, l’orage qui a pris le nid',
        done: 'orageon_defeated',
        hints: ['Le nid est tout au nord, au bout du chemin de la grande dragonne.', 'L’épée passe à travers son bouclier de vent. Renvoie-lui son tonnerre, avec le sort Écho !', 'Sa foudre tombe en ligne. Regarde les ombres au sol, et sors de la ligne.'],
      },
      { goal: 'Annoncer la bonne nouvelle à Azurine, la grande dragonne', done: 'sy_skies' },
    ],
    rewards: [{ maxHp: 2 }, { give: 'coin', count: 40 }, { toast: 'Le ciel est libre ! Ta vie maximale augmente.' }],
  },
  {
    id: 'brouteur',
    difficulty: 2,
    kind: 'side',
    title: 'Qui a brouté la queue du phénix ?',
    steps: [
      {
        goal: 'Interroger les moutons-nuages, avec le sort Écho ({counter:sy_clues}/3)',
        done: CLUES,
        hints: ['Ils sont trois témoins : un sur l’île du sud-ouest, un sur l’île du sud-est, et un près de la grande dragonne.'],
      },
      { goal: 'Dire au phénix le numéro du coupable', done: 'sy_sheep', hints: ['Un mouton-nuage peut répéter son indice : relance-lui le sort Écho.', 'Garde seulement le numéro qui va avec les trois indices à la fois.'] },
    ],
  },
];

// ----------------------------------------------------------------- potion
export const STONE_RECIPE = {
  id: 'stone',
  name: 'Potion de pierre',
  icon: 'stone_potion',
  color: '#c8a878',
  when: 'sy_azurine',
  needs: { cloud_wool: 3, wind_stone: 2 },
  parts: [
    { icon: 'cloud_wool', one: 'flocon de laine', many: 'flocons de laine' },
    { icon: 'wind_stone', one: 'caillou', many: 'cailloux' },
  ],
  tables: {
    young: [[1, 2, 2, 2], [1, 3, 2, 2], [1, 1, 3, 3]],
    mid: [[3, 6, 9, 5], [2, 6, 4, 5], [4, 8, 12, 3]],
    old: [[4, 6, 10, 6], [6, 9, 15, 4], [8, 12, 20, 6]],
  },
  gives: 'stone_potion',
  count: 2,
  max: 2,
  after: [{ say: 'Attention, les fioles sont très lourdes ! Bois-en une juste devant le grand vent, à l’est.', speaker: 'Zéphyrin' }],
};

// ----------------------------------------------------------------- le phénix : il emmène, et il ramène
const fly = (to, at) => ({ travel: { to, at, facing: 'up' } });
export const PHENIX = {
  type: 'npc',
  name: 'Le phénix',
  role: 'quest',
  involved: ['iles'],
  sprite: 'phenix',
  carries: 'sylve_iles',
  showWhen: 'sy_feather',
  dialogue: [
    {
      do: [
        {
          ask: 'Le phénix reconnaît la plume dans ta main. Il se baisse, et il ouvre ses grandes ailes tièdes.',
          choices: [
            { label: 'Monter sur son dos', do: [fly('sylve_iles', [22, 28])] },
            { label: 'Pas maintenant', do: [{ say: 'Le phénix hoche la tête. Il a tout son temps : il a mille ans.' }] },
          ],
        },
      ],
    },
  ],
  echo: [{ do: [{ say: 'Bien le bonjour ! Oui, je parle. Je parlais déjà avant, mais tu n’écoutais pas avec la bonne baguette.' }] }],
};

const home = { label: 'Redescendre dans la forêt', do: [fly('sylve', [15, 9])] };
const stay = { label: 'Rester ici', do: [] };
// Une devinette de nombres selon l'âge : trois indices, un seul numéro possible.
const CASES = {
  6: { clues: ['Son numéro est plus grand que 3 !', 'Son numéro est plus petit que 6 !', 'Ce n’est pas le numéro 4, il dormait !'], good: 5, wrong: [4, 7], from: 'de 1 à 9' },
  8: { clues: ['Son numéro est pair : il finit par 0, 2, 4, 6 ou 8.', 'Son numéro est entre 10 et 16.', 'Son numéro est dans la table de 3 !'], good: 12, wrong: [14, 15], from: 'de 1 à 20' },
  10: { clues: ['Son numéro est dans la table de 5.', 'Son numéro est entre 30 et 50.', 'Si on additionne ses deux chiffres, on trouve 9 !'], good: 45, wrong: [35, 36], from: 'de 1 à 60' },
};
const byAge = (make) => [{ if: { age: 10 }, then: make(CASES[10]), else: [{ if: { age: 8 }, then: make(CASES[8]), else: make(CASES[6]) }] }];
const accuse = (c) => {
  const label = (n) => `Le numéro ${n}`;
  const no = (n) => ({ label: label(n), do: [{ say: `Le numéro ${n} ? Hum... Un des indices ne va pas avec lui. Relis-les un par un : ${c.clues.map((t) => `« ${t} »`).join(' ')}` }] });
  const yes = {
    label: label(c.good),
    do: [
      { say: ['Le numéro ' + c.good + ' ! Trois indices, un seul coupable. Quelle belle enquête !', 'Il dit qu’il a pris ma queue pour un coucher de soleil. Bon... C’est presque un compliment.'] },
      { setFlag: 'sy_sheep' },
      { give: 'coin', count: 30, announce: true },
      { give: 'hint', count: 2, announce: true },
    ],
  };
  return [{ ask: 'Alors, qui a brouté ma queue ?', choices: [no(c.wrong[0]), yes, no(c.wrong[1])] }];
};
const PHENIX_UP = {
  type: 'npc',
  name: 'Le phénix',
  role: 'quest',
  gives: ['brouteur'],
  involved: ['brouteur'],
  sprite: 'phenix',
  carries: 'sylve',
  dialogue: [
    { when: [{ quest: 'brouteur', status: 'none' }, { item: 'spell_echo' }], do: [{ ask: 'Le phénix te montre sa queue : il y manque un morceau ! Il a l’air vexé. Avec le sort Écho, tu saurais pourquoi.', choices: [stay, home] }] },
    { do: [{ ask: 'Le phénix lisse ses plumes en te regardant. Où veux-tu aller ?', choices: [stay, home] }] },
  ],
  echo: [
    {
      when: { quest: 'brouteur', status: 'none' },
      do: [
        {
          ask: 'Regarde ma queue ! Un mouton-nuage l’a broutée pendant ma sieste ! Tu m’aides à trouver lequel ?\nQuête : {level:brouteur}',
          choices: [
            { label: 'Oui', do: [{ startQuest: 'brouteur' }, ...byAge((c) => [{ say: `Chaque mouton porte un numéro, ${c.from}. Trois d’entre eux ont tout vu. Lance-leur le sort Écho, et retiens bien leurs indices !` }])] },
            { label: 'Non', do: [{ say: 'Très bien. Je bouderai donc tout seul, avec élégance.' }] },
          ],
        },
      ],
    },
    { when: { quest: 'brouteur', step: 1 }, do: byAge(accuse) },
    { when: { quest: 'brouteur', status: 'active' }, do: [{ say: 'Tu as {counter:sy_clues} indices sur 3. Les moutons-nuages adorent bavarder, il suffit de leur demander.' }] },
    { do: [{ say: 'Ma queue repousse déjà. Elle sera encore plus belle : je l’ai décidé.' }] },
  ],
};

// ----------------------------------------------------------------- habitants des îles
const ZEPHYRIN = {
  type: 'npc',
  name: 'Zéphyrin, le gardien des vents',
  role: 'quest',
  involved: ['iles'],
  sprite: 'zephyrin',
  dialogue: [
    {
      when: { quest: 'iles', step: 0 },
      do: [
        {
          say: [
            'Oh ! Quelqu’un ! Pardonne ma barbe, le vent la coiffe comme il veut. Je suis Zéphyrin, le gardien des vents.',
            'Malombre est passé par ici. Il a jeté un orage géant dans le nid des dragons, et les bébés se sont enfuis partout !',
            'Azurine, la grande dragonne, rugit jour et nuit. Mais moi, je n’entends que « GROAAR ». Je suis trop vieux pour ce sort-là.',
            'Voici ton quatrième sort : Écho. Il fait parler les animaux. Va voir Azurine, au bout du pont de nuages, au nord !',
          ],
        },
        { give: 'spell_echo', announce: true },
        { setFlag: 'sy_zephyrin' },
      ],
    },
    { when: { quest: 'iles', step: 1 }, do: [{ say: 'Azurine est au nord, au bout du pont. Mets-toi devant elle, et lance le sort Écho. Elle ne mord pas... je crois.' }] },
    {
      when: { quest: 'iles', step: 2 },
      do: [
        {
          say: [
            'Trois bébés dragons ! À l’ouest, demande un pont au mouton-nuage. À l’est, le vent est trop fort pour toi.',
            'Mon chaudron sait faire la potion de pierre : 3 laines de nuage et 2 pierres de vent. On en trouve sur les deux îles du sud. Tu en as {item:cloud_wool} et {item:wind_stone}.',
          ],
        },
      ],
    },
    { when: { quest: 'iles', step: 3 }, do: [{ say: ['Orageon garde le nid. L’épée passe à travers lui comme dans de la fumée !', 'Mais son tonnerre... Un tonnerre, ça se renvoie. Il te faut de l’écho, tu comprends ?'] }] },
    { when: { quest: 'iles', step: 4 }, do: [{ say: 'Le ciel est redevenu bleu ! Cours le dire à Azurine !' }] },
    { do: [{ say: ['Écoute : le vent chante au lieu de crier. C’est toi qui as fait ça.', 'Mon chaudron est à toi : 3 laines de nuage et 2 pierres de vent pour deux potions de pierre.'] }] },
  ],
};

const AZURINE = {
  type: 'npc',
  name: 'Azurine, la grande dragonne',
  role: 'quest',
  involved: ['iles', 'vol'],
  sprite: 'dragonne',
  carries: 'sylve_malombre',
  dialogue: [
    { when: { quest: 'iles', step: 1 }, do: [{ say: 'GROAAAR ! Son souffle te décoiffe. Elle a l’air triste, pas méchante. Le sort Écho t’aiderait à la comprendre.' }] },
    { when: { quest: 'iles', step: 2 }, do: [{ say: 'Grrroû ? Elle regarde au loin, vers les îles. Il manque encore des bébés dragons.' }] },
    { when: { quest: 'iles', step: 4 }, do: [{ say: 'Grrrou ! Elle attend que tu lui parles, avec le sort Écho.' }] },
    { do: [{ say: 'Grrrou. Elle pose doucement son gros museau contre ton épaule.' }] },
  ],
  echo: [
    {
      when: { quest: 'iles', step: 1 },
      do: [
        {
          say: [
            'Tu... tu me comprends ? Enfin ! Je crie depuis des jours, et tout le monde se cache !',
            'Un orage méchant dort dans notre nid. Mes trois petits ont eu peur, et ils se sont envolés au hasard.',
            'Je suis trop grosse pour les ponts de nuages. Retrouve-les, je t’en prie ! Parle-leur doucement, avec le sort Écho.',
          ],
        },
        { setFlag: 'sy_azurine' },
      ],
    },
    { when: { quest: 'iles', step: 2 }, do: [{ say: 'Braisille aime les endroits calmes, à l’ouest. Rafale aime le vent, à l’est. Et Pépin... Pépin se cache toujours au fond, tout au nord-ouest.' }] },
    { when: { quest: 'iles', step: 3 }, do: [{ say: 'Mes trois petits sont là ! Il ne manque plus que notre nid. Il est juste derrière moi, au nord. Fais attention à la foudre !' }] },
    {
      when: { quest: 'iles', step: 4 },
      do: [
        {
          say: [
            'Le tonnerre s’est tu ! Tu entends ? Mes petits ronflent déjà dans leur nid.',
            'Prends cette écaille. Si un jour tu as besoin d’ailes, souffle dessus : je viendrai, où que tu sois.',
            'Car j’ai vu où Malombre s’est enfui. Tout en haut de sa tour noire. Et là-haut... aucun pont ne mène.',
          ],
        },
        { give: 'dragon_scale', announce: true },
        { setFlag: 'sy_skies' },
        { say: 'Et ce matin, en volant, j’ai vu un vieux théâtre se rallumer tout seul. Des ombres y dansent, sans personne devant... Cherche « Le théâtre des ombres » sur ta carte.' },
      ],
    },
    ...AZURINE_TOUR,
    { do: [{ say: ['Mes petits parlent de toi tous les soirs. Dans leurs histoires, tu craches du feu.', 'Repose-toi. Quand tu seras {g:prêt|prête} pour la tour de Malombre, je t’y emmènerai.'] }] },
  ],
};

/** Un bébé dragon perdu : il ne rentre que si on lui parle avec le sort Écho. n : 1 à 3 ; say : ce qu'il raconte. */
const lost = (n, name, seen, say, far) => ({
  type: 'npc',
  name,
  sprite: DRAGONS[n - 1],
  showWhen: [{ quest: 'iles', step: 2 }, { flag: `sy_baby_${n}`, is: false }],
  dialogue: [{ do: [{ say: seen }] }],
  echo: [
    ...(far ? [far] : []),
    { do: [{ say }, { setFlag: `sy_baby_${n}` }, { addCounter: 'sy_babies' }, { sound: 'lift' }, { toast: `${name.split(',')[0]} s’envole vers sa maman !` }] },
  ],
});
/** Les mêmes, rentrés près d'Azurine. */
const back = (n, name, say) => ({ type: 'npc', name, sprite: DRAGONS[n - 1], showWhen: `sy_baby_${n}`, dialogue: [{ do: [{ say: 'Pfiou ! Une petite étincelle te chatouille le nez.' }] }], echo: [{ do: [{ say }] }] });

/** Un mouton témoin : un indice par mouton pendant l'enquête du phénix, une blague sinon. */
const witness = (n, name, joke) => ({
  type: 'npc',
  name,
  sprite: 'mouton',
  dialogue: [{ do: [{ say: 'Bêêê ! Il mâche un petit bout de nuage.' }] }],
  echo: [
    {
      when: { quest: 'brouteur', status: 'active' },
      do: [
        ...byAge((c) => [{ say: `Le coupable ? Je l’ai vu ! ${c.clues[n - 1]}` }]),
        { if: { flag: `sy_clue_${n}`, is: false }, then: [{ setFlag: `sy_clue_${n}` }, { addCounter: 'sy_clues' }] },
      ],
    },
    { do: [{ say: joke }] },
  ],
});

const nimbus = { type: 'enemy', kind: 'nimbus', sprite: 'nimbus', hp: 2, speed: 26, behavior: 'chase', sight: 70 };
const heart = { type: 'pickup', item: 'heart' };
const bridge = (xs, ys) => ys.flatMap((y) => xs.map((x) => [x, y]));

export const ILES_MAPS = {
  // Au sud, l'île de Zéphyrin et du phénix ; au milieu, celle d'Azurine ; tout autour, six îles, chacune avec son chemin.
  sylve_iles: {
    name: 'Les îles volantes',
    travel: true, // dehors : la carte de Sylvelune permet de voyager
    level: 'sylve_iles',
    region: 'sylve',
    camera: 'follow',
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'sky', b: 'bush', c: 'cloud', g: 'gale' },
    rows: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~...~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~TT....T.~~~~~~~~~~~~~~~~~~~~~.....T~~~~~',
      '~~~..T.b......~~~.~~~~~~~~~~~~~~T...X.....~~',
      '~~~3.H....W..R.~.O.~~~~~~~~~~~~~.h........~~',
      '~~~..T.........~~.~~~~~~~~~~~~~~.......T.~~~',
      '~~~TTT.T5T..T~~~~~~~~~~~~~~~~~~~~..T8T..~~~~',
      '~~~~~~~~~~~~~~~~~~~~~.E.~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~.=.~~~~~~gggggggg~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~.=.~~~~~~gggggggg~~~~~~',
      '~~~~~~~~~~~~~~~~~~..j.=.L~~~~~gg~~~~gg~~~~~~',
      '~~~..T6T.~~~~~~~.T.i..=.....T~gg~~~~..T7T~~~',
      '~~~.....b.~~~~~~T...l.=....z..gg~~.......T~~',
      '~~.T.......~~~~~.u============gg~~......n..~',
      '~~.h.n.....~~~~~......=...b..~~~~~T........~',
      '~~..1....T.~~~~~~..b..=....T~~~~~~..T...2.~~',
      '~~~.......~~~~~~~~...==...~~~~~~~~~...vb..~~',
      '~~~~...T~~~~~~~~~~~~~cc~~~~~~~~~~~~~~T...~~~',
      '~~~~~~.~~~~~~~~~~~~~~cc~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~cc~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~cc~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~cc~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~cc~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~...~~~~~~~~~~.==..~~~~~~~~~~...~~~~~~',
      '~~~~~..x...k.~~~~.T..==S..~~~~~~~.T..y...~~~',
      '~~~..k......T.cccT.Z.==..P...~~~.k.......~~~',
      '~~~.....n....cccc....==......cc.........m.~~',
      '~~~.m......b.~~~~.C..==...b..cc.h...n.....~~',
      '~~~~~.T..k...~~~~..........~~~~~T.mb..k.T~~~',
      '~~~~~~~~~~~~~~~~~~~.....T~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    objects: {
      E: { type: 'warp', tile: 'path', to: 'sylve_nid', at: [8, 8], facing: 'up', requires: { any: [{ quest: 'iles', step: 3 }, 'orageon_defeated'] }, lockedText: 'Le tonnerre gronde, là-haut. Ramène d’abord les trois bébés dragons à leur maman.' },
      L: AZURINE,
      P: PHENIX_UP,
      Z: ZEPHYRIN,
      C: { type: 'cauldron', recipes: [STONE_RECIPE], idle: 'Le chaudron de Zéphyrin. Il est attaché au sol avec trois cordes, à cause du vent.' },
      S: { type: 'sign', text: ['LES ÎLES VOLANTES. Au nord : Azurine et le nid des dragons. Merci de ne pas sauter.', 'Si vous tombez, le phénix vous rattrape. Il commence à en avoir un peu assez.'] },
      W: { type: 'sign', text: ['« Le rocher vole tout droit, et la dalle aime ce qui est lourd. »', '« Mets-toi du bon côté, et vise la petite île d’en face. » Signé : Zéphyrin.'] },
      u: { type: 'cloudsheep', tiles: [15, 14, 13, 12, 11].flatMap((x) => [[x, 14], [x, 15]]), to: 'cloud', rest: [9, 15], name: 'Flocon, le mouton-nuage', say: ['Un pont vers l’ouest ? Rien de plus facile ! Je souffle, et les nuages se rangent.', 'Tu as demandé poliment, toi. D’habitude, on me dit juste « bêêê ».'], done: 'Bêêê ! Il a l’air très fier de son pont.' },
      v: { type: 'cloudsheep', tiles: bridge([37, 38], [19, 20, 21, 22, 23]), to: 'cloud', rest: [35, 26], name: 'Duvet, le mouton-nuage', say: ['Tu es {g:venu|venue} à pied, à travers le grand vent ?!', 'Pour rentrer, passe donc par le sud. Je te fais un pont, il n’y a pas un souffle de ce côté-là.'], done: 'Bêêê ! Il compte les nuages, et il s’endort à trois.' },
      R: { type: 'boulder', far: 4 },
      O: { type: 'plate', flag: 'sy_sky_plate', sticky: true },
      H: { type: 'gate', openWhen: 'sy_sky_plate' },
      1: lost(1, 'Braisille, bébé dragon', 'Un tout petit dragon, roulé en boule. Il éternue une étincelle et te regarde, l’air inquiet.', ['Tu parles dragon ? Atchi ! Pardon. Quand j’ai peur, j’éternue du feu.', 'Maman me cherche ? Alors je rentre ! Atchi !']),
      2: lost(2, 'Rafale, bébé dragon', 'Un petit dragon qui court après le vent. Il s’arrête et penche la tête.', ['Tu as vu ce vent ? J’ai fait la course avec lui. J’ai perdu. Trois fois.', 'Maman est triste ? Oh non ! Je file, plus vite que le vent, cette fois !']),
      3: lost(3, 'Pépin, bébé dragon', 'Un petit dragon tout rond, caché derrière sa queue. Il croit qu’on ne le voit pas.', ['Tu m’as trouvé ? Mais j’étais invisible ! J’avais fermé les yeux !', 'L’orage est parti ? Pas encore ? ... Bon. Avec toi, je veux bien être courageux.'], { when: { flag: 'sy_sky_plate', is: false }, do: [{ say: 'Il y a une grille ! Je suis derrière ! Je ne sais plus comment je suis entré...' }] }),
      i: back(1, 'Braisille, bébé dragon', 'Atchi ! C’est de joie, cette fois !'),
      j: back(2, 'Rafale, bébé dragon', 'Je m’entraîne ! Demain, je bats le vent !'),
      l: back(3, 'Pépin, bébé dragon', 'Je joue à cache-cache. Dis à personne que je suis là !'),
      x: witness(1, 'Cumulus, le mouton-nuage', 'Tu sais pourquoi les nuages pleurent ? Parce qu’on leur marche dessus sans dire pardon !'),
      y: witness(2, 'Brumette, le mouton-nuage', 'Autrefois, j’étais du brouillard. C’était très humide. Mouton, c’est mieux.'),
      z: witness(3, 'Pompon, le mouton-nuage', 'La grande dragonne ronfle si fort que j’ai changé d’île deux fois.'),
      5: { type: 'burrow', link: 'ciel', out: 'up' },
      6: { type: 'burrow', link: 'ciel', out: 'down' },
      7: { type: 'burrow', link: 'est', out: 'down' },
      8: { type: 'burrow', link: 'est', out: 'up' },
      X: { type: 'chest', item: 'coin', count: 50 },
      k: { type: 'pickup', item: 'cloud_wool', persist: false },
      m: { type: 'pickup', item: 'wind_stone', persist: false },
      n: nimbus,
      h: heart,
    },
  },
  sylve_nid: {
    name: 'Le nid des dragons',
    level: 'sylve_iles',
    region: 'sylve',
    camera: 'rooms',
    legend: { '.': 'floor', ',': 'floor_alt', '=': 'path', T: 'forest_tree', '~': 'sky_rim' }, // le bord du nid arrête
    rows: [
      '~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~',
      '~~~T..P....T~~~~',
      '~~............~~',
      '~..............~',
      '~......G.......~',
      '~.............h~',
      '~..M.........A.~',
      '~~............~~',
      '~~~....==....~~~',
      '~~~~~~~SS~~~~~~~',
    ],
    objects: {
      S: { type: 'warp', tile: 'path', to: 'sylve_iles', at: [22, 10], facing: 'down' },
      G: {
        type: 'boss',
        name: 'Orageon',
        sprite: 'orageon',
        hp: 6,
        flag: 'orageon_defeated',
        meltWith: 'echo',
        shots: 'zap',
        moves: ['thunder', 'volley', 'dash'],
        rest: 1.4,
        shieldText: '« BROUM ! Hein ? Qui me renvoie mon tonnerre ? Réponds plutôt à ma question ! »',
        resistText: 'L’épée passe à travers le vent. Renvoie-lui son tonnerre, avec le sort Écho !',
        defeatedText: 'Orageon se dégonfle... C’était un mouton !',
      },
      P: {
        type: 'npc',
        name: 'Orageon, le petit mouton gris',
        sprite: 'moutongris',
        showWhen: 'orageon_defeated',
        dialogue: [{ do: [{ say: 'Bêêê... Un tout petit mouton gris te regarde. Il a l’air d’avoir très honte.' }] }],
        echo: [{ do: [{ say: ['Pardon... Malombre m’a gonflé avec sa magie. Je ne savais même plus que j’étais un mouton.', 'Les bébés dragons m’ont dit que je pouvais rester dormir ici. Tu te rends compte ?'] }] }],
      },
      M: {
        type: 'apparition',
        sprite: 'malombre',
        name: 'Malombre',
        flag: 'sy_malombre3',
        when: 'orageon_defeated',
        near: 200,
        say: ['Encore toi, {player} ? Mes lanternes, mon crapaud, et maintenant mon orage !', 'Il ne me reste que ma tour. Mais elle touche la lune, et aucun pont n’y mène. Essaie donc de monter !'],
      },
      A: { type: 'chest', item: 'coin', count: 40, appearWhen: 'orageon_defeated' },
      h: heart,
    },
  },
};

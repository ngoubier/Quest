// PERLINE, la maman dauphin rose, au bord de la mer de Sylvelune (carte `sylve_plage`). Elle change le héros en sirène (fille) ou en triton (garçon) pour
// retrouver Plouf. Son trident, au bout du ponton, est l'autre entrée : le héros monte sur son dos, trident à la main. Les deux niveaux : game/dauphin/.
// On y va quand le petit d'Étoile est retrouvé ; on replonge autant de fois qu'on veut.
import { DauphinScene } from '../dauphin/DauphinScene.js';

const HOME = 'Perline t’attend dans l’eau, sur sa plage. C’est un lieu de la carte de Sylvelune.';
export const DAUPHIN_QUESTS = [
  {
    id: 'dauphin',
    difficulty: 1,
    kind: 'side',
    title: 'Le petit Plouf',
    steps: [
      {
        goal: 'Plonger avec Perline et retrouver Plouf au fond de la mer',
        done: 'sy_dolphin',
        hints: [HOME, 'Sous l’eau, ton chant réveille les coquillages, et Plouf lui répond.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
  {
    id: 'tresor_perline',
    difficulty: 1,
    kind: 'side',
    title: 'Sur le dos de Perline',
    steps: [
      {
        goal: 'Monter sur le dos de Perline et trouver le trésor du palais englouti',
        done: 'sy_treasure',
        hints: ['Le trident de Perline est planté au bout du ponton, sur sa plage.', 'Ton trident casse le corail, repousse les méduses et éclaire la grotte. Il vise tout seul ce qui est devant toi.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

const dive = (ride) => [{ sound: 'lift' }, { call: (ctx) => ctx.game.scenes.push(new DauphinScene({ state: ctx.state, toast: ctx.toast, ride })) }];
/** Se changer en sirène ; monter sur le dos de Perline. */
export const plunge = dive(false), ride = dive(true);
const NO = { label: 'Pas maintenant', do: [] };
const ready = { ask: 'Tu veux devenir {g:triton|sirène} ?', choices: [{ label: 'Oui, je plonge !', do: plunge }, NO] };

// Deux entrées séparées (demande de Nicolas, 30/12/2026). Elles s'ouvrent dès l'arrivée, sans ordre ; tant que Plouf est perdu, c'est son
// ami Sorbet qui guide la balade (voir DauphinScene) : Perline, pour devenir sirène ;
// son trident, au bout du ponton, pour monter sur son dos.
export const PERLINE = {
  type: 'npc',
  tile: 'sea',
  name: 'Perline, la maman dauphin',
  sprite: 'perline',
  role: 'quest',
  gives: ['dauphin'],
  involved: ['dauphin'],
  echo: [{ do: [{ say: 'Ton écho sonne juste ! Sous l’eau, il éclaire même le noir.' }] }],
  dialogue: [
    {
      when: { quest: 'dauphin', status: 'none' },
      do: [
        { say: ['Oh, {player} ! C’est toi qui as ramené le petit d’Étoile ? Alors tu peux m’aider, moi aussi.', 'Mon petit Plouf s’est perdu au fond de la mer. Le passage est trop étroit pour moi.', 'Je peux te changer en {g:triton, un garçon-sirène|sirène}, le temps d’une plongée. Tu sauras nager, sauter, et ton chant sera magique !'] },
        { startQuest: 'dauphin' },
        ready,
      ],
    },
    { when: { quest: 'dauphin', status: 'active' }, do: [{ say: 'Plouf est quelque part, tout au fond. Il doit avoir si peur, dans le noir...' }, ready] },
    {
      when: { quest: 'tresor_perline', status: 'none' },
      do: [{ say: ['Tu m’as rendu mon petit Plouf. À mon tour de te rendre service !', 'Mon trident est planté au bout du ponton. Prends-le, et tu monteras sur mon dos !'] }, ready],
    },
    { do: [{ say: 'Plouf ne parle plus que de toi ! Pour monter sur mon dos, prends le trident, au bout du ponton.' }, ready] },
  ],
};

const mount = { ask: 'Tu veux monter sur le dos de Perline ?', choices: [{ label: 'Oui, en selle !', do: ride }, NO] };
const SHE = 'Perline, la maman dauphin';
export const TRIDENT = {
  type: 'npc',
  tile: 'pier',
  name: 'Le trident de Perline',
  sprite: 'perline', // son portrait, quand elle parle
  object: 'ride_trident',
  verb: 'ride',
  gives: ['tresor_perline'],
  dialogue: [
    {
      when: { quest: 'tresor_perline', status: 'none' },
      do: [
        { say: ['Tu as trouvé mon trident ! Prends-le, et monte sur mon dos : je t’emmène au palais englouti.', 'Un trésor y dort, fermé par trois clés. Le trident casse le corail : nous passerons partout !'], speaker: SHE },
        { startQuest: 'tresor_perline' },
        mount,
      ],
    },
    { when: { quest: 'tresor_perline', status: 'active' }, do: [{ say: 'Le trésor du palais t’attend. Mon dos aussi !', speaker: SHE }, mount] },
    { do: [{ say: 'On repart en balade ?', speaker: SHE }, mount] },
  ],
};

export const DAUPHIN_MAPS = {
  sylve_plage: {
    name: 'La plage de Perline',
    level: 'sylve_plage',
    region: 'sylve',
    worldExit: true,
    camera: 'follow',
    legend: { '.': 'sand', S: 'sea', '=': 'pier', k: 'sea_rock', p: 'palm' },
    rows: [
      'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSS=t=SSSSSSSS',
      'SSSSSSSSSSSSSSSSSSS===SSSSSSSS',
      'SSSSSSSSSSSSSSSSSSS===SSSSSSSS',
      'SSSSSSSSSSSSSSdSSSS===SSSSSSSS',
      'k...SSS............===...SSS.k',
      'k............................k',
      'k..p....................hp...k',
      'k............................k',
      'k.......p.........p..........k',
      'k................I...........k',
      'k......................p.....k',
      'k.....p......................k',
      'k..C................p........k',
      'k.........p...............p..k',
      'kkkkkkkkkkkkkkVkkkkkkkkkkkkkkk',
    ],
    objects: {
      d: PERLINE,
      t: TRIDENT,
      V: { type: 'warp', tile: 'sand', worldMap: true, back: [14, 16] },
      I: { type: 'sign', tile: 'sand', text: ['LA PLAGE DE PERLINE. Au large, sous les vagues : le palais englouti des elfes.', 'Perline, dans l’eau : devenir {g:triton|sirène}. Le trident, au bout du ponton : monter sur son dos.'] },
      C: { type: 'chest', tile: 'sand', item: 'coin', count: 10 },
      h: { type: 'pickup', tile: 'sand', item: 'heart' },
    },
  },
};

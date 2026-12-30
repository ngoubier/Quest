// PERLINE, la maman dauphin rose, au bord de la mer de Sylvelune (carte `sylve_plage`). Elle change le héros en dauphin pour
// retrouver Plouf ; puis, à son tour, elle rend service : le héros monte sur son dos, trident à la main. Les deux niveaux : game/dauphin/.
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
        goal: 'Se changer en dauphin et retrouver Plouf au fond de la mer',
        done: 'sy_dolphin',
        hints: [HOME, 'Sous l’eau, ton écho réveille les coquillages, et Plouf lui répond.'],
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
        hints: [HOME, 'Ton trident casse le corail, repousse les méduses et éclaire la grotte. Il vise tout seul ce qui est devant toi.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

const dive = (ride) => [{ sound: 'lift' }, { call: (ctx) => ctx.game.scenes.push(new DauphinScene({ state: ctx.state, toast: ctx.toast, ride })) }];
/** Se changer en dauphin ; monter sur le dos de Perline. */
export const plunge = dive(false), ride = dive(true);
const NO = { label: 'Pas maintenant', do: [] };
const ready = { ask: 'Tu veux devenir dauphin ?', choices: [{ label: 'Oui, je plonge !', do: plunge }, NO] };
const both = { ask: 'Que veux-tu faire ?', choices: [{ label: 'Monter sur ton dos', do: ride }, { label: 'Devenir dauphin', do: plunge }, NO] };

export const PERLINE = {
  type: 'npc',
  tile: 'sea',
  name: 'Perline, la maman dauphin',
  sprite: 'perline',
  role: 'quest',
  gives: ['dauphin', 'tresor_perline'],
  involved: ['dauphin', 'tresor_perline'],
  echo: [{ do: [{ say: 'Ton écho sonne juste ! Sous l’eau, il éclaire même le noir.' }] }],
  dialogue: [
    {
      when: { quest: 'dauphin', status: 'none' },
      do: [
        { say: ['Oh, {player} ! C’est toi qui as ramené le petit d’Étoile ? Alors tu peux m’aider, moi aussi.', 'Mon petit Plouf s’est perdu au fond de la mer. Le passage est trop étroit pour moi.', 'Je peux te changer en dauphin, le temps d’une plongée. Tu sauras nager, sauter et chanter comme nous !'] },
        { startQuest: 'dauphin' },
        ready,
      ],
    },
    { when: { quest: 'dauphin', status: 'active' }, do: [{ say: 'Plouf est quelque part, tout au fond. Il doit avoir si peur, dans le noir...' }, ready] },
    {
      when: { quest: 'tresor_perline', status: 'none' },
      do: [
        { say: ['Tu m’as rendu mon petit Plouf. À mon tour de te rendre service !', 'Monte sur mon dos : je t’emmène au palais englouti. Un trésor y dort, fermé par trois clés.', 'Et prends ce trident. Il casse le corail : cette fois, je pourrai passer partout !'] },
        { startQuest: 'tresor_perline' },
        both,
      ],
    },
    { when: { quest: 'tresor_perline', status: 'active' }, do: [{ say: 'Le trésor du palais t’attend. Mon dos aussi !' }, both] },
    { do: [{ say: 'Plouf ne parle plus que de toi ! On repart en mer ?' }, both] },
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
      'SSSSSSSSSSSSSSSSSSSShSSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSSS=SSSSSSSSS',
      'SSSSSSSSSSSSSSSSSSSS=SSSSSSSSS',
      'SSSSSSSSSSSSSSdSSSSS=SSSSSSSSS',
      'k...SSS.............=...SSS..k',
      'k............................k',
      'k..p.....................p...k',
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
      V: { type: 'warp', tile: 'sand', worldMap: true, back: [14, 16] },
      I: { type: 'sign', tile: 'sand', text: ['LA PLAGE DE PERLINE. Au large, sous les vagues : le palais englouti des elfes.'] },
      C: { type: 'chest', tile: 'sand', item: 'coin', count: 10 },
      h: { type: 'pickup', tile: 'pier', item: 'heart' },
    },
  },
};

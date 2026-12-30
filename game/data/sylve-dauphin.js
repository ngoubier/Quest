// LE PETIT PLOUF — Perline, la maman dauphin du lac de lune, change le héros en dauphin. Le niveau lui-même : game/dauphin/.
// Elle vient au bord quand le petit d'Étoile est retrouvé ; on replonge autant de fois qu'on veut.
import { DauphinScene } from '../dauphin/DauphinScene.js';

export const DAUPHIN_QUESTS = [
  {
    id: 'dauphin',
    difficulty: 1,
    kind: 'side',
    title: 'Le petit Plouf',
    steps: [
      {
        goal: 'Se changer en dauphin et retrouver Plouf au fond du lac de lune',
        done: 'sy_dolphin',
        hints: ['Perline t’attend au bord du lac de lune, à Sylvelune. Parle-lui pour plonger.', 'Sous l’eau, ton écho réveille les coquillages, et Plouf lui répond.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const plunge = [
  { sound: 'lift' },
  { call: (ctx) => ctx.game.scenes.push(new DauphinScene({ state: ctx.state, toast: ctx.toast })) },
];
const ready = { ask: 'Tu veux devenir dauphin ?', choices: [{ label: 'Oui, je plonge !', do: plunge }, { label: 'Pas maintenant', do: [] }] };

export const PERLINE = {
  type: 'npc',
  tile: 'river',
  name: 'Perline, la maman dauphin',
  sprite: 'perline',
  role: 'quest',
  gives: ['dauphin'],
  involved: ['dauphin'],
  showWhen: 'sy_foal',
  echo: [{ do: [{ say: 'Ton écho sonne juste ! Sous l’eau, il éclaire même le noir.' }] }],
  dialogue: [
    {
      when: { quest: 'dauphin', status: 'none' },
      do: [
        { say: ['Oh, {player} ! C’est toi qui as ramené le petit d’Étoile ? Alors tu peux m’aider, moi aussi.', 'Mon petit Plouf s’est perdu au fond du lac de lune. Le passage est trop étroit pour moi.', 'Je peux te changer en dauphin, le temps d’une plongée. Tu sauras nager, sauter et chanter comme nous !'] },
        { startQuest: 'dauphin' },
        ready,
      ],
    },
    { when: { quest: 'dauphin', status: 'active' }, do: [{ say: 'Plouf est quelque part, tout au fond. Il doit avoir si peur, dans le noir...' }, ready] },
    { do: [{ say: 'Plouf ne parle plus que de toi ! Il voudrait encore sauter devant la lune. Tu viens ?' }, ready] },
  ],
};

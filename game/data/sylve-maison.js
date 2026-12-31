// LA MAISON À L'ENVERS — la maison de Mamie Zigzag a le hoquet : elle se retourne sans arrêt. Le niveau lui-même : game/maison/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { MaisonScene } from '../maison/MaisonScene.js';

export const MAISON_QUESTS = [
  {
    id: 'maison',
    difficulty: 1,
    kind: 'side',
    title: 'La maison à l’envers',
    steps: [
      {
        goal: 'Guérir le hoquet de la maison de Mamie Zigzag',
        done: 'sy_house',
        hints: ['Ouvre la carte de Sylvelune et choisis « La maison à l’envers ».', 'Trouve les trois rouages, puis remets la grande horloge à l’heure. Le tapis étoilé monte aux murs.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterHouse = [
  { if: { quest: 'maison', status: 'none' }, then: [{ startQuest: 'maison' }] },
  { call: (ctx) => ctx.game.scenes.push(new MaisonScene({ state: ctx.state, toast: ctx.toast })) },
];

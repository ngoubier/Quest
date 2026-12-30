// LE JARDIN DE LUCIOLE — une potion rend minuscule. Le niveau lui-même : game/minuscule/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { MinusculeScene } from '../minuscule/MinusculeScene.js';

export const MINUSCULE_QUESTS = [
  {
    id: 'minuscule',
    difficulty: 1,
    kind: 'side',
    title: 'Minuscule !',
    steps: [
      {
        goal: 'Rapporter la clé de Luciole, tombée dans la vieille souche',
        done: 'sy_tiny',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le jardin de Luciole ».', 'Les fourmis, puis la coccinelle, t’aideront si tu réponds à leur calcul.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterGarden = [
  { if: { quest: 'minuscule', status: 'none' }, then: [{ startQuest: 'minuscule' }] },
  { call: (ctx) => ctx.game.scenes.push(new MinusculeScene({ state: ctx.state, toast: ctx.toast })) },
];

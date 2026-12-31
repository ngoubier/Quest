// LE GÉANT ENDORMI — une montagne qui ronfle est un géant : son grelot est tombé dans son oreille. Le niveau lui-même : game/geant/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { GeantScene } from '../geant/GeantScene.js';

export const GEANT_QUESTS = [
  {
    id: 'geant',
    difficulty: 1,
    kind: 'side',
    title: 'Le géant endormi',
    steps: [
      {
        goal: 'Sortir le grelot de l’oreille du géant, sans le réveiller',
        done: 'sy_giant',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le géant endormi ».', 'Quand il ronfle, tu peux courir. Quand il se tait, avance sur la pointe des pieds. On grimpe à ce qui est poilu ou en laine.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterGiant = [
  { if: { quest: 'geant', status: 'none' }, then: [{ startQuest: 'geant' }] },
  { call: (ctx) => ctx.game.scenes.push(new GeantScene({ state: ctx.state, toast: ctx.toast })) },
];

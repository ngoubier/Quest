// LE THÉÂTRE DES OMBRES — l'ombre du héros s'est enfuie : on la rattrape avec une lanterne. Le niveau lui-même : game/ombres/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { OmbresScene } from '../ombres/OmbresScene.js';

export const OMBRES_QUESTS = [
  {
    id: 'ombres',
    difficulty: 1,
    kind: 'side',
    title: 'Le théâtre des ombres',
    steps: [
      {
        goal: 'Rattraper ton ombre au théâtre des ombres',
        done: 'sy_shadow',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le théâtre des ombres ».', 'Déplace la lanterne : plus elle est près d’un jouet, plus son ombre est grande. Les bords dorés sont solides.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterTheatre = [
  { if: { quest: 'ombres', status: 'none' }, then: [{ startQuest: 'ombres' }] },
  { call: (ctx) => ctx.game.scenes.push(new OmbresScene({ state: ctx.state, toast: ctx.toast })) },
];

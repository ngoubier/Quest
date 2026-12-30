// LES ARBRES GÉANTS — un bébé chouette est tombé du nid. Le niveau lui-même : game/arbres/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { ArbresScene } from '../arbres/ArbresScene.js';

export const ARBRES_QUESTS = [
  {
    id: 'arbres',
    difficulty: 1,
    kind: 'side',
    title: 'La cime des étoiles',
    steps: [
      {
        goal: 'Ramener Plumeau, le bébé chouette, dans son nid tout en haut',
        done: 'sy_owlet',
        hints: ['Ouvre la carte de Sylvelune et choisis « Les arbres géants ».', 'Sur une liane, saute quand le bouton devient rouge. Si tu tombes, les lucioles te rattrapent.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterTrees = [
  { if: { quest: 'arbres', status: 'none' }, then: [{ startQuest: 'arbres' }] },
  { call: (ctx) => ctx.game.scenes.push(new ArbresScene({ state: ctx.state, toast: ctx.toast })) },
];

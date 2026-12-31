// LA FORÊT MUSICALE — au-delà du marais, chaque plante joue une note (demande de Nicolas, 31/12/2026). Le niveau lui-même : game/foret/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { ForetScene } from '../foret/ForetScene.js';

export const FORET_QUESTS = [
  {
    id: 'foret',
    difficulty: 1,
    kind: 'side',
    title: 'La forêt musicale',
    steps: [
      {
        goal: 'Réveiller la forêt en musique et faire danser Grondebasse',
        done: 'sy_music',
        hints: ['Ouvre la carte de Sylvelune et choisis « La forêt musicale ».', 'Chaque note a sa couleur et sa forme. En haut de l’écran, la case jaune montre la prochaine note à jouer.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterForest = [
  { if: { quest: 'foret', status: 'none' }, then: [{ startQuest: 'foret' }] },
  { call: (ctx) => ctx.game.scenes.push(new ForetScene({ state: ctx.state, toast: ctx.toast })) },
];

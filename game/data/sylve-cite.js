// LA CITÉ SOUS LE LAC — une ville elfe engloutie dans le lac de lune (demande de Nicolas, 30/12/2026). Le niveau lui-même : game/cite/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { CiteScene } from '../cite/CiteScene.js';

export const CITE_QUESTS = [
  {
    id: 'cite',
    difficulty: 1,
    kind: 'side',
    title: 'La cité sous le lac',
    steps: [
      {
        goal: 'Retrouver la lanterne de lune, dans le temple de la cité engloutie',
        done: 'sy_city',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le lac de lune ».', 'Quand l’eau est basse, on marche dans les rues. Quand elle monte, elle te porte jusqu’en haut des tours.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterCity = [
  { if: { quest: 'cite', status: 'none' }, then: [{ startQuest: 'cite' }] },
  { call: (ctx) => ctx.game.scenes.push(new CiteScene({ state: ctx.state, toast: ctx.toast })) },
];

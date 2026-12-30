// LE GRAND VOL — la récompense après la tour : Azurine laisse tenir les rênes. Le vol lui-même : game/vol/.
// Il se refait autant qu'on veut : depuis la carte de Sylvelune, chez Azurine (sort Écho) ou en soufflant sur son écaille.
import { VolScene } from '../vol/VolScene.js';

export const AFTER_TOWER = { quest: 'tour', status: 'done' };

export const VOL_QUESTS = [
  {
    id: 'vol',
    difficulty: 1,
    kind: 'side',
    title: 'Le grand vol',
    steps: [
      {
        goal: 'Voler avec Azurine jusqu’à la Grande Lanterne',
        done: 'sy_flight',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le grand vol ».', 'Dehors, à Sylvelune, tu peux aussi ouvrir ton sac et souffler sur l’écaille d’Azurine.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const offerFlight = { if: { quest: 'vol', status: 'none' }, then: [{ startQuest: 'vol' }] };
export const takeOff = [
  offerFlight,
  { sound: 'lift' },
  { call: (ctx) => ctx.game.scenes.push(new VolScene({ state: ctx.state, toast: ctx.toast })) },
];
export const flightChoice = { label: 'Faire un grand vol', do: takeOff };

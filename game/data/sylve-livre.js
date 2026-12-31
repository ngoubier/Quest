// LE LIVRE MAGIQUE — parmi les livres rapportés à Luciole, l'un est vide : ses mots se sont envolés. Le niveau lui-même : game/livre/.
// On y entre depuis la carte de Sylvelune (data/worldmap.js), autant de fois qu'on veut.
import { LivreScene } from '../livre/LivreScene.js';

export const LIVRE_QUESTS = [
  {
    id: 'livre',
    difficulty: 1,
    kind: 'side',
    title: 'Le livre magique',
    steps: [
      {
        goal: 'Entrer dans le livre géant et finir son histoire',
        done: 'sy_book',
        hints: ['Ouvre la carte de Sylvelune et choisis « Le livre magique ».', 'Ramasse les lettres de la page, puis va sur le cadre rouge pour écrire le mot. Les lettres dorées cachent des mots secrets.'],
      },
    ],
    rewards: [{ give: 'coin', count: 30 }],
  },
];

export const enterBook = [
  { if: { quest: 'livre', status: 'none' }, then: [{ startQuest: 'livre' }] },
  { call: (ctx) => ctx.game.scenes.push(new LivreScene({ state: ctx.state, toast: ctx.toast })) },
];

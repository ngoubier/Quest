import { MomentScene } from './MomentScene.js';

// Fin de l'aventure : félicitations et bilan, puis continuer à explorer ou ouvrir l'Espace parents.
export class EndScene extends MomentScene {
  constructor(adv, { title = 'Fin de l’aventure', message = 'Bravo, tu as terminé le jeu !', pic = null } = {}) {
    super(adv, {
      title,
      tone: 'sky',
      pic,
      duo: pic && 'friend',
      sound: 'moment_end',
      music: 0,
      name: 'Bravo, {player} !',
      text: message,
      stats: endStats(adv),
      buttons: [
        { label: 'Continuer à explorer', kind: 'go', onSelect: (m) => m.close() },
        { label: 'Espace parents (bilan)', onSelect: () => adv.openParentSpace() },
      ],
    });
  }
}

/** Ce que l'enfant a fait dans toute l'aventure. */
export function endStats(adv) {
  const { state } = adv;
  const ok = Object.values(state.quiz?.stats ?? {}).reduce((n, s) => n + (s.ok ?? 0), 0);
  const quests = Object.values(state.quests ?? {}).filter((q) => q.status === 'done').length;
  const chests = Object.keys(state.flags ?? {}).filter((f) => f.startsWith('opened:') && state.flags[f]).length;
  return [
    { icon: 'icons/bulb', value: ok, label: ok > 1 ? 'réponses' : 'réponse' },
    { icon: 'icons/scroll', value: quests, label: quests > 1 ? 'quêtes' : 'quête' },
    { icon: 'icons/chest', value: chests, label: chests > 1 ? 'coffres' : 'coffre' },
  ];
}

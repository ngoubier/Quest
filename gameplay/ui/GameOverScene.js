import { MomentScene } from './MomentScene.js';

// Écran de défaite : repartir de l'entrée du niveau (vie pleine, monstres revenus,
// tout ce qui a été gagné est conservé) ou recharger la sauvegarde. Pas d'annulation : il faut choisir.
export class GameOverScene extends MomentScene {
  constructor(adv) {
    super(adv, {
      title: 'Tu es à terre…',
      tone: 'night',
      hero: 'ko',
      confetti: false,
      music: 0,
      sound: 'gameover',
      name: 'Courage !',
      text: 'Tu gardes tout ce que tu as gagné.',
      buttons: [
        { label: 'Réessayer', kind: 'go', onSelect: (m) => (m.close(), adv.restartLevel()) },
        { label: 'Charger la sauvegarde', enabled: () => adv.hasSave(), onSelect: (m) => (m.close(), adv.loadGame()) },
      ],
    });
  }
}

import { MenuScene } from '../../engine/index.js';

// Écran de défaite : repartir de l'entrée du niveau (vie pleine, monstres revenus,
// tout ce qui a été gagné est conservé) ou recharger la sauvegarde.
export class GameOverScene extends MenuScene {
  constructor(adv) {
    super({
      title: 'TU ES À TERRE',
      width: 180,
      items: [
        { label: 'Repartir de l’entrée', onSelect: (m) => (m.close(), adv.restartLevel()) },
        { label: 'Charger la sauvegarde', enabled: () => adv.hasSave(), onSelect: (m) => (m.close(), adv.loadGame()) },
      ],
    });
  }

  // Pas d'annulation possible : il faut choisir.
  update(dt) {
    if (this.input.cancelled()) return;
    super.update(dt);
  }

  draw(r) {
    r.withAlpha(0.6, () => r.rect(0, 0, r.width, r.height, '#300'));
    super.draw(r);
    const s = this.game.style;
    r.fitText('Tu gardes tout ce que tu as gagné.', r.width / 2, Math.round(r.height / 2) + 52, r.width - 16, { color: s.onDark.text, size: 8, font: s.font, align: 'center', shadow: '#000' });
  }
}

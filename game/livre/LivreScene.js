// LE LIVRE MAGIQUE, vu du jeu : un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie (`lights` : les mots secrets). Renvoie les pièces gagnées. */
export const keepBook = (state, result) => keepBest(state, 'livre', 'sy_book', result);

export class LivreScene extends Level3DScene {
  sorry = 'Le livre magique a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#ffd9a8';

  load() {
    return Promise.all([import('./ecran.js'), import('./livre.js')]);
  }

  open([{ openScreen }, { openBook }]) {
    const { state } = this, best = state.counter('livre_lights');
    this.screen = openScreen({ best, stars: state.counter('livre_stars') });
    // ici on écrit des mots : c'est le niveau en français qui compte
    this.play = openBook(this.screen.root, { ...this.common, age: state.effectiveAge('francais'), best, onFinish: (r) => (this.coins += keepBook(state, r)) });
  }
}

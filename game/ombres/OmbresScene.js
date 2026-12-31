// LE THÉÂTRE DES OMBRES, vu du jeu : un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie (`lights` : les étoiles ramassées). Renvoie les pièces gagnées. */
export const keepShadow = (state, result) => keepBest(state, 'ombres', 'sy_shadow', result);

export class OmbresScene extends Level3DScene {
  sorry = 'Le théâtre des ombres a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#0b0820';

  load() {
    return Promise.all([import('./ecran.js'), import('./theatre.js')]);
  }

  open([{ openScreen }, { openTheatre }]) {
    const { state } = this, best = state.counter('ombres_lights');
    this.screen = openScreen({ best, stars: state.counter('ombres_stars') });
    this.play = openTheatre(this.screen.root, { ...this.common, best, onFinish: (r) => (this.coins += keepShadow(state, r)) });
  }
}

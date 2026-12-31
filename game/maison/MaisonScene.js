// LA MAISON À L'ENVERS, vue du jeu : un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie (`lights` : les chaussettes). Renvoie les pièces gagnées. */
export const keepHouse = (state, result) => keepBest(state, 'maison', 'sy_house', result);

export class MaisonScene extends Level3DScene {
  sorry = 'La maison à l’envers a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#3a1f4a';

  load() {
    return Promise.all([import('./ecran.js'), import('./maison.js')]);
  }

  open([{ openScreen }, { openHouse }]) {
    const { state } = this, best = state.counter('maison_lights');
    this.screen = openScreen({ best, stars: state.counter('maison_stars') });
    this.play = openHouse(this.screen.root, { ...this.common, best, onFinish: (r) => (this.coins += keepHouse(state, r)) });
  }
}

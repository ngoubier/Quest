// MINUSCULE, vu du jeu : le jardin de Luciole, un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest, portrait } from '../niveau3d.js';

/** Garde la meilleure partie. Renvoie les pièces gagnées. */
export const keepGarden = (state, result) => keepBest(state, 'mini', 'sy_tiny', result);

export class MinusculeScene extends Level3DScene {
  sorry = 'Le jardin de Luciole a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#2c5a2a';

  load() {
    return Promise.all([import('./ecran.js'), import('./minuscule.js')]);
  }

  open([{ openScreen }, { shrink }]) {
    const { state } = this, best = state.counter('mini_lights');
    this.screen = openScreen({ best, stars: state.counter('mini_stars') });
    this.play = shrink(this.screen.root, { ...this.common, best, portrait: portrait('apprentie'), onFinish: (r) => (this.coins += keepGarden(state, r)) });
  }
}

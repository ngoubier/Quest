// LE GÉANT ENDORMI, vu du jeu : une montagne qui ronfle, un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie. Renvoie les pièces gagnées. */
export const keepGiant = (state, result) => keepBest(state, 'geant', 'sy_giant', result);

export class GeantScene extends Level3DScene {
  sorry = 'Le géant endormi a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#2c2560';

  load() {
    return Promise.all([import('./ecran.js'), import('./geant.js')]);
  }

  open([{ openScreen }, { climbGiant }]) {
    const { state } = this, best = state.counter('geant_lights');
    this.screen = openScreen({ best, stars: state.counter('geant_stars') });
    this.play = climbGiant(this.screen.root, { ...this.common, best, onFinish: (r) => (this.coins += keepGiant(state, r)) });
  }
}

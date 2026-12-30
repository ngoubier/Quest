// LA CIME DES ÉTOILES, vu du jeu : les arbres géants, un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest, portrait } from '../niveau3d.js';

/** Garde la meilleure partie. Renvoie les pièces gagnées. */
export const keepNest = (state, result) => keepBest(state, 'arbres', 'sy_owlet', result);

export class ArbresScene extends Level3DScene {
  sorry = 'Les arbres géants ont besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#2f5d5a';

  load() {
    return Promise.all([import('./ecran.js'), import('./arbres.js')]);
  }

  open([{ openScreen }, { climbTrees }]) {
    const { state } = this, best = state.counter('arbres_lights');
    this.screen = openScreen({ best, stars: state.counter('arbres_stars') });
    this.play = climbTrees(this.screen.root, { ...this.common, best, portrait: portrait('elfette'), onFinish: (r) => (this.coins += keepNest(state, r)) });
  }
}

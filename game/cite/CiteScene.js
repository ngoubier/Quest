// LA CITÉ SOUS LE LAC, vu du jeu : le lac de lune, un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest, portrait } from '../niveau3d.js';

/** Garde la meilleure partie. Renvoie les pièces gagnées. */
export const keepCity = (state, result) => keepBest(state, 'cite', 'sy_city', result);

export class CiteScene extends Level3DScene {
  sorry = 'La cité sous le lac a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#1c1f52';

  load() {
    return Promise.all([import('./ecran.js'), import('./cite.js')]);
  }

  open([{ openScreen }, { visitCity }]) {
    const { state } = this, best = state.counter('cite_lights');
    this.screen = openScreen({ best, stars: state.counter('cite_stars') });
    this.play = visitCity(this.screen.root, { ...this.common, best, portrait: portrait('licornevive'), onFinish: (r) => (this.coins += keepCity(state, r)) });
  }
}

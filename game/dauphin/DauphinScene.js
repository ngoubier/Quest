// LE LAC DE LUNE, vu du jeu : au bord du lac de Sylvelune, Perline change le héros en dauphin.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie. Renvoie les pièces gagnées. */
export const keepLake = (state, result) => keepBest(state, 'dolphin', 'sy_dolphin', result);

export class DauphinScene extends Level3DScene {
  sorry = 'Le fond du lac de lune a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#0c2a56';

  load() {
    return Promise.all([import('./ecran.js'), import('./dauphin.js')]);
  }

  open([{ openScreen }, { dive }]) {
    const { state } = this, best = state.counter('dolphin_lights');
    this.screen = openScreen({ best, stars: state.counter('dolphin_stars') });
    this.play = dive(this.screen.root, { ...this.common, best, onFinish: (r) => (this.coins += keepLake(state, r)) });
  }
}

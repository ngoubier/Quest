// LA MER DE SYLVELUNE, vue du jeu : depuis sa plage, Perline change le héros en sirène, ou le prend sur son dos (`ride`).
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie, une par niveau. Renvoie les pièces gagnées. */
export const keepSea = (state, result, ride = false) => (ride ? keepBest(state, 'ride', 'sy_treasure', result) : keepBest(state, 'dolphin', 'sy_dolphin', result));

export class DauphinScene extends Level3DScene {
  sorry = 'Le fond de la mer a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#0c2a56';

  constructor({ ride = false, ...o }) {
    super(o);
    this.ride = ride;
  }

  load() {
    return Promise.all([import('./ecran.js'), import('./dauphin.js')]);
  }

  open([{ openScreen }, { dive }]) {
    const { state, ride } = this, name = ride ? 'ride' : 'dolphin', best = state.counter(`${name}_lights`);
    this.screen = openScreen({ best, stars: state.counter(`${name}_stars`), ride, sex: state.profile?.sex === 'f' ? 'f' : 'm' });
    this.play = dive(this.screen.root, { ...this.common, best, ride, friend: ride && !state.flag('sy_dolphin') ? 'Sorbet' : 'Plouf', onFinish: (r) => (this.coins += keepSea(state, r, ride)) });
  }
}

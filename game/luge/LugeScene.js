// LA GRANDE DESCENTE, vue du jeu.
import { Level3DScene, keepBest, portrait } from '../niveau3d.js';

export class LugeScene extends Level3DScene {
  sorry = 'La grande descente a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#12264f';

  load() {
    return Promise.all([import('./ecran.js'), import('./luge.js')]);
  }

  open([{ openScreen }, { ride }]) {
    const { state } = this, best = state.counter('luge_lights');
    this.screen = openScreen({ best, stars: state.counter('luge_stars') });
    this.play = ride(this.screen.root, { ...this.common, best, portraits: { pingo: portrait('pingo'), inuit: portrait('inuit'), yeti: portrait('yeti') }, onFinish: (r) => (this.coins += keepBest(state, 'luge', 'luge_done', r)) });
  }
}

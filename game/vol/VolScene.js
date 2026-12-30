// LE GRAND VOL, vu du jeu.
import { Level3DScene, keepBest, portrait } from '../niveau3d.js';

/** Garde le meilleur vol dans la partie. Renvoie les pièces gagnées. */
export const keepFlight = (state, result) => keepBest(state, 'vol', 'sy_flight', result);

export class VolScene extends Level3DScene {
  sorry = 'Le grand vol a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#2b1757';

  load() {
    return Promise.all([import('./ecran.js'), import('./vol.js')]);
  }

  open([{ openScreen }, { fly }]) {
    const { state } = this, best = state.counter('vol_lights');
    this.screen = openScreen({ best, stars: state.counter('vol_stars') });
    this.play = fly(this.screen.root, { ...this.common, best, portraits: { dragonne: portrait('dragonne'), braisille: portrait('braisille') }, onFinish: (r) => (this.coins += keepFlight(state, r)) });
  }
}

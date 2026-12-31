// LA FORÊT MUSICALE, vu du jeu : un lieu de la carte de Sylvelune.
import { Level3DScene, keepBest } from '../niveau3d.js';

/** Garde la meilleure partie (`lights` : les notes dorées). Renvoie les pièces gagnées. */
export const keepForest = (state, result) => keepBest(state, 'foret', 'sy_music', result);

export class ForetScene extends Level3DScene {
  sorry = 'La forêt musicale a besoin de la 3D, et cet appareil ne la dessine pas.';
  backdrop = '#3a2458';

  load() {
    return Promise.all([import('./ecran.js'), import('./foret.js')]);
  }

  open([{ openScreen }, { playForest }]) {
    const { state } = this, best = state.counter('foret_lights');
    this.screen = openScreen({ best, stars: state.counter('foret_stars') });
    // l'âge de l'enfant, pas son niveau en maths : ici on lit des notes
    this.play = playForest(this.screen.root, { ...this.common, age: state.profile?.age ?? 8, best, onFinish: (r) => (this.coins += keepForest(state, r)) });
  }

  /** Chaque image, le moteur du jeu lit ce volume : la musique de fond laisse entendre les notes jouées. */
  update() {
    this.musicLevel = this.play?.musicLevel ?? 1;
  }
}

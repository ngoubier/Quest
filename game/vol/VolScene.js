// LE GRAND VOL, vu du jeu : une scène qui pose l'écran du vol sur le jeu, garde le record, et rend la main.
// La 3D du vol n'est chargée qu'au premier envol (vol.js).
import { Scene } from '../../engine/index.js';

export const STAR_COINS = 10; // pièces pour chaque étoile gagnée pour la première fois

/** Garde le meilleur vol dans la partie. Renvoie les pièces gagnées. */
export function keepFlight(state, { lights, stars }) {
  const won = Math.max(0, stars - state.counter('vol_stars')) * STAR_COINS;
  state.setCounter('vol_stars', Math.max(stars, state.counter('vol_stars')));
  state.setCounter('vol_lights', Math.max(lights, state.counter('vol_lights')));
  state.setFlag('sy_flight');
  if (won) state.give('coin', won);
  return won;
}

export class VolScene extends Scene {
  /** @param {object} o  `state` : la partie ; `toast(texte)` ; `onDone()` : de retour ; `load` : remplacé dans les tests */
  constructor({ state, toast, onDone, load = () => Promise.all([import('./ecran.js'), import('./vol.js')]) }) {
    super();
    Object.assign(this, { state, toast, onDone, load, coins: 0 });
  }

  enter() {
    this.load().then(([{ openScreen }, { fly }]) => {
      if (this.over) return;
      const { state, game } = this;
      const pic = (n) => new URL(`../img/portraits/${n}.webp`, import.meta.url).href;
      const adv = this.manager?.stack.find((x) => x.toasts);
      if (adv) adv.toasts = []; // « Nouvelle quête » n'a plus de sens au retour du vol
      this.screen = openScreen({ best: state.counter('vol_lights'), stars: state.counter('vol_stars') });
      this.flight = fly(this.screen.root, {
        audio: game.audio,
        sex: state.profile?.sex,
        age: state.effectiveAge('maths'),
        best: state.counter('vol_lights'),
        portraits: { dragonne: pic('dragonne'), braisille: pic('braisille') },
        onFinish: (r) => (this.coins += keepFlight(state, r)),
        leave: () => this.leave(),
      });
    }).catch((err) => {
      console.warn('Grand vol indisponible :', err);
      this.toast?.('Le grand vol a besoin de la 3D, et cet appareil ne la dessine pas.');
      this.leave();
    });
  }

  leave() {
    if (this.over) return;
    this.over = true;
    this.close();
    this.manager.stack.find((s) => s.autosave)?.autosave(); // le record ne se perd pas
    if (this.coins) this.toast?.(`Tes étoiles te rapportent ${this.coins} pièces !`);
    this.onDone?.();
  }

  /** Retirée de la pile, de quelque façon que ce soit : tout ce que le vol a ouvert se referme. */
  exit() {
    this.over = true;
    this.flight?.close();
    this.screen?.host.remove();
  }

  draw(r) {
    r.rect?.(0, 0, r.width, r.height, '#2b1757');
  }
}

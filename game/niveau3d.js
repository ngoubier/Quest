// UN NIVEAU EN 3D À PART, vu du jeu (game/vol/, game/minuscule/, game/arbres/, game/dauphin/, game/cite/, game/livre/, game/maison/, game/foret/, game/geant/, game/ombres/) : une scène qui pose l'écran du niveau sur le jeu,
// garde le record, et rend la main. La 3D du niveau n'est chargée qu'à la première partie.
import { Scene } from '../engine/index.js';

export const STAR_COINS = 10; // pièces pour chaque étoile gagnée pour la première fois

/** Garde la meilleure partie : compteurs `<nom>_stars` et `<nom>_lights`, et `flag` : « c'est fait ». Renvoie les pièces gagnées. */
export function keepBest(state, name, flag, { lights, stars }) {
  const won = Math.max(0, stars - state.counter(`${name}_stars`)) * STAR_COINS;
  state.setCounter(`${name}_stars`, Math.max(stars, state.counter(`${name}_stars`)));
  state.setCounter(`${name}_lights`, Math.max(lights, state.counter(`${name}_lights`)));
  state.setFlag(flag);
  if (won) state.give('coin', won);
  return won;
}

export const portrait = (n) => new URL(`./img/portraits/${n}.webp`, import.meta.url).href;

/** Chaque niveau dit : `load()`, `open(modules)` (renvoie { screen, play }), `sorry` (sans 3D), `backdrop` (couleur en attendant). */
export class Level3DScene extends Scene {
  /** @param {object} o  `state` : la partie ; `toast(texte)` ; `onDone()` : de retour ; `load` : remplacé dans les tests */
  constructor({ state, toast, onDone, load }) {
    super();
    Object.assign(this, { state, toast, onDone, coins: 0 }, load && { load });
  }

  enter() {
    this.load().then((mods) => {
      if (this.over) return;
      const adv = this.manager?.stack.find((x) => x.toasts);
      if (adv) adv.toasts = []; // « Nouvelle quête » n'a plus de sens au retour
      this.open(mods);
    }).catch((err) => {
      console.warn('Niveau 3D indisponible :', err);
      this.toast?.(this.sorry);
      this.leave();
    });
  }

  /** Ce que tous les niveaux reçoivent. */
  get common() {
    const { state } = this;
    return { audio: this.game.audio, sex: state.profile?.sex, age: state.effectiveAge('maths'), leave: () => this.leave() };
  }

  leave() {
    if (this.over) return;
    this.over = true;
    this.close();
    this.manager.stack.find((s) => s.autosave)?.autosave(); // le record ne se perd pas
    if (this.coins) this.toast?.(`Tes étoiles te rapportent ${this.coins} pièces !`);
    this.onDone?.();
  }

  /** Retirée de la pile, de quelque façon que ce soit : tout ce que le niveau a ouvert se referme. */
  exit() {
    this.over = true;
    this.play?.close();
    this.screen?.host.remove();
  }

  draw(r) {
    r.rect?.(0, 0, r.width, r.height, this.backdrop);
  }
}

// Une scène = un "écran" du jeu : titre, monde, menu pause, boîte de dialogue...
// Les scènes s'empilent : seule celle du dessus est mise à jour ;
// une scène `transparent` laisse voir celles du dessous (menus, dialogues).

export class Scene {
  constructor() {
    this.game = null; // renseigné par le SceneManager
    this.manager = null;
    this.transparent = false;
    this.closable = false; // une croix dans le coin de la fenêtre : la toucher vaut « Annuler » ('screen' : coin de l'écran)
    this.back = false; // avec closable 'screen' : une flèche en haut à gauche, à la place de la croix
    this.swipes = false; // se feuillette au doigt : onDrag(dx) pendant le geste, onDrag(dx, { ms }) à la fin
    this.usesPad = false; // la manette à l'écran sert dans cette scène (téléphone tenu droit)
    this.margin = null; // couleur autour de l'image quand cette scène est affichée (null : celle du jeu)
    this.musicLevel = 1; // volume de la musique quand cette scène est affichée (0 = silence)
  }

  get input() {
    return this.game.input;
  }

  /** Raccourci : retire cette scène de la pile. */
  close(result) {
    if (this.manager.top === this) this.manager.pop(result);
  }

  // --- À surcharger ---
  enter(data) {}
  exit() {}
  /** Appelé quand la scène redevient celle du dessus (ex. menu fermé). */
  resume(result) {}
  update(dt) {}
  draw(r) {}
}

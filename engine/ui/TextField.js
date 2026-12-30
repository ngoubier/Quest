// Champ de saisie de texte superposé au canvas (un vrai <input> HTML) :
// clavier physique avec accents sur PC, clavier natif sur téléphone/tablette.
// Sa position est donnée en pixels LOGIQUES du jeu et suit le redimensionnement.
// Quand le clavier du téléphone s'ouvre, tout l'écran de jeu remonte juste assez pour que le champ et son bouton restent visibles.

/**
 * De combien décaler l'écran (pixels CSS) pour que `bottom` (bas du bouton) reste au-dessus du clavier.
 * `view` : la partie visible de la page (window.visualViewport), que le clavier rétrécit et que le navigateur peut faire défiler.
 */
export function keyboardShift(view, bottom) {
  if (!view || view.scale > 1.01) return 0; // page agrandie avec deux doigts : on ne touche à rien
  return Math.round(Math.min(view.offsetTop, view.offsetTop + view.height - bottom));
}

export class TextField {
  constructor(game) {
    this.game = game;
    this.el = null;
    this.shift = 0;
  }

  get isOpen() {
    return !!this.el;
  }

  get value() {
    return this.el?.value ?? '';
  }

  /**
   * @param {{x:number,y:number,w:number,h:number}} rect  zone en pixels logiques
   * @param {{onSubmit?:(v:string)=>void, onKey?:(e:KeyboardEvent)=>boolean, placeholder?:string, maxLength?:number, inputMode?:string, below?:number, focus?:boolean}} opts
   *   below : hauteur à garder visible sous le champ (bouton Valider) ; focus : false pour attendre que l'enfant touche le champ
   */
  open(rect, { onSubmit, onKey = null, placeholder = '', maxLength = 40, inputMode = 'text', below = 4, focus = true } = {}) {
    this.close();
    const s = this.game.style;
    const el = document.createElement('input');
    el.type = 'text';
    el.maxLength = maxLength;
    el.placeholder = placeholder;
    el.inputMode = inputMode;
    el.enterKeyHint = 'done';
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('autocorrect', 'off');
    el.style.cssText =
      `position:fixed;z-index:10;box-sizing:border-box;margin:0;outline:none;text-align:center;` +
      `background:${s.box};color:${s.text};border:3px solid ${s.accent};border-radius:10px;` +
      `font-family:${s.font};padding:0 6px;`;
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (onKey?.(e)) return e.preventDefault();
      if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit?.(el.value);
      }
    });
    document.body.appendChild(el);
    this.el = el;
    this.rect = rect;
    this.below = below;
    this.place();
    if (focus) setTimeout(() => this.el === el && el.focus({ preventScroll: true }), 30);
  }

  /** Recalcule la position à l'écran (à appeler à chaque image : coût négligeable). */
  place() {
    if (!this.el) return;
    const c = this.game.canvas.getBoundingClientRect();
    const k = c.width / this.game.width;
    const { x, y, w, h } = this.rect;
    const top = c.top - this.shift; // place du jeu sans le décalage
    this._move(keyboardShift(globalThis.visualViewport, top + (y + h + this.below) * k));
    const st = this.el.style;
    st.left = `${c.left + x * k}px`;
    st.top = `${top + this.shift + y * k}px`;
    st.width = `${w * k}px`;
    st.height = `${h * k}px`;
    st.fontSize = `${Math.max(16, h * k * 0.55)}px`;
  }

  /** Remonte (ou remet en place) tout l'écran de jeu. */
  _move(shift) {
    if (shift === this.shift) return;
    this.shift = shift;
    this.game.parent.style.transform = shift ? `translateY(${shift}px)` : '';
  }

  close() {
    this._move(0);
    this.el?.remove();
    this.el = null;
  }
}

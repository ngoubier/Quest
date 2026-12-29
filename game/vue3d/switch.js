// Choix 2D / 3D (menu pause). La 3D est un ESSAI, pour les deux premiers mondes (Prébois et le Mont Givré) :
// ailleurs, le jeu reste en 2D. Rien n'est chargé tant qu'on ne la choisit pas.
// Le choix est gardé sur l'appareil (pas dans la partie) ; ?3d ou ?2d dans l'adresse le force.

export const MAPS_3D = new Set(['overworld', 'shop', 'cave', 'givre', 'givre_shop', 'givre_temple']);
const KEY = 'quete-alia:vue3d';

/** localStorage, ou null s'il est interdit (navigation privée...). */
function deviceStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export class ViewSwitch {
  /**
   * @param {object} o
   * @param {object} [o.storage]  localStorage (ou équivalent)
   * @param {string} [o.search]   paramètres d'adresse
   * @param {() => Promise<object>} o.load  charge et crée la vue 3D ({ show, draw })
   */
  constructor({ storage = deviceStorage(), search = '', load }) {
    this.storage = storage;
    this.load = load;
    this.view = null;
    this.state = 'off'; // off, loading, ready, failed
    const q = new URLSearchParams(search);
    if (q.has('3d')) this.on = true;
    else if (q.has('2d')) this.on = false;
    else this.on = this._read();
  }

  _read() {
    try { return this.storage?.getItem(KEY) === '1'; } catch { return false; }
  }

  toggle(adv) {
    this.on = !this.on;
    if (this.state === 'failed') this.state = 'off'; // on peut réessayer
    try { this.storage?.setItem(KEY, this.on ? '1' : '0'); } catch { /* stockage indisponible : choix gardé jusqu'à la fermeture */ }
    if (this.on && !MAPS_3D.has(adv.mapId)) adv.toast('La 3D est un essai : tu la verras à Prébois et au Mont Givré.');
  }

  get label() {
    return `Vue : ${this.on ? '3D (essai, 2 mondes)' : '2D'}`;
  }

  /** La vue à utiliser pour ce lieu, ou null : dessin 2D habituel (aussi pendant le chargement). */
  viewFor(adv) {
    const wanted = this.on && MAPS_3D.has(adv.mapId);
    if (wanted && this.state === 'off') {
      this.state = 'loading';
      this.load().then(
        (v) => ((this.view = v), (this.state = 'ready')),
        (err) => this._fail(adv, err),
      );
    }
    const use = wanted && this.state === 'ready';
    this.view?.show(use);
    return use ? this.view : null;
  }

  _fail(adv, err) {
    console.warn('Vue 3D indisponible :', err);
    this.state = 'failed';
    this.on = false;
    this.view?.show(false);
    adv.toast('La 3D ne marche pas sur cet appareil : on reste en 2D.');
  }

  /** Dessine le monde en 3D ; renvoie false s'il faut le dessiner en 2D. */
  draw(r, adv, saturation) {
    const v = this.viewFor(adv);
    if (!v) return false;
    try {
      v.draw(r, adv, saturation);
      return true;
    } catch (err) {
      this._fail(adv, err);
      return false;
    }
  }
}

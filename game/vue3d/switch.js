// Choix 2D / 3D (réglages), pour tous les mondes. En 3D au départ ; si l'appareil ne la dessine pas,
// ou trop lentement, le jeu passe en 2D tout seul. Celui qui choisit lui-même garde son choix.
// Le choix est gardé sur l'appareil (pas dans la partie) ; ?3d ou ?2d dans l'adresse le force.

const KEY = 'quete-alia:vue3d';
const SETTLE = 8000; // ms laissées à l'appareil pour tout préparer (et à la vue pour s'alléger) avant de mesurer
const SAMPLE = 6000; // ms mesurées
const SLOW = 55; // ms par image au-delà desquelles ça saccade (moins de 18 images par seconde)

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
   * @param {() => number} [o.now]  horloge (ms)
   */
  constructor({ storage = deviceStorage(), search = '', load, now = () => performance.now() }) {
    this.storage = storage;
    this.load = load;
    this.now = now;
    this.view = null;
    this.state = 'off'; // off, loading, ready, failed
    this.message = null; // à dire dès que le jeu est à l'écran
    const q = new URLSearchParams(search);
    const kept = this._read();
    this.chosen = q.has('3d') || q.has('2d') || kept !== null; // sinon : 3D par défaut, à surveiller
    this.on = q.has('3d') || (!q.has('2d') && kept !== '0');
    this.times = [];
    this.last = null;
    this.spent = 0;
  }

  _read() {
    try { return this.storage?.getItem(KEY) ?? null; } catch { return null; }
  }

  _keep() {
    try { this.storage?.setItem(KEY, this.on ? '1' : '0'); } catch { /* stockage indisponible : choix gardé jusqu'à la fermeture */ }
  }

  toggle() {
    this.on = !this.on;
    this.chosen = true;
    if (this.state === 'failed') this.state = 'off'; // on peut réessayer
    this._keep();
  }

  get label() {
    return `Vue : ${this.on ? '3D' : '2D'}`;
  }

  /** Charge la vue 3D d'avance (écran d'accueil), pour commencer l'aventure directement en 3D. */
  prepare() {
    if (!this.on || this.state !== 'off') return;
    this.state = 'loading';
    this.load().then(
      (v) => ((this.view = v), (this.state = 'ready'), v.show(false)),
      (err) => this._fail(err),
    );
  }

  /** La vue à utiliser, ou null : dessin 2D habituel (aussi pendant le chargement). */
  viewFor(adv) {
    this.prepare();
    if (this.message) (adv.toast(this.message), (this.message = null));
    const use = this.on && this.state === 'ready';
    this.view?.show(use);
    return use ? this.view : null;
  }

  /** Reste-t-il un décor réaliste à préparer avant de montrer ce lieu ? Avancement de 0 à 1, ou null : rien à attendre. */
  progress(adv, realism) {
    if (!this.on || this.state === 'failed' || this.late === adv.world || !realism.wants(adv.mapId)) return null;
    return this.state === 'ready' ? this.view.progress(adv) : 0;
  }

  /** Trop long : on joue dans le décor simple en attendant. */
  giveUp(adv) {
    this.late = adv.world;
  }

  _fail(err) {
    console.warn('Vue 3D indisponible :', err);
    this.state = 'failed';
    this._giveUp('La 3D ne marche pas sur cet appareil : on reste en 2D.');
  }

  /** Retour en 2D. Si la 3D n'avait pas été choisie, on ne la réessaie pas à chaque ouverture. */
  _giveUp(message) {
    this.on = false;
    this.view?.show(false);
    this.message = message;
    if (!this.chosen) this._keep();
    this.chosen = true;
  }

  /** Mesure la durée réelle des images, une fois ; la médiane ignore les à-coups (chargement, onglet caché). */
  _watch() {
    if (this.chosen || this.spent >= SETTLE + SAMPLE) return;
    if (this.view.real || this.view.hidden) return void (this.last = null); // décor réaliste : c'est lui qu'on coupe d'abord (realiste/choix.js)
    const t = this.now();
    const ms = this.last === null ? 0 : t - this.last;
    this.last = t;
    if (ms > 1000) return; // onglet caché, dialogue du téléphone : ne compte pas
    this.spent += ms;
    if (this.spent > SETTLE) this.times.push(ms);
    if (this.spent < SETTLE + SAMPLE) return;
    const sorted = this.times.sort((a, b) => a - b);
    if (sorted[sorted.length >> 1] > SLOW) this._giveUp('Le jeu ralentissait : on passe en 2D. La 3D reste dans les réglages.');
  }

  /** Range l'image 3D (retour à l'accueil). */
  hide() {
    this.view?.show(false);
  }

  /** Dessine le monde en 3D ; renvoie false s'il faut le dessiner en 2D. */
  draw(r, adv, saturation) {
    const v = this.viewFor(adv);
    if (!v) return false;
    try {
      v.late = this.late;
      v.draw(r, adv, saturation);
      this._watch();
      return true;
    } catch (err) {
      this._fail(err);
      return false;
    }
  }
}

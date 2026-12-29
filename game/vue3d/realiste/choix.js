// Décor réaliste (à l'essai) : où il existe, le réglage, et la coupure automatique si l'appareil peine.
// Allumé au départ. Coupé tout seul s'il ralentit le jeu, même si on l'avait choisi ; on peut le rallumer dans les réglages.
// Le choix est gardé sur l'appareil ; ?realiste ou ?simple dans l'adresse le force.

const KEY = 'quete-alia:realiste';
const LEAN = 'quete-alia:realiste-leger';
export const PLACES = new Set(['overworld', 'givre', 'seve', 'aurore', 'temps', 'soleil', 'marees', 'volcan', 'volcan_chateau', 'cave', 'givre_temple', 'soleil_temple']); // Prébois, Mont Givré, Forêt des Murmures, Bourg-Lanterne, Labyrinthe des Mille Portes, Désert des Mirages, Plage des Marées, Volcan Noir, château de Morgor, grotte du Roi Gluant, temple de glace, temple enfoui
/** Nombre de morceaux (`yield`) du décor de chaque lieu, à peu près : sert seulement à la barre de chargement. */
export const STEPS = { overworld: 740, givre: 460, seve: 610, aurore: 880, temps: 700, soleil: 290, marees: 320, volcan: 330, volcan_chateau: 195, cave: 215, givre_temple: 140, soleil_temple: 85 };
/** Intérieurs réalistes, et le monde d'où l'on y entre : il est gardé, pour ressortir sans attendre. */
export const OUTSIDE = { volcan_chateau: 'volcan', cave: 'overworld', givre_temple: 'givre', soleil_temple: 'soleil' };
const SETTLE = 2500; // ms laissées à l'appareil avant de mesurer
const SAMPLE = 3000; // ms par mesure
const HEAVY = 28; // ms par image : on allège (moins de brins d'herbe, image un peu moins fine)
const SLOW = 36; // ms par image, une fois allégé, deux mesures de suite : on coupe (moins de 28 images par seconde)
const AWFUL = 60; // on coupe sans attendre

const deviceStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export class Realism {
  constructor({ storage = deviceStorage(), search = '', now = () => performance.now() } = {}) {
    this.storage = storage;
    this.now = now;
    const q = new URLSearchParams(search);
    let kept = null;
    try { kept = storage?.getItem(KEY) ?? null; } catch { /* stockage interdit */ }
    this.lean = false; // appareil lent : décor allégé dès l’arrivée, sans changement sous les yeux
    try { this.lean = storage?.getItem(LEAN) === '1'; } catch { /* stockage interdit */ }
    this.on = q.has('realiste') || (!q.has('simple') && kept !== '0');
    this.start();
  }

  get label() {
    return `Décor réaliste : ${this.on ? 'oui' : 'non'}`;
  }

  wants(mapId) {
    return this.on && PLACES.has(mapId);
  }

  toggle() {
    this._set(!this.on);
    this._lean(false); // rallumé à la main : on lui redonne sa chance en entier
    this.start();
  }

  _set(on) {
    this.on = on;
    try { this.storage?.setItem(KEY, on ? '1' : '0'); } catch { /* choix gardé jusqu'à la fermeture */ }
  }

  _lean(on) {
    this.lean = on;
    try { this.storage?.setItem(LEAN, on ? '1' : '0'); } catch { /* gardé jusqu'à la fermeture */ }
  }

  /** Le décor vient d'être affiché : on repart de zéro. */
  start(light = false) {
    this.light = light;
    this.last = null;
    this.bad = 0;
    this._again(SETTLE);
  }

  _again(wait) {
    this.wait = wait;
    this.spent = 0;
    this.times = [];
  }

  /** À chaque image dessinée en réaliste. Renvoie 'lighten' (alléger), 'off' (vient d'être coupé) ou null. */
  watch() {
    const t = this.now();
    const ms = this.last === null ? 0 : t - this.last;
    this.last = t;
    if (ms <= 0 || ms > 1000) return null; // menu, onglet caché : ne compte pas
    if (this.wait > 0) { this.wait -= ms; return null; }
    this.spent += ms;
    this.times.push(ms);
    if (this.spent < SAMPLE) return null;
    const mid = this.times.sort((a, b) => a - b)[this.times.length >> 1]; // la médiane ignore les à-coups
    this._again(0);
    if (mid > AWFUL) return this._off();
    if (!this.light) {
      if (mid <= HEAVY) return null;
      this.start(true);
      this._lean(true);
      return 'lighten';
    }
    this.bad = mid > SLOW ? this.bad + 1 : 0;
    return this.bad >= 2 ? this._off() : null;
  }

  _off() {
    this._set(false);
    return 'off';
  }
}

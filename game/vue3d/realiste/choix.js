// Décor réaliste (à l'essai) : où il existe, le réglage, et la coupure automatique si l'appareil peine.
// Allumé au départ. Coupé tout seul s'il ralentit le jeu, même si on l'avait choisi ; on peut le rallumer dans les réglages.
// Le choix est gardé sur l'appareil ; ?realiste ou ?simple dans l'adresse le force.

const HOMES = ['shop', 'givre_shop', 'seve_shop', 'aurore_mairie', 'aurore_biblio', 'aurore_fernand', 'aurore_bleue', 'aurore_auberge', 'aurore_boulangerie', 'aurore_pelagie', 'aurore_bazar', 'sylve_tour']; // maisons et boutiques
const WOODS = ['seve_bois1', 'seve_bois2', 'seve_bois3', 'seve_clairiere']; // morceaux de forêt
const all = (ids, v) => Object.fromEntries(ids.map((id) => [id, v]));
const KEY = 'quete-alia:realiste';
const LEAN = 'quete-alia:realiste-leger';
/** Tous les lieux de l'aventure. */
export const PLACES = new Set(['overworld', 'givre', 'seve', 'sylve', 'sylve_marais', 'sylve_mare', 'sylve_plage', 'sylve_iles', 'sylve_nid', 'sylve_malombre', 'sylve_cime', 'aurore', 'temps', 'soleil', 'marees', 'volcan', 'volcan_chateau', 'cave', 'givre_temple', 'soleil_temple', 'seve_chene', 'aurore_egouts', 'temps_arene', 'soleil_dune', 'marees_fond', 'marees_kraken', ...WOODS, ...HOMES]);
/** Nombre de morceaux (`yield`) du décor de chaque lieu, à peu près : sert seulement à la barre de chargement. */
export const STEPS = { overworld: 750, givre: 470, seve: 620, sylve: 815, sylve_marais: 800, sylve_mare: 400, sylve_plage: 300, sylve_iles: 700, sylve_nid: 330, sylve_malombre: 300, sylve_cime: 100, aurore: 945, temps: 700, soleil: 290, marees: 320, volcan: 330, volcan_chateau: 195, cave: 215, givre_temple: 140, soleil_temple: 85, seve_chene: 325, aurore_egouts: 170, temps_arene: 200, soleil_dune: 75, marees_fond: 340, marees_kraken: 80, ...all(WOODS, 215), ...all(HOMES, 78) };
/** Intérieurs réalistes, et le monde d'où l'on y entre : il est gardé, pour ressortir sans attendre. */
export const OUTSIDE = { volcan_chateau: 'volcan', cave: 'overworld', givre_temple: 'givre', soleil_temple: 'soleil', seve_chene: 'seve', ...all(WOODS, 'seve'), aurore_egouts: 'aurore', temps_arene: 'temps', soleil_dune: 'soleil', marees_fond: 'marees', marees_kraken: 'marees', ...all(HOMES, 'aurore'), shop: 'overworld', sylve_tour: 'sylve', sylve_mare: 'sylve_marais', sylve_nid: 'sylve_iles', givre_shop: 'givre', seve_shop: 'seve' };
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

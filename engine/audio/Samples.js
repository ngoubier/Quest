// Enregistrements : chargés après le premier toucher (les navigateurs ne savent pas les lire avant), puis gardés prêts.
export class Samples {
  constructor() {
    this.url = null; // (nom) => adresse du fichier
    this.ready = new Map();
    this.loading = new Map();
  }

  connect(ctx) {
    this.ctx = ctx;
  }

  get(name) {
    return this.ready.get(name) ?? (this.load(name), null);
  }

  /** Charge un enregistrement une seule fois ; après un échec (hors ligne), on réessaie plus tard. */
  load(name) {
    if (!this.ctx || !this.url || this.ready.has(name)) return Promise.resolve();
    if (!this.loading.has(name)) {
      this.loading.set(name, fetch(this.url(name))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${name} : ${r.status}`))))
        .then((b) => new Promise((ok, ko) => this.ctx.decodeAudioData(b, ok, ko)))
        .then((buf) => this.ready.set(name, buf))
        .catch(() => setTimeout(() => this.loading.delete(name), 15000)));
    }
    return this.loading.get(name);
  }
}

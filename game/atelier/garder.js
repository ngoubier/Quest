// Les donjons gardés sur l'appareil, à côté des parties (emplacement « donjons »).
import { DUNGEONS } from '../../gameplay/index.js';
import { randomName } from '../data/donjons.js';

const SLOT = DUNGEONS.slot; // dans la copie de sécurité avec les parties
export const MAX = DUNGEONS.max;
const PLAYS = 30; // essais gardés par donjon

export class DungeonStore {
  constructor(saves) {
    this.saves = saves;
  }

  list() {
    return this.saves.load(SLOT)?.data?.list ?? [];
  }

  get(id) {
    return this.list().find((d) => d.id === id) ?? null;
  }

  get isFull() {
    return this.list().length >= MAX;
  }

  _keep(list) {
    return this.saves.save(SLOT, { v: 1, list });
  }

  /** Nouveau donjon à partir d'un modèle ; `by` : prénom de qui le construit. */
  create(model, by, keepName = false) {
    const d = {
      id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: keepName ? model.name : randomName(), by, look: model.look,
      rooms: structuredClone(model.rooms), doors: { ...model.doors }, proven: false, plays: [],
    };
    this._keep([...this.list(), d]);
    return d;
  }

  save(d) {
    return this._keep(this.list().map((x) => (x.id === d.id ? structuredClone(d) : x)));
  }

  remove(id) {
    this._keep(this.list().filter((d) => d.id !== id));
  }

  /** Un essai de plus : { who, won, time, falls, mood }. */
  addPlay(id, play) {
    const d = this.get(id);
    if (!d) return null;
    d.plays = [...d.plays, play].slice(-PLAYS);
    this.save(d);
    return d;
  }
}

/** Les meilleurs temps, un par joueur. */
export function best(d) {
  const by = new Map();
  for (const p of d.plays) if (p.won && !(by.get(p.who)?.time <= p.time)) by.set(p.who, p);
  return [...by.values()].sort((a, b) => a.time - b.time);
}

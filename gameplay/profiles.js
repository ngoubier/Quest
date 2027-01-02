// PROFILS : plusieurs enfants sur le même appareil, chacun avec sa partie.
// Liste stockée sous la clé 'profiles' ; la partie d'un profil sous `p-<id>`
// (sauvegarde du menu pause) et `p-<id>:auto` (sauvegarde automatique).

/** Emplacement de la sauvegarde automatique, à côté de celle du menu pause. */
export const autoSlot = (slot) => `${slot}:auto`;

/** Emplacement de la sauvegarde la plus récente (menu pause ou automatique), ou null. */
export function latestSlot(saves, slot) {
  const manual = saves.load(slot);
  const auto = saves.load(autoSlot(slot));
  if (!auto) return manual ? slot : null;
  return manual && manual.savedAt > auto.savedAt ? slot : autoSlot(slot);
}

/** Efface une partie : les deux sauvegardes. */
export function clearGame(saves, slot) {
  saves.remove(slot);
  saves.remove(autoSlot(slot));
}

/**
 * Recopie la difficulté atteinte dans les sauvegardes d'une partie, sans changer leur date : après
 * une défaite, recharger (ou fermer le jeu) ne fait pas oublier que le niveau a baissé.
 */
export function rememberDifficulty(saves, slot, state) {
  for (const s of [slot, autoSlot(slot)]) {
    const saved = saves.load(s);
    const st = saved?.data?.state;
    if (!st) continue;
    st.difficulty = state.difficulty;
    // Les niveaux des questions dépendent de la classe : pas si elle a changé depuis.
    if (st.quiz && st.profile?.age === state.profile?.age) Object.assign(st.quiz, { level: state.quiz.level, gauge: state.quiz.gauge });
    saves.save(s, saved.data, saved.version, saved.savedAt);
  }
}

export class ProfileStore {
  constructor(saves, { max = 8 } = {}) {
    this.saves = saves;
    this.max = max;
  }

  list() {
    return this.saves.load('profiles')?.data ?? [];
  }

  get(id) {
    return this.list().find((p) => p.id === id) ?? null;
  }

  get isFull() {
    return this.list().length >= this.max;
  }

  slot(id) {
    return `p-${id}`;
  }

  hasGame(id) {
    return latestSlot(this.saves, this.slot(id)) !== null;
  }

  /** Emplacement de la partie la plus récente de ce profil, ou null. */
  latest(id) {
    return latestSlot(this.saves, this.slot(id));
  }

  /** Efface la partie de ce profil (le profil reste). */
  clear(id) {
    clearGame(this.saves, this.slot(id));
  }

  /** `sex` : 'f' (héroïne) ou 'g' (héros) ; absent pour les anciens profils : héros. */
  add({ name, age, sex }) {
    const p = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: name.trim().slice(0, 16), age, ...(sex && { sex }) };
    this.saves.save('profiles', [...this.list(), p]);
    return p;
  }

  update(id, patch) {
    this.saves.save('profiles', this.list().map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  remove(id) {
    this.saves.save('profiles', this.list().filter((p) => p.id !== id));
    this.clear(id);
    this.saves.remove(`custom-${id}`);
    this.saves.remove(`quiz-${id}`);
    this.saves.remove(`apprendre-${id}`);
    this.saves.remove(`${this.slot(id)}-abimee`);
  }
}

/** Réglages des parents (code, délai après un échec...), communs à tous les profils. */
export function parentSettings(saves) {
  return saves.load('parent')?.data ?? {};
}

export function setParentSettings(saves, patch) {
  saves.save('parent', { ...parentSettings(saves), ...patch });
}

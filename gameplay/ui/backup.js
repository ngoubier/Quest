import { latestSlot } from '../profiles.js';
import { MessageScene } from './message.js';
import { openExport, openImport } from './transfer.js';

// PROTÉGER LES PARTIES. Tout est gardé dans le navigateur d'un seul appareil, et un navigateur peut effacer
// les données d'un site peu visité. Deux protections :
//  - keepData()   : demander à l'appareil de ne pas effacer les parties (navigator.storage.persist) ;
//  - openBackup() : une copie de toutes les parties dans un fichier, à ranger ailleurs ; needsBackup() la rappelle.

const PLAY = 45 * 60; // temps de jeu (s) depuis la dernière copie avant de la rappeler
const DAYS = 14; // ou nombre de jours, si on a rejoué depuis
const SOME_PLAY = 5 * 60;

const saveOf = (saves, id) => {
  const slot = latestSlot(saves, `p-${id}`);
  return slot ? saves.load(slot) : null;
};
const played = (saved) => saved?.data?.state?.playTime ?? 0;

/** Demande à l'appareil de garder les parties. true : accordé ; false : refusé ; null : impossible à savoir. */
export async function keepData(storage = globalThis.navigator?.storage) {
  try {
    if (await storage?.persisted?.()) return true;
    return storage?.persist ? await storage.persist() : null;
  } catch {
    return null;
  }
}

/** Toutes les parties de l'appareil, prêtes à être copiées. */
export function backupData(saves, profiles) {
  const all = profiles.list().flatMap((p) => {
    const saved = saveOf(saves, p.id);
    return saved ? [{ profile: { ...p }, savedAt: saved.savedAt, save: saved.data, custom: saves.load(`custom-${p.id}`)?.data ?? [], quiz: saves.load(`quiz-${p.id}`)?.data ?? null }] : [];
  });
  return { app: 'quest', v: 1, all };
}

/** La dernière copie : { at (ms), played: { idProfil: temps de jeu copié } }, ou null. */
export const lastBackup = (saves) => saves.load('copie')?.data ?? null;

export function markBackup(saves, data, now = Date.now()) {
  saves.save('copie', { at: now, played: Object.fromEntries(data.all.map((x) => [x.profile.id, x.save.state?.playTime ?? 0])) });
}

/** Faut-il rappeler de faire une copie ? Oui si un enfant a assez joué depuis la dernière. */
export function needsBackup(saves, profiles, now = Date.now()) {
  const last = lastBackup(saves);
  const old = last && now - last.at > DAYS * 864e5;
  return profiles.list().some((p) => {
    const t = played(saveOf(saves, p.id));
    const before = last?.played?.[p.id] ?? 0;
    const since = t < before ? t : t - before; // aventure recommencée : on repart de zéro
    return since >= PLAY || (old && since >= SOME_PLAY);
  });
}

/** Remet les parties d'une copie (ou une seule partie exportée). Renvoie { added, skipped } ou { error }. */
export function restore(obj, saves, profiles) {
  const list = obj.all ?? [obj];
  // Déjà sur l'appareil, au moins aussi avancée : on n'en fait pas un double.
  const here = (x) => {
    const mine = x.savedAt && profiles.get(x.profile.id) && saveOf(saves, x.profile.id);
    return !!mine && mine.savedAt >= x.savedAt;
  };
  const todo = list.filter((x) => !here(x));
  const free = profiles.max - profiles.list().length;
  if (todo.length > free) return { error: `Il y a ${todo.length} partie${todo.length > 1 ? 's' : ''} à remettre et ${free} place${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''} (${profiles.max} profils au plus) : supprimez d’abord un profil.` };
  const added = todo.map((x) => {
    const names = profiles.list().map((p) => p.name);
    let name = x.profile.name;
    for (let i = 2; names.includes(name); i++) name = `${x.profile.name} ${i}`;
    const np = profiles.add({ name, age: x.profile.age, sex: x.profile.sex });
    const save = structuredClone(x.save);
    if (save.state?.profile) save.state.profile = { ...save.state.profile, id: np.id, name: np.name };
    saves.save(profiles.slot(np.id), save);
    if (x.custom?.length) saves.save(`custom-${np.id}`, x.custom);
    if (x.quiz) saves.save(`quiz-${np.id}`, x.quiz);
    // Elle vient d'une copie : pas de rappel tout de suite.
    const last = lastBackup(saves) ?? { at: Date.now(), played: {} };
    saves.save('copie', { ...last, played: { ...last.played, [np.id]: save.state?.playTime ?? 0 } });
    return np.name;
  });
  return { added, skipped: list.length - todo.length };
}

const listNames = (n) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n.at(-1)}` : n[0]);

/** Fenêtre « Importer » : une copie de toutes les parties, ou une seule partie. */
export function openRestore(game, { saves, profiles, onDone = null }) {
  openImport(game, (obj) => {
    const { error, added } = restore(obj, saves, profiles);
    if (error) return error;
    onDone?.();
    const text = !added.length ? 'Ces parties sont déjà sur cet appareil.' : added.length > 1 ? `Parties de ${listNames(added)} retrouvées !` : `Partie de ${added[0]} importée !`;
    return () => game.scenes.push(new MessageScene(text));
  });
}

const dateOf = (ms) => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** Ligne du menu : à faire, ou date de la dernière copie. */
export function backupLabel(saves, profiles) {
  const last = lastBackup(saves);
  if (needsBackup(saves, profiles)) return 'Copie de sécurité : à faire';
  return last ? `Copie de sécurité : ${dateOf(last.at)}` : 'Copie de sécurité';
}

/** Fenêtre « Copie de sécurité » : toutes les parties dans un fichier. */
export function openBackup(game, { saves, profiles }) {
  const data = backupData(saves, profiles);
  if (!data.all.length) return game.scenes.push(new MessageScene('Aucune partie à copier pour le moment.'));
  const day = new Date();
  const stamp = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  openExport(game, data, {
    title: 'Copie de sécurité',
    text: `Partie${data.all.length > 1 ? 's' : ''} de ${listNames(data.all.map((x) => x.profile.name))}. Gardez cette copie ailleurs que sur cet appareil. Pour la remettre : Espace parents, « Importer une partie ».`,
    showCode: false,
    fileName: `quete-alia-${stamp}.txt`,
    note: async () => {
      const kept = await keepData();
      return kept ? 'Cet appareil a accepté de garder les parties.' : 'Cet appareil peut effacer les parties d’un jeu peu ouvert : gardez une copie récente.';
    },
    onDone: () => markBackup(saves, data),
  });
}

import { latestSlot } from '../profiles.js';
import { quizAnswers } from '../quiz/practice.js';
import { MessageScene } from './message.js';
import { openExport, openImport } from './transfer.js';

// PROTÉGER LES PARTIES. Tout est gardé dans le navigateur d'un seul appareil, et un navigateur peut effacer
// les données d'un site peu visité. Deux protections :
//  - keepData()   : demander à l'appareil de ne pas effacer les parties (navigator.storage.persist) ;
//  - openBackup() : une copie de toutes les parties dans un fichier, à ranger ailleurs ; needsBackup() la rappelle.

const PLAY = 45 * 60; // temps de jeu (s) depuis la dernière copie avant de la rappeler
const DAYS = 14; // ou nombre de jours, si on a rejoué depuis
const SOME_PLAY = 5 * 60;
const QUIZ = 150; // ou nombre de réponses au Quiz
const SOME_QUIZ = 20;
/** Les donjons construits sur l'appareil (game/atelier/garder.js) : leur emplacement, et combien on en garde. */
export const DUNGEONS = { slot: 'donjons', max: 12 };
const dungeonsOf = (saves) => saves.load(DUNGEONS.slot)?.data?.list ?? [];

const saveOf = (saves, id) => {
  const slot = latestSlot(saves, `p-${id}`);
  return slot ? saves.load(slot) : null;
};
const quizOf = (saves, id) => saves.load(`quiz-${id}`);
const learnOf = (saves, id) => saves.load(`apprendre-${id}`); // mode Apprendre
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
    const quiz = quizOf(saves, p.id);
    const learn = learnOf(saves, p.id);
    // Un enfant peut n'avoir joué qu'au Quiz, ou au mode Apprendre : `save` est alors null.
    return saved || quiz || learn ? [{ profile: { ...p }, savedAt: (saved ?? quiz ?? learn).savedAt, save: saved?.data ?? null, custom: saves.load(`custom-${p.id}`)?.data ?? [], quiz: quiz?.data ?? null, learn: learn?.data ?? null }] : [];
  });
  const dungeons = dungeonsOf(saves);
  return { app: 'quest', v: 1, all, ...(dungeons.length && { dungeons }) };
}

/** La dernière copie : { at (ms), played: { idProfil: temps de jeu copié }, quiz: { idProfil: réponses copiées } }, ou null. */
export const lastBackup = (saves) => saves.load('copie')?.data ?? null;

export function markBackup(saves, data, now = Date.now()) {
  saves.save('copie', { at: now, played: Object.fromEntries(data.all.map((x) => [x.profile.id, x.save?.state?.playTime ?? 0])), quiz: Object.fromEntries(data.all.map((x) => [x.profile.id, quizAnswers(x.quiz)])) });
}

/** Faut-il rappeler de faire une copie ? Oui si un enfant a assez joué depuis la dernière. */
export function needsBackup(saves, profiles, now = Date.now()) {
  const last = lastBackup(saves);
  const old = last && now - last.at > DAYS * 864e5;
  return profiles.list().some((p) => {
    const t = played(saveOf(saves, p.id));
    const before = last?.played?.[p.id] ?? 0;
    const since = t < before ? t : t - before; // aventure recommencée : on repart de zéro
    const quiz = quizAnswers(quizOf(saves, p.id)?.data) - (last?.quiz?.[p.id] ?? 0);
    return since >= PLAY || quiz >= QUIZ || (old && (since >= SOME_PLAY || quiz >= SOME_QUIZ));
  });
}

/** Remet les donjons d'une copie, sans double, tant qu'il y a de la place. Renvoie combien sont revenus. */
function restoreDungeons(copied, saves) {
  const here = dungeonsOf(saves);
  const back = copied.filter((d) => d?.id && d.rooms && d.doors && Array.isArray(d.plays) && !here.some((x) => x.id === d.id)).slice(0, Math.max(0, DUNGEONS.max - here.length));
  if (back.length) saves.save(DUNGEONS.slot, { v: 1, list: [...here, ...structuredClone(back)] });
  return back.length;
}

/** Remet les parties d'une copie (ou une seule partie exportée). Renvoie { added, skipped, dungeons? } ou { error }. */
export function restore(obj, saves, profiles) {
  const list = obj.all ?? [obj];
  // Déjà sur l'appareil, au moins aussi avancée : on n'en fait pas un double.
  const here = (x) => {
    const mine = x.savedAt && profiles.get(x.profile.id) && (x.save ? saveOf : x.quiz ? quizOf : learnOf)(saves, x.profile.id);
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
    if (save?.state?.profile) save.state.profile = { ...save.state.profile, id: np.id, name: np.name };
    if (save) saves.save(profiles.slot(np.id), save);
    if (x.custom?.length) saves.save(`custom-${np.id}`, x.custom);
    if (x.quiz) saves.save(`quiz-${np.id}`, x.quiz);
    if (x.learn) saves.save(`apprendre-${np.id}`, x.learn);
    // Elle vient d'une copie : pas de rappel tout de suite.
    const last = lastBackup(saves) ?? { at: Date.now(), played: {} };
    saves.save('copie', { ...last, played: { ...last.played, [np.id]: save?.state?.playTime ?? 0 }, quiz: { ...last.quiz, [np.id]: quizAnswers(x.quiz) } });
    return np.name;
  });
  return { added, skipped: list.length - todo.length, ...(obj.dungeons && { dungeons: restoreDungeons(obj.dungeons, saves) }) };
}

const listNames = (n) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n.at(-1)}` : n[0]);

/** Fenêtre « Importer » : une copie de toutes les parties, ou une seule partie. */
export function openRestore(game, { saves, profiles, onDone = null }) {
  openImport(game, (obj) => {
    const { error, added, dungeons = 0 } = restore(obj, saves, profiles);
    if (error) return error;
    onDone?.();
    const text = !added.length ? 'Ces parties sont déjà sur cet appareil.' : added.length > 1 ? `Parties de ${listNames(added)} retrouvées !` : `Partie de ${added[0]} importée !`;
    const more = dungeons ? `${dungeons} donjon${dungeons > 1 ? 's' : ''} retrouvé${dungeons > 1 ? 's' : ''} !` : '';
    return () => game.scenes.push(new MessageScene(more && !added.length ? more : `${text} ${more}`.trim()));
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
  if (!data.all.length && !data.dungeons) return game.scenes.push(new MessageScene('Aucune partie à copier pour le moment.'));
  const day = new Date();
  const stamp = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  openExport(game, data, {
    title: 'Copie de sécurité',
    text: `${data.all.length ? `Partie${data.all.length > 1 ? 's' : ''} de ${listNames(data.all.map((x) => x.profile.name))}${data.dungeons ? ', et les donjons construits' : ''}` : 'Les donjons construits'}. Gardez cette copie ailleurs que sur cet appareil. Pour la remettre : Espace parents, « Importer une partie ».`,
    showCode: false,
    fileName: `quete-alia-${stamp}.txt`,
    note: async () => {
      const kept = await keepData();
      return kept ? 'Cet appareil a accepté de garder les parties.' : 'Cet appareil peut effacer les parties d’un jeu peu ouvert : gardez une copie récente.';
    },
    onDone: () => markBackup(saves, data),
  });
}

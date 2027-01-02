// PROGRÈS DU MODE APPRENDRE : ce que l'enfant a découvert, et un niveau par matière qu'il ne voit jamais. Le Quiz suit le même niveau.
// Sauvegarde à part, `apprendre-<profil>` : { age, vu: { id: 1 }, niv: { Histoire: 0 à 4 }, serie: { Histoire: -2 à 2 }, suite: { Histoire: [1, 0, …] }, tampon, jours } (les deux derniers : passeport.js).
// Le niveau part de l'âge du profil. SERIE bonnes réponses de suite : il monte ; SERIE mauvaises de suite : il redescend.

export const MATIERES = { Histoire: '🏰', Géographie: '🌍', Français: '📖', Anglais: '🇬🇧', Calcul: '🔢', Fractions: '🍕', Heure: '🕒', Monnaie: '🪙', Sciences: '🔬', Quotidien: '🏠' };
export const CLASSES = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];
const SERIE = 3;
const GARDEES = 12; // dernières réponses de chaque matière, pour les parents

const borne = (n) => Math.max(0, Math.min(CLASSES.length - 1, n));
export const slotOf = (id) => `apprendre-${id}`;

/** Les progrès d'un profil ; s'il a changé d'âge depuis, les niveaux suivent. */
export function lireProgres(saves, profile) {
  const age = profile.age ?? 8;
  const saved = saves.load(slotOf(profile.id))?.data;
  const ecart = age - (saved?.age ?? age);
  const niv = Object.fromEntries(Object.keys(MATIERES).map((m) => [m, borne((saved?.niv?.[m] ?? age - 6) + ecart)]));
  return { age, vu: { ...saved?.vu }, niv, serie: ecart ? {} : { ...saved?.serie }, suite: structuredClone(saved?.suite ?? {}), tampon: { ...saved?.tampon }, jours: { ...saved?.jours } };
}

/** Une réponse : elle fait avancer la série de sa matière, et parfois son niveau. */
export function juger(etat, matiere, bon) {
  const avant = etat.serie[matiere] ?? 0;
  let n = bon ? Math.max(0, avant) + 1 : Math.min(0, avant) - 1;
  if (Math.abs(n) >= SERIE) {
    etat.niv[matiere] = borne(etat.niv[matiere] + Math.sign(n));
    n = 0;
  }
  etat.serie[matiere] = n;
  etat.suite[matiere] = [...(etat.suite[matiere] ?? []), bon ? 1 : 0].slice(-GARDEES);
}

// L'ALBUM « LE SAVAIS-TU ? » : chaque bonne réponse expliquée donne une fiche à collectionner.
// Une fiche = une question de la banque (son texte, sa réponse, son explication, son image) ;
// la partie ne garde que les identifiants, dans GameState.album.

/** Matières de l'album : ce qu'on apprend sur le monde. (Les règles de français et les calculs n'en font pas partie.) */
export const ALBUM_SUBJECTS = [
  { id: 'sciences', label: 'Sciences', icon: '🔬', color: '#6fcf7a' },
  { id: 'histoire', label: 'Histoire', icon: '🏰', color: '#e8b45a' },
  { id: 'geographie', label: 'Géographie', icon: '🌍', color: '#6ab8f0' },
  { id: 'quotidien', label: 'Quotidien', icon: '🏠', color: '#f08a7a' },
];

/** Toutes les fiches qu'on peut gagner. */
export const allCards = (bank) => bank.questions.filter((q) => q.explain && ALBUM_SUBJECTS.some((s) => s.id === q.subject));

/** Ajoute à l'album les fiches des bonnes réponses d'une série. Renvoie les nouvelles. */
export function earnCards(state, bank, results) {
  const cards = new Map(allCards(bank).map((q) => [q.id, q]));
  const won = [];
  for (const r of results) {
    if (!r.ok || !cards.has(r.id) || state.album.includes(r.id)) continue;
    state.album.push(r.id);
    won.push(cards.get(r.id));
  }
  return won;
}

/** Partie d'avant l'album : les questions déjà réussies donnent leur fiche. */
export function fillAlbum(state, bank) {
  if (state.album) return;
  state.album = [];
  const { seen, missed } = state.quiz;
  earnCards(state, bank, seen.filter((id) => !missed[id] || missed[id].fixed).map((id) => ({ id, ok: true })));
}

/** Contenu de l'album, par matière : fiches gagnées, et combien il en reste à la portée de l'enfant. */
export function albumPages(state, bank) {
  const age = state.profile?.age ?? 8;
  const have = new Set(state.album);
  const cards = allCards(bank);
  const order = new Map(state.album.map((id, i) => [id, i]));
  return ALBUM_SUBJECTS.map((s) => {
    const mine = cards.filter((q) => q.subject === s.id && (have.has(q.id) || (q.ages[0] <= age + 1 && q.ages[1] >= age - 1)));
    const won = mine.filter((q) => have.has(q.id)).sort((a, b) => order.get(b.id) - order.get(a.id)); // la plus récente d'abord
    return { ...s, won, total: mine.length };
  });
}

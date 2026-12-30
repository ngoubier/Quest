// Ce que le bouton « Écouter » prononce dans une question d'anglais.

/**
 * Texte anglais à prononcer : { text, now }, ou null. now : dès la question (le mot anglais est écrit dedans) ;
 * sinon seulement après la réponse, pour ne pas la donner.
 */
export function englishOf(q) {
  if (q?.listen) return { text: q.listen, now: true }; // question à l'oreille (mode Quiz)
  if (q?.subject !== 'anglais' || q.custom) return null; // question des parents : langue de la réponse inconnue
  const quoted = q.prompt?.match(/«\s*(.+?)\s*»/)?.[1];
  if (quoted && /^Que veut dire/.test(q.prompt)) return { text: quoted, now: true };
  if (quoted && /^Complète/.test(q.prompt)) return { text: quoted.replace('…', q.answer), now: false };
  if (/en anglais/.test(q.prompt ?? '')) return { text: String(q.answer), now: false };
  return null;
}

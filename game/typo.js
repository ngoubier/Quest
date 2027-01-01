// LES COUPURES DE LIGNE, dans tous les niveaux à part : un texte ne se coupe jamais avant un signe (« ! », « ? », « : »),
// ni après un guillemet ouvrant, ni au trait d'union (« aide-le »), ni au milieu d'un compte (« 1 sur 3 ») ou d'un calcul (« 4 × 4 = ? »).
const HARD = '\u00a0', GLUE = '\u2060';
export const nice = (text) => String(text)
  .replace(/ ([!?:;»%=×÷])/g, `${HARD}$1`).replace(/([«=×÷]) /g, `$1${HARD}`)
  .replace(/(\d) ([+−-]) (?=\d)/g, `$1${HARD}$2${HARD}`).replace(/(\d) (?=sur \d)/g, `$1${HARD}`).replace(/(\bsur) (?=\d)/g, `$1${HARD}`)
  .replace(/(\p{L})-(?=\p{L})/gu, `$1-${GLUE}`);

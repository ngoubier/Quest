// Découpe un texte en lignes qui tiennent dans `maxWidth`.
// `measure(str)` renvoie la largeur d'une chaîne (fourni par le renderer).
// Les retours à la ligne explicites (\n) sont respectés.
export function wrapText(text, maxWidth, measure) {
  const lines = [];
  // typographie française : jamais de « ? » ou de « : » tout seul en début de ligne
  const glued = String(text).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  for (const paragraph of glued.split('\n')) {
    const words = paragraph.split(/ +/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || measure(candidate) <= maxWidth) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Écran haut et étroit (téléphone tenu droit) : on y joue au doigt, avec de la place en hauteur. */
export function isTall(r) {
  return r.height > 230 && r.width < 240;
}

// LES MUSIQUES DU ROYAUME D'IRIS : une par monde, une pour les boss, une pour Morgor, une pour l'écran titre.
// Format : engine/audio/Music.js. Musiques originales, écrites pour le jeu, douces : elles tournent longtemps.
export const SONGS = {
  // Écran titre et histoire : lumineux, un peu rêveur.
  titre: {
    bpm: 92, form: 'A B A C', style: 'arpege', lead: 'flute',
    parts: {
      A: { chords: 'C G Am F', melody: 'e5 - g5 - c6 - b5 a5 | g5 - - d5 - - g5 - | a5 - c6 - b5 - a5 e5 | f5 - a5 - g5 f5 e5 d5' },
      B: { chords: 'F C Dm G', melody: 'a5 - - g5 f5 - c5 - | e5 - g5 - e5 - c5 - | d5 - f5 - a5 - f5 - | g5 - - - b4 - d5 -' },
      C: { chords: 'F G C C', melody: 'a5 - c6 - a5 - f5 - | g5 - b5 - d6 - b5 - | c6 - - g5 e5 - g5 - | c5 - - - - - . .' },
    },
  },
  // Prébois : promenade d'été, gaie et simple.
  prebois: {
    bpm: 112, form: 'A B A C', style: 'marche', lead: 'flute', drums: 'k.h.k.h.',
    parts: {
      A: { chords: 'G G C D', melody: 'd5 - g5 a5 b5 - g5 - | b5 a5 g5 a5 b5 - . . | c6 - b5 a5 g5 - e5 - | f#5 g5 a5 f#5 d5 - . .' },
      B: { chords: 'Em C G D', melody: 'e5 - g5 - b5 - g5 - | c6 b5 a5 g5 e5 - . . | d5 - g5 - b5 a5 g5 - | a5 - - f#5 d5 - . .' },
      C: { chords: 'C D G G', melody: 'e5 g5 c6 b5 a5 g5 e5 - | f#5 a5 d6 c6 b5 a5 f#5 - | g5 - b5 - d6 - b5 - | g5 - - - . . . .' },
    },
  },
  // Mont Givré : boîte à musique dans la neige.
  givre: {
    bpm: 88, steps: 6, form: 'A B A C', style: 'valse', lead: 'flute', leadVol: 0.17, octave: 0,
    parts: {
      A: { chords: 'D A Bm G', melody: 'f#5 - a5 - d6 - | c#6 - b5 a5 e5 - | f#5 - b5 - d6 - | b5 - a5 g5 d5 -' },
      B: { chords: 'G D Em A', melody: 'b5 - g5 - d6 - | a5 - f#5 - d5 - | g5 - b5 - e5 - | a5 - - - c#6 -' },
      C: { chords: 'G A D D', melody: 'b5 - d6 - b5 - | c#6 - e6 - c#6 - | d6 - a5 - f#5 - | d5 - - - . .' },
    },
  },
  // Sylvelune : une valse de lune, claire et rêveuse.
  sylve: {
    bpm: 84, steps: 6, form: 'A B A C', style: 'valse', lead: 'flute', leadVol: 0.16,
    parts: {
      A: { chords: 'D Bm G A', melody: 'a5 - d6 - f#5 - | f#5 - b5 - a5 - | g5 - b5 a5 d5 - | e5 - - - a5 -' },
      B: { chords: 'G A F#m Bm', melody: 'b5 - d6 - b5 - | c#6 - a5 - e5 - | a5 - c#6 - f#5 - | b5 - a5 f#5 d5 -' },
      C: { chords: 'G A D D', melody: 'd6 - b5 - g5 - | e5 - a5 - c#6 - | d6 - a5 - f#5 - | d5 - - - . .' },
    },
  },
  // La tour de Malombre : une valse triste, sur la pointe des pieds. Sa deuxième partie se réchauffe : il y a eu de la lumière ici.
  sylve_malombre: {
    bpm: 92, steps: 6, form: 'A A B A C', style: 'valse', lead: 'flute', leadVol: 0.13,
    parts: {
      A: { chords: 'Am F Dm E', melody: 'e5 - - c5 b4 - | a4 - c5 f5 - - | d5 - - a4 d5 - | e5 - - g#4 b4 -' },
      B: { chords: 'C G Am F', melody: 'g5 - e5 c5 - e5 | d5 - b4 g4 - b4 | c5 - e5 a5 - - | f5 - e5 c5 - -' },
      C: { chords: 'Dm Am E Am', melody: 'f5 - d5 a4 - - | e5 - c5 a4 - - | b4 - d5 g#4 - b4 | a4 - - - . .' },
    },
  },
  // Les îles volantes : une grande mélodie qui plane.
  sylve_iles: {
    bpm: 104, steps: 6, form: 'A B A C', style: 'valse', lead: 'flute', leadVol: 0.15,
    parts: {
      A: { chords: 'D A Bm G', melody: 'd5 - f#5 - a5 - | c#5 - e5 - a5 - | b5 - a5 f#5 d5 - | g5 - - - . .' },
      B: { chords: 'G D Em A', melody: 'b5 - g5 - d5 - | a5 - f#5 - d5 - | g5 - e5 - b4 - | c#5 - e5 - a5 -' },
      C: { chords: 'G A D D', melody: 'b4 - d5 - g5 - | a5 - g5 - e5 - | f#5 - e5 - d5 - | d5 - - - . .' },
    },
  },
  // Le marais aux chaudrons : une ronde de crapauds, un peu bancale.
  sylve_marais: {
    bpm: 92, steps: 6, form: 'A B A C', style: 'valse', lead: 'flute', leadVol: 0.15,
    parts: {
      A: { chords: 'Am E Am Dm', melody: 'a4 - c5 - e5 - | g#4 - b4 - e5 - | c5 - e5 d5 c5 - | d5 - a4 - . .' },
      B: { chords: 'F C Dm E', melody: 'f5 - e5 - c5 - | e5 - c5 - g4 - | f5 - d5 - a4 - | b4 - - - g#4 -' },
      C: { chords: 'Dm E Am Am', melody: 'd5 - f5 - a5 - | g#5 - e5 - b4 - | c5 - b4 - a4 - | a4 - - - . .' },
    },
  },
  // Forêt des Murmures : mystérieuse mais gentille.
  seve: {
    bpm: 96, form: 'A B A C', style: 'arpege', lead: 'flute',
    parts: {
      A: { chords: 'Dm C Dm Am', melody: 'd5 - f5 - a5 - g5 f5 | e5 - - g5 e5 - c5 - | d5 - f5 g5 a5 - d6 - | c6 - a5 - e5 - . .' },
      B: { chords: 'F C Gm Am', melody: 'a5 - c6 - a5 - f5 - | g5 - e5 - c5 - . . | bb4 - d5 - g5 - bb5 - | a5 - - g5 e5 - . .' },
      C: { chords: 'Bb C Dm Dm', melody: 'd5 - f5 - bb5 - a5 f5 | g5 - e5 - c5 - e5 - | f5 - - e5 d5 - a4 - | d5 - - - . . . .' },
    },
  },
  // Bourg-Lanterne : les lanternes s'allument, valse du soir.
  aurore: {
    bpm: 104, steps: 6, form: 'A B A C', style: 'valse', lead: 'flute',
    parts: {
      A: { chords: 'Am Dm E Am', melody: 'e5 - a5 - c6 - | b5 a5 f5 - d5 - | e5 - g#5 - b5 - | a5 - - - e5 -' },
      B: { chords: 'F C G Am', melody: 'a5 - c6 - a5 - | g5 - e5 - c5 - | d5 - g5 - b5 - | c6 - b5 a5 e5 -' },
      C: { chords: 'Dm E Am Am', melody: 'f5 - a5 - d6 - | b5 - g#5 - e5 - | a5 - c6 - b5 - | a5 - - - . .' },
    },
  },
  // Labyrinthe des Mille Portes : tic-tac d'horloge.
  temps: {
    bpm: 100, form: 'A B A C', style: 'arpege', lead: 'harp', leadVol: 0.12, drums: 'h.h.h.h.',
    parts: {
      A: { chords: 'Em D C B', melody: 'e5 . g5 . b5 . g5 . | a5 . f#5 . d5 . . . | e5 . g5 . c6 . g5 . | b5 . f#5 . d#5 . . .' },
      B: { chords: 'G D Am Em', melody: 'd5 - g5 - b5 - d6 - | a5 - f#5 - d5 - . . | c5 - e5 - a5 - c6 - | b5 - g5 - e5 - . .' },
      C: { chords: 'C D Em Em', melody: 'c6 . b5 . a5 . g5 . | a5 . d6 . c6 . a5 . | b5 - - g5 e5 - g5 - | e5 - - - . . . .' },
    },
  },
  // Désert des Mirages : caravane, gamme orientale.
  soleil: {
    bpm: 104, form: 'A B A C', style: 'marche', lead: 'flute', drums: 'k..hk.h.',
    parts: {
      A: { chords: 'E F E E', melody: 'e5 - f5 g#5 a5 - g#5 - | f5 - a5 - c6 b5 a5 - | g#5 - b5 a5 g#5 f5 e5 - | e5 - - - . . . .' },
      B: { chords: 'Am G F E', melody: 'a5 - c6 - b5 a5 e5 - | g5 - b5 - a5 g5 d5 - | f5 - a5 - g5 f5 c5 - | e5 - g#5 - b5 - . .' },
      C: { chords: 'F Dm E E', melody: 'c6 b5 a5 - f5 - a5 - | d5 - f5 - a5 g#5 f5 - | g#5 a5 g#5 f5 e5 - b4 - | e5 - - - . . . .' },
    },
  },
  // Marées : les vagues vont et viennent.
  marees: {
    bpm: 80, form: 'A B A C', style: 'vague', lead: 'flute', leadVol: 0.16,
    parts: {
      A: { chords: 'F Dm Bb C', melody: 'c5 - f5 - a5 - - - | d5 - f5 - a5 - f5 - | d5 - f5 - bb5 - - - | g5 - e5 - c5 - . .' },
      B: { chords: 'Am Dm Gm C', melody: 'e5 - a5 - c6 - - - | a5 - f5 - d5 - . . | g5 - bb5 - d6 - - - | c6 - g5 - e5 - . .' },
      C: { chords: 'Bb C F F', melody: 'd5 - f5 - bb5 - d6 - | c6 - - g5 e5 - g5 - | a5 - - - f5 - c5 - | f5 - - - . . . .' },
    },
  },
  // Volcan Noir : marche sombre et décidée.
  volcan: {
    bpm: 108, form: 'A B A C', style: 'galop', lead: 'flute', drums: 'k...k.s.',
    parts: {
      A: { chords: 'Cm Ab Bb Cm', melody: 'c5 - eb5 - g5 - eb5 - | ab5 - - g5 eb5 - c5 - | d5 - f5 - bb5 - f5 - | g5 - eb5 - c5 - . .' },
      B: { chords: 'Eb Bb Fm G', melody: 'g5 - bb5 - g5 - eb5 - | f5 - d5 - bb4 - . . | ab5 - c6 - ab5 - f5 - | g5 - b5 - d5 - . .' },
      C: { chords: 'Ab Bb Cm Cm', melody: 'c5 - eb5 - ab5 - c6 - | d6 - bb5 - f5 - bb5 - | c6 - - g5 eb5 - g5 - | c5 - - - . . . .' },
    },
  },
  // Les boss : rythme pressé, mais pas effrayant.
  boss: {
    bpm: 140, form: 'A B A C', style: 'galop', lead: 'horn', leadVol: 0.085, drums: 'k.h.s.h.',
    parts: {
      A: { chords: 'Am Am F E', melody: 'a5 - e5 a5 c6 - a5 - | b5 a5 e5 - c5 - e5 - | f5 - c5 f5 a5 - f5 - | g#5 - b5 - e5 - . .' },
      B: { chords: 'Dm Am E Am', melody: 'd6 - a5 - f5 - a5 - | c6 - a5 - e5 - . . | b5 - g#5 - e5 g#5 b5 - | c6 - b5 - a5 - . .' },
      C: { chords: 'F G Am Am', melody: 'a5 c6 a5 f5 c5 - f5 - | b5 d6 b5 g5 d5 - g5 - | c6 - b5 - a5 - e5 - | a5 - - - . . . .' },
    },
  },
  // Morgor : le dernier combat, plus grave.
  morgor: {
    bpm: 148, form: 'A A B C', style: 'galop', lead: 'horn', leadVol: 0.085, drums: 'k.hks.h.',
    parts: {
      A: { chords: 'Dm Bb Gm A', melody: 'd5 - a5 - f5 e5 d5 - | bb5 - f5 - d5 - f5 - | g5 - bb5 a5 g5 - d5 - | a5 - c#6 - e5 - . .' },
      B: { chords: 'F C Gm A', melody: 'a5 - c6 - f6 - c6 - | e6 - c6 - g5 - . . | d6 - bb5 - g5 - bb5 - | c#6 - a5 - e5 - . .' },
      C: { chords: 'Bb C Dm Dm', melody: 'd6 - bb5 - f5 - bb5 - | e5 - g5 - c6 - e6 - | f6 - - d6 a5 - f5 - | d5 - - - . . . .' },
    },
  },
};

/** Musique du moment : le boss d'abord, sinon le monde. Dans un donjon, la même musique, plus grave et plus lente. */
export function musicFor(map, boss) {
  if (boss) return [boss.sprite === 'morgor' ? 'morgor' : 'boss'];
  const region = map.region ?? 'prebois';
  const inside = map.level && map.level !== region; // donjon : un niveau à part dans son monde
  return inside ? [region, { transpose: -5, tempo: 0.85 }] : [region];
}

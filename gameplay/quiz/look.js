import { drawNight } from '../../engine/index.js';

// Couleurs des écrans du Quiz : le bleu profond du savoir, avec l'or pour ce qui est choisi ou gagné.
// Le rouge et le vert restent ceux des réponses. Boutons : `kind: 'blue'` (engine/ui/shapes.js).
export const QUIZ = {
  margin: '#0b1d3b', // autour de l'écran
  title: '#1b4a96', // titres sur le papier crème
  soft: '#c9d9f5', // textes secondaires sur le fond bleu
  board: '#16305f', // cadre des images
  flag: '#9db8e2', // derrière un drapeau : plus clair, car beaucoup ont du bleu foncé
  good: '#2f66c2', // réponses justes, dans les graphiques
  won: '#1d7f40', // « Bravo ! » et son contour, comme dans le mode Apprendre (game/apprendre/bravo.js)
  lost: '#c2500f', // « Regarde la réponse ! »
  rest: '#bdd0ee', // les autres
};

export const drawQuizBack = (r) => drawNight(r, 1, ['#2a5ba6', '#10284f']);

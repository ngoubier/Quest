// Textes à trous, résolus au moment de l'affichage :
//   {w:coin}        mot du thème au singulier  (ex. euro)
//   {ws:coin}       mot du thème au pluriel
//   {item:mushroom} nombre possédé
//   {counter:kills_blob}
//   {quizOk:histoire}  bonnes réponses dans une matière
//   {player}           prénom du joueur
//   {g:prêt|prête}    selon le personnage choisi : garçon | fille
//   {b:item}           nom du bouton : « bouton de l’outil » ou « touche E » (script/buttons.js)
//   {level:id}         difficulté d'une quête : « ★★☆ Moyenne »
import { buttonText } from './buttons.js';

export function formatText(text, { state, word, questLevel }) {
  return buttonText(text).replace(/\{player\}/g, state.profile?.name ?? 'toi').replace(/\{g:([^|}]*)\|([^}]*)\}/g, (_, m, f) => (state.profile?.sex === 'f' ? f : m)).replace(/\{(w|ws|item|counter|quizOk|level):([\w-]+)\}/g, (_, kind, key) => {
    if (kind === 'w') return word(key, false);
    if (kind === 'ws') return word(key, true);
    if (kind === 'item') return String(state.count(key));
    if (kind === 'level') return questLevel ? questLevel(key) : '';
    if (kind === 'quizOk') return String(state.quiz?.stats?.[key]?.ok ?? 0);
    return String(state.counter(key));
  });
}

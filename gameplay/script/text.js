// Textes à trous, résolus au moment de l'affichage :
//   {w:coin}        mot du thème au singulier  (ex. euro)
//   {ws:coin}       mot du thème au pluriel
//   {item:mushroom} nombre possédé ; {item:lily/4} : « 3/4 », jamais plus que 4/4
//   {counter:kills_blob}
//   {quizOk:histoire}  bonnes réponses dans une matière
//   {player}           prénom du joueur
//   {g:prêt|prête}    selon le personnage choisi : garçon | fille
//   {b:item}           nom du bouton : « bouton de l’outil » ou « touche E » (script/buttons.js)
//   {level:id}         difficulté d'une quête : « ★★☆ Moyenne »
import { buttonText } from './buttons.js';

export function formatText(text, { state, word, questLevel }) {
  return buttonText(text).replace(/\{player\}/g, state.profile?.name ?? 'toi').replace(/\{g:([^|}]*)\|([^}]*)\}/g, (_, m, f) => (state.profile?.sex === 'f' ? f : m)).replace(/\{(w|ws|item|counter|quizOk|level):([\w-]+)(?:\/(\d+))?\}/g, (_, kind, key, of, at, all) => {
    if (kind === 'w' || kind === 'ws') {
      const s = word(key, kind === 'ws');
      return /(^|[.!?…«]\s+|\n)$/.test(all.slice(0, at)) ? s.charAt(0).toUpperCase() + s.slice(1) : s; // majuscule en début de phrase
    }
    if (kind === 'item') return of ? `${Math.min(state.count(key), +of)}/${of}` : String(state.count(key));
    if (kind === 'level') return questLevel ? questLevel(key) : '';
    if (kind === 'quizOk') return String(state.quiz?.stats?.[key]?.ok ?? 0);
    return String(state.counter(key));
  });
}

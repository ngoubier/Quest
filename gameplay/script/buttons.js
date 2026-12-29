// Le nom des boutons, selon ce que l'enfant a devant lui : boutons à l'écran (téléphone, tablette) ou clavier.
//   setButtons('touch' | 'keys')   choisi une fois au démarrage du jeu
//   btn('item')                    « bouton de l’outil » ou « touche E »
//   help('Touche une carte', '...') l'aide en bas d'une fenêtre : au doigt, ou au clavier
//   buttonText('... ({b:item})')   remplace les repères {b:...} d'un texte ({B:...} : avec une majuscule)

const NAMES = {
  touch: { item: 'bouton de l’outil', action: 'le grand bouton', back: 'la croix', skip: '' },
  keys: { item: 'touche E', action: 'Espace', back: 'Échap', skip: 'Échap' },
};
let current = 'keys';

export const setButtons = (kind) => (current = kind);
export const onTouch = () => current === 'touch';
export const help = (finger, keys) => (onTouch() ? finger : keys);
export const btn = (id) => NAMES[current][id];
export const buttonText = (text) =>
  String(text).replace(/\{([bB]):(\w+)\}/g, (_, c, id) => (c === 'B' ? btn(id).charAt(0).toUpperCase() + btn(id).slice(1) : btn(id)));

// Le nom des boutons, selon ce que l'enfant a devant lui : boutons à l'écran (téléphone, tablette) ou clavier.
//   setButtons('touch' | 'keys')   choisi une fois au démarrage du jeu
//   btn('item')                    « bouton X » ou « touche E »
//   buttonText('... ({b:item})')   remplace les repères {b:...} d'un texte ({B:...} : avec une majuscule)

const NAMES = {
  touch: { item: 'bouton X', action: 'A', back: 'B', skip: 'Menu' },
  keys: { item: 'touche E', action: 'Espace', back: 'Échap', skip: 'Échap' },
};
let current = 'keys';

export const setButtons = (kind) => (current = kind);
export const onTouch = () => current === 'touch';
export const btn = (id) => NAMES[current][id];
export const buttonText = (text) =>
  String(text).replace(/\{([bB]):(\w+)\}/g, (_, c, id) => (c === 'B' ? btn(id).charAt(0).toUpperCase() + btn(id).slice(1) : btn(id)));

// Les noms des bâtiments utiles. Un toit a la place : une pancarte dessus. Sinon : une étiquette, quand le héros s'approche.
// Pas de pancarte sur les maisons privées (Fernand, Mme Pélagie, la maison au toit bleu) : les trouver est une énigme. Ni sur les temples et les grottes.

/** x : milieu du bâtiment ; z : bas de sa façade ; w : largeur possible (cases). on : 'tuile' (de base), 'chaume', 'igloo' ou 'beffroi'. icon : game/art/pancartes.js. */
export const ROOF_SIGNS = {
  overworld: [{ name: 'Magasin', icon: 'sac', x: 13, z: 5, w: 3.3, on: 'chaume' }],
  givre: [{ name: 'Magasin', icon: 'sac', x: 5, z: 12, w: 2.5, on: 'igloo' }],
  seve: [{ name: 'Magasin', icon: 'sac', x: 19, z: 19, w: 3.2, on: 'chaume' }],
  aurore: [
    { name: 'Mairie', icon: 'mairie', x: 4, z: 4, w: 3.2 },
    { name: 'Bibliothèque', icon: 'livre', x: 10, z: 4, w: 3.9 },
    { name: 'Beffroi', icon: 'cloche', x: 20, z: 5, w: 2.5, on: 'beffroi' },
    { name: 'Auberge', icon: 'lit', x: 4.5, z: 16, w: 3.6 },
    { name: 'Boulangerie', icon: 'pain', x: 11, z: 16, w: 3.9 },
    { name: 'Bazar', icon: 'sac', x: 4, z: 21, w: 3.2 },
  ],
};

/** at : où l'accrocher (cases) ; side : le côté où elle s'étend (1 = à droite) ; near : [x, z, rayon], d'où on la voit. */
export const NEAR_SIGNS = {
  overworld: [{ name: 'Énigmes', icon: 'livre', at: [8.2, 4.9], side: 1, near: [7.5, 6, 2.6] }],
  temps: [{ name: 'Marchande', icon: 'sac', at: [27.15, 30], side: 1, near: [26.5, 30, 3] }],
  soleil: [{ name: 'Marchande', icon: 'sac', at: [13.15, 17], side: 1, near: [12.5, 17, 3] }],
  marees: [{ name: 'Marchande', icon: 'sac', at: [14.15, 17], side: 1, near: [13.5, 17, 3] }],
  volcan: [
    { name: 'Marchande', icon: 'sac', at: [5.15, 19], side: 1, near: [4.5, 19, 3] },
    { name: 'Forge', icon: 'enclume', at: [6.75, 16.8], side: -1, near: [9, 17.6, 3] },
  ],
  sylve: [{ name: 'École de magie', icon: 'chapeau', at: [33.6, 10.6], side: 1, near: [32, 11, 3.4] }],
  sylve_marais: [{ name: 'Sorcière', icon: 'chaudron', at: [12.1, 10.2], side: 1, near: [9.5, 11.5, 3.8] }],
};

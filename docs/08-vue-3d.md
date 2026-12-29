# Vue 3D (essai, à Prébois)

Menu pause → **Vue : 2D / 3D**. Le choix est gardé sur l'appareil. La 3D existe seulement au village de
Prébois et dans son magasin ; partout ailleurs (grotte comprise), le jeu reste en 2D.
Pour forcer : `?3d` ou `?2d` dans l'adresse.

Les règles ne changent pas : la 3D remplace seulement le dessin du monde. Le bandeau, les menus et les
dialogues sont les mêmes. Rien n'est chargé tant qu'on ne choisit pas la 3D (environ 150 Ko compressés).

## Sur téléphone

La 3D part d'une finesse moyenne et la baisse toute seule si l'appareil passe sous 40 images par seconde
(dernier cran : sans ombres portées). Si la 3D ne démarre pas, le jeu le dit et reste en 2D.

## Fichiers (`game/vue3d/`)

- `switch.js` : le choix 2D / 3D, les cartes concernées (`MAPS_3D`), le chargement.
- `view.js` : caméra, lumière, une image ; appelé par `cfg.worldView` de `AdventureScene`.
  Les repères, prénoms et points de vie sont dessinés par-dessus, sur le canvas du jeu, à pixels entiers : ils restent nets.
- `decor.js` : le décor en volume, fabriqué à partir de la vraie carte (hauteurs des tuiles : `HEIGHT`).
- `models.js`, `kit.js` : les personnages, assemblés avec des formes rondes.
- `actors.js` : pose les personnages. Il écoute les images que le jeu veut dessiner (`SpriteSheet.spy`) ;
  une image sans modèle (objet) est simplement épaissie.
- `three.js` : la bibliothèque three.js r188 (licence MIT), réduite aux classes utilisées. Pour la refaire :
  un fichier qui réexporte ces classes (la liste est l'`export` à la fin de `three.js`), puis
  `esbuild entree.js --bundle --minify --format=esm`.

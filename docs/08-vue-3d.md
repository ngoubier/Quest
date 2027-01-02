# Vue 3D

C'est la vue de départ. Réglages → **Vue : 2D / 3D** ; le choix est gardé sur l'appareil. La 3D couvre
tous les mondes et tous leurs lieux.
Pour forcer : `?3d` ou `?2d` dans l'adresse.

Les règles ne changent pas : la 3D remplace seulement le dessin du monde. Le bandeau, les menus et les
dialogues sont les mêmes. Elle se charge pendant l'accueil (environ 150 Ko compressés) ; jamais si on a choisi la 2D.

## Sur téléphone

La 3D part d'une finesse moyenne et la baisse toute seule si l'appareil passe sous 40 images par seconde
(premier cran : lumière et eau simples, sans rien perdre en netteté ; dernier cran : sans ombres portées). Si la 3D ne démarre pas, ou reste sous 18 images par seconde alors qu'on ne l'a
pas choisie, le jeu le dit et passe en 2D (`switch.js`).

## Fichiers (`game/vue3d/`)

- `switch.js` : le choix 2D / 3D, le chargement.
- `light.js` : la lumière des mondes (voir plus bas).
- `water.js` : l'eau (voir plus bas).
- `view.js` : caméra, une image ; appelé par `cfg.worldView` de `AdventureScene`.
  Les repères, prénoms et points de vie sont dessinés par-dessus, sur le canvas du jeu, à pixels entiers : ils restent nets.
- `decor.js` : le décor en volume, fabriqué à partir de la vraie carte (hauteurs des tuiles : `HEIGHT` ; tuiles rondes comme
  les rochers, les cactus ou les coraux : `ROUND`). Une tuile inconnue reste à plat.
- `props.js` : le mobilier des mondes (maisons, puits, fleurs…), en formes à peu de facettes (`new Kit({ lite: true })`) : il y en a
  plus de cent par carte. Un seul envoi à la carte graphique par sorte d'objet. Voir « Décors » dans `02-gameplay.md`.
- `models.js` (habitants, Prébois, Mont Givré), `models2.js` (autres mondes), `kit.js` : les personnages, assemblés avec des formes rondes.
- `actors.js` : pose les personnages. Il écoute les images que le jeu veut dessiner (`SpriteSheet.spy`) ;
  une image sans modèle serait simplement épaissie (il n'en reste aucune ; un test le vérifie).
- `objects.js` : les objets (cœurs, coffres, leviers, pierres, flèches…), un modèle par image du jeu. Nouvel objet = nouvelle ligne ici.
- `furniture.js` : les tuiles qui sont des meubles ou des plantes (table, étal, champignons rouges…), une forme par case ou par rangée.
- `pancartes.js` : les pancartes des toits, en relief, dans les deux décors. Noms et places : `game/data/pancartes.js` ; dessins, version 2D et
  étiquettes de près (les mêmes en 2D et en 3D) : `game/art/pancartes.js`. Après avoir changé un nom de toit : `python3 tools/build-lettres.py`
  (contours des lettres, `lettres.js`). Pas de pancarte sur les maisons privées de Bourg-Lanterne : les trouver est une énigme.
- `three.js` : la bibliothèque three.js r188 (licence MIT), réduite aux classes utilisées. Pour la refaire :
  un fichier qui réexporte ces classes (la liste est l'`export` à la fin de `three.js`), puis
  `esbuild entree.js --bundle --minify --format=esm`.

## Lumière des mondes (`light.js`)

`LOOKS` donne à chaque lieu son soleil, la lumière de son ciel, sa brume et ses teintes ; un lieu sans réglage prend celui de son
niveau (`lookOf`). Pour changer une ambiance, il suffit de changer ces valeurs.

Sous l'eau (`ripples`), le soleil dessine des filets clairs sur le fond, peints une fois à l'arrivée (`rippleTexture`, force : `glow`), et de grands
rayons descendent de la surface (`sunBeams`, force : `beams`). Rien ne bouge. Un appareil qui peine perd les rayons. La teinte bleue posée sur
l'image est `underwater.veil` (`game/data/marees.js`) ; la jauge d'air est dans le bandeau (`drawAirBar`, `gameplay/ui/Hud.js`).

- Rien n'est calculé par-dessus l'image entière : `lit(matière)` ajoute la lumière à chaque matière. **Toute nouvelle matière
  passe par `lit`** (dans `decor.js` : `lam` et `flat` le font déjà), sinon l'objet garde des couleurs différentes du reste.
- Coins sombres et rives arrondies viennent d'une petite image des hauteurs de la carte (`reliefTexture`), faite à l'arrivée.
- La brume ne pâlit pas les objets à ramasser, les coffres ni les portes (`misty: false`).
- Rien ne bouge : les taches de soleil sont immobiles.

## Eau (`water.js`)

`WATERS` donne à chaque lieu sa couleur, son fond, ses reflets, son écume et la force de ses vagues. Une nouvelle tuile d'eau
s'ajoute à `WATER`, un pont ou un ponton à `DECK` : l'eau continue dessous. La lave n'est pas de l'eau.

- Une seule surface par lieu. `shoreline` mesure une fois, à l'arrivée, la distance à la terre : la matière en tire la berge,
  la profondeur et l'écume. Avec `quay`, le bord reste droit, en pierre.
- `Mirror` redessine la scène en petit, vue de sous la surface, seulement si de l'eau est à l'écran. Les ombres ne sont calculées qu'une fois.
- Vagues lentes (`CALM`), choix de Nicolas. Les règles ne changent pas : on marche aux mêmes endroits.
- Appareil qui peine : sans reflets du décor ni filets de lumière au fond (`SIMPLE`).

## Décor réaliste (`realiste/`)

Réglages → **Décor réaliste : oui / non** (`?realiste` ou `?simple` dans l'adresse pour forcer). Seul le décor change : personnages,
objets, cases et règles sont les mêmes. Il existe pour tous les lieux de l'aventure (pas pour l'Arène d'essai) : `PLACES` dans `choix.js` (réglage),
`VILLAGES` dans `view.js` (qui le fabrique), `REAL` dans `light.js` (sa lumière). Un seul monde est gardé en mémoire à la fois,
avec ses derniers intérieurs visités (`OUTSIDE` dans `choix.js`, `KEPT` dans `view.js`) : on ressort d'une grotte, ou on repasse dans une salle, sans attendre.

- `choix.js` : le réglage et la surveillance. Au-dessus de 28 ms par image, on allège (moitié moins de brins d'herbe, image un peu moins
  fine) ; si cela reste au-dessus de 36 ms, ou dès 60 ms, le décor est coupé, le joueur est prévenu et le réglage passe à « non ».
  Tant que ce décor est affiché, les autres surveillances (`_pace`, `switch.js`) attendent.
- `atelier.js` : ce que les lieux partagent (formes, maisons, rochers, feuillages).
- `sobre.js` : peu de petits détails, choix de Nicolas pour tous les mondes. `thin` garde une part des petits objets non solides (`SMALL`, environ un sur cinq),
  `rarer` et `fewer` ce qui est semé au hasard, `mow` les brins de pelouse. Un nouveau lieu lit son décor avec `thin(world.decor)`.
- `voir.js` : rien d'utile caché derrière un arbre (terrier, objet, habitant). `treeCaps(world.entities)` rend la taille permise d'un arbre selon sa case ;
  un nouveau lieu à grands arbres passe par lui, et `decor.js` (3D simple) aussi.
- `givre.js` : le Mont Givré, même contrat que `prebois.js`. La neige se pose seule sur ce qui regarde le ciel (`matter({ snow: true })`).
- `seve.js` : la Forêt des Murmures, même contrat. La mousse gagne l'écorce, le bois et le chaume (`matter({ forest: true })`), le sol a des feuilles mortes. Les rayons de soleil sont la première chose coupée par `lighten`.
- `aurore.js` : Bourg-Lanterne au crépuscule, même contrat. `street` dessine pavés, dalles et pelouse ; `lampMap` est la carte de la lumière
  des réverbères et des fenêtres, lue par toutes les matières de la ville (`town: true`), sans lampe de plus à calculer. Le beffroi garde le seul
  toit rouge de la ville : c'est un indice de quête.
- `temps.js` : le Labyrinthe des Mille Portes, même contrat. Le sol (ou le trou) est déjà prêt sous les murs fissurés et les dalles qui
  tombent : `sync` cache ou remontre seulement leurs pierres. Les murs restent bas et les fissures bien noires : ce sont des indices.
- `soleil.js` : le Désert des Mirages, même contrat. Les dunes sont le sol lui-même, relevé (`level`) ; `desert` dessine les rides du sable et les
  sables mouvants. Un trou creusé à la pelle s'ajoute tout seul (`dig`). Le soleil d'or du temple est l'indice des statues.
- `marees.js` : la Plage des Marées, même contrat. Le sable descend sous l'eau (`level`) ; `beach` dessine la vague qui monte et mouille le
  sable, `sea` la couleur selon la profondeur, les rouleaux et l'écume. Hors de la carte, la mer continue (`COAST`). Rien n'y change en cours de partie.
- `sylve.js` : Sylvelune, même contrat, d'après la forêt. Les ponts de lianes (`vine_bridge`) poussent sans refaire le décor. Les arbres-maisons et la
  tour cachent loin derrière eux : leur hauteur est dans `CROWN` (`decor.js`). La tour (`sylve_tour`) se
  construit dans `maison.js`, avec la palette `magic`. Une chose en l'air donne sa hauteur, en pixels, dans `up` (`actors.js`).
  Le marais (`sylve_marais`, `sylve_mare`) passe par le même fichier avec l'ambiance `MARSH` : arbres tordus, brume, vase
  avec ses bulles (`bog`), feuilles de nénuphar posées sur l'eau.
  Les îles volantes (`sylve_iles`, `sylve_nid`) ajoutent `iles.js` : falaises sous chaque île, mer de nuages, ponts de nuages qui se posent sans
  refaire le décor (`blow`), rubans de vent, bord tressé du nid.
- `tour.js` : la tour de Malombre (`sylve_malombre`, `sylve_cime`). Les murs descendent dans le vide, de plus en plus sombres, avec une margelle claire au
  bord : on voit où le sol s'arrête. Étoiles et brume tout en bas ; les lianes (`vine_walk`) poussent sans refaire le décor.
- `volcan.js` : le Volcan Noir, même contrat. `cinder` dessine la cendre, la chaussée et les fissures, `lava` la lave et sa croûte. La lueur vient
  de `lampMap` (dégradé autour de la lave, feux, cristaux). La cendre à creuser, le rocher à faire sauter et les dalles de lave refroidie sont déjà
  prêts : `sync` les cache ou les montre.
- `chateau.js` : l'intérieur du château de Morgor, premier lieu fermé, même contrat. `hall` dessine les dalles, `lava({ magma: true })` les bassins que
  rien ne fige. Les murs gardent les hauteurs du décor simple (`top`). Le mur secret partage les pierres de ses voisins : **aucun joint ne doit le
  trahir** (`face`) ; le mur fissuré, lui, doit se voir. Pas de torche dans l'aile sombre.
- `grotte.js` : la grotte du Roi Gluant, même contrat. Les parois sont un relief d'une pièce par salle, qui recule dans les cases de mur sans jamais
  avancer sur le sol. `den` dessine le sol et la lumière du jour à la sortie.
- `temple-glace.js` : le temple de glace, même contrat. `rink` dessine les dalles gelées ; ses joints suivent les cases, pour viser avec le bloc qui
  glisse. Les piliers sont ses repères : bien visibles.
- `temple-soleil.js` : le temple enfoui du désert, même contrat. `tomb` dessine les dalles, une par case, les nappes de sable où l'on creuse et les
  sables mouvants, plus sombres : on doit les voir de loin. `wallFaces` (`atelier.js`) donne les faces des murs d'un intérieur.
- `maison.js` : les onze maisons et boutiques, même contrat. Le mur dit le style (`shop_wall` : rondins, `igloo_inwall` : neige, `house_inwall` : enduit et
  poutres), la carte donne les meubles. Une nouvelle maison faite des mêmes tuiles marche sans rien ajouter ici.
- `chene.js` : l'intérieur du Grand Chêne. `heartwood` dessine les cernes du bois ; `cliffs` (`atelier.js`) donne les parois d'un seul tenant (grotte, chêne,
  récifs). Le pont de branches est déjà prêt : `sync` le montre.
- `egouts.js` : les égouts de Bourg-Lanterne : briques, `street({ damp: true })`, bassins.
- `abysses.js` : le fond de la mer et l'antre du Kraken. `seabed` dessine le sable et le filet de soleil ; `stream` montre le sens des courants, qui doit
  se voir de loin.
- Les bois et la clairière (`seve.js`), l'arène du Minotaure (`temps.js`) et la grande dune (`soleil.js`) sont faits par le décor de leur monde.
- **Pas de `pow` d'un nombre négatif** dans une matière (mettre `max(0.0, …)`) : sur beaucoup de téléphones, cela donne des taches noires, invisibles sur
  l'ordinateur de test.
- `prebois.js` : le village. `buildVillage` est un générateur : la vue le fait avancer par petits morceaux. `sync` suit la carte
  (buisson coupé) ; s'il ne sait pas suivre (pont réparé), un nouveau décor se prépare et remplace l'ancien, qui reste affiché en attendant.
- **Écran de chargement** (`game/chargement.js`) : à l'arrivée, il cache toute la préparation et l'aventure attend (`cfg.loading`). `progress`
  (`switch.js`, `view.js`) dit où l'on en est ; `STEPS` (`choix.js`) est le nombre de morceaux de chaque lieu, à mettre à jour si l'on change
  beaucoup un décor. Les premières images sont dessinées en entier derrière l'écran. Pas d'écran en sortant d'une maison (décor gardé). Après
  20 secondes, on joue dans le décor simple et le décor réaliste arrive ensuite.
- L'allègement est retenu sur l'appareil : la fois suivante, le décor arrive déjà allégé. Rallumer le réglage lui redonne sa chance en entier.
- L'étang est celui de `matieres.js` (`pond`), pas `water.js` : sans miroir, donc sans redessiner ce décor une seconde fois.
- **Pas d'à-coup à l'arrivée.** Pendant l'accueil, la vue prépare les personnages et les matières (`_early` ; `decodeur.js` lit les
  planches dans un Worker). Dans le lieu, chaque morceau entre deux `yield` doit rester très court (2 ou 3 ms sur un ordinateur) : une grosse
  boucle rend la main à chaque rangée, une maison se fait en plusieurs fois (`craft`, `weave`). Avant de montrer le décor, `_warm` l'envoie
  à la carte graphique par petits paquets. Un nouveau lieu doit suivre la même règle.
- `matieres.js` : les matières. Les textures sont projetées selon l'orientation des faces : aucun dépliage à préparer.
- `game/img/matieres/` : les textures, calculées par `tools/build-matieres.mjs` (aucune photo).

## Ne jamais cacher le héros

La caméra regarde depuis le sud. Ce qui borde un passage au sud reste donc bas (murs, arbres, rochers : `hides` dans
`decor.js`). Derrière ce qui garde sa hauteur (maisons, comptoirs), le héros, les monstres et les objets se voient en
silhouette (`covered` dans `decor.js`, `showBehind` dans `actors.js`). Les boss n'ont pas de silhouette.

## Lieux sombres

Si l'ambiance de la carte est sombre (`ambient` dans `game/ambience.js`, `lamp` dans `light.js`), la vue ajoute la lanterne du héros et
les deux torches de sa salle (`TILE_LIGHTS`). Avec `glow` (grotte de Prébois), torches et champignons éclairent tous, partout : leur
lumière est peinte une fois à l'arrivée (`glowTexture`), et les deux vraies lumières restent aux torches. Carte à salles : la caméra reste dans la salle, et le mur du bas de
chaque salle est abaissé pour ne cacher personne. Les murs du labyrinthe sont bas pour la même raison.
Salle noire, eau et tempête de sable restent dessinées par le jeu (`AdventureScene.drawVeils`), centrées là où la 3D montre le héros.

## Gestes

`gameplay/actors/pose.js` donne la pose du moment (`poseOf`) : coup d'épée, héros touché, monstre qui se tasse
avant de foncer, de sauter ou de lancer, monstre touché, monstre vaincu (`Fallen`), trésor levé (`Hero.showItem`).
La 2D l'applique au dessin (`withPose`), la 3D au modèle. Rien ne bouge au repos, et les zones de collision ne
changent pas. Seule règle de jeu modifiée : un monstre qui fonce se tasse 0,3 s avant de partir.

## Le grand vol (`game/vol/`)

Une vue 3D à part, chargée au premier envol et posée sur le jeu, avec son propre écran (`shadow root`) et son propre `WebGLRenderer`, libérés au retour.

- `VolScene.js` : la scène du jeu. Elle ouvre l'écran, garde le record, et revient au jeu si l'appareil ne dessine pas la 3D.
- `vol.js` : le vol (pilotage, ce qu'on ramasse, caméra, commandes). L'image s'allège toute seule si elle ralentit.
- `parcours.js` : où sont les anneaux, les étoiles, les nuages et les calculs. C'est là qu'on change le vol.
- `monde.js` : la vallée, l'eau, les arbres, les îles, la tour, le ciel et les heures du voyage (`HOURS`). `dragon.js` : Azurine en vol.

## Minuscule (`game/minuscule/`)

Même principe que le grand vol ; les deux scènes partagent `game/niveau3d.js` (chargement, record, retour au jeu) et l'écran posé sur le jeu (`cover`, dans `vol/ecran.js`).

- `minuscule.js` : l'histoire en étapes (`STAGES`), la marche, le saut, le vol, la poule, la caméra, les commandes. Le bouton d'action réagit dès que le doigt se pose : `click` n'arrive jamais tant qu'un autre doigt tient la manette.
- `jardin.js` : le plan et le décor. `betes.js` : fourmis, coccinelle, poule, papillons.
- Un lieu de la carte peut lancer un tel niveau : `play` au lieu de `mapId` (`game/data/worldmap.js`).

## La mer de Sylvelune (`game/dauphin/`)

Même principe encore (`game/niveau3d.js`, `cover`).

- `dauphin.js` : l'histoire en étapes (`STAGES`), la nage, le saut (il vise tout seul l'anneau proche), l'écho, la caméra, les commandes.
- Le tuto de l'écho (`teach`, `S.tuto`) : la consigne reste affichée tant qu'on n'a pas essayé, dans les algues puis dans la grotte.
- `trident.js` : la balade sur le dos de Perline (`ride`). Il ajoute le héros assis, le trident qui vise tout seul (`look`), les trois clés, le coffre et ses propres `STAGES` ; la nage reste celle de `dauphin.js`.
- `lac.js` : la forme de la mer (`floorAt`, `ceilAt` : quatre salles et trois passages), le décor, l'eau, et l'écho qui éclaire la roche (`U`). `corps.js` : les dauphins. `sirene.js` : le héros en sirène ou en triton (buste, queue, voiles et cheveux suivent une même ligne qui ondule).
- `openAt` : là où un banc à fleur d'eau remplace la rive, pour voir l'horizon.
- On glisse le long des parois (`slide`) : ni le dauphin, ni la caméra n'entrent dans la roche.

## La cime des étoiles (`game/arbres/`)

Même principe que Minuscule.

- `foret.js` : le chemin (`ROUTE`, 37 étapes dans l'ordre) et le décor. Trois sortes d'appuis : `disc` (plateforme, champignon, nacelle), `strip` (branche, pont, corde) et les lianes (`vine` pour se balancer, `climb` pour grimper). C'est là qu'on change le niveau.
- `arbres.js` : la marche, le saut, les lianes, le vent, la caméra, les commandes. Le saut vise tout seul l'appui le plus proche dans la direction tenue (`pick`, `plan`) ; on ne tombe d'une branche qu'en sautant.

## La forêt musicale (`game/foret/`)

Même principe que Minuscule.

- `notes.js` : les cinq notes, les airs, comment ils sont écrits selon l'âge (`writing`, `lullabies`) et le rythme de la danse (`RHYTHM`). C'est là qu'on change la musique.
- `decor.js` : le chemin, le ruisseau, les arbres, le ciel en portée, et l'onde de couleur qui réveille la forêt (`U.uFront`). `acteurs.js` : Trille, les Grognons, Grondebasse et les plantes.
- `foret.js` : l'histoire (`S.mode`, `S.k`), l'air à jouer (`setTune`, `check`), la danse, la caméra, les commandes. La scène donne au moteur `musicLevel` : la musique de fond se tait pendant qu'on joue.

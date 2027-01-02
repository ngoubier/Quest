# Étape 2 — Le gameplay (Quest Gameplay)

> Statut : **validé avec ajustements** (voir `03-quetes-et-enigmes.md`). Essai jouable : `demos/02-gameplay/`.

## Décisions validées à l'étape 1

| Sujet | Décision |
|---|---|
| Plateforme | Navigateur, **PC + mobile** |
| Déplacement | **8 directions** |
| Caméra | **Les deux**, choisies carte par carte : `camera: 'follow'` (défilement libre, extérieur) ou `camera: 'rooms'` (salles fixes, donjons) |
| Graphismes | Provisoires (dessinés par le code) |
| Cartes | En texte pour l'instant ; format pensé pour un **éditeur visuel plus tard** (voir §8) |

## 1. Principe : un jeu = des données

La couche gameplay (`gameplay/`) apporte tout ce qu'un jeu d'aventure a en commun.
Un jeu ne fournit que des **données** : cartes, objets, quêtes, dialogues.
L'essai n°2 en est la preuve : `demos/02-gameplay/world.js` ne contient **aucune logique**.

```js
new AdventureScene({ maps, legend, items, quests, startMap: 'overworld', hud: { counters: ['coin', 'key'] } })
```

| Module | Rôle |
|---|---|
| `AdventureScene` | Squelette du jeu : chargement des cartes, portes entre cartes, bandeau (vie, compteurs), menu pause, journal, sauvegarde, défaite. |
| `state/GameState` | Tout ce qui se sauvegarde : drapeaux, compteurs, inventaire, vie, progression des quêtes. |
| `script/` | Le **langage de conditions et d'actions** (§4), utilisé par les PNJ, les quêtes, les coffres, les énigmes. |
| `quests/QuestSystem` | Quêtes principales et secondaires (§5). |
| `actors/` | Héros, monstres et leurs comportements, effets. |
| `objects/` | Objets du monde et **briques d'énigmes** (§6), plus la fabrique qui les crée depuis les cartes. |
| `ui/` | Bandeau, journal des quêtes, écran de défaite. |

## 2. Héros et combat

- **Action** : parle / ouvre / actionne si quelque chose est juste devant, **sinon coup d'arme**.
- L'arme touche une zone devant le héros, blesse les monstres, coupe les **tuiles coupables** (buissons, pots, algues) et actionne les leviers. Une flèche du héros les casse aussi, de loin (`hero.shoot(..., { breaks: true })`).
- **Vie** en demi-cœurs (6 = 3 cœurs). Touché : recul, clignotement, 1 s d'invulnérabilité.
- **Pousser** : marcher contre un bloc pendant 0,3 s le fait glisser d'une case (si la case est libre).
- **Porte verrouillée** : la toucher consomme une clé.
- **Défaite** : « Continuer » (vie pleine, à l'entrée de la carte) ou « Charger la sauvegarde ».

## 3. Monstres, objets, vocabulaire

**Monstres** = statistiques + **comportement réutilisable** :

```js
{ type: 'enemy', kind: 'blob', sprite: 'blob', hp: 2, speed: 22, damage: 1, behavior: 'wander' }
{ type: 'enemy', kind: 'flyer', sprite: 'flyer', hp: 1, speed: 38, behavior: 'chase', sight: 70 }
```

Comportements fournis : `wander` (errance), `chase` (fonce sur le héros s'il le voit). Un jeu peut ajouter les siens.
Les monstres hors écran sont figés. Vaincus, ils lâchent parfois un cœur ou de l'argent, et incrémentent le compteur `kills_<kind>`.

**Objets** : déclarés une fois pour le jeu.

```js
items: {
  coin:  { icon: 'coin', word: 'coin', max: 999 },
  key:   { icon: 'key', word: 'key', max: 9 },
  heart: { icon: 'heart', instant: (adv) => adv.state.heal(2) },   // effet immédiat
}
```

**Vocabulaire par ambiance** : le même objet s'appelle *rubis*, *crédit* ou *euro* ; le même monstre *gluant*, *xéno-gelée* ou *rat*.
Les textes utilisent des trous : `'Il me manque 3 {ws:mushroom}'` → « 3 champignons », « 3 cellules d'énergie » ou « 3 tickets ».

## 4. Le langage de conditions et d'actions

C'est le cœur de la réutilisabilité. Quêtes, dialogues et énigmes sont écrits avec **le même petit langage**, sous forme de données :
lisible, sauvegardable, et éditable un jour dans un outil.

**Conditions** (« quand ? ») :

| Écriture | Vrai si |
|---|---|
| `'porte_ouverte'` ou `{ flag: 'porte_ouverte' }` | le drapeau est levé |
| `{ item: 'mushroom', count: 3 }` | on possède au moins 3 champignons |
| `{ counter: 'kills_blob', gte: 3 }` | compteur ≥ 3 |
| `{ quest: 'relic', status: 'active' }` | statut de quête (`none`, `active`, `done`) |
| `{ quest: 'relic', step: 1 }` | quête active, à l'étape 1 |
| `{ all: [...] }`, `{ any: [...] }`, `{ not: ... }` | combinaisons |

**Actions** (« que se passe-t-il ? ») : `say`, `ask` (avec choix), `give`, `take`, `setFlag`, `clearFlag`,
`addCounter`, `setCounter`, `startQuest`, `heal`, `maxHp`, `sound`, `toast`, `if/then/else`, et `call` (JavaScript, pour les cas spéciaux).

Exemple : un PNJ choisit **la première règle vraie** de son dialogue :

```js
dialogue: [
  { when: { quest: 'harvest', status: 'none' }, do: [{ ask: 'Tu m’aides ?', choices: [
      { label: 'Oui', do: [{ startQuest: 'harvest' }] }, { label: 'Non', do: [{ say: 'Tant pis.' }] } ] }] },
  { when: { quest: 'harvest', step: 1 }, do: [{ take: 'mushroom', count: 3 }, { setFlag: 'harvest_given' }, { give: 'coin', count: 30, announce: true }] },
  { do: [{ say: 'Merci encore !' }] },
]
```

## 5. Quêtes

```js
{
  id: 'relic', kind: 'main', title: 'La relique perdue',
  steps: [
    { goal: 'Explorer {w:cave} au sud-est', done: { item: 'amulet' } },
    { goal: 'Retourner voir {w:elder}',     done: { flag: 'relic_returned' } },
  ],
  rewards: [{ maxHp: 2 }],
}
```

- **Principale** (`main`, ★) et **secondaires** (`side`) : même système.
- Une étape est validée **dès que sa condition devient vraie**, peu importe comment : ramasser, parler, vaincre, résoudre une énigme.
  Si on possède déjà les objets au lancement de la quête, l'étape est validée tout de suite.
- Annonces à l'écran (« Nouvelle quête », objectif suivant, « Quête terminée ») et **journal** dans le menu pause.
- Trois modèles dans l'essai : **aller chercher** (relique), **collecter** (3 champignons), **chasser** (3 monstres, via un compteur).

## 6. Énigmes : des briques combinables

| Brique | Comportement | Données |
|---|---|---|
| `block` | Bloc à pousser d'une case | `{ once?: true }` |
| `plate` | Dalle : drapeau levé tant que le héros ou un bloc est dessus | `{ flag, sticky?: true }` |
| `gate` | Grille : ouverte quand la condition est vraie (ne se referme pas sur quelqu'un) | `{ openWhen: condition }` |
| `locked` | Porte verrouillée : consomme une clé, reste ouverte | `{ key: 'key' }` |
| `lever` | Levier : on le frappe ou l'actionne pour basculer un drapeau | `{ flag }` |
| `chest` | Coffre, éventuellement **caché** jusqu'à une condition | `{ item, appearWhen?: condition }` |
| `pickup` | Objet au sol, éventuellement **caché sous un buisson** | `{ item, hidden?: true }` |
| salle à vider | Lève un drapeau quand tous les monstres d'une salle sont vaincus | `roomClear: [{ room: [x, y], flag }]` |

Elles se combinent **uniquement par des drapeaux et des conditions**. Exemples dans l'essai :
- bloc → dalle → `cave_plate` → grille ;
- salle vidée → `cave_hall_cleared` → coffre apparaît → clé → porte verrouillée ;
- levier → `garden_open` → grille du jardin.

Énigmes plus complexes possibles sans nouveau code : 2 dalles + `{ all: [...] }`, leviers dans un ordre précis (compteurs), etc.

## 7. Persistance automatique

Chaque objet placé reçoit un identifiant `carte:x,y`. Coffres ouverts, portes déverrouillées et objets ramassés
sont mémorisés (`opened:…`, `unlocked:…`, `taken:…`) et **sauvegardés**. Les monstres, blocs et buissons
réapparaissent quand on revient sur la carte, comme dans le Zelda original.

## 8. Cartes : prêtes pour un éditeur visuel

Chaque lettre d'une carte est soit une tuile, soit un **objet typé avec des propriétés** :

```js
objects: { C: { type: 'chest', item: 'key', appearWhen: { flag: 'cave_hall_cleared' }, tile: 'floor_in' } }
```

C'est exactement le modèle de l'éditeur **Tiled** (calques de tuiles + objets avec `type` et propriétés).
Le jour où on dessine les cartes, il suffira d'un lecteur de fichiers Tiled qui produit ces mêmes objets :
la fabrique (`ObjectFactory`) et tout le reste ne changent pas.

## 9. Essai n°2 — check-list

Lancer : `npm start` puis `http://localhost:8080/demos/02-gameplay/`.

- [ ] Extérieur en **caméra libre**, souterrains en **salles fixes**
- [ ] Parler à l'Ancien, à la Marchande et au Garde ; accepter ou refuser (choix Oui/Non)
- [ ] Combat : frapper les monstres (recul, clignotement), subir des dégâts, cœurs dans le bandeau
- [ ] Butin : cœurs et argent lâchés par les monstres et les buissons
- [ ] Couper les buissons ; un champignon est caché sous l'un d'eux
- [ ] Frapper le levier du jardin pour ouvrir la grille
- [ ] Journal des quêtes (Entrée → Journal) : objectifs qui se mettent à jour, compteurs (2/3)
- [ ] Souterrains : bloc → dalle → grille ; vider la salle → coffre → clé → porte verrouillée → relique
- [ ] Rapporter la relique : quête terminée, **un cœur de plus**
- [ ] Défaite (se laisser toucher) → Continuer
- [ ] Sauvegarder / Charger (l'écran titre propose « Continuer »)
- [ ] Tab : le vocabulaire change avec l'ambiance (rubis → crédits → euros)

<details><summary>Solution des souterrains</summary>

1. Salle d'entrée → salle de droite : pousser le bloc 2 fois vers la droite, puis 2 fois vers le haut sur la dalle.
2. La grille du haut s'ouvre : vaincre les 4 monstres, un coffre apparaît avec une clé.
3. La porte verrouillée à gauche mène à la relique.
</details>

## 10. Pas encore fait (prochaines briques possibles)

- Objet secondaire (bouton B) : arc, bombes, boomerang, lampe... et objets qui débloquent des passages
- Boutique (acheter avec l'argent), cœurs à collectionner, améliorations
- Monstres plus variés : tireurs, boss, invocateurs
- Briques d'énigmes : torches à allumer, interrupteurs en séquence, sol glissant, téléporteurs, trous
- Dialogues plus riches (PNJ qui bougent selon l'avancement, cinématiques simples)
- Musique

## 11. Questions à trancher ensemble

1. **Combat** : l'épée devant soi (actuel) vous convient-elle ? Faut-il un **objet B** dès la prochaine étape, et lequel ?
2. **Vie** : 3 cœurs au départ et +1 par quête principale, ça va ?
3. **Monstres** : réapparition à chaque retour sur la carte (style Zelda) ou disparition définitive ?
4. **Quêtes** : les trois modèles (aller chercher, collecter, chasser) suffisent-ils ? D'autres idées (escorter, livrer, enquêter) ?
5. **Énigmes** : quelles briques prioriser parmi celles du §10 ?
6. **Défaite** : reprise à l'entrée de la carte (actuel) ou au dernier point de sauvegarde ?

## Décors (maisons, arbres, fleurs…)

`game/data/decor.js` dit ce qui habille chaque carte : `place` (posé à la main), `scatter` (semé, toujours aux mêmes cases),
`corners` (dans les coins des salles). `gameplay/decor.js` pose le tout sans toucher aux lignes de la carte : les identifiants
des coffres et des portes, donc les sauvegardes, ne changent pas. Un objet solide bloque sa case (`tilemap.block`).

- Rien n'est semé sur un repère (coffre, porte, habitant, monstre), et un objet solide semé a ses 8 voisines libres.
- `clear` : zone sans objet solide (tir, blocs à pousser) ; `empty` : zone sans rien.
- `tests/decor.test.js` vérifie que tout ce qui était accessible l'est toujours.
- Partie enregistrée là où il y a maintenant un meuble : le héros reprend juste à côté.

Nouvel objet : sa taille dans `game/art/decor.js`, son modèle dans `game/vue3d/props.js`, son image 2D (photo du modèle, 64 px par
case) dans `game/img/decor/`.

## Grands moments (écrans de victoire)

`gameplay/ui/MomentScene.js` : un plein écran avec un titre, une grande image, le personnage du joueur et ce qu'il a gagné.
`gameplay/ui/moments.js` choisit quand les montrer, si le jeu a le réglage
`moments: { treasures: [objets qui ont leur image], stones: [pierres] }` (sinon, un simple message comme avant).

| Moment | Quand | Mélodie |
| --- | --- | --- |
| Trésor trouvé ! | la première fois qu'on a un outil ou un objet important, et à chaque cœur de vie | `moment_treasure` |
| Pierre magique ! | pierre du royaume, avant son histoire en images | `moment_stone` |
| Victoire ! | 1 seconde après la chute d'un boss | `moment_boss` |
| Quête réussie ! | fin d'une quête, sauf si une histoire ou la fin du jeu la raconte déjà | `moment_quest` |
| Tu es à terre… | `GameOverScene` | `gameover` |
| Alia est libre ! | `EndScene`, avec les réponses, quêtes et coffres de la partie | `moment_end` |

Images : `game/img/moments/` (liste dans `game/art/pictures.js`). Pendant un combat, le nom et la vie du boss
s'affichent en grand sous le bandeau (`drawBossBar`, `gameplay/ui/Hud.js`).

## Trésors cachés, monstre doré, coup tournoyant

**Trésors** (`game/data/treasures.js`) : trois par monde, 24 en tout. Une ligne = objet, nom, carte, case, cachette, indice.
La cachette (`gameplay/objects/Hideout.js`) s'ouvre avec un outil : `leaves` épée, `ice` feu, `rock` bombe, `mound` pelle ;
`wall` est un mur fissuré de la carte. Elle laisse un coffre : le trésor, 10 pièces, et un cœur de vie quand le monde est complet.
On retrouve le compte sur la carte du royaume et dans Pause, « Trésors » (`gameplay/ui/TreasureScene.js`), avec les indices.
Le test « Trésors : chaque cachette… » vérifie que la case est libre, qu'on y va à pied et qu'elle ne ferme aucun passage.
Regarder aussi l'endroit en 3D : un mur, un arbre ou un habitant placé devant peut la cacher.

**Monstre doré** (`gameplay/actors/golden.js`) : dehors seulement, première fois après 4 minutes de jeu, puis toutes les 10 à
18 minutes. Il ne blesse pas, s'enfuit, reprend son souffle, lâche dix pièces, ou disparaît au bout de 18 secondes.

**Coup tournoyant** (`gameplay/actors/Hero.js`) : bouton d'épée gardé appuyé 0,7 s, puis relâché. Tour complet, force double,
marche plus lente pendant la préparation. L'astuce s'affiche au 15e coup d'épée si le joueur ne l'a pas trouvé.

## Sons

Tout est dans `game/sounds.js` : les bruitages, les pas selon le sol (`stepOf`), la voix de chaque monstre et de chaque boss (`cryOf`), l'ambiance de chaque lieu (`SCAPES`, par niveau), et les moments qui font vibrer le téléphone (`buzz`, réglage « Vibration » du menu Réglages).

Réglages (`gameplay/ui/SettingsScene.js`) : « Musique » et « Bruits » (bruitages et ambiance), chacun normal, doux ou coupé, gardés sur l'appareil (`volumeChoice` dans `game/main.js`).

Les enregistrements sont dans `game/sons/`, tous libres de droits (CC0, origine dans `game/sons/CREDITS.md`). Pour en ajouter un : une ligne dans `tools/build-sounds.mjs` (extrait, durée), relancer l'outil, puis utiliser son nom dans `game/sounds.js`. `tests/sounds.test.js` vérifie que chaque fichier existe et sert, que chaque carte a une ambiance et que chaque sol a un bruit de pas.

## Le mode Quiz

Bouton « Quiz » de l'accueil : toutes les questions, par matière et thème, en choix multiples, par séries de 10. Pas de classe affichée : le niveau caché du mode Apprendre choisit les questions, et les réponses le font bouger. Pas de pièces ; les progrès (`quiz-<profil>`) sont à part de la partie. Écrans communs avec Apprendre : voir « Un seul plan » plus bas. `game/apprendre/series.js` (choix des questions), `gameplay/quiz/practice.js` (séries, progrès), `content/quiz/qcm.js` (mauvaises réponses, thèmes).

**Couleurs.** Fond bleu profond, boutons bleus, or pour ce qui est choisi ou gagné (`gameplay/quiz/look.js`) ; le rouge et le vert sont réservés aux réponses. Les questions de l'aventure ont le même fond.

**Joueur et progrès.** En haut du Quiz, le joueur : le toucher permet d'en changer ou d'en créer un, sans passer par l'aventure. Chaque réponse est gardée aussitôt (`Practice.record`), avec le jour, la classe et la matière (`days`). `gameplay/ui/QuizProgressScene.js` les montre : à l'enfant (« Mes progrès », « Ma semaine de quiz ») et aux parents (Espace parents, un enfant, « Progrès du quiz » : en plus, l'évolution sur six semaines, les pourcentages et les erreurs à revoir). Un pourcentage par matière n'est comparé à « avant » qu'à partir de 10 réponses de chaque côté. La copie de sécurité prend aussi un enfant qui n'a joué qu'au Quiz.

Après une erreur, « 📖 Revoir la fiche » (touche H) ouvre le mode Apprendre à l'endroit qui donne la réponse ; « retour » revient au Quiz. La cible vient de `lessonOf(question)` (`content/apprendre/liens.js`) ; sans cible utile, le bouton n'est pas là.

## Apprendre et Quiz : un seul plan

Les deux modes ont les mêmes pages : accueil (7 matières), matière, thème. Un interrupteur « Apprendre / Quiz » passe de l'un à l'autre sans changer de page (choix de Nicolas).

- `content/apprendre/plan.js` : les 7 matières et les 31 thèmes, avec les activités et les questions de chacun. `tests/plan.test.js` vérifie que chaque question a une place et une seule. Un thème sans activité ouvre directement une série.
- `game/apprendre/menus.js` (pages communes, « Mes progrès ») et `series.js` (séries : le niveau de l'enfant d'abord, puis les niveaux voisins s'il manque des questions ; « Tout mélanger » commence par les questions des parents).

- `game/apprendre/remise.js` : Espace parents, un enfant, « Effacer les réponses au Quiz » (demande de Nicolas) : toutes les matières ou une seule, niveau caché gardé sauf si le parent coche le contraire, confirmation, puis « Tout remettre » tant que la page est ouverte.
- `game/apprendre/bravo.js` : la victoire, la même dans tous les jeux (demande de Nicolas). Un nouveau jeu appelle `gagne(zone, { sous, texte, boutons })` : la zone devient un panneau clair, « Bravo ! » en grand et en vert. Le vert reste en touches (le mot, la coche, le contour) et le dessin ne change pas de taille. Une réponse fausse a le même panneau en orange, avec une croix et sans confettis : `perdu(zone, …)` en grand, ou `encore(zone, texte)` en petit quand l'enfant peut réessayer. Au Quiz, les deux sont dessinés par `_drawVerdict` (`gameplay/quiz/QuizScene.js`).

## Le mode Apprendre

Bouton « Apprendre » de l'accueil : frise du temps, cartes (monde, Europe, France), mots, tables, fiches à explorer. Tout est visible à tout âge, sans classe affichée.

- **Écrans** : `game/apprendre/apprendre.js` (la scène du jeu) charge `vue.js` seulement à l'ouverture. Les écrans sont en HTML dans un shadow DOM : leurs styles (`styles.js`) ne touchent pas le reste.
- **Contenu** : `content/apprendre/` : `donnees.js` (frise, lieux, mots, fiches), `details.js` (fiches détaillées, pays d'Europe), `photos.js` (photos libres : légende, auteur, licence, page d'origine), `europe.js` et `departements.js` (contours), `scenes.js` (dessins).
- **Jeux de langue** (dans « Mots et phrases ») : la machine à conjuguer (seize verbes, quatre temps), le train des phrases et la maison en anglais. Écrans : `game/apprendre/langues.js` et `langues-styles.js` ; contenu : `content/apprendre/langues.js` ; dessins : `dessins-langues.js`. Une nouvelle phrase du train s'ajoute à la fin de sa liste : les progrès la retrouvent par sa place.
- **Navigation** : accueil, matière, thème, puis l'activité (pages communes avec le Quiz). Une page s'écrit `cartes` (le choix) ou `cartes:europe` (la carte) ; « retour » remonte d'un écran. Une cible du Quiz ouvre le contenu directement, et « retour » revient au Quiz.
- **Frise** : le tri se fait avant, sur l'écran de choix ; en haut, seulement les périodes. Pas de jeu sur cette page (demande de Nicolas).
- **Départements** : 101, avec l'outre-mer dans des cadres et une loupe pour Paris et ses trois voisins ; trois vues (noms, chefs-lieux, numéros). Le jeu « Où est… ? » ne suit pas le niveau caché : il demande d'abord le palier 0 (les plus connus et l'ancienne Aquitaine), puis passe au suivant quand tout le palier est trouvé. Les départements trouvés sont gardés par vue (`d:`, `dc:`, `dn:` dans `vu`).
- **Niveau caché** (`game/apprendre/progres.js`) : un par matière, de 0 (CP) à 4 (CM2), gardé dans `apprendre-<profil>`. Il part de l'âge ; trois bonnes réponses de suite le montent, trois mauvaises le baissent. Il ne choisit que ce que les jeux demandent. L'enfant ne le voit pas ; un parent peut le lire et le corriger : Espace parents, un enfant, « Niveaux du mode Apprendre ».
- **Cartes à découvrir** (Animaux, Monuments, France à visiter) : les pastilles montrent « ? », puis « ✓ » une fois touchées ; le dessin n'apparaît que sur la pastille choisie. Dans le jeu « Où est… ? », tout redevient « ? », et un rond jaune aide après deux erreurs. L'Europe compte 42 pays : Andorre, Monaco, Saint-Marin, le Vatican et le Liechtenstein n'y sont pas (choix de Nicolas).
- **Trois questions du Quiz** à la fin d'une fiche : `FICHES[].quiz` dit lesquelles (`Practice.about`).
- **Barre de la frise** : chaque période est une flèche qui pointe vers la suivante (`.ligne`, hauteur `--b`). En foncé, l'année où la période commence ; en clair, des années rondes (`REPERES`), placées entre les cartes voisines. Une année qui n'a pas la place n'est pas écrite.
- **Règles de la frise** : pas de fonction sur les cartes de la frise ; dans la note, elle est sous le nom, et on dit ce que marque la date.
- Les photos sont gardées hors ligne quand on les a vues une fois (`tools/build-sw.mjs`) ; sans elles, la fiche montre son dessin.


- Sur téléphone et tablette, l'aventure pose aussi ses questions à écrire et ses dictées en choix multiples (`toChoice` dans la configuration) ; sur ordinateur, on écrit. Seules les questions des parents dont la réponse n'est pas un nombre gardent le clavier : l'écran remonte alors au-dessus de lui (`keyboardShift`, `engine/ui/TextField.js`).
- Nouvelle question à écrire ou nouvelle dictée : une ligne `id = mauvaise 1|mauvaise 2` dans `qcm.js`. Nouveau calcul : son nom dans un thème de `TOPICS.maths`. `tests/practice.test.js` échoue tant qu'il en manque.
- Deux modes à côté des matières (`makeModes` dans `qcm.js`) : « En images » (cartes, drapeaux, boussole, frises…) et « Écoute l'anglais » (la voix de l'appareil dit le mot, écrit seulement à la correction ; bouton « Lentement »).
- Chaque thème change avec la classe : au moins trois questions nouvelles par an (`ages[0]` = la classe) ou un nouveau type de calcul, sinon `tests/practice.test.js` échoue. Pour compléter un thème : `content/quiz/classes.js`, ou `images.js` pour les images. Une série commence par les nouveautés de la classe.
- Les questions se feuillettent en glissant le doigt (`swipes` et `onDrag` d'une scène, gérés par `engine/core/Game.js`), avec les flèches du bas ou du clavier, en boucle. Une question répondue garde ses réponses affichées. « Continuer » mène à la prochaine sans réponse, puis au bilan.
- Question des parents : dans « Tout mélanger » de sa matière ; en choix multiples si la réponse est un nombre, sinon à écrire.

## L'atelier des donjons

Bouton « Atelier » de l'accueil : l'enfant dessine un donjon (9 salles au plus, de 9 x 7 cases), le gagne une fois, puis le fait essayer à quelqu'un sur le même appareil. Aucune partie n'est touchée.

- `game/data/donjons.js` : tout ce qui se pose (`THINGS`, un signe par chose), les portes (`DOORS`), les décors et les donjons d'exemple.
- `game/atelier/plan.js` : du dessin à la carte jouable (`toMap`), et `verify`, qui cherche si le trésor peut être atteint. Une nouvelle porte ou un nouveau mécanisme s'ajoute aux deux.
- `game/atelier/jouer.js` : `DungeonScene`, l'aventure habituelle sur cette seule carte. `editeur.js` : la construction. `atelier.js` : la liste, la page d'un donjon, le passage du téléphone et l'avis.
- `game/atelier/garder.js` : emplacement de sauvegarde `donjons`, copié avec les parties par la copie de sécurité.

## L'Arène

Bouton « Arène » de l'accueil : un lieu à part pour essayer tous les outils, les pouvoirs, les monstres et les boss. Rien n'est sauvegardé et la partie du joueur ne change pas. `game/arene.js` adapte `AdventureScene` (`ArenaScene`, et l'écran de choix `ArenaPanel`) ; la carte et les listes sont dans `game/data/arene.js`.

- Nouvel outil ou nouvel objet à pouvoir : une ligne dans `TOOLS` ou `POWERS`. `tests/arene.test.js` échoue tant qu'il en manque un.
- Nouveau monstre : il arrive tout seul, il faut seulement son nom dans `NAMES`. Nouveau boss : son conseil dans `BOSS_TIPS`.
- Dans l'Arène, un boss touché comme il faut baisse son bouclier sans question (`noQuestions`), et la Pierre de Sève rend un cœur toutes les 10 secondes (`regenEvery`).

## Tous les mondes (mode libre)

Dans l'Espace parents : une carte où chaque lieu est ouvert, pour y jouer tout de suite (`game/libre.js`).

- Chaque lieu a sa propre partie, gardée sous `libre` : celles des enfants ne sont ni lues ni changées, et ce mode n'entre pas dans la copie de sécurité.
- On arrive équipé comme si les mondes d'avant étaient finis : `KINGDOM` et `SYLVELUNE` dans `game/data/libre.js`. Un nouveau lieu de la carte doit y être ajouté (un test le vérifie).
- Si, dans l'aventure, la quête d'un lieu est donnée par quelqu'un d'un autre lieu, l'ajouter à `STARTS` : on l'a déjà en arrivant. Sinon, personne ne la donne.
- « Tous les objets » les prête : `adv.has(objet)` et `adv.means` (pouvoirs, passages) disent ce que le héros peut utiliser ; `state.count` ne compte que ce qu'il a trouvé, et c'est lui que regardent les quêtes. Un nouveau code qui demande « peut-il s'en servir ? » passe par `adv.has`.
- Super-pouvoirs, dans le menu Pause : vie infinie, tous les objets (`ALL_ITEMS`), questions passées, coups très forts, passe-muraille. Ils n'agissent pas dans les niveaux à part (jardin, arbres, vol).

## Les sorts

`gameplay/objects/magic.js`. Un sort est un objet avec `tool: (adv, hero) => castSpell(adv, hero, 'grow')`. Il cherche devant le héros
l'objet le plus proche qui a `onSpell(sort)`. Objets : `sprout` (graine de liane : change des cases en passage, `tiles`, `to`),
`lamptree` (arbre-lanterne : `flag`, `counter`, `of`, `seed` si la graine est sous un buisson), `starplot` (terre où planter une
graine : `seed`, `flag`), `apparition` (quelqu'un se montre, parle et disparaît : `sprite`, `name`, `say`, `flag`, `when`).
Les étincelles (`Sparks`) se dessinent en 2D, et en 3D par `game/vue3d/etincelles.js`.

`gameplay/objects/levitation.js`, sort `lift` : `boulder` (rocher qui vole par-dessus une case ou deux, dans le sens du regard, et se
pose sur la première place libre ; sa place est gardée ; il peut tenir une plaque enfoncée ou cacher quelque chose, `hides`) et `flybook`
(livre qui flotte trop haut : le sort le fait descendre).

`gameplay/objects/echo.js`, sort `echo` : un personnage qui a `echo` (des règles, comme `dialogue`) répond quand on lui lance le sort. `cloudsheep` :
mouton-nuage qui souffle un pont (`tiles`, `to`) puis s'installe de l'autre côté (`rest`).

## Les potions

`cauldron` (`gameplay/objects/potions.js`) ouvre `BrewScene` avec la première recette disponible. Une recette (`RECIPES` de
`game/data/sylve.js`) donne ses ingrédients, sa mesure par classe et combien de fioles préparer. Le calcul vit dans `gameplay/ui/brew.js`,
sans rien d'affiché : additions répétées à 6 ans, multiplication, puis proportion. Une erreur fait un nuage, ne prend aucun ingrédient et
donne une explication, jamais la réponse.

## Changer de forme

`gameplay/actors/shape.js`, sort `fox` : le héros devient un renard (et redevient humain avec Action sans rien devant, ou en changeant
de lieu). Il court plus vite, les monstres le voient de moins loin, il ne se bat pas. Une tuile avec `needs: 'fox'` ne porte que lui
(nénuphars) ; `needs: 'feather'` demande la potion de plume, qui dure 16 secondes (vase) ; `needs: 'stone'` la potion de
pierre, 16 secondes aussi (grand vent). Une tuile `pit` + `sky` : on tombe sans se blesser, et on revient au bord. `burrow` : terrier, relié à celui qui a le même
`link` ; `out` = côté de la sortie, `shutBy` = bouché tant que ce drapeau n'est pas posé. **Fermer les cases autour d'un terrier**
(mur en face et sur les côtés), sinon le renard glisse à côté.

Un boss avec `meltWith: 'lift'` perd son bouclier quand on lui lance Lévitation (`onSpell`) ; le mouvement `tongue` est une langue qui
s'étire en ligne droite, annoncée avant de partir.

`meltWith: 'echo'` marche de même ; le mouvement `thunder` fait tomber la foudre en ligne, annoncée par des ombres au sol. `meltWith` peut changer à chaque partie du combat (`phases`) : Malombre demande
`grow`, puis `lift`, puis `echo`.

Un objet du sac avec `use` et `keep: true` sert autant qu'on veut (l'écaille d'Azurine). `castAny` : outil qui essaie tous les sorts sur ce qui
est devant. `beacon` : une lampe géante, allumée quand son `flag` est posé. Une carte peut dire ce qui se passe quand on tombe (`caught`).

## Plusieurs cartes du monde

`cfg.worldMap` est la carte principale ; `others` liste les autres (`{ title, region, world, nodes, … }`, exemple `SYLVE_MAP` dans
`game/data/worldmap.js`). Dans une `region`, sa carte s'ouvre d'abord ; un bouton en haut de l'écran mène à l'autre (`world` : son nom, sa
condition d'ouverture, son texte). Un lieu d'une carte à part dit ses cartes (`maps`) et ses quêtes (`quests`). `travel: true` sur une carte
du jeu permet de voyager depuis le menu, comme `worldExit`. Dessin : `paintMap` (`game/art/royaume.js`) et `game/art/sylvelune.js`.

## La monture

`mount` (`gameplay/actors/riding.js`) : un personnage qui se monte une fois le drapeau `tame` posé. Action pour monter, Action sans rien
devant pour descendre, `callMount` pour l'appeler avec un outil. En selle, on va plus vite, rien ne blesse, et les portes font descendre.
La monture retient où elle attend. Si la partie est reprise au même endroit que le héros, elle se décale.

## Jeux de logique (les énigmes du hibou)

Un objet `{ type: 'puzzletable' }` sur une carte ouvre cinq jeux : suites, grille, intrus, balances, formes tournées.

- `gameplay/logic/puzzles.js` fabrique les énigmes (aucune n'est écrite à la main) ; le niveau suit la classe.
- `gameplay/logic/rewards.js` : pièces, étoiles et objets enchantés. Une série compte 5 énigmes ; 4 trouvées du premier coup donnent une étoile ; 3 étoiles donnent l'objet du jeu.
- `gameplay/ui/LogicScene.js` : les écrans. Les étoiles sont gardées dans la partie (`state.logic`).
- Pouvoirs des objets : `swift`, `magnet`, `lens`, `purse` dans `powers` (`game/main.js`). Images : `game/img/moments/ench_*.webp`.

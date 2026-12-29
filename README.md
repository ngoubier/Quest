# Quest

Un jeu d'aventure 2D dans l'esprit du *Zelda* original, construit en trois couches :

1. **Quest Engine** (`engine/`) — moteur 2D réutilisable (affichage, entrées, cartes, caméra, collisions, scènes, son, sauvegarde, thèmes, profils d'affichage mobile / PC).
2. **Quest Gameplay** (`gameplay/`) — systèmes d'aventure réutilisables : combat, objets, quêtes, énigmes scolaires, boutique, sauvegarde.
   - **Contenu éducatif** (`content/quiz/`) — questions du CP au CM2, réutilisables par tous les jeux.
3. **Le jeu** (`game/`) — *La Quête d'Alia* : délivrer la licorne du royaume d'Iris en réunissant 6 pierres magiques (les 8 niveaux sont jouables, jusqu'à la fin).

## Jouer en ligne

Le jeu est publié sur GitHub Pages à chaque mise à jour de `main` (`.github/workflows/pages.yml` : les tests,
puis la copie des fichiers ; rien à construire) : **https://ngoubier.github.io/Quest/**.
Une seule fois, dans le dépôt GitHub : *Settings → Pages → Build and deployment → Source : GitHub Actions*.

Le jeu s'**installe** (« Ajouter à l'écran d'accueil ») et marche **sans internet** : `manifest.webmanifest`, `icons/`
et `sw.js`, créé à chaque publication par `tools/build-sw.mjs`. Après une mise à jour, la nouvelle version
s'affiche à la deuxième ouverture.

Le **numéro de version** et sa date (heure de Paris) sont affichés sur l'écran titre et la page d'accueil. Le numéro suit
MAJEUR.MINEUR.CORRECTIF : le dernier chiffre augmente tout seul à chaque mise à jour de `main`
(`tools/build-version.mjs`). Pour une nouveauté, passer dans `package.json` au MINEUR suivant (`1.1.0`) ; pour un grand
changement, au MAJEUR suivant (`2.0.0`).

## Lancer les essais

Aucune installation nécessaire hormis [Node.js](https://nodejs.org) :

```bash
npm start      # puis ouvrir http://localhost:8080/ (le jeu et les essais)
npm test       # tests automatiques du moteur
```

## Documentation

- [Étape 1 — Le moteur](docs/01-moteur.md) : architecture, choix techniques, check-list de validation.
- [Étape 2 — Le gameplay](docs/02-gameplay.md) : combat, objets, langage de conditions/actions, quêtes, énigmes.
- [Étape 3 — Quêtes, énigmes scolaires et économie](docs/03-quetes-et-enigmes.md) : questions par âge, boutique, indices, Espace parents.
- [Programme scolaire](docs/04-programme-scolaire.md) : notions par âge et par matière.
- [Améliorations proposées](docs/05-ameliorations-proposees.md) : à valider avant de concevoir le jeu.
- [Étape 4 — Le projet final : La Quête d’Alia](docs/07-projet-final.md) : histoire, 8 niveaux, carte du monde ([visuels](docs/projet-final/visuels.html)).
- [Vue 3D](docs/08-vue-3d.md) : vue de départ, 2D au choix dans les réglages.
- [Graphismes mobile et PC](docs/06-affichage-mobile-pc.md) : dessins lisibles sur téléphone, haute définition et vue large sur ordinateur.

## Commandes

| Action | Clavier | Manette |
|---|---|---|
| Se déplacer | Flèches / ZQSD (WASD) | Croix / stick |
| Parler, valider, frapper | Espace / J | A |
| Utiliser l'objet équipé (bâton de feu, arc, boomerang, bombes, pelle, trident...) | E ou X | X |
| Changer d'outil | Garder E, ← →, lâcher | Garder X, croix, lâcher |
| Ouvrir le sac | I (ou bouton Sac du bandeau) | Y |
| Liste des quêtes | L (ou bouton Quêtes du bandeau) | — |
| Annuler | K / Maj | B |
| Menu pause | Entrée / Échap | Start |
| Débogage | F1 / ² | — |

La partie est sauvegardée automatiquement ; « Sauvegarder » (menu pause) garde en plus un point de retour à part.

Sur téléphone, une manette tactile s’affiche automatiquement. Les menus, les réponses, les dialogues, le magasin et le sac se touchent aussi directement (ou se cliquent à la souris).

Les graphismes s'adaptent à l'appareil (mobile ou PC). Pour comparer, ajoutez `?mobile`, `?pc` ou `?classic` à l'adresse d'un essai.
Chaque lieu a sa lumière et son ambiance (neige, lucioles, lave qui éclaire...) : `?fx=0` pour comparer sans.

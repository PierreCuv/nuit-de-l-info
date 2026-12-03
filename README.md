# nuit-de-l-info
Site web codé en une nuit — Nuit de l'Info (équipe de 12)

**Le musée des réussites de l'Humanité** : une frise chronologique verticale de 2026 à 2046,
une carte par année (contenu provisoire en lorem ipsum).

## Lancer le projet

### Prérequis
- [Node.js](https://nodejs.org/) **20 ou plus** (vérifier avec `node -v`).
  Si `node` n'est pas reconnu après l'installation, fermer puis rouvrir le terminal.
- Git.

### Installation et démarrage
```sh
git clone <url-du-repo>
cd nuit-de-l-info
git switch develop      # branche qui contient la frise
npm install             # une seule fois (puis à chaque nouvelle dépendance)
npm run dev             # serveur de dev
```
Ouvrir ensuite **http://localhost:5173/** dans le navigateur.
Les modifications du code s'affichent automatiquement, sans relancer.
`Ctrl + C` dans le terminal pour arrêter le serveur.

### Autres commandes
| Commande | Rôle |
|---|---|
| `npm test` | lance les tests (Vitest) |
| `npm run coverage` | tests + rapport de couverture dans `coverage/` |
| `npm run build` | version de production dans `dist/` |
| `npm run preview` | sert la version de production en local (après `npm run build`) |

## Organisation du code
```
index.html                 page unique (en-tête, titre, frise, barre de progression)
src/main.js                construit la frise, apparition au défilement, barre de progression
src/components/carte.js    composant carte réutilisé pour chaque année
src/lib/frise.js           données de la frise (années, textes, images) : logique pure, testée
src/styles/base.css        tout le style (bleu nuit + jaune)
```
Pour remplacer le lorem ipsum par le vrai contenu, modifier `src/lib/frise.js`.

## Contribuer
Lire d'abord [`AGENTS.md`](AGENTS.md) : une tâche = une branche = une PR, tests dans la même PR,
`npm test` et `npm run build` verts avant de merger.

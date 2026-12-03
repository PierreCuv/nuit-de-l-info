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
src/main.js                construit la frise, apparition au défilement, barre de progression, mascotte Pete
src/components/carte.js    composant carte réutilisé pour chaque année
src/components/avatar.js   composant avatar réutilisable (5 poses)
src/components/mascotte.js mascotte interactive « Pete » (Défi CESI)
src/lib/frise.js           données de la frise (années, textes, images) : logique pure, testée
src/lib/mascotte.js        logique pure de Pete (états, intrusion, Clippy, inactivité, localStorage)
src/styles/base.css        style principal (bleu nuit + jaune)
src/styles/mascotte.css    style de la mascotte Pete (WCAG 2.2 AA, prefers-reduced-motion)
```
Pour remplacer le lorem ipsum par le vrai contenu, modifier `src/lib/frise.js`.

## Défi CESI — Mascotte (Pete)

**Pete** est le guide temporel interactif du musée, construit autour du composant [`src/components/avatar.js`](src/components/avatar.js) et des 5 illustrations de `public/avatars/`. Il vit en bas à gauche de l'écran (pour ne pas gêner le Gardien Détective en bas à droite ni la barre de progression).

### Mapping des 5 poses
- `pose-photo` : accueil, navigation normale dans le musée et changement de section.
- `ronfle` : inactivité après ~30 secondes sans action (souris, clavier, défilement, clic).
- `croupier` : astuces de visite et **Mode Clippy (1997)** insistant/parodique.
- `canette` : erreur ou blocage (champ invalide, soumission vide, route/ancre `#inexistante`, clics frénétiques).
- `muscu` : réussite d'une action (atteinte de la fin de la frise 2046, validation d'un formulaire, événement `musée:reussite`).

### Reproduire rapidement les 4 situations lors de la démo jury
1. **Arrivée / Navigation :** ouvrir le site (Pete accueille en `pose-photo`), puis naviguer sur la frise (clic ou touches `←` / `→` sur les cartes) ou cliquer sur **« Aller à l'étape suivante »** / **« Résumer cette époque »**.
2. **Inactivité (30 s) :** attendre 30 secondes sans bouger ni taper — ou cliquer sur **Réglages → « Tester sieste (30 s) »** pour la démo rapide (`ronfle`).
3. **Erreur / Blocage :** naviguer vers une ancre inconnue (ex. `#introuvable`), soumettre un formulaire invalide/vide (ex. dans le chatbot), cliquer frénétiquement 5 fois sur un élément, ou cliquer sur **Réglages → « Tester alerte erreur »** (`canette` + bouton *« Corriger / Focus sur le champ »*).
4. **Réussite d'une action :** atteindre la carte **2046** en bas de la frise (ou envoyer `window.dispatchEvent(new CustomEvent('musée:reussite', { detail: { message: 'Bravo !' } }))`) (`muscu`).

Les autres modules (Casino CGI, Casse-site Capgemini, Chatbot Deliwrapp) peuvent aussi solliciter Pete via `notifierMascotte(type, detail)` ou les `CustomEvent` `musée:erreur` / `musée:reussite`.

### Contrôle utilisateur, persistance & bonus « Mode Clippy »
- **Réduire / Faire taire / Rappeler :** bouton **Réduire** (ou touche `Échap`) pour replier Pete en pastille discrète (`aria-expanded="false"`), bouton **Faire taire** pour le mode muet, et la pastille **Pete** en bas à gauche permet de le rappeler à tout moment.
- **Curseur d'intrusion (*Silencieuse ↔ Bavarde*) :** dans **Réglages**, le curseur à 4 paliers (*Silencieuse*, *Discrète*, *Équilibrée*, *Bavarde*) règle la fréquence des interventions. En *Discrète*, Pete n'ouvre pas sa bulle tout seul et affiche un badge numéroté sur la pastille.
- **Persistance :** l'état réduit/ouvert, le palier d'intrusion et le Mode Clippy sont sauvegardés dans `localStorage` (`musee2046_pete_prefs`) et restaurés au rechargement de la page (`F5`).
- **Bonus « Mode Clippy (1997) » :** dans **Réglages**, cocher **« Mode Clippy (1997) — insistant et parodique »** passe Pete en `croupier` avec répliques parodiques et boutons *« Oui, aide-moi Pete »* / *« Non, laisse-moi tranquille »*.

## Contribuer
Lire d'abord [`AGENTS.md`](AGENTS.md) : une tâche = une branche = une PR, tests dans la même PR,
`npm test` et `npm run build` verts avant de merger.

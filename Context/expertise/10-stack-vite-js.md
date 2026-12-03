# 10 — Stack technique : Vite + JavaScript natif
Décision : `memos/decisions/0003-stack-vite-js.md`. **Tout agent qui code suit ce fichier.**
Pas d'autre framework, pas de TypeScript, pas de Python, pas de nouvelle dépendance sans décision.

## Outils autorisés (liste fermée)
| Rôle | Outil |
|---|---|
| Build + serveur de dev | `vite` |
| Tests + couverture LCOV (défi Toyota) | `vitest` + `@vitest/coverage-v8` |
| DOM dans les tests (seulement si besoin) | `happy-dom` (en-tête `// @vitest-environment happy-dom` dans le fichier de test) |
| Backend IA | une fonction JS `api/*.js` (format Vercel), appel au LLM via `fetch`, **sans SDK** |
Node ≥ 20. Rien d'autre : pas de React/Vue/Svelte, pas de jQuery, pas de lib d'UI ou d'animation, pas d'ESLint/Prettier (Sonar s'en charge).

## Arborescence
```
index.html                 point d'entrée unique, <html lang="fr">, lien d'évitement, <main id="contenu">
src/
  main.js                  démarre le routeur
  router.js                routes par hash (#/salle/energie), remet le focus sur le <h1> à chaque page
  pages/                   une fonction par vue : hall.js, plan.js, salle.js, oeuvre.js, frise.js…
  components/              morceaux d'UI réutilisables (cartel.js, carte-casino.js…)
  lib/                     LOGIQUE PURE, sans DOM, testée à 100 % visé (casino, tours du chatbot, tri frise…)
  styles/                  tokens.css (couleurs, espacements), base.css ; CSS natif, variables CSS
data/
  salles/<id>.json         contenu d'une salle (format du cartel : Context/expertise/02)
public/
  img/                     images AVIF/WebP déjà redimensionnées
api/
  chat.js                  seule fonction serveur : chatbot détective + IA du casino
*.test.js                  à côté du fichier testé (src/lib/casino.test.js)
```

## Commandes
```sh
npm install
npm run dev        # vite
npm run build      # vite build -> dist/
npm test           # vitest run
npm run coverage   # vitest run --coverage -> coverage/lcov.info (lu par SonarCloud)
```

## Règles de code
- **Modules ES natifs**, fonctions simples, pas de classe sans raison. Un fichier = une responsabilité.
- La logique métier va dans `src/lib/` (fonctions pures). Les `pages/` et `components/` ne font
  qu'afficher. C'est ce qui rend la couverture facile à tenir (Toyota).
- **Contenu à la demande** (Red Bull) : charger une salle avec
  `const salles = import.meta.glob('/data/salles/*.json')` puis `await salles[chemin]()`.
  Jamais tout le musée au démarrage.
- **Sécurité** : tout texte venant de l'utilisateur ou du LLM → `textContent`, **jamais `innerHTML`**.
  `innerHTML` est toléré seulement pour nos propres gabarits sans donnée externe.
- Accessibilité (fiche 04) : HTML sémantique d'abord, `<button>` pour les actions, `<a>` pour la
  navigation, `<dialog>` pour les modales, `aria-live` pour les résultats dynamiques.
- Animations en CSS, désactivées sous `prefers-reduced-motion`.
- Nettoyer ce qu'on crée : `removeEventListener`/`AbortController`, timers et audio stoppés quand on quitte la vue.

## Backend `api/chat.js`
- Lit la clé dans `process.env` (variable chez l'hébergeur, **jamais dans le repo**).
- Le code compte les tours (5 à 8) et déclenche le verdict : le LLM ne décide pas de la fin de partie.
- Prompt système dans `api/prompts/*.md`, versionné.
- Valider l'entrée (longueur max, type) avant tout appel. Réponse JSON simple.
- Tests : la fonction d'appel au LLM est injectée → on la remplace par un faux dans les tests.

## Définition de « fini » pour une PR de code
`npm test` vert · `npm run coverage` sans baisse · `npm run build` OK · navigation clavier testée ·
pas de nouvelle dépendance hors liste · memo de tâche à jour.

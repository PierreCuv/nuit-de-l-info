---
statut: fait
proprietaire: Antigravity
debut: 2026-12-03 23:35
---
# Mascotte interactive « Pete » — Défi CESI

## Objectif
Concevoir et intégrer **Pete**, mascotte interactive, drôle, utile et paramétrable réutilisant `src/components/avatar.js` et les 5 poses de `public/avatars/`, conforme WCAG 2.2 AA, budget mémoire Red Bull ≤ 300 Mo, et testée à ~100 % (`src/lib/mascotte.js`, UI, `tests/mascotte.test.js`).

## Fichiers touchés
- `memos/taches/defi-cesi-mascotte-dinterface.md` (memo de tâche)
- `src/lib/mascotte.js` (logique pure : poses, 4 niveaux d'intrusion, mode Clippy, inactivité 30 s, clics frénétiques, persistance `localStorage`)
- `src/components/mascotte.js` (composant UI accessible, bus d'événements `notifierMascotte` / `CustomEvent`, aides concrètes, nettoyage `AbortController`)
- `src/styles/mascotte.css` (styles natifs thème nuit/jaune, responsive, `prefers-reduced-motion`)
- `src/main.js` + `src/main.test.js` (montage de Pete quand `#contenu` existe)
- `tests/mascotte.test.js` (tests unitaires et d'intégration DOM)
- `README.md` (section `## Défi CESI — Mascotte (Pete)` pour la démo jury)

## Journal
- 23:35 — Lecture des memos, décisions (`0001`–`0003`), fiches (`04`, `08`, `10`), `src/components/avatar.js`, `src/main.js`, `src/styles/base.css`, `chatbot.js`, `visite.js`. Branche `feat/37/-defi-cesi-mascotte-dinterface` rebasée sur `origin/main` (`1d30fc0`). Baseline : 167/167 tests verts, couverture globale 98.53 % Stmts / 91.34 % Branch / 97.99 % Funcs / 99.56 % Lines.
- 23:38 — Création du memo et réservation de la tâche sur la branche `feat/37/-defi-cesi-mascotte-dinterface`.
- 23:40 — Implémentation de `src/lib/mascotte.js`, `src/components/mascotte.js`, `src/styles/mascotte.css`, branchement dans `src/main.js`, tests dans `tests/mascotte.test.js` et `src/main.test.js`, documentation dans `README.md`.
- 23:44 — Vérification finale : `npm test` (14 fichiers, 177/177 tests verts), `npm run coverage` (`src/lib/mascotte.js` 100 % Stmts/Branch/Funcs/Lines, `src/components/mascotte.js` 96.89 % Stmts / 99.69 % Lines, global 98.37 % Stmts / 98.36 % Funcs / 99.62 % Lines), `npm run build` OK (251 ms).

## Essayé / échoué
- `gh` CLI absent sur ce poste Windows et `git push` bloqué faute de jeton d'authentification GitHub dans la session non interactive (`Authentication failed`). Les commits atomiques sont prêts en local sur `feat/37/-defi-cesi-mascotte-dinterface` pour push + ouverture/mise à jour de PR depuis un terminal authentifié.

## Pour la suite
- Pousser `feat/37/-defi-cesi-mascotte-dinterface` (`git push -u origin feat/37/-defi-cesi-mascotte-dinterface`) et passer la PR prête (`gh pr ready`).
- Les autres modules (Casino CGI, Casse-site Capgemini, Chatbot Deliwrapp) peuvent appeler `notifierMascotte(type, detail)` ou émettre `musée:erreur` / `musée:reussite`.

---
statut: en-cours
proprietaire: Antigravity
debut: 2026-12-03 23:35
---
# Mascotte interactive « Pete » — Défi CESI

## Objectif
Concevoir et intégrer **Pete**, mascotte interactive, drôle, utile et paramétrable réutilisant `src/components/avatar.js` et les 5 poses de `public/avatars/`, conforme WCAG 2.2 AA, budget mémoire Red Bull ≤ 300 Mo, et testée à ~100 % (`src/lib/mascotte.js`, UI, `tests/mascotte.test.js`).

## Fichiers touchés
- `memos/taches/defi-cesi-mascotte-dinterface.md`
- `src/lib/mascotte.js`
- `src/components/mascotte.js`
- `src/styles/mascotte.css`
- `src/main.js` + `src/main.test.js`
- `tests/mascotte.test.js`
- `README.md`

## Journal
- 23:35 — Lecture des memos, décisions (`0001`–`0003`), fiches (`04`, `08`, `10`), `src/components/avatar.js`, `src/main.js`, `src/styles/base.css`, `chatbot.js`, `visite.js`. Branche `feat/37/-defi-cesi-mascotte-dinterface` rebasée sur `origin/main` (`1d30fc0`). Baseline : 167/167 tests verts, couverture globale 98.53 % Stmts / 91.34 % Branch / 97.99 % Funcs / 99.56 % Lines.
- 23:38 — Création du memo et réservation de la tâche sur la branche `feat/37/-defi-cesi-mascotte-dinterface`.

## Essayé / échoué
- `gh` CLI absent sur ce poste Windows : la vérification/création de PR GitHub (`gh pr list`, `gh pr create`) devra être faite depuis l'interface GitHub ou un poste équipé de `gh`.

## Pour la suite
- Implémenter `src/lib/mascotte.js`, `src/components/mascotte.js`, `src/styles/mascotte.css`, branchement dans `src/main.js`, tests (`tests/mascotte.test.js`) et documentation `README.md`.

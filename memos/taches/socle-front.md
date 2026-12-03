---
statut: fini
proprietaire: Fab / Claude Code / PC Fab
debut: 2026-12-03 18:45
---
# Socle front Vite + JS

## Objectif
Squelette qui tourne : Vite, Vitest + couverture LCOV, routeur hash, hall, plan, 1 salle d'exemple
chargée depuis JSON. Fini = `npm test`, `npm run coverage`, `npm run build` verts.

## Fichiers touchés
- package.json, vite.config.js, index.html, src/**, data/**

## Journal
- 18:45 — branche + PR brouillon.
- 19:15 — squelette fait : 17 tests, couverture lignes 100 %, build 6 Ko gzip. Salle chargée à la demande (chunk séparé).

## Essayé / échoué
- Sans test de `main.js`, couverture lignes à 72 % : sous les 80 % du Quality Gate Sonar par défaut. Tester aussi les points d'entrée.

## Pour la suite
- Ajouter une salle : `data/salles/<id>.json` + entrée dans `data/musee.json`. Le test `salles.test.js` vérifie
  automatiquement qu'elle existe, que chaque œuvre est `reel`/`fiction` et que le réel a une `source`.
- Une page = une fonction dans `src/pages/` qui renvoie une liste de nœuds (via `el()`), + une route dans `src/router.js`
  et une entrée dans `pages` de `src/main.js`.
- Pas encore de CI : le workflow Toyota sera ajouté par Pierre (fichier imposé).
- `api/chat.js` volontairement absent : attend le choix du fournisseur LLM (questions-ouvertes).

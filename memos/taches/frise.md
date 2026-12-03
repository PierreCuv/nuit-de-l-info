---
statut: fini            # en-cours | bloqué | fini
proprietaire: Fab / Claude Code / PC Fab
debut: 2026-12-03 19:40
---
# Frise chronologique 2006 → 2046

## Objectif
Route `#/frise` : toutes les œuvres de toutes les salles triées par année, repère « 2026 : aujourd'hui »
entre réel et fiction, chaque œuvre renvoie à sa salle. Fini = tests + couverture ≥ 80 %, build OK.

## Fichiers touchés
- src/lib/frise.js, src/pages/frise.js, src/router.js, src/main.js, index.html, data/salles/espace.json

## Journal
- 19:40 — branche `front/frise` (base `front/socle`), PR #5 brouillon.
- 20:10 — fini : 23 tests, couverture 100 % (lignes 49/49), build OK (index 2,4 Ko gzip).

## Essayé / échoué
- Une apostrophe dans un titre de test entre '…' casse le parse Vite : utiliser "…".
- Pas de CSS ajouté (base.css = fichier partagé) : le repère est un `<h2>` dans un `<li class="repere">`, stylable plus tard.

## Pour la suite
API `src/lib/frise.js` (réutilisable par la PR B « visite guidée ») :
- `AUJOURDHUI = 2026` : réel si `annee <= AUJOURDHUI`, fiction sinon.
- `construireFrise(salles) -> oeuvres[]` (pure) : `salles` = `[{ id, titre, oeuvres }]` ; renvoie toutes les œuvres
  triées par année (tri stable), chacune `{ ...oeuvre, salleId, salleTitre }`.
- `async chargerFrise() -> oeuvres[]` : charge toutes les salles de `listerSalles()` via `chargerSalle()` puis `construireFrise`.
- Test garde-fou (`frise.test.js`) : toute œuvre `annee > 2026` doit être `fiction`, sinon `reel`.
- Page : `src/pages/frise.js` → `<ol class="frise">` de `<li class="oeuvre reel|fiction">`, lien `#/salle/<id>`.

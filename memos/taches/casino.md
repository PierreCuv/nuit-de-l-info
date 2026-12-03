---
statut: fini
proprietaire: Hugo / Claude Code / PC perso
debut: 2026-12-03 21:49
---
# Casino « Le Croupier du Musée » (défi CGI, issue #14)

## Objectif
Implémenter le cahier des charges (PR #41, `Context/expertise/11-casino-cahier-des-charges.md`) :
chibi 5 clics → croupier, 3 jeux, jetons, boosters, shop, classeur 21 cartes = années de la frise,
doublons/reroll, verrouillage de la frise + « Visite libre », conseil du croupier (IA plus tard).
Fini = tout jouable au clavier, tests verts, build OK.

## Fichiers touchés
- src/lib/casino/*.js (logique pure + tests)
- src/components/casino/*.js (UI + tests), src/styles/casino.css
- src/main.js : 2 lignes de branchement seulement (fichier partagé)

## Journal
- 21:49 — issue #14 réservée, branche feat/casino remise à jour sur main.

- 21:56 — logique (src/lib/casino, 33 tests) + UI (src/components/casino, chibi/table/shop/classeur/verrous,
  41 tests) ; 74 tests verts, couverture 97 %, build OK (table chargée à la demande, 13 Ko).
  main.js : 2 lignes (import + installerCasino à la place de l'avatar statique).
  Conseil : client prêt (`ia.js`, POST /api/casino { faits } → { texte }, 3 appels max, cache, repli).
- 22:27 — refonte visuelle demandée par Hugo : chaque jeu dans sa modale (`modal.js`).
  Roulette = roue SVG (ordre européen) + tapis de mise multi-paris ; blackjack = vraies cartes HTML/CSS
  animées ; machine = meuble CSS, rouleaux qui défilent, levier ; boutique = booster TCG (déchirer,
  retourner 5 cartes, holo) ; classeur = pages de 9 pochettes. 2 monnaies : jetons (miser) et
  jetons dorés (gagnés en gagnant, 2 = 1 booster de 5 cartes, ≥1 nouvelle garantie).
  84 tests, couverture 98 %, build : table 31 Ko (12 Ko gzip), chargée au 1er duel. Zéro image.
- 22:51 — mesure Red Bull (build + `vite preview`, Chrome headless, parcours complet : frise entière,
  roulette, blackjack, machine, booster, classeur) : **onglet (renderer) 56 Mo privés / 109 Mo working set**,
  tas JS 0,9 Mo, pas de fuite (200 ouvertures/fermetures de jeux : DOM et écouteurs stables).
  Processus GPU (SwiftShader en headless, donc gonflé) : 353 → 305 Mo après optimisation.
  Techniques : table chargée à la demande (`import()`), aucune image (SVG/CSS), modales retirées du DOM
  et abonnements détachés à la fermeture, pas de `filter`/`backdrop-filter`/`mix-blend-mode`
  (box-shadow et opacité à la place), animations transform/opacity coupées si mouvement réduit.

## Essayé / échoué
- Unités `cqi` sur l'élément conteneur lui-même : elles visent l'ancêtre → cartes cassées. Corrigé
  avec un `.souvenir__cadre` intérieur.
- 

## Pour la suite
- PR #42 prête à relire. Reste pour fermer l'issue #14 : la partie serveur de l'IA.
  `api/casino.js` qui réutilise `appelerLLM` de `api/chat.js` (dans `develop`, PR #36, pas encore dans `main`).
  Contrat attendu par `src/components/casino/ia.js` : POST `/api/casino` `{ faits }` → `{ texte }`.
  Sans lui, le croupier dit la phrase de repli (même probabilité) : rien ne casse.
- Clé OpenRouter (modèle `:free`) dans les variables de l'hébergeur : LLM_API_URL / LLM_API_KEY / LLM_MODEL.
- Bonus CGI (#15) : 404 « Mise perdue », sons, mode aléatoire.
- Fichier partagé touché : `src/main.js` (2 lignes : le chibi remplace l'avatar statique du pied de page).

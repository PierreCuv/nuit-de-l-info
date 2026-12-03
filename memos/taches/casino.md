---
statut: en-cours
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

## Essayé / échoué
- 

## Pour la suite
- IA : `api/chat.js` est dans `develop` (PR #36), pas encore dans `main` → brancher le conseil IA après.

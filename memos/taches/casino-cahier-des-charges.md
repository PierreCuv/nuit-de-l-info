---
statut: en-cours
proprietaire: daemx / Claude Code / PC perso
debut: 2026-12-03 21:11
---
# Cahier des charges du casino (défi CGI)

## Objectif
Spécifier « Le Croupier du Musée » (chibi → croupier, 3 jeux, boosters, classeur de cartes qui débloque
les années de la frise, IA « Conseil du croupier »). Fini = doc validé par daemx et mergé.

## Fichiers touchés
- Context/expertise/11-casino-cahier-des-charges.md

## Journal
- 21:11 — doc rédigé et validé par daemx : 1 carte = 1 année de frise, 3 jeux dans le MVP, comptoir SVG,
  râle = bulle, « Visite libre », IA via OpenRouter `:free` rationnée (plan B Groq).

- 21:47 — poussé, PR brouillon #41 (compte hearts4daemon). Issue #14 assignée à simon5916 : se coordonner.

## Essayé / échoué
- Croquis Freeform iCloud illisible par les agents (connexion requise) : demander un export PNG.

## Pour la suite
- Tâches 2 et 3 du doc (§9, logique pure `src/lib/casino/`) démarrables tout de suite en parallèle.
- Créer la clé OpenRouter (hébergeur, jamais dans le repo) ; prévenir l'équipe chatbot du quota partagé.
- Ajouter la fiche 11 au tableau de AGENTS.md (fichier partagé → petite PR à part).

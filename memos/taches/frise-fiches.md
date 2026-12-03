---
statut: en-cours        # en-cours | bloqué | fini
proprietaire: Fab / Claude Code (worker Orca) / PC Fab
debut: 2026-12-03 23:20
---
# Frise : vraies fiches 2026-2046 (reprise de #33)

## Objectif
La frise de main affiche les fiches de `data/frise/*.json` (fiches de Pierre, PR #33) à la place du lorem.
Une seule source de données. Fini = `npm test` stable, coverage sans baisse, build OK.

## Fichiers touchés
- data/frise/* (repris de #33 + fiche 2026), src/lib/chronologie.js, src/lib/fiches.js (+ tests)
- src/lib/frise.js (+ test), scripts/nouvelle-fiche.js, package.json (script `fiche`)
- .claude/skills/ajouter-evenement/SKILL.md

## Journal
- 23:20 — branche `frise/fiches` depuis main, fichiers repris de `origin/site-deroulant`.

## Pour la suite
- Une fiche par année (2026-2046) : le casino et `creerCarte` indexent par année (`id="carte-<annee>"`).

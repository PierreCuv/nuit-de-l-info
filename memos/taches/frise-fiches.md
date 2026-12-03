---
statut: fini            # en-cours | bloqué | fini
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
- 23:45 — frise branchée sur data/frise (glob eager, 1 lot), fiche 2026 ajoutée (Nuit de l'Info, réel + source),
  mineurs de la relecture #33 corrigés. 140 tests verts x3, coverage 99,54 % lignes (main 99,53 %), build OK.

## Pour la suite
- Non repris de #33 : deroulant.html, src/deroulant/, deroulant.css, ancien socle (routeur, pages, data/salles).
- La carte n'affiche que titre + histoire ; qui / pourquoi / source pas encore affichés.
- Une fiche par année (2026-2046) : le casino et `creerCarte` indexent par année (`id="carte-<annee>"`).

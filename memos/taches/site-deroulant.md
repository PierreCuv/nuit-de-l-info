---
statut: en-cours        # en-cours | bloqué | fini
proprietaire: Pierre / Claude Code / PC Pierre
debut: 2026-12-03 20:30
---
# Site déroulant : one page, frise 2026 → 2046

## Objectif
Une page unique (`deroulant.html`) qui défile : frise chronologique 2026 → 2046 de fiches fictives.
Ajout automatique : déposer un JSON dans `data/frise/` (ou `npm run fiche`) suffit, rien à enregistrer.
Fini = `npm test`, `npm run coverage`, `npm run build` verts, navigation clavier OK.

## Fichiers touchés
- data/frise/*.json (une fiche = un fichier), data/frise/LISEZMOI.md
- src/lib/chronologie.js (logique pure) + test, src/lib/fiches.js (chargement) + test
- src/deroulant/ (page + main) + tests, src/styles/deroulant.css, deroulant.html
- scripts/nouvelle-fiche.js, package.json (script `fiche`), vite.config.js (entrée de build)
- .claude/skills/ajouter-evenement/SKILL.md

## Journal
- 20:30 — branche `site-deroulant` créée depuis `origin/front/socle` (main n'a pas encore l'outillage).

- 21:10 — fait : 20 fiches fiction (2027→2046), `npm run fiche`, skill `ajouter-evenement`, page `deroulant.html`.
  40 tests verts, couverture lignes 98,8 %, build OK, rendu vérifié dans le navigateur (zigzag desktop).

## Essayé / échoué
- `gh` absent de ce PC : PR à créer à la main ou installer gh.
- `src/main.test.js` (socle de Fab) est instable : « change de page quand le hash change » échoue parfois
  (attente de 0 ms avant le chargement du chunk). Échoue aussi sans mes changements. À corriger dans la PR du socle.
- Pas de relecture lecteur d'écran (NVDA) ni Lighthouse faits : à passer avant le merge.

## Pour la suite
- Chevauche `front/frise` (Fab, PR #5, frise 2006→2046 par salles via routeur hash) : nommage séparé
  (`chronologie.js`, `deroulant.html`) pour ne pas entrer en conflit. À arbitrer par l'humain : fusionner ou garder les deux.
- Une fiche > 2026 est toujours « fiction » (déduit de l'année) ; une fiche ≤ 2026 doit avoir une `source`.

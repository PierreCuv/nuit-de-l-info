---
statut: fini
proprietaire: Fab / Claude (worker Orca readme-20) / PC Fab
debut: 2026-12-03 23:57
---
# README de rendu (issue #20)

## Objectif
README.md final pour le jury : pitch, lancement, architecture, accessibilité, une section par défi
(CGI, Capgemini, Red Bull, Deliwrapp), équipe, licences. Uniquement ce qui existe sur main ; `À compléter` sinon.

## Fichiers touchés
- README.md
- memos/taches/readme-rendu.md

## Journal
- 23:57 — branche docs/readme, PR brouillon #49.
- 00:20 — README réécrit, chaque point vérifié dans le code de main (e20dc7a) ; 196 tests verts, build OK.
- 01:00 — rebase sur main (659aceb) : conflit README avec la section CESI de #50 → gardée en section défi « CESI ».
  IA du croupier (#53) décrite (api/casino.js, api/_llm.js, prompts/croupier.md ; 3 appels LLM max par visite + cache, repli),
  souvenirs qui s'effacent (#51) ajoutés. 232 tests verts, build OK.

## Essayé / échoué
- 

## Pour la suite
`À compléter` laissés dans README.md (chercher « compléter ») :
- URL du site + bonus démo CGI → qui déploie (issue #8).
- Section Capgemini entière → auteur de la PR #32 au merge (+ oral, issue #29).
- Mesures mémoire Red Bull → issue #18.
- Fournisseur LLM/clé sur l'hébergeur (chat + casino) → issue #7.
- Liste des 12 membres, licence du code, origine des avatars → lead (Pierre).
- NVDA / clavier réel → un humain (memo a11y-audit).
- Chiffres tests/couverture/poids du build : à rafraîchir si le code change beaucoup.

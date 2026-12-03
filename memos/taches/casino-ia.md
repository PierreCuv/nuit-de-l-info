---
statut: en-cours
proprietaire: Fab / Claude (worker Orca casino-ia) / PC Fab
debut: 2026-12-04 00:00
---
# Casino : endpoint api/casino.js (IA du croupier, issue #52)

## Objectif
`api/casino.js` répond au client `src/components/casino/ia.js` : POST `/api/casino` `{ faits }` → `{ texte }`.
Même config LLM que `api/chat.js`, prompt `api/prompts/croupier.md`, tests LLM simulé.

## Fichiers touchés
- api/casino.js, api/casino.test.js, api/prompts/croupier.md, api/_llm.js (appel LLM commun), api/chat.js
- .env.example, memos/taches/casino.md

## Journal
- 00:00 — branche casino/ia, PR brouillon.

## Essayé / échoué
- 

## Pour la suite

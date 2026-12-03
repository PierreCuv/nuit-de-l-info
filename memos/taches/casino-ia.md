---
statut: fini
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
- 00:00 — branche casino/ia, PR brouillon #53.
- 00:05 — `api/_llm.js` (appelerLLM + lireCorps, `delai` réglable) extrait de chat.js (ré-exporté, tests chat intacts).
  `api/casino.js` + `api/casino.test.js` + `api/prompts/croupier.md`. 215 tests verts, build OK.

## Essayé / échoué
- 

## Pour la suite
- Contrat : POST `/api/casino` `{ faits: string ≤ 1500 }` → 200 `{ texte ≤ 400 }` | 400 | 405 | 502 | 503 `{ erreur }`.
- LLM : max 120 tokens, délai 4,5 s (le client abandonne à 5 s). Texte > 400 → coupé à la dernière fin de phrase.
- Fréquence d'appel inchangée côté front (`ia.js` : 3 appels max par visite + cache).
- Tester en vrai : `vercel dev` avec LLM_API_URL / LLM_API_KEY / LLM_MODEL.

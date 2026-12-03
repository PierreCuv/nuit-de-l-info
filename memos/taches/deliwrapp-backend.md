---
statut: fini
proprietaire: Matheo / Claude Code / cloud
debut: 2026-12-03 20:00
---
# Backend chatbot détective (`api/chat.js`) — issue #16

## Objectif
Fonction serveur qui gère les tours (5 à 8) et le verdict (humain/IA + confiance + indices), LLM simulé en test.

## Fichiers touchés
- `src/lib/detective.js` (+ test) : logique pure (validation, tours, messages, lecture du verdict)
- `api/chat.js` (+ test) : handler Vercel + appel LLM par `fetch`
- `api/prompts/detective.md` : persona du Gardien, règles de respect

## Contrat de l'API (pour l'interface, issue #17)
`POST /api/chat` avec `{ historique: [{ role: 'gardien'|'visiteur', texte }], message?, finir? }`
- `{}` → première question (`tour: 0`).
- `message` → `{ type: 'question', texte, tour, peutConclure }`. `peutConclure` vrai dès 5 réponses.
  **N'afficher le bouton « Conclure » que si `peutConclure` est vrai** : avant 5 réponses, `finir` est ignoré.
- `finir: true` (dès 5 réponses, avec ou sans message) ou 8e réponse → `{ type: 'verdict', fini: true,
  verdict: 'humain'|'ia'|'incertain', confiance (0-100), indices: [..], texte }`.
- Erreurs : 400 entrée invalide, 503 LLM non configuré, 502 LLM en panne (`{ erreur }`, texte affichable).
- L'interface renvoie tout l'historique à chaque appel (serveur sans état). Texte → `textContent`.

## Config hébergeur
`LLM_API_URL` (endpoint chat completions complet), `LLM_API_KEY`, `LLM_MODEL`. Format OpenAI-compatible,
donc fournisseur au choix (issue #7 pas encore tranchée).

## Pour la suite
- `npm run dev` (Vite) ne sert pas `api/` : tester l'API avec `vercel dev` ou en déployé.
- Prévoir un plafond de dépense chez le fournisseur LLM : l'endpoint est public, sans limite d'appels.
- Le casino (#14) peut réutiliser `appelerLLM` d'`api/chat.js`.

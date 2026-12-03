---
statut: en-cours
proprietaire: Quentin / Antigravity
debut: 2026-12-03 20:17
---
# Chatbot détective — Défi Deliwrapp « To IA or not to BE »

## Objectif
Intégrer au musée un chatbot détective (« Sentinelle 2046 ») qui interroge le visiteur en 5 à 8 réponses pour déterminer s'il est humain ou IA, avec verdict argumenté (confiance, indices, incertitude), backend = celui de la PR #36 (`api/chat.js`, contrat dans `memos/taches/deliwrapp-backend.md`), UI accessible WCAG AA et couverture Vitest sans baisse.

## Fichiers touchés
- `memos/taches/chatbot-detective.md`
- `api/prompts/detective.md`
- `api/chat.js` + `api/chat.test.js`
- `.env.example`
- `src/lib/detective.js` + `src/lib/detective.test.js`
- `src/components/chatbot.js` + `src/components/chatbot.test.js`
- `src/styles/chatbot.css`
- `src/main.js` + `src/main.test.js`
- `vite.config.js`

## Journal
- 20:17 — Lecture des memos, décisions (`0002`, `0003`) et fiches (`04`, `08`, `09`, `10`). Création de la branche `feat/#17-anti_ai` et du memo.
- 20:20 — Logique pure `src/lib/detective.js` + 16 tests unitaires (règle 5–8 tours, validation, analyse stylistique, verdict argumenté avec doute, simulation locale) : 100 % lignes/instructions.
- 20:22 — Fonction serveur `api/chat.js` (format Vercel, `fetch` natif sans SDK, compatible API OpenAI-like via `LLM_API_KEY`/`LLM_API_URL`/`LLM_MODEL` + bascule simulation locale), prompt versionné `api/prompts/detective.md`, `.env.example`, 9 tests serveur.
- 20:25 — UI accessible `src/components/chatbot.js` (`<dialog>` monté à la demande, `aria-live="polite"`, `textContent` uniquement, bouton « Quitter » permanent, focus clavier, `prefers-reduced-motion`) + `src/styles/chatbot.css` + 6 tests DOM. Branchement dans `src/main.js` + middleware dev `/api/chat` dans `vite.config.js`.
- 20:25 — Vérification : 48/48 tests verts, couverture globale 99,18 % Stmts / 93,06 % Branch / 100 % Funcs / 100 % Lines (en hausse par rapport au socle), `npm run build` OK (JS 18,77 kB / CSS 13,30 kB), middleware Vite `/api/chat` vérifié.

- 22:55 — Fab / Claude (worker Orca fix-43), option A du coordinateur : merge de `develop`, backend de la #36 gardé
  (`api/**`, `src/lib/detective*`), backend et moteur de simulation de la #43 retirés, `vite.config.js` remis comme sur `main`.
  `chatbot.js` adapté au contrat `{ historique, message, finir }` (bouton « Demander le verdict » si `peutConclure`).
  Mineurs de la relecture corrigés : réponse périmée ignorée (identifiant de partie), log aria-live en `append`,
  focus sur le verdict, « Mode hors-ligne » affiché si 503 / réseau. Jauge de soupçon retirée (la #36 n'en renvoie pas).

## Essayé / échoué
- Aucun blocage technique. Vérification visuelle / Lighthouse et lecteur d'écran (NVDA) à faire dans le navigateur après lancement local ou déploiement Vercel.

## Pour la suite
- Renseigner `LLM_API_KEY`, `LLM_API_URL`, `LLM_MODEL` sur l'hébergeur (Vercel) dès que le fournisseur LLM est acté dans `memos/decisions/`.
- Tester avec `vercel dev` (Vite ne sert pas `api/`).

# 0003 — Stack : Vite + JavaScript natif
date: 2026-12-03 18:30 · validé par: Fab · remplace: —

**Décision :** front en HTML/CSS/JS natif outillé par Vite, tests Vitest + couverture LCOV, backend IA = une
fonction JS `api/chat.js` (format Vercel). Pas de framework, pas de TypeScript, pas de Python/FastAPI.
Guide complet : `Context/expertise/10-stack-vite-js.md`.

**Pourquoi :** tout le monde connaît le JS ; un seul langage, une seule chaîne de tests (Toyota), très léger
en mémoire (Red Bull), un seul déploiement. Comparé à Astro et à FastAPI, écartés : trop de risque pour une nuit.

**Conséquences pour les autres tâches :** dépendances limitées à vite, vitest, @vitest/coverage-v8, happy-dom.
Toute autre dépendance = nouvelle décision. L'hébergement doit servir le statique + `api/` (Vercel par défaut).

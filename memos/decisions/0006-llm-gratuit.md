# 0006 — Fournisseur LLM gratuit : Groq (secours : Gemini)
date: 2026-12-04 00:45 · validé par: Fab · remplace: —

**Décision :** le chatbot détective (`api/chat.js`) et le croupier (`api/casino.js`) utilisent l'offre **gratuite de Groq**
(sans carte bancaire), modèle `llama-3.3-70b-versatile`, via son endpoint compatible OpenAI. En secours, si les quotas
gratuits de Groq coincent pendant la démo : offre gratuite de **Google AI Studio (Gemini)**, en changeant seulement les
3 variables. Hébergement : Vercel (fonctions `api/`), comme prévu.

**Pourquoi :** consigne « trouve un truc gratuit ». Groq et Gemini ont une offre gratuite sans carte, compatible avec
notre appel `fetch` au format OpenAI (`api/_llm.js`) : aucune ligne de code à changer. Les appels sont déjà limités
(chatbot : tours plafonnés ; croupier : 3 appels max par visite), ce qui tient dans un quota gratuit.

**Conséquences pour les autres tâches :**
- Un humain (Pierre, propriétaire du projet Vercel) crée une clé sur https://console.groq.com/keys et la met **uniquement**
  dans Vercel → Settings → Environment Variables (Production + Preview), puis redéploie :
  - `LLM_API_URL` = `https://api.groq.com/openai/v1/chat/completions`
  - `LLM_MODEL` = `llama-3.3-70b-versatile`
  - `LLM_API_KEY` = la clé Groq (jamais dans le repo, jamais dans le code front)
- Secours Gemini : clé sur https://aistudio.google.com/apikey ;
  `LLM_API_URL` = `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, `LLM_MODEL` = un modèle
  « flash-lite » listé dans AI Studio.
- Offres gratuites : quotas par minute et par jour (à vérifier sur la console du fournisseur), et les données envoyées
  peuvent servir à l'entraînement chez certains fournisseurs → ne jamais envoyer de donnée personnelle (déjà la règle).
- Sans clé, rien ne casse : 503 → chatbot « Mode hors-ligne », croupier phrase de repli.
- `.env.example` pointe maintenant sur Groq par défaut.

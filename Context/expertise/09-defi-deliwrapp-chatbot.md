# 09 — Défi Deliwrapp « To IA or not to BE »
Thème : chatbot IA. Source : `Context/To IA or not to BE - Nuit de l'informatique.pdf`.

## Le concept
Un chatbot **détective** soupçonne le visiteur d'être une IA et l'interroge pour trancher.
Le visiteur répond lui-même **ou** fait répondre une IA pour le tromper.

## Exigences
- **Intégré au site du musée**.
- Partie de **5 à 8 réponses du visiteur**, puis **verdict automatique et argumenté**.
- Ton : soupçonneux, taquin, drôle, qui rebondit sur les réponses. Humour au service de l'enquête.
- **Respectueux** : les piques visent les réponses et les contradictions, jamais la personne.
- Le visiteur peut **quitter à tout moment**.
- Le jury teste en répondant lui-même, puis avec une IA. Il évalue la capacité à **enquêter**, à
  **justifier ses soupçons** et à **reconnaître ses incertitudes** (verdict avec niveau de confiance).

## Lien avec le musée (proposition)
Le **gardien du musée** : en 2046, une IA vérifie que les visiteurs venus de 2026 sont bien humains
(clin d'œil au pitch « l'obscure IA » qui vous a projetés). **Optionnel** : il ne doit jamais
bloquer l'accès au musée (accessibilité).

## Technique
- Appel LLM **côté serveur** (fonction serverless ou petite API) : la clé API reste dans les variables
  d'environnement de l'hébergeur, **jamais dans le repo public** (et jamais côté navigateur).
- Prompt système versionné dans un fichier dédié : persona, règles de respect, compteur de tours,
  format du verdict (humain/IA + confiance + 2-3 indices cités).
- Le compteur de tours et la fin de partie sont gérés **par le code**, pas laissés au LLM.
- Tests : logique de tour/verdict testée avec un LLM simulé (règle de l'équipe : toute logique est testée).
- Accessibilité : `aria-live="polite"` sur les messages, champ labellisé, bouton « Quitter » visible.
- Le même backend LLM peut servir la composante IA du défi CGI (une seule intégration).

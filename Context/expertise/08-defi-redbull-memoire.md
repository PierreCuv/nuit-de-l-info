# 08 — Défi Red Bull « Prends tes ailes ! »
Thème : optimisation mémoire. Source : `Context/Prends tes ailes ! - Nuit de l'informatique.pdf`.

## Exigence
Le site visité doit utiliser **au maximum 300 Mo de mémoire**. Le jury évalue **les techniques**
employées pour réduire la consommation → il faut les **documenter** (README + memo).

## Règles pour tous les agents
- Pas de framework lourd ni de grosse librairie sans décision. Pas de modèle d'IA exécuté
  **dans le navigateur** (WebLLM, transformers.js…) : ça ferait exploser le budget. L'IA tourne côté serveur.
- Images : formats modernes (AVIF/WebP), dimensionnées, `loading="lazy"`, `decoding="async"`.
- Charger le contenu d'une salle **à la demande** (pas tout le musée en mémoire au démarrage).
- Pas de fuite : retirer les écouteurs, stopper animations/timers et audio hors écran
  (`IntersectionObserver`, `visibilitychange`).
- Animations en CSS (transform/opacity) plutôt qu'en canvas/JS lourd. Pas de vidéo en autoplay.
- Sons : courts, chargés au premier usage.

## Mesurer (le noter dans le memo de la tâche)
Chrome DevTools → onglet Memory (heap snapshot) et Gestionnaire de tâches Chrome (mémoire de l'onglet),
après un parcours complet du musée. Garder une marge : viser **< 150 Mo**.

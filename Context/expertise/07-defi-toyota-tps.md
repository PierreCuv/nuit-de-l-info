# 07 — Défi Toyota « Développez façon TPS »
Thème : sécurité, qualité, kaizen. Source : `Context/Développez façon TPS - Nuit de l'informatique.pdf`.
Repo du défi et template : https://github.com/Haingue/nuitdelinfo2026 · leaderboard toutes les 15 min :
https://haingue.github.io/nuitdelinfo2026/

> « Le produit qui gagne n'est pas celui qui a le plus de fonctionnalités, c'est celui qui sort de la ligne
> avec la meilleure qualité. »

## Exigences — elles s'imposent à TOUTE l'équipe
- Repo GitHub **public** (c'est le cas) actif de l'inscription jusqu'à la clôture.
- **Fichier d'appel du workflow Toyota** : copie stricte du template (3 lignes, **non modifiable**),
  qui contient l'**empreinte d'identité** reçue à l'inscription. Aucun agent n'y touche.
- **`main` protégée** : merge bloqué si le **Quality Gate SonarCloud** est rouge.
- Secret `SONAR_TOKEN` créé par le propriétaire du repo (le leader, Pierre). Jamais en clair.
- **≥ 20 commits sur `main`** pendant la nuit (trajectoire kaizen) → merges fréquents et réguliers.
- **Tests avec rapport de couverture** : LCOV/Vitest (JS), pytest-cov (Python) ou JaCoCo (Java).

## Conséquences pour chaque agent
- Toute logique ajoutée = tests ajoutés dans la même PR. La couverture ne doit pas baisser.
- Avant de demander le merge : CI verte + Quality Gate vert. Rouge = on corrige, on ne contourne pas.
- Merge **sans squash** (merge commit ou rebase) pour garder les commits sur `main`.
- Corriger les « code smells » Sonar au fil de l'eau (kaizen), pas tout à 6h.
- Aucune faille connue : pas de secret commité, dépendances minimales et à jour.

## Mise en place (tâche du lead, dès le début)
1. S'inscrire au défi, récupérer le template + l'empreinte.
2. Créer le projet SonarCloud, ajouter `SONAR_TOKEN` dans les secrets du repo.
3. Ajouter le fichier d'appel, puis activer la protection de `main` (check Sonar requis).
4. Vérifier que l'équipe apparaît sur le leaderboard.

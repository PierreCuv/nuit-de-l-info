# 0001 — Mémoire collective dans memos/
date: 2026-12-03 17:30 · validé par: Fab · remplace: —

**Décision :** tout l'état partagé passe par `memos/` (un fichier par tâche, un fichier par décision), versionné dans git.

**Pourquoi :** plusieurs agents sur plusieurs PC en parallèle ; la mémoire locale d'un agent est invisible des autres et perdue au compact.

**Conséquences pour les autres tâches :** créer son memo avant de coder ; ne jamais éditer celui d'un autre.

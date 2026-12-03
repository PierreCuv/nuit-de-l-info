# Mémoire collective

But : qu'un agent qui démarre (ou qui vient de `/clear`) retrouve l'état en 2 minutes,
sans relire toute la conversation d'un autre. Contre l'auto-compact et le context rot.

## Règle d'or anti-conflit
**Un fichier par tâche, un seul propriétaire.** Personne n'édite le memo d'un autre.
Plusieurs agents écrivent en même temps → des fichiers séparés ne se conflictent jamais dans git.

## Arborescence
```
memos/
  taches/<slug>.md          une tâche en cours ou finie (copie de taches/_TEMPLATE.md)
  decisions/NNNN-<slug>.md  une décision actée, immuable (copie de decisions/_TEMPLATE.md)
```
Pour voir l'état global : `grep -H "^statut:" memos/taches/*.md`

## Cycle d'une tâche (avec branches et PR)
1. `git switch main && git pull`, lire `decisions/`, puis `gh pr list` (tâches en cours ailleurs).
   Le memo d'une tâche en cours vit **dans sa branche** : `gh pr diff <n>` ou
   `git show origin/<branche>:memos/taches/<slug>.md` pour le lire.
2. `git switch -c <zone>/<slug>`, créer `taches/<slug>.md` (`statut: en-cours`), commit, push,
   `gh pr create --draft --fill` **tout de suite** : la PR brouillon est ta réservation.
3. Mettre à jour la section « Journal » à chaque étape importante, et **toujours avant**
   `/compact`, `/clear`, une pause, ou si le contexte dépasse ~60 %. Commit + push à chaque fois.
4. Fin : `statut: fini`, remplir « Pour la suite », `gh pr ready`. Au merge, le memo arrive dans `main`
   et devient l'historique pour tout le monde.
Les sous-agents écrivent dans le memo de leur parent (même branche), dans une sous-section à leur nom.

## Écrire un bon memo
- Faits, chemins de fichiers, commandes. Pas de récit.
- Ce qui a été essayé **et a échoué** (évite que le suivant recommence).
- < 80 lignes. Au-delà, résumer le journal.

## Décisions
Une décision qui impacte d'autres tâches (stack, palette, structure des pages, nom d'une salle)
→ nouveau fichier `decisions/NNNN-<slug>.md` (numéro suivant), dans **sa propre petite PR**
(`decision/<slug>`) mergée dès validation humaine, pour que tous la voient vite. On ne modifie pas une décision :
on en écrit une nouvelle qui la remplace (« remplace 0003 »).

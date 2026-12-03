# Ajouter un événement à la frise

Une fiche = un fichier JSON dans ce dossier. **Rien d'autre à modifier** : la page la trouve toute seule
et `npm test` la valide. Un fichier par fiche : plusieurs agents peuvent en ajouter sans conflit git.

## Méthode 1 : la commande (recommandée)
```sh
npm run fiche -- --titre "Le vélo qui vole" --annee 2037 --categorie insolite --qui "Un atelier de Nantes" --histoire "3 à 5 phrases, avec un moment de doute ou de hasard." --pourquoi "Une phrase."
```
Le nom du fichier (`2037-le-velo-qui-vole.json`) est généré, la fiche est validée avant écriture.
Catégories : `sante`, `espace`, `energie`, `numerique`, `climat`, `societe`, `insolite`.

## Méthode 2 : à la main
Copier une fiche existante, changer le contenu, nommer le fichier `<annee>-<slug>.json`.

## Règles
- Année entre 2026 et 2046. Après 2026 : **fiction** (déduit de l'année, affiché comme tel).
- Année ≤ 2026 (réel) : champ `source` (URL) obligatoire.
- Champs obligatoires : `titre`, `annee`, `categorie`, `qui`, `histoire`, `pourquoi`. Optionnel : `source`, `alt`.
- Fiction : ne pas inventer de faits sur de vraies personnes ou de vraies entreprises. Ton rêveur, humour bienvenu.
- Texte brut uniquement (jamais de HTML) ; langage clair.

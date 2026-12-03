# Les fiches de la frise

Une fiche = un fichier JSON dans ce dossier, **une fiche par année de 2026 à 2046** (21 fiches).
La frise de l'accueil (`index.html`) les lit toute seule via `src/lib/fiches.js` : rien d'autre à modifier.
Le casino utilise aussi le titre de chaque année (cartes souvenirs).

## Ce que la frise affiche
Pour chaque année : `titre`, `histoire` (texte de la carte), la mention « Fiction » après 2026,
et `alt` s'il est fourni (sinon l'image, décorative, a un `alt` vide).
`falc` (facultatif) : version « facile à lire et à comprendre » (phrases courtes, un retour à la ligne
par idée, mots simples, « C'est une histoire inventée. » pour la fiction), dépliable sous la carte. `qui`, `pourquoi`, `categorie` et `source` sont validés mais pas encore affichés.

## Modifier une année (cas courant)
Toutes les années ont déjà leur fiche : on **édite le fichier de l'année** (`data/frise/2037-....json`),
puis `npm test`. Pour remplacer complètement une fiche, supprimer l'ancien fichier puis la créer :

```sh
npm run fiche -- --titre "Le vélo qui vole" --annee 2037 --categorie insolite --qui "Un atelier de Nantes" --histoire "3 à 5 phrases, avec un moment de doute ou de hasard." --pourquoi "Une phrase."
```
La commande génère le nom (`2037-le-velo-qui-vole.json`), valide la fiche et refuse d'écrire
si l'année a déjà une fiche, ou si une option est inconnue.

## Règles (vérifiées par `npm test`)
- Champs obligatoires : `titre`, `annee`, `categorie`, `qui`, `histoire`, `pourquoi`. Optionnels : `source`, `alt`, `falc`.
- `annee` : entier entre 2026 et 2046, exactement une fiche par année.
- `categorie` : `sante`, `espace`, `energie`, `numerique`, `climat`, `societe`, `insolite`.
- Après 2026 : **fiction** (déduit de l'année, affiché comme tel). 2026 (réel) : `source` obligatoire.
- `source` : URL commençant par `http://` ou `https://`.
- Le titre doit contenir au moins une lettre ou un chiffre (il donne le nom du fichier).
- Fiction : ne pas inventer de faits sur de vraies personnes ou de vraies entreprises. Ton rêveur, humour bienvenu.
- Texte brut uniquement (jamais de HTML) ; langage clair.

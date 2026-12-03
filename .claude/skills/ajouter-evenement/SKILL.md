---
name: ajouter-evenement
description: Écrit ou remplace la fiche d'une année (réel ou fiction) de la frise 2026-2046 du musée (data/frise/*.json). À utiliser quand on demande d'ajouter, d'écrire, de modifier ou de générer un événement, une fiche ou une œuvre de la frise.
---

# Écrire la fiche d'une année de la frise

1. Lire `data/frise/LISEZMOI.md` : une fiche par année de 2026 à 2046, fiction après 2026,
   `source` http(s) obligatoire pour 2026.
2. Les 21 années ont déjà une fiche. Selon la demande :
   - **modifier** : éditer `data/frise/<annee>-<slug>.json` (garder le nom du fichier si le titre change peu) ;
   - **remplacer** : `git rm` l'ancien fichier de l'année, puis
     ```sh
     npm run fiche -- --titre "..." --annee 2037 --categorie insolite --qui "..." --histoire "..." --pourquoi "..."
     ```
     (la commande refuse une année qui a déjà sa fiche).
3. Lancer `npm test` : la fiche est validée (`src/lib/fiches.test.js`) et la frise de l'accueil l'affiche.
4. Commit `frise: <année> <titre>` avec `git add data/frise/...` uniquement.

Ne modifie ni `src/` ni `index.html` : la frise lit `data/frise/` toute seule.

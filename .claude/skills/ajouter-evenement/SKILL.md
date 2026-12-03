---
name: ajouter-evenement
description: Ajoute une fiche d'événement (réel ou fiction) à la frise 2026-2046 du musée. À utiliser quand on demande d'ajouter, d'écrire ou de générer un événement, une fiche ou une œuvre de la frise déroulante.
---

# Ajouter un événement à la frise

1. Lire `data/frise/LISEZMOI.md` (règles : années 2026-2046, fiction après 2026, `source` obligatoire pour le réel).
2. Créer la fiche avec la commande, jamais en éditant un autre fichier :
   ```sh
   npm run fiche -- --titre "..." --annee 2037 --categorie insolite --qui "..." --histoire "..." --pourquoi "..."
   ```
3. Lancer `npm test` : la fiche est validée automatiquement. Corriger si rouge.
4. Commit `frise: ajoute <titre>` avec `git add data/frise/<fichier>.json` uniquement.

Ne modifie ni `src/` ni `index.html` : l'ajout est automatique.

---
statut: fini
proprietaire: Fab / Claude (worker Orca) / PC Fab
debut: 2026-12-04 00:30
---
# Red Bull : mesure mémoire + techniques (issue #18, PR #58)

## Objectif
Chiffres mesurés sur un parcours complet du build de prod, audit des fuites, section README « Red Bull ».

## Fichiers touchés
- README.md (section Red Bull uniquement), scripts/mesure-memoire.mjs (outil de mesure)
- public/avatars/*.png → *.webp, src/components/avatar.js (+ test)

## Journal
- 00:30 — branche redbull/mesures, PR #58 brouillon
- 00:40 — parcours scripté puppeteer-core (`npm i --no-save`) dans le vrai Chrome : onglet 35 Mo accueil, pic 172 Mo (Casse-site), tas JS ≤ 25 Mo
- 00:45 — audit fuites : RAS (AbortController partout, dialogs retirés, rAF stoppé). DOOM : +~12 Mo d'onglet par partie
  (cache WASM de Chrome, tas/ArrayBuffer/documents reviennent à la base), rendu au changement de page
- 00:48 — avatars PNG → WebP via canvas de Chrome (714 → 100 Ko), transfert accueil 173 → 62 Ko
- 00:55 — README rempli (mesures, méthode, techniques)

## Essayé / échoué
- Additionner tous les processus de rendu fausse la mesure (+60 Mo de processus internes) : on ouvre le musée dans un
  nouvel onglet et on ne compte que les nouveaux processus de rendu.
- vite preview renvoie index.html pour une URL inconnue : la mesure 404 ouvre /404.html.
- Plafond de particules du Casse-site (`MAX_PARTICULES`) : volontairement PAS baissé (décision humaine : < 300 Mo suffit).

## Pour la suite
- Isoler DOOM dans un processus (iframe `sandbox` sans allow-same-origin) supprimerait les ~12 Mo/partie, mais
  demande un en-tête CORS sur doom.wasm chez l'hébergeur : non fait.
- README « Licences et crédits » parle encore de « 5 PNG » pour les avatars : à corriger par le propriétaire de cette section.

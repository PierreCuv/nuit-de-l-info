---
statut: en-cours
proprietaire: Antoine / Claude Code / PC perso
debut: 2026-12-03 19:30
---
# Frise-musée 2026 → 2046 (branche develop)

## Objectif
Visite du musée = frise verticale (haut → bas), années sur un axe central, 1 carte par an de 2026 à 2046,
alternée gauche/droite, qui apparaît au défilement. Carte = un seul composant réutilisé (image ; texte révélé au survol/focus). Thème bleu nuit + jaune.
Contenu provisoire en lorem ipsum.

## Fichiers touchés
- package.json, package-lock.json, vite.config.js (repris de la PR #3 front/socle)
- index.html, src/main.js, src/lib/frise.js, src/components/carte.js, src/styles/base.css (+ tests)

## Journal
- 19:35 — frise + composant carte, tests 10/10, build OK.

## Pour la suite
- Recouvre la PR #3 (socle) et la PR #5 (front/frise) : à arbitrer avec l'équipe.
- Remplacer le lorem par le vrai contenu (données dans data/ quand le format sera fixé).
- 19:50 — passage en frise verticale, cartes alternées gauche/droite (demande Antoine).
- 20:15 — design 'pro' d'après la maquette d'Antoine (en-tête, titre, badge, cartes rondes, barre de progression) + 'To be continued…' en fin de frise.

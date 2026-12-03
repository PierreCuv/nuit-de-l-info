---
statut: en-cours        # en-cours | bloqué | fini
proprietaire: Pierre / Claude Code / PC Pierre
debut: 2026-12-03 21:30
---
# Sortie « Et toi, qu'inventeras-tu ? » (issue #13)

## Objectif
Fin de la frise : appel à l'action + bouton « Proposer une idée d'événement » (formulaire accessible, aucune donnée
stockée côté serveur). Fini = tests, `npm run coverage` sans baisse, `npm run build` OK.

## Fichiers touchés
- src/lib/idee.js (validation + lien), src/components/sortie.js (section + `<dialog>` + formulaire), + tests
- src/styles/sortie.css (nouveau, base.css intact), index.html (`<section id="sortie">`), src/main.js (2 lignes)

## Journal
- 21:30 — branche `front/sortie` depuis `origin/main` (frise verticale d'Antoine déjà mergée).
- 21:50 — fait : 36 tests verts, build OK, rendu et erreurs vérifiés dans le navigateur.

- 22:20 — demande Pierre : année à écrire (saisie libre), seulement > 2046 (2047-9999). Année impossible →
  pop-up « Formulaire impossible : tu es un menteur » ; à la fermeture du 3e, easter egg (`#idee-oeuf` dans
  `src/components/sortie.js`, texte provisoire à remplacer). 48 tests verts, vérifié dans le navigateur.

## Essayé / échoué
- `gh` absent de ce PC : issue lue via le navigateur, PR à créer via le lien GitHub.
- Pas encore passés : NVDA, Lighthouse.

## Pour la suite
- Choix : pas de backend. Le formulaire ouvre une nouvelle issue GitHub pré-remplie (le visiteur la publie lui-même,
  il faut donc un compte GitHub). Alternative sans compte : `api/chat.js`-like + stockage, à décider si besoin.
- Les idées arrivent comme issues « Idée d'événement <année> : <titre> » ; elles peuvent devenir des fiches de la frise.
- Ma branche `site-deroulant` (frise one-page avec fiches JSON) fait doublon avec la frise de `main` : à arbitrer.

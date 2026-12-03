---
statut: en-cours        # en-cours | bloqué | fini
proprietaire: the_brucelee / Claude / BRUCELEE
debut: 2026-12-03 19:12
---
# Casse-site : casse-briques intégré au musée (défi Capgemini, #28)

## Objectif
Un casse-briques où l'on casse le musée lui-même, intégré au site, jamais obligatoire pour visiter.
Fini quand : jouable au clavier (flèches + Espace), Pause, score en `aria-live`, physique testée dans
`src/lib/`, boucle `requestAnimationFrame` stoppée hors page / onglet caché, `npm test` + `npm run build` OK.

## Principes (voulus par the_brucelee)
- **Léger** : zéro dépendance, un seul `<canvas>`, pas d'image ni de son lourd (budget Red Bull).
- **Normalisé** : suit `Context/expertise/10-stack-vite-js.md` (JS natif, logique pure dans `src/lib/`,
  affichage dans `src/pages/`), accessibilité fiche 04.
- **Évolutif** : le jeu va beaucoup changer sur demande → mécaniques séparées (physique, briques,
  bonus) pour ajouter une feature sans tout réécrire.

## Fichiers touchés (prévus)
- `src/lib/casse-site.js` + `.test.js` — physique et état du jeu (pur)
- `src/pages/casse-site.js` — vue canvas, clavier, pause, annonces
- route `#/casse-site` dans `src/router.js`

## Journal
- 19:12 — #28 réservé, branche `defi-capgemini/casse-sites`, PR brouillon #32 ouverte.

## Essayé / échoué
- 

## Pour la suite
- Dépend du socle (#3, pas encore mergé) pour `package.json`, routeur et styles.
- Concept à acter dans `memos/decisions/` (« souvenirs qui s'effacent » vs « mur du temps », fiche 07).

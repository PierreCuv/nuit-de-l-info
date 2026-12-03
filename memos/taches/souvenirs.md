---
statut: fini
proprietaire: Fab / Claude (worker Orca souvenirs-12) / PC Fab
debut: 2026-12-03 23:10
---
# front : souvenirs qui s'effacent (issue #12, branche front/souvenirs)

## Objectif
Les fiches de fiction (2027-2046) de la frise apparaissent « effacées » (image floue, bordure
en pointillés) et se restaurent quand on les découvre (visible à l'écran, focus clavier, visite guidée).
Compteur « Souvenirs restaurés : n / 20 » (aria-live), progression en localStorage, bouton
pour désactiver ; désactivé d'office avec prefers-reduced-motion / prefers-contrast: more.
Jamais bloquant : texte toujours lisible (contraste ≥ 4.5:1).

## Fichiers touchés
- `src/lib/souvenirs.js` (+test) : sauvegarde `localStorage['musee-souvenirs']` = `{"restaures":[2027,…],"effet":true}`, lecture robuste, compteur.
- `src/components/souvenirs.js` (+test), `src/styles/souvenirs.css` : classe `.effacee` sur les étapes de fiction,
  restaurée sur l'événement `visible`, `focusin` (clavier, visite guidée) ou `click` ; compteur aria-live + bouton
  posés dans la barre de visite guidée ; `fermer()` retire tout (AbortController).
- `src/main.js` : l'observer existant de la frise émet un événement `visible` (pas de 2e observer) ; branchement.
- `src/components/carte.js` : `data-annee` sur `<li class="etape">`.

## Journal
- 23:10 — branche `front/souvenirs`, PR brouillon #51.
- 00:20 — logique + composant + CSS, testés ; vérifié dans Chrome (preview). 213 tests, couverture lignes
  99.62 % (main 99.61), branches 92.5 % (main 92.38), build OK.

## Essayé / échoué
- Dans Chrome, recharger la page restaure le défilement : les cartes déjà vues à l'écran se restaurent d'un coup (normal).

## Pour la suite
- Effet = image floue/grisée + bordure pointillée + titre en `--texte-doux` (≥ 9.9:1) ; texte jamais flouté ni caché.
  Coupé sous `prefers-reduced-motion: reduce` et `prefers-contrast: more` (CSS ; le bouton est alors masqué).
- **Recoupement avec le casino** (`casino/verrou.js`) : il verrouille déjà des années (« Souvenir effacé », bandeau
  « n/20 souvenirs restaurés » = cartes gagnées). Une carte verrouillée ne compte pas ici tant qu'elle l'est.
  Les deux compteurs emploient « souvenirs restaurés » : à harmoniser si le jury trouve ça confus (ex. renommer l'un).

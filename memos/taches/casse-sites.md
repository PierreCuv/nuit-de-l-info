---
statut: en-cours        # en-cours | bloqué | fini
proprietaire: the_brucelee / Claude / BRUCELEE
debut: 2026-12-03 19:12
---
# Casse-site : démolition du musée (défi Capgemini, #28)

## Objectif
Casse-briques détourné : on casse le site lui-même, intégré au musée, jamais obligatoire.
Fini quand : jouable au clavier, annonces `aria-live`, physique testée dans `src/lib/`, boucle stoppée
hors page / onglet caché, `npm test` + `npm run build` OK.

## Concept retenu (choix de the_brucelee, 19:20)
Bouton « 🔨 Casser le musée » → mode démolition par-dessus la page :
1. **Marteau** sur un élément du site → il se découpe en briques (avec son texte, ses couleurs)
   qui tombent **une par une** comme un mur qui s'écroule.
2. **Marteau** sur une brique tombée → elle explose en **sable** qui coule et s'entasse (type falling sand).
3. **Restaurer** : les particules / briques cliquées retournent à leur place ; un élément dont toutes les
   pièces sont revenues réapparaît. **Tout réparer** remet tout. Échap / Quitter = tout réparé.

## Principes
- **Léger** : 0 dépendance, un `<canvas>`, module chargé au clic (`import()`), ~10 Ko JS + 1 Ko CSS.
- **Normalisé** : logique pure `src/lib/casse-site.js` (grille de cellules 4 px), affichage
  `src/components/casse-site.js`, styles `src/styles/casse-site.css`.
- **Évolutif** : nouvel outil = une fonction pure dans la lib (comme `frapper`/`restaurer`) + un bouton.

## Fichiers touchés
- `src/lib/casse-site.js` + `.test.js` — monde, découpe, chute, sable, restauration (16 tests)
- `src/components/casse-site.js` + `.test.js` — canvas, barre d'outils, clic, « photo » DOM → image (6 tests)
- `src/styles/casse-site.css`, `index.html` (bouton dans la nav), `src/main.js` (chargement au clic)

## Journal
- 19:12 — #28 réservé, branche `defi-capgemini/casse-sites`, PR brouillon #32 ouverte.
- 19:20 — concept validé. Branche `front/socle` (#3) mergée dans la nôtre (socle pas encore sur main).
- 19:32 — v1 jouable, testée dans le navigateur (casse, chute, sable, restaurer, tout réparer, Échap).
  39 tests verts, couverture 94,6 %, build OK.

## Essayé / échoué
- Physique à 1 pas par image : trop lent sur un écran à 30 Hz → pas fixe de 60/s (`PAS_MS`).
- Fond hérité du parent (ex. dégradé) : faux rendu → on ne dessine que le fond propre de l'élément ;
  cellules transparentes = pas de sable (`frapper(…, garder)`), briques vides écartées (`ecarterVides`).
- `textContent` en un bloc : texte des cartes collé → chaque mot redessiné à sa position (`Range`).

## Pour la suite
- Idées : massue (zone), explosion, score / combo, sons (coupés par défaut), secousse d'écran,
  `prefers-reduced-motion` (chute instantanée ?), barre compacte sur mobile, toucher (pointer events).
- Scroll bloqué pendant le mode (la grille = l'écran visible) ; redimensionner = quitter.
- Test local : `bac-a-sable.html` (non commité, exclu via `.git/info/exclude`).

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

## Concept retenu (the_brucelee, v2 19:45 : particules directes, plus de briques)
Bouton « 🔨 Casser le musée » → mode démolition par-dessus la page :
1. **Marteau** sur un élément → il se désintègre en particules (2 px, vraies couleurs), en **onde** depuis
   le point d'impact ; les particules sont projetées puis retombent en **sable** qui s'entasse.
2. **Marteau** sur le sable ou sur un élément qui s'effrite → souffle / détache les particules proches.
3. **Restaurer** (clic ou glisser comme un pinceau) : les particules touchées retournent à leur place ;
   l'élément réapparaît quand il est complet. **Tout réparer** remet tout. Échap / Quitter = tout réparé.
4. **💥 Tout casser** : tous les blocs de la page partent, une seule onde depuis le centre de l'écran (600 000 particules max).
6. **Poids** : trop de débris → la page s'enfonce sous leur poids (tout casser = tout en bas). Elle ne remonte jamais seule.
5. **Défilement libre** : les particules restent attachées à la page, le sol suit le bas de l'écran
   (`definirSol`) ; le sable resté plus bas dans la page est figé jusqu'à ce qu'on y redescende.

## Principes
- **Léger** : 0 dépendance, un `<canvas>`, module chargé au clic (`import()`), ~10 Ko JS + 1 Ko CSS.
- **Normalisé** : logique pure `src/lib/casse-site.js` (grille de cellules 2 px), affichage
  `src/components/casse-site.js`, photo DOM `src/components/casse-site-photo.js`, styles `src/styles/casse-site.css`.
- **Évolutif** : nouvel outil = une fonction pure dans la lib (comme `frapper`/`restaurer`) + un bouton.

## Fichiers touchés
- `src/lib/casse-site.js` + `.test.js` — monde (grille 2 px), désintégration, vol, sable, restauration (14 tests)
- `src/components/casse-site.js` + `.test.js` — canvas HD, barre d'outils, pointeur, masques (7 tests)
- `src/components/casse-site-photo.js` + `.test.js` — « photo » d'un élément DOM (mots via Range, dégradés, pseudo-éléments)
- `src/components/casse-site-lanceur.js` + `.test.js` — bouton de la nav + « 🔨 Casser » dans chaque fenêtre modale
- `src/styles/casse-site.css`, `index.html` (bouton dans la nav), `src/main.js` (chargement au clic)

## Journal
- 19:12 — #28 réservé, branche `defi-capgemini/casse-sites`, PR brouillon #32 ouverte.
- 19:20 — concept validé. Branche `front/socle` (#3) mergée dans la nôtre (socle pas encore sur main ; remplacé par main à 23:10).
- 19:32 — v1 jouable, testée dans le navigateur (casse, chute, sable, restaurer, tout réparer, Échap).
  39 tests verts, couverture 94,6 %, build OK.
- 19:45 — v2 : briques supprimées, désintégration directe en particules (demande the_brucelee).
  Rendu HD (devicePixelRatio), élément qui s'effrite depuis sa vraie image (masque), restaurer au glisser.
  Physique : 3,3 ms/pas avec 60 000 particules en 1080p (bench Node). 38 tests, couverture 96,2 %.
- 19:55 — chute accélérée pour aller aussi vite que la remise en place (the_brucelee) : GRAVITE 1,
  VITESSE_MAX 14, ONDE 0.05. Titre 1080p : tout au sol en 0,93 s (avant ~3 s), remise en place 0,57 s.
- 20:10 — défilement libre (monde = toute la page, sol = bas de l'écran) + bouton « Tout casser ».
  Optimisé : vol sans détection au-dessus du sable, sable stable sans hasard → 260 000 particules
  (écran 1080p entier) : 5 ms/pas en moyenne (avant 35). 46 tests, couverture 97 %, build 11 Ko.
- 20:20 — sol qui descend : le tas glissait en bloc (1 cellule/pas). Maintenant un grain sans appui
  se détache en chute libre (0,5 de chance par pas, jamais juste après celui du dessous ; retiré à 21:05)
  → pluie fluide. Tas de 6 000 grains descendu de 1 000 px : reposé en 1,9 s. 47 tests, couverture 97 %.
- 20:40 — « trop 1 par 1 » : chaque grain sans appui part à 85 % par pas, avec sa propre vitesse de départ
  → le tas s'éboule presque d'un coup en se dispersant (reposé en 1,15 s, >100 vitesses différentes).
  « Tout casser » : particules au ralenti = rendu trop lourd (1 clearRect/drawImage par particule).
  Masques passés à 1 octet par cellule, image recomposée une fois par image (destination-in) ;
  couleur stockée sur le grain. 47 tests, couverture 97 %, build 11,9 Ko.
- 20:50 — bug : traits et contours restés à l'écran après « Tout casser » = pixels trop pâles pour
  faire une particule (bords anticrénelés). Le masque ne garde que les cellules qui ont une particule.
- 21:05 — « ça tombe de haut, pas réaliste » : falaises verticales. Cause : le tas se vidait par le dessous
  (un grain resté accroché retenait toute sa colonne) → reste suspendu 1 s+. Maintenant toute la partie
  sans appui part dans le même pas (vitesses variées = dispersion), et un grain qui se pose **dévale la
  pente** (`rouler`, jusqu'à `ROULADE` = 32 cellules) → tas en pente naturelle. 49 tests, couverture 97,2 %.
- 21:20 — **poids** (the_brucelee) : chaque particule cassée pèse ; au-delà de 8 % de l'écran en débris
  (`SEUIL_POIDS`), la page s'enfonce comme une balance : `enfoncement` = (excès / 4 %)² écrans.
  Tout casser (~28 %) = ~25 écrans → tout en bas. Descente qui accélère (2 px/pas², max 160 px/pas),
  sans animation si `prefers-reduced-motion`. Réparer → la page remonte d'autant. Défiler à la main
  reste libre. Annonce aria-live. 52 tests, couverture 97,4 %, build 12,7 Ko.
- 21:50 — retours de test (the_brucelee) :
  - réparer faisait remonter la page toute seule → bloquait le défilement 5-6 s. Maintenant la page ne fait
    que descendre sous le poids ; alléger ne la fait pas remonter.
  - « Tout casser » ne cassait que l'écran → maintenant **toute la page**, du plus proche au plus loin (une onde).
  - élément restauré au pinceau (jamais 100 %) = image trouée impossible à recasser → `recasser` (Tout casser)
    et le marteau détachent de nouveau les particules revenues (`place`).
  - Budget mémoire : page de 3 écrans = 437 000 particules, +79 Mo (~180 o/particule), cassée en 0,23 s.
    Plafond `MAX_PARTICULES` = 600 000 (~110 Mo) ; au-delà, le bas de page tient bon (« saturé »).
  57 tests, couverture 97,85 %, build 13,2 Ko.
- 22:40 — « ça lague » : optimisation (mesuré dans le navigateur, Tout casser sur toute la page puis chute) :
  travail par image médiane 12,9 → 0,3 ms, 90 % des images 18,3 → 11,4 ms, pire image 226 → 71 ms.
  - au repos le monde coûtait 4,7 ms/pas (on reparcourait tout) → 0 : liste `actifs`, file de l'onde par pas,
    lignes `remue` (seules les lignes où quelque chose a pu bouger sont revérifiées) ;
  - particules en tableaux typés (Float32/Int32/Uint8) ; `monde.grains[k]` = simple vue (getters) ;
  - quand presque tout bouge : balayage dans l'ordre de la mémoire, chute libre faite en ligne (`balayer`) ;
  - hauteur de sable par colonne (`sommet`) : voie libre et atterrissage sans remonter la colonne case à case ;
  - rendu : le sable est recopié d'un bloc depuis `teinte` (couleur par cellule), seules les particules en
    mouvement sont dessinées une à une ; masques hors écran ignorés ; poids tenu à jour (O(1)).
  58 tests, couverture 98,1 %, build 16,5 Ko (6,9 Ko gzip).
- 23:10 — **branché sur le vrai site** (main : frise, casino, chatbot, visite) ; on ne passe plus par la démo.
  - main mergé dans la branche ; restes de l'ancien socle retirés (router, pages, salles : absents de main ;
    seul `src/lib/dom.js` est gardé, utilisé par le casse-site). Conflits : version de main gardée,
    puis on remet seulement le bouton (nav de `index.html`, classe `entete__casse` dans `base.css`) et
    le chargement au clic (`src/main.js`).
  - ce qui flotte (fixe/collé : barre de progression, bouton du chatbot, décor, visite) ne se casse jamais.
  - photo : contenu rogné (overflow) rogné aussi → le texte des cartes replié jusqu'au survol ne fait pas
    de particules ; l'opacité est ignorée → les cartes pas encore apparues (fondu) se cassent aussi.
  - Tout casser sur la frise : 124 000 particules, 0,28 s ; Quitter remet tout. 228 tests (tout le site),
    couverture 98,4 %, build 16,9 Ko (7 Ko gzip).
- 00:10 — « casser aussi dans le casino, et tout casser ne casse pas tout » (the_brucelee) :
  - **casino / toute fenêtre modale** : chaque `<dialog>` reçoit un petit bouton « 🔨 Casser »
    (`casse-site-lanceur.js`, MutationObserver). Le jeu se met *dans* la fenêtre, en popover (couche du dessus,
    pas inerte), casse la fenêtre et défile avec elle (molette relayée). Échap quitte le jeu sans fermer le casino.
  - **tout casser = tout** : ce qui flotte (nav collée, progression, chatbot) se casse aussi ; puis le décor peint :
    pseudo-éléments `::before/::after` positionnés (trait de la frise, cachés via `data-casse-cache`), puis les
    conteneurs qui ont leur propre fond (dont la fenêtre du casino). Le marteau casse aussi le trait de la frise.
  - photo : dégradés linéaires approchés (`createLinearGradient`) ; un fond presque couleur de page n'est pas
    dessiné (sinon les cartes à fond 85 % sombre = 400 000 particules invisibles, budget saturé).
  - Mesuré : frise entière 133 000 particules en 0,22 s (seuls restent le ciel étoilé et la lune du décor, fond
    de page) ; casino entier 188 000. 225 tests, couverture 98,6 %, build 20,2 Ko (8,3 Ko gzip).

## Essayé / échoué
- v1 en briques (8×4 cellules) : jugé moins joli que des particules directes → remplacé en v2.
- Canvas `position: fixed; inset: 0` sans width/height 100 % : sur écran HD il dépasse l'écran.
- `src/main.test.js` (socle) est instable (~1/3) : attend la salle avec setTimeout(0). Pas notre fichier.
- Sable qui descend d'une cellule par pas quand le sol bouge : le tas glisse en bloc, pas fluide.
- Chute libre « un grain sur deux, jamais juste après celui du dessous » : effet goutte-à-goutte, moche.
- Détachement au hasard (50 % puis 85 % par pas) : le tas se vide par le dessous et reste en falaise.
- Grain qui s'arrête net à l'atterrissage : une pluie dense monte en colonne → il doit rouler.
- Page qui remonte toute seule quand on répare : elle se bat contre le défilement (bloqué 5-6 s).
- Liste des actives dans l'ordre d'arrivée : 2× plus lente que le parcours dans l'ordre de la mémoire quand tout bouge.
- Masque mis à jour par particule (clearRect/drawImage) : des milliers d'opérations canvas par image.
- Physique à 1 pas par image : trop lent sur un écran à 30 Hz → pas fixe de 60/s (`PAS_MS`).
- Fond hérité du parent (ex. dégradé) : faux rendu → on ne dessine que le fond propre de l'élément ;
  cellules transparentes = pas de particule (paramètre `visible` de `desintegrer`).
- `textContent` en un bloc : texte des cartes collé → chaque mot redessiné à sa position (`Range`).

## Pour la suite
- Idées : massue (gros rayon), explosion, score / combo, sons (coupés par défaut), secousse d'écran,
  `prefers-reduced-motion` (chute instantanée ?), barre compacte sur mobile, toucher (pointer events).
- Mémoire : grille = toute la page (Int32, 4 o/cellule de 2 px) : page 1920×10 000 px ≈ 19 Mo.
- Changer la largeur de la fenêtre = quitter (la hauteur peut changer : barre d'adresse mobile).
- « Tout casser » sur un écran rempli de blocs opaques : les particules en trop (écran plein) rentrent chez elles.
- On teste sur le vrai site (`npm run dev`, bouton « 🔨 Casser le musée » dans la nav). La démo `bac-a-sable.html` n'est plus utilisée.
- Non cassé : le décor de fond (`.decor`, ciel en dégradés radiaux) — c'est le fond de la page.

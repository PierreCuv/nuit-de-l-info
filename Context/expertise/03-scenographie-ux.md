# 03 — Scénographie & expérience de visite

## Métaphore
Le site **est** le musée : accueil (hall) → plan → salles → œuvres → boutique/livre d'or → sortie.

## Fonctionnalités, par priorité
1. **Hall d'accueil** : le pitch (voyage en 2046, souvenirs qui s'effacent) en 1 écran + « Entrer ».
2. **Plan du musée** : accès direct à chaque salle (navigation principale).
3. **Salle** : liste d'œuvres, une page/modale par œuvre (cartel de `02`).
4. **Frise 2006 → 2046** : vue transversale, la ligne 2026 = « aujourd'hui » (réel | fiction).
5. **Visite guidée** : parcours linéaire « œuvre suivante » avec un guide (texte, éventuellement voix).
6. **Expo éphémère / collection insolite** : contenu tournant ou aléatoire.
7. **Mécanique « souvenirs qui s'effacent »** : ex. œuvres futures floues qu'on « restaure » en les
   visitant. Fun, mais **ne doit jamais bloquer la lecture** (réduire/désactiver avec
   `prefers-reduced-motion` et un bouton).
8. **Sortie** : « Et toi, qu'inventeras-tu ? » — appel à l'action / livre d'or.
9. **Mécanique casino + IA** (défi CGI, fiche 06) : à intégrer *dans* le parcours (cartes d'inventions,
   roue de parcours, paris réel/fiction), jamais posée dans un coin.
10. **Gardien du musée** (défi Deliwrapp, fiche 09) : chatbot détective, optionnel, accessible depuis le hall.
11. **Casse-site** (défi Capgemini, fiche 07) : casse-briques où l'on casse le musée lui-même, optionnel.

Ordre de livraison : 1-2-3 d'abord (puis 9 et 10, qui rapportent des points de défi) (musée minimal complet), puis le reste. Un musée minimal
fini à 4h vaut mieux que 8 fonctions à moitié faites à 8h.

## Direction artistique (à acter en décision)
Deux ambiances cohabitent : **réel** (sobre, archive) et **futur** (lumineux, optimiste).
Palette inspirée de l'affiche : bleu nuit + jaune lune. Vérifier le contraste (voir `04`).

## Découpage pour travailler à 12 en parallèle
Une salle = une tâche indépendante (son fichier de contenu + ses images).
Layout, navigation, design global = 1-2 personnes seulement, décidés tôt.

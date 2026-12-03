# 07 — Défi Capgemini « Casse-site »
Thème : fun. Source : `Context/Casse-site - Nuit de l'informatique.pdf`.

> « Pourquoi risquer de casser son clavier quand on peut démolir tout un site web ? »
> Une seule règle : **nous voulons casser quelque chose.**

## Exigences
- Revisiter le **casse-briques** : les briques représentent des éléments du site, des données, ou autre.
  Fidèle aux codes du genre ou complètement détourné : libre.
- **Aucun contenu inapproprié ou offensant.**
- Solution **déjà hébergée** et **intégrée au projet national** (notre musée), pas un jeu à part.

## Notation
Originalité de l'approche · qualité de la réalisation · mécaniques proposées · plaisir général.
**Présentation orale de 5 minutes** devant au moins 2 examinateurs → prévoir une démo rodée.
Rendu (par Pierre) : lien vers le projet + explications pour trouver le jeu facilement dans le site,
via le dépôt de fichiers de nuitdelinfo.com.

## Idées qui collent au musée (à trancher en décision)
- **« Les souvenirs s'effacent »** : le visiteur casse la page qu'il regarde. Les vrais éléments du DOM
  (titres, cartels, images) deviennent les briques ; chaque brique cassée libère une invention du futur.
  Lien direct avec le pitch (la mémoire du futur qui se brise) et avec « casser le site ».
- **Mur du temps** : un mur de briques 2006 → 2046 ; chaque brique est une œuvre de la frise
  (`src/lib/frise.js`) ; la casser ouvre son cartel. Bonus : briques « fiction » plus dures.
- Pont avec le défi CGI (casino) : bonus aléatoires façon machine à sous quand une brique tombe.

## Contraintes du projet qui s'appliquent
- Accessibilité (fiche 04) : jouable au **clavier** (flèches + Espace), bouton **Pause**, pas obligatoire
  pour visiter, annonce du score en texte (`aria-live`), sons coupés par défaut, effets réduits avec
  `prefers-reduced-motion`. Le contenu « libéré » reste lisible hors jeu.
- Mémoire (fiche 08) : un seul `<canvas>` ou du DOM animé en CSS transform, boucle
  `requestAnimationFrame` **arrêtée** quand on quitte la page ou que l'onglet est caché.
- Stack (fiche 10) : JS natif, aucune lib de jeu. Physique (rebonds, collisions) dans `src/lib/` en
  fonctions pures **testées**.

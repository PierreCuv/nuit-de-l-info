# Avatar réutilisable (branche front/avatar)

## Objectif
Ajouter les 5 poses de l'avatar de l'équipe pour les réutiliser partout, et en afficher une en pied de page comme exemple.

## Utilisation
```js
import { creerAvatar } from './components/avatar.js';
el.append(creerAvatar('croupier'));            // poses : pose-photo, canette, croupier, ronfle, muscu
el.append(creerAvatar('muscu', { taille: 80, decoratif: true }));
```
Images : `public/avatars/<pose>.png` (servies en `/avatars/<pose>.png`).

## Journal
- 20:45 — 5 images + composant `creerAvatar` + tests, croupier affiché dans le pied de page.

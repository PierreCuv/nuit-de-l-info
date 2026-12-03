---
statut: fini
proprietaire: Fab / Claude (worker Orca a11y-19) / PC Fab
debut: 2026-12-03 21:30
---
# a11y : audit accessibilité complet (issue #19, PR #45)

## Objectif
Auditer tout le site sur `main` (checklist `Context/expertise/04`, WCAG 2.2 AA), corriger,
FALC sur ≥ 3 fiches. Le tableau ci-dessous sert au README de rendu (#20).

## Résultat
**Lighthouse Accessibilité : 100/100** (mobile et bureau, `npm run build && npx vite preview`,
via Chrome DevTools). Aussi 100 en mode « snapshot » avec chaque fenêtre ouverte : roulette après
un lancer, blackjack en cours de partie, machine à sous, classeur, chatbot (hors-ligne).
Avant corrections : 100 sur la page d'accueil, mais 8 + 1 erreurs axe `label-content-name-mismatch`
dans les fenêtres du casino (que Lighthouse ne voit pas en mode « navigation »).
Tests 171 verts (167 sur main) · couverture lignes 99.57 % (main 99.56 %), branches 91.50 % (91.34 %) · build OK.

| Critère (fiche 04) | État | Où |
|---|---|---|
| `lang="fr"`, `lang="en"` sur « To be continued » | OK | `index.html:2` |
| Un seul `h1`, titres hiérarchisés (h2 cartes / modales, h3 boutique) | OK | `index.html`, `carte.js` |
| Landmarks header/nav/main/footer | OK | `index.html` |
| Lien d'évitement en premier | **corrigé** : visait `#frise` et sautait la visite guidée et le bandeau → `#contenu` « Aller au contenu » | `index.html:10` |
| Tout au clavier, ordre logique | OK (vérifié : évitement → visite → bandeau → cartes → flèches) | `visite.js` |
| Focus visible | OK (contour jaune 13.2:1) ; **corrigé** en mode contraste élevé Windows (l'ombre de focus des cartes disparaissait) | `base.css` `forced-colors` |
| Focus non masqué (2.4.11) | **corrigé** : à 200 % et 320 px, barre de visite collante + barre de progression + bouton détective couvraient > 50 % de l'écran → barre non collante, progression masquée, bouton réduit à l'icône sous 500 px de large ou de haut ; `scroll-padding` | `visite.css`, `base.css`, `chatbot.css` |
| Modales : `<dialog>`, Échap, retour du focus | OK (casino, 5 fenêtres de jeu, chatbot : testés en vrai navigateur) | `modal.js`, `table.js`, `chatbot.js` |
| Images : alt | **corrigé** : l'image par défaut (même planète pour toutes les années) avait un alt « Illustration de l'année X » inutile → `alt=""` (décorative) ; `alt` d'une fiche reste possible. Avatars : alt descriptif ou vide si décoratif, OK | `lib/frise.js` |
| Contraste texte ≥ 4.5:1 | **corrigé** : cases Rouge/Noir du tapis (◆ 1.59:1 et 1.15:1), règle et mise du blackjack (or #e8c66a sur tapis 3.99:1 → #ffe08a 5.11:1), cartes rares (#0a1d52 sur #4f7ff0 4.29:1 → #7a9ff5 6.18:1, et opacité .8 retirée du pied de carte) | `casino.css` |
| Contraste composants ≥ 3:1 | **corrigé** : bord du champ du chatbot 1.54:1 → 10.5:1 | `chatbot.css` |
| Info pas portée par la couleur seule | **corrigé** : cases Rouge/Noir écrites en toutes lettres ; couleur des numéros dite dans le nom accessible et l'historique (texte masqué + `title`) ; Fiction = badge texte, OK | `roulette-ui.js` |
| Nom accessible contient le texte visible (2.5.3) | **corrigé** : 8 cases du tapis, cases avec jetons posés, pochettes du classeur (aria-label → texte visible + précision `.sr-only`) | `roulette-ui.js`, `classeur-ui.js` |
| `aria-label` sur `div` sans rôle | **corrigé** : mains du blackjack → `role="group"` | `blackjack-ui.js` |
| `aria-live` sur le dynamique | OK : annonces de jeu, bulles du croupier/chibi, visite guidée, log du chatbot, bandeau | |
| `prefers-reduced-motion` | OK (frise, casino : toutes animations coupées, chatbot, défilement doux) | |
| Rien ne clignote > 3/s | OK (ampoules 1/s, case gagnante et jackpot ≤ 1.25/s) | `casino.css` |
| Sons coupés par défaut | OK : aucun son ni média dans le site | |
| 320 px / zoom 200 % | **corrigé** : le texte des cartes était coupé (384 px de texte dans 160 px) → `max-height: 40rem` ; plus de défilement horizontal | `base.css` |
| `prefers-contrast: more` | **ajouté** : textes secondaires et bordures pleins, fond de carte opaque | `base.css` |
| Formulaire (chatbot) : label lié, erreurs en texte | OK (`label for`, `role="alert"`) | `chatbot.js` |
| Casino jamais obligatoire | OK : bouton « Visite libre » au clavier avant la frise | `verrou.js` |
| FALC | **ajouté** : champ optionnel `falc` des fiches (validé), affiché dans un `<details>` « Facile à lire » ; fiches 2026, 2031, 2038 | `data/frise/`, `carte.js`, `LISEZMOI.md` |

Bonus corrigé au passage : les bulles du chatbot n'avaient aucun style (classes CSS `--assistant/--user`
alors que le JS pose `--gardien/--visiteur`).

### Ratios de contraste mesurés (calcul WCAG à partir des couleurs CSS)
texte/nuit 17.67 · texte-doux/nuit 11.70 · texte-doux/bleu 9.92 · jaune/nuit 13.20 · nuit sur jaune
(boutons) 13.20 · blanc/tapis 6.59 · blanc/rouge casino 5.62 · blanc/vert 5.42 · gagné #7dffa8 15.07 ·
perdu #ffb0b0 10.88 · erreur chatbot 9.37 · JACKPOT #c62828/jaune 3.93 (gros texte, OK ≥ 3) ·
mise machine #ff5252/noir 6.58 · pochette vide 6.54 · carte commune 7.61 · badge doublon 9.92 ·
badge nouvelle 5.68 · bordure des cartes de la frise 1.53 (décorative : la carte se repère par son texte,
le focus est jaune). Script : relancer le calcul avec les formules WCAG si une couleur change.

## Reste à faire / à vérifier par un humain
- **Passage NVDA** (Windows) : frise, visite guidée, une partie de roulette, chatbot. Non fait (pas de lecteur d'écran ici).
- **Test clavier réel** de bout en bout (seulement simulé via DevTools ici), et sur mobile tactile.
- Favicon absent → erreur 404 en console (Lighthouse « Bonnes pratiques » 96) ; `meta description` absente (SEO). Hors a11y.
- Roulette : les numéros restent rouges/noirs visuellement (convention) ; la couleur est dite en texte dans l'annonce et le nom des cases.
- Les PR ouvertes (#32 casse-briques, #40 formulaire sortie) n'étaient pas sur main : à auditer avec cette même grille avant merge.
- FALC : d'autres fiches peuvent recevoir `"falc"` (règles dans `data/frise/LISEZMOI.md`).

## Journal
- 21:30 — branche `a11y/audit`, PR brouillon #45.
- 23:20 — audit (code + Lighthouse + DevTools 320 px / 200 % / modales), corrections en 5 commits `a11y: …`.
- 23:30 — FALC, couverture comparée à main, memo final.

## Essayé / échoué
- Lighthouse en mode navigation ne voit pas les fenêtres du casino : utiliser le mode « snapshot » fenêtre ouverte.

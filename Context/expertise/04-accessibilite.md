# 04 — Accessibilité (critère explicite du sujet)

« Un musée ouvert à toutes et tous, accessible au plus grand nombre. »
Cible : **WCAG 2.2 niveau AA** (base du RGAA français). À respecter par **chaque** tâche front.

## Checklist par composant
- HTML sémantique : `header/nav/main/footer`, un seul `h1` par page, titres hiérarchisés.
- Tout au clavier : ordre de tabulation logique, `:focus-visible` bien visible, pas de piège.
  Lien « Aller au contenu » en premier.
- Images : `alt` descriptif (œuvre) ou `alt=""` (décor).
- Contraste texte ≥ 4.5:1 (≥ 3:1 gros texte et composants). Ne pas porter une info par la couleur seule
  (réel/fiction = couleur **+** libellé).
- `lang="fr"` sur `<html>`.
- Animations : respecter `prefers-reduced-motion` ; rien qui clignote > 3 fois/s ;
  l'effet « souvenirs qui s'effacent » doit pouvoir être coupé.
- Modales : focus piégé dedans, `Échap` ferme, retour du focus au déclencheur. Préférer `<dialog>`.
- Médias : sous-titres/transcription pour audio/vidéo ; pas d'autoplay sonore.
- Responsive jusqu'à 320 px de large, zoom 200 % sans perte.
- Formulaires (livre d'or) : `<label>` liés, erreurs en texte.

## Cas des défis
- Casino (CGI, dont le thème est justement l'ergonomie et l'accessibilité) : cartes/roue utilisables au clavier,
  résultat annoncé en texte (`aria-live`), sons **coupés par défaut**, pas de hasard qui bloque un contenu.
- Casse-briques (Capgemini) : jouable au clavier, bouton Pause, score en `aria-live`, jamais obligatoire.
- Chatbot (Deliwrapp) : `aria-live="polite"`, champ labellisé, bouton « Quitter » toujours accessible,
  jamais obligatoire pour visiter.

## Plus (« au plus grand nombre »)
- Texte en langage clair ; option **FALC** pour quelques œuvres.
- Mode texte agrandi / thème contraste élevé (`prefers-contrast`, `prefers-color-scheme`).
- Site léger : rapide sur mobile et petite connexion.

## Vérifier
Lighthouse (Accessibilité ≥ 95), navigation clavier complète à la main, un passage au lecteur d'écran
(NVDA sous Windows). Le noter dans le memo de la tâche.

---
statut: fini
proprietaire: Fab / Claude (worker Orca bonus-15) / PC Fab
debut: 2026-12-03 23:33
---
# Casino : bonus CGI (issue #15, PR #46) + mineurs de la relecture #42

## Objectif
404 « Mise perdue », ≥ 2 easter eggs, mode aléatoire, sons optionnels (coupés par défaut), favicon,
mineurs #42. Fini = tests/coverage/build verts, tout au clavier.

## Bonus (pour le README #20 et la démo) — chaque bonus = +1 point CGI
| Bonus | Comment le déclencher | Effet |
|---|---|---|
| Page 404 « Mise perdue… » | ouvrir une URL inexistante **sur Vercel** (ex. `/jackpot`) | roue « 404 », bouton « Retour au musée ». `public/404.html` autonome (CSS inline), Vercel la sert d'office. En `vite dev/preview`, repli SPA → voir directement `/404.html` |
| Mode aléatoire « Faites vos jeux » | bouton 🎲 dans le bandeau au-dessus de la frise | va à une année au hasard (≠ année actuelle), annonce « Rien ne va plus… » |
| Sons du casino | bouton 🔇/🔊 « Sons du casino » (bandeau + table du croupier), `aria-pressed` | coupés par défaut ; bips Web Audio synthétisés (0 fichier, ≤ 0,6 s) : gain/perte de partie, jeton, jackpot |
| Easter egg 1 : code Konami | ↑ ↑ ↓ ↓ ← → ← → B A (hors champ de saisie) | « JACKPOT » +77 jetons |
| Easter egg 2 : « allin » | taper a-l-l-i-n au clavier (clin d'œil au titre du défi « All in sur l'UX ») | +1 jeton doré |
| Easter egg 3 : la lune ×7 | cliquer 7 fois le logo lune « Musée de l'Humanité » (ou Entrée ×7) | « 7, 7, 7 ! » +7 jetons |
| (existant) chibi ×5 | cliquer 5 fois le guide en pied de page | duel → table du croupier |
| Nouvelle réplique | cliquer le croupier à sa table (rotation des 5 répliques) | « Il n'y a pas de perdants, seulement des personnes qui ont arrêté trop tôt. » |
| Prévention à 0 jeton | perdre une partie qui met le solde à 0 (ex. tout miser sur un numéro à la roulette) | `<dialog>` « Attention : ici les jetons sont fictifs, mais dans la vraie vie… » + texte officiel, lien joueurs-info-service.fr (nouvel onglet), boutons « Recharger mes jetons (fictifs) » / « Retour au musée » ; une fois par passage à 0 ; coupe les répliques du croupier, et pas de « arrêté trop tôt » avant la mise suivante |
Messages des easter eggs : bulle `role="status"` en bas d'écran, masquée après 5 s.

## Mineurs #42 corrigés
- Roulette : le conseil est refusé si mises posées + 10 > jetons (« Garde tes jetons pour ta mise »).
- Carte verrouillée : `<img>` en `aria-hidden` (retiré au déverrouillage).
- Mention visible « Jeu sans argent réel — jetons fictifs » dans la table du croupier (et la 404).
- Favicon SVG (`public/favicon.svg`) : plus de 404 `/favicon.ico`.
- Répliques : tirage `jetons/gainClic % n` (avec `jetons % n` et 5 répliques, toujours la 1re).

## Fichiers touchés
- src/lib/casino/bonus.js (+test) : codes secrets, année au hasard, mélodies
- src/lib/casino/prevention.js (+test) : texte officiel, `vientDePasserAZero`, répliques ; src/components/casino/prevention.js
- src/components/casino/sons.js, bonus.js (+ bonus.test.js) ; casino.js, commun.js, table.js, roulette-ui.js, verrou.js
- src/styles/casino.css (fin de fichier), index.html (1 ligne favicon), public/404.html, public/favicon.svg

## Mémoire (Red Bull)
AudioContext créé au 1er son après activation, fermé quand on recoupe ou que l'onglet passe caché ;
timer de la bulle remplacé à chaque message ; `retirer()` détache tous les écouteurs. Aucune dépendance.

## Résultats
196 tests verts ; couverture 98.68 / 92.38 / 98.19 / 99.61 (main : 98.55 / 91.50 / 97.99 / 99.57) ; build OK.

## Essayé / échoué
- Vérif navigateur via chrome-devtools MCP impossible (navigateur pris par une autre session) : vérifié par
  tests happy-dom + `curl` sur `vite preview` (404.html, favicon servis).

## Pour la suite
- À tester par un humain : un vrai clic sur les sons (Chrome exige un geste utilisateur, OK car activés par bouton).
- Mineur #42 non traité : clé de cache de `ia.js` sans les mises (à faire quand l'IA serveur arrive).

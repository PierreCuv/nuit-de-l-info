---
statut: fini
proprietaire: Fab / Claude (worker Orca doom-31) / PC Fab
debut: 2026-12-04 00:08
---
# Easter egg DOOM (issue #31, PR #55)

## Objectif
Route secrète `#/iddqd` : DOOM shareware jouable dans une iframe, Quitter/Échap ramène au musée et retire l'iframe.

## Déclencheurs (pour le README et la démo)
1. Taper **iddqd** n'importe où (hors champ de saisie et hors `<dialog>`) → `location.hash = '#/iddqd'`.
2. Événement **`musee:doom`** sur `document` (envoyé par le formulaire de sortie, PR #40, au 3e « tu es un menteur ») :
   l'écouteur fait `preventDefault()` (= DOOM s'en charge, pas de fenêtre de secours) puis ouvre la route.
3. Ouvrir directement l'URL `/#/iddqd`.
Pas de conflit avec Konami / « allin » / lune ×7 (casino-bonus).

## Crédits / licences
- Moteur : **doom.wasm v0.1.0** de Jacob Enget (port de doomgeneric / Chocolate Doom), https://github.com/jacobenget/doom.wasm
  — **GPL-2.0**, `public/doom/LICENSE`. `public/doom/index.html` adapte son exemple `examples/browser/doom.html`.
- Données : **DOOM1.WAD shareware v1.9** (id Software, 1993, redistribuable gratuitement), embarqué dans `doom.wasm`,
  non modifié : SHA-1 vérifié `5b2e249b9c5133ec987b3ea77596381dc0d6bc1d` (4 196 020 octets).
- Décision : `memos/decisions/0005-doom.md` (0004 est prise par la PR #27).

### Texte prêt pour le README
> **DOOM (easter egg `iddqd`)** : moteur [doom.wasm](https://github.com/jacobenget/doom.wasm) v0.1.0 par Jacob Enget
> (port WebAssembly de doomgeneric / Chocolate Doom), licence **GNU GPL v2** (`public/doom/LICENSE`).
> Données : `DOOM1.WAD` **shareware v1.9** © id Software 1993, redistribuable gratuitement, non modifié
> (SHA-1 `5b2e249b9c5133ec987b3ea77596381dc0d6bc1d`, 4 196 020 octets), embarqué dans `public/doom/doom.wasm`.

## Fichiers touchés
- src/lib/doom.js (+test) : code `iddqd`, route, `frappeIgnoree` (réutilise `detecteurCode` du casino)
- src/components/doom.js (+test), src/styles/doom.css, src/main.js (1 import + 1 ligne)
- public/doom/{doom.wasm (4,35 Mo), index.html, LICENSE}

## Mémoire (Red Bull), mesurée dans Chrome headless (CDP) sur `vite preview`
Avant : 0 requête doom, JS heap 0,8 Mo. Jeu ouvert : mémoire WASM 16,3 Mo (248 pages), JS heap 1,8 Mo, +1 document.
Après Échap : iframe retirée (0 iframe, document libéré), JS heap 0,9 Mo. Le moteur ne produit aucun son.

## Journal
- 00:40 — merge de origin/main : conflit src/main.js résolu (tout main gardé + installerDoom), 292 tests verts, build OK.

## Résultats
238 tests verts ; couverture 98.5 / 91.24 / 98.6 / 99.62 (main : 98.46 / 91.09 / 98.56 / 99.61) ; build OK.

## Essayé / échoué
- MCP chrome-devtools indisponible (profil pris par une autre session) ; `chrome --virtual-time-budget` bloque
  (setInterval infini) → vérif via script CDP maison sur `--remote-debugging-port`.
- Logs « Iframe page loading is disabled » dans les tests : bruit de happy-dom, inoffensif.

## Pour la suite
- Échap = retour au musée, donc le menu du jeu est sur **Q**. Tab dans le jeu = carte (focus « piégé » mais Échap sort).
- README (#20/#49) : citer moteur, GPL-2.0 et WAD shareware ci-dessus.

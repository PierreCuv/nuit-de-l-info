# 11 — Cahier des charges : « Le Croupier du Musée » (défi CGI)
Statut : **validé par daemx (03/12 ~21h), sauf §11** · auteur de l'idée : daemx · défi : `06-defi-cgi-casino.md`
Croquis d'origine : Freeform iCloud (non lisible par les agents, demander à daemx un export PNG).

## 1. Pitch
Le chibi de l'équipe vit en bas de page. Si on l'embête (5 clics), il râle, crie
« C'est l'heure du du-du-duel ! », passe derrière son comptoir et enfile son costume de croupier.
Il propose 3 jeux. Les gains (monnaie fictive) achètent des **boosters de cartes**. Les cartes
remplissent un **classeur** et **débloquent les pages du musée**. Les doublons se recyclent.
→ Le casino n'est pas « dans un coin » : c'est **la clé de la visite** (critère « intégration »).

## 2. Parcours utilisateur
1. **Repos** : chibi en bas de page (`creerAvatar('pose-photo')`). Clics 1-4 : **le chibi râle = une
   simple bulle de texte** (« Hé ! », « Arrête… », « Dernier avertissement ! »). Pas de nouvelle pose.
2. **Déclenchement (5e clic)** : bulle « C'est l'heure du du-du-duel ! », **zoom** sur le chibi
   (overlay plein écran), il passe derrière le comptoir, **changement de costume** → pose `croupier`
   (image existante). Le comptoir est dessiné en SVG/CSS (voir §7).
3. **Table du croupier** (overlay) :
   - 3 bulles de choix : **Roulette** · **Blackjack** · **Machine à sous**.
   - Accès au **Shop** (boosters) et au **Classeur**.
   - **Cliquer sur le croupier** derrière sa table = gagner des jetons (le « robinet »).
   - Bouton « Quitter la table » (Échap aussi) → retour au site, état conservé.
4. **Jouer** : mise en jetons → résultat → gain de jetons, et **parfois un booster offert** (drop).
5. **Shop** : acheter un booster contre des jetons → ouverture animée → N cartes.
6. **Classeur** : grille de toutes les cartes. Non obtenue = case **grisée, non cliquable**.
   Obtenue = case colorée, clic → **ouvre la page du musée** correspondante.
7. **Doublons** : compteur par carte. **3 doublons = 1 reroll** → carte **non encore obtenue**
   garantie (inspiré de LoL). Si tout est obtenu : les doublons se convertissent en jetons.

## 3. Règles de jeu (à équilibrer, valeurs indicatives)
| Élément | Règle proposée |
|---|---|
| Monnaie | « Jetons de mémoire » (fictifs, jamais d'argent réel, jamais achetables) |
| Départ | 100 jetons |
| Clic croupier | +5 jetons, limite douce (ex. 1 clic compté / 300 ms) pour éviter l'autoclic |
| Roulette | Mise sur rouge/noir (x2), pair/impair (x2), numéro 0-36 (x36). Roue européenne |
| Blackjack | Règles simplifiées : tirer / rester, croupier tire jusqu'à 17, blackjack x2.5 |
| Machine à sous | 3 rouleaux, symboles thème musée (fusée, ampoule, ADN, planète…), 3 identiques = jackpot |
| Drop booster | ex. 15 % de chance sur une victoire, 100 % sur un jackpot |
| Booster (shop) | ex. 150 jetons, 3 cartes, rareté pondérée (commune / rare / légendaire) |
| Reroll | 3 doublons (toutes cartes confondues) → 1 carte manquante au hasard |
| Faillite | 0 jeton → le croupier « fait crédit » : cliquer sur lui suffit, on n'est jamais bloqué |

**Garde-fou anti-frustration** : temps total pour tout débloquer visé **≤ 10 min** (le jury ne jouera
pas 1 h). Prévoir une probabilité de booster « pitié » (carte neuve garantie tous les X boosters).

## 4. Cartes ↔ pages du musée
- **Validé : 1 carte = 1 année de la frise.** Frise 2026→2046 = **21 cartes** (`src/lib/frise.js`,
  `cartesFrise()`). Si la frise s'étend (2006-2025), le classeur suit automatiquement.
- Carte = image + titre + année + **rareté** (dérivée de l'impact de l'invention) + badge réel/fiction.
- Données : réutiliser la même source que la frise (pas de doublon de contenu). Champ `rarete` à ajouter.
- Sur la frise, une entrée non débloquée = **verrouillée** (floutée + cadenas + « Gagne sa carte au casino »).
  Lien avec le thème du sujet : les souvenirs s'effacent, les cartes les **restaurent**.

## 5. Composante IA (OBLIGATOIRE pour CGI) — version la plus simple, efficace et gratuite
Le jury note une IA « utile, pas décorative ». **Une seule fonctionnalité IA** :
**« Conseil du croupier »** : un bouton dans chacun des 3 jeux.
- Le JS calcule la **probabilité réelle** du coup (ex. blackjack : « 42 % de dépasser 21 si tu tires » ;
  roulette : « rouge = 18/37 = 48,6 % » ; machine : « 1 chance sur 216 de jackpot »).
- **1 appel LLM** reformule ce chiffre en 1-2 phrases avec la personnalité du croupier + un conseil.
  L'IA ne calcule rien → fiable et testable ; elle rend la probabilité **compréhensible** (piste officielle CGI
  « un jeu de probabilités qui rend un concept clair »).
- **Repli sans IA** : si l'API répond 502/503 ou dépasse 5 s, phrase type avec le même chiffre
  (« Rouge ? 48,6 % de chances, mon ami. ») → la démo ne casse jamais.
- **Fournisseur : OpenRouter, modèle gratuit** (suffixe `:free`, ex. `meta-llama/llama-3.3-70b-instruct:free`).
  Zéro code à changer : `appelerLLM` (`api/chat.js`, branche `defi-deliwrapp/backend`) lit déjà
  `LLM_API_URL=https://openrouter.ai/api/v1/chat/completions` / `LLM_API_KEY` / `LLM_MODEL`.
  Plan B sans code : Groq (offre gratuite), en changeant juste ces 3 variables.
- **Quota serré (~50 req/jour sans crédit, à vérifier) partagé avec le chatbot → l'IA n'intervient que
  de temps en temps** :
  - **Le conseil coûte des jetons** (ex. 25) : rationnement naturel, et ça colle au thème casino.
  - **Max 3 conseils IA par visiteur et par session** (compteur côté navigateur). Au-delà, le croupier
    répond avec une phrase de repli (même chiffre, même ton) : le visiteur ne voit pas la différence.
  - **Cache** côté navigateur : même jeu + même probabilité arrondie → on réutilise la réponse déjà obtenue.
  - Réponse ≤ 80 tokens, appel **uniquement au clic**, jamais automatique.
  - Erreur 429 (quota épuisé) traitée comme une panne → repli. La démo ne casse jamais.
- Endpoint : un mode `casino` dans `api/chat.js` (respecte la 0003 « une seule fonction ») → à acter
  dans une petite décision.

## 6. Accessibilité (thème même du défi CGI — non négociable)
- Chibi = `<button>` avec libellé (« Embêter le guide »), pas une `<img>` cliquable. Tout au clavier.
- Overlay = `<dialog>` modal : focus piégé, Échap pour fermer, focus rendu au chibi.
- Résultats des jeux annoncés aux lecteurs d'écran (`aria-live="polite"`), pas que visuels.
- Zoom, roulette qui tourne, rouleaux : **désactivés** si `prefers-reduced-motion` (résultat direct).
- Sons **coupés par défaut**, bouton son visible.
- Cases grisées : contraste suffisant + texte « Verrouillée » (pas seulement la couleur).
- **Risque jury** : bloquer le contenu derrière un jeu contredit « musée accessible à toutes et tous ».
  → **Validé : bouton « Visite libre »** (tout débloquer d'un coup, ex. « Le croupier te fait un passe VIP »).


## 7. Technique (stack 0003 : Vite + JS natif, sans dépendance)
```
src/lib/casino/         LOGIQUE PURE, testée (Vitest) : RNG injectable, roulette.js, blackjack.js,
                        machine.js, portefeuille.js, boosters.js, collection.js (doublons, reroll)
src/components/         croupier.js (chibi + 5 clics + overlay), table.js, classeur.js, shop.js
src/lib/casino/conseil.js  probabilités de chaque jeu + phrases de repli (testé)
api/chat.js             mode `casino` : reformule le conseil via appelerLLM
public/avatars/         existant : croupier.png, pose-photo.png (rien à dessiner pour les poses)
```
- **Comptoir / table : fait par nous en SVG inline + CSS** (tapis vert, bord bois, jetons), pas d'image
  → 0 requête, quelques Ko, net à toutes les tailles. Le chibi `croupier.png` est posé derrière
  (le comptoir lui cache le bas du corps). Le changement de costume = fondu `pose-photo` → `croupier`
  pendant que le comptoir monte depuis le bas.
- État (jetons, cartes, doublons) en **localStorage** (try/catch, défaut propre si vide).
- Hasard via une fonction `rng` injectée → tests déterministes.
- Images légères (PNG actuels ~140 Ko : convertir en WebP), overlay chargé à la demande (`import()`) → Red Bull.
- Dépendance : `defi-deliwrapp/backend` pour `appelerLLM`. (`front/avatar` est mergée : PR #38, `src/components/avatar.js`.)

## 8. Bonus CGI (+1 chacun)
« Du-du-duel » (easter egg) · 404 « Mise perdue » · sons · avatar croupier · mode aléatoire
(« Carte surprise ») · jackpot animé · démo en ligne.

## 9. Découpage (une ligne = une branche/PR, parallélisable)
| # | Tâche | Dépend de |
|---|---|---|
| 1 | Décision : OpenRouter `:free` (plan B Groq) + mode `casino` dans `api/chat.js` | — |
| 2 | `lib/casino` : portefeuille, boosters, collection, doublons/reroll + tests | — |
| 3 | `lib/casino` : roulette + blackjack + machine à sous + probabilités (conseil) + tests | — |
| 4 | Chibi : 5 clics, bulles qui râlent, zoom, comptoir SVG, changement de costume, `<dialog>` | — |
| 5 | UI table : 3 bulles, **les 3 jeux**, clic croupier = jetons | 3, 4 |
| 6 | UI shop + ouverture de booster + classeur 21 cases (grisées si non obtenues) | 2 |
| 7 | Verrouillage des années de la frise selon la collection + bouton « Visite libre » | 2 |
| 8 | IA : bouton « Conseil du croupier » (payant en jetons, 3 max, cache) + repli | 1, 3, backend |

**MVP (à viser avant ~03h)** : tâches 2 à 7, **les 3 jeux inclus** (exigence de daemx).
Puis IA (8), puis bonus. Tâches 2 et 3 = logique pure, démarrables tout de suite en parallèle.

## 10. Décisions prises (daemx, 03/12 ~21h)
- Page du site = **une année de la frise** (21 cartes).
- **Les 3 jeux** (roulette, blackjack, machine à sous) dans le MVP.
- Comptoir fait en SVG/CSS par nous ; le « râle » = une simple bulle, pas de pose dédiée.
- IA = la plus simple, efficace et gratuite : « Conseil du croupier » via **OpenRouter (modèle `:free`)**,
  appels rationnés (payant en jetons, 3 max par visiteur, cache). Plan B : Groq.
- **Bouton « Visite libre »** validé (accessibilité).

## 11. Questions encore ouvertes
1. Qui crée la clé **OpenRouter** (openrouter.ai, gratuit) et la met dans les variables d'environnement
   de l'hébergeur ? Jamais dans le repo.
2. Le chatbot Deliwrapp (5 à 8 appels par partie) partage le même quota : à prévenir l'équipe chatbot.

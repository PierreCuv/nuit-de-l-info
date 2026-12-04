# Le musée des réussites de l'Humanité · 2026 → 2046

> En tapant « n'importe quoi » dans une obscure IA, nous avons été projetés en **2046**.
> De retour en 2026, nos souvenirs du futur **s'effacent** : avant de tout oublier, nous ouvrons
> ce musée des réussites de l'Humanité, pour donner envie de construire cet avenir.

Projet de la **Nuit de l'Info 2026** (équipe de 12). Site web statique + deux fonctions serveur pour l'IA.
Défis partenaires relevés dans le musée : CGI, Capgemini, Red Bull, Deliwrapp, et CESI (mascotte).

**Site en ligne :** https://pierrecuv.github.io/nuit-de-l-info-2026/ (GitHub Pages, redéployé à chaque merge sur `main` ; sans les fonctions IA `api/`, qui restent prévues sur Vercel).
· Code : <https://github.com/PierreCuv/nuit-de-l-info-2026>

---

## Sommaire
1. [Ce qu'on peut faire dans le musée](#ce-quon-peut-faire-dans-le-musée)
2. [Lancer le projet](#lancer-le-projet)
3. [Stack et architecture](#stack-et-architecture)
4. [Accessibilité](#accessibilité)
5. [Défis partenaires](#défis-partenaires) : [CGI](#cgi--all-in-sur-lexpérience-utilisateur) ·
   [Capgemini](#capgemini--casse-site) · [Red Bull](#red-bull--prends-tes-ailes-) ·
   [Deliwrapp](#deliwrapp--to-ia-or-not-to-be) · [CESI (mascotte)](#cesi--mascotte-dinterface-pit)
6. [Équipe et méthode](#équipe-et-méthode)
7. [Licences et crédits](#licences-et-crédits)

---

## Ce qu'on peut faire dans le musée
Tout se passe sur une seule page.

| Quoi | Comment y accéder |
|---|---|
| **La frise 2026 → 2046** : 21 œuvres, une par année, en quinconce sur un axe vertical, qui apparaissent au défilement. Une barre de progression 2026 → 2046 suit la lecture. | Faire défiler la page. Survoler ou donner le focus à une carte pour lire son histoire. |
| **Souvenirs gagnés au casino** : au départ, seul 2026 est lisible ; les autres années sont floutées (« Souvenir effacé »). On les restaure en gagnant leur carte au casino. | Bandeau au-dessus de la frise (« 1/21 souvenirs restaurés… »). Bouton **« Visite libre : tout afficher sans jouer »** pour tout lire sans jouer. |
| **Souvenirs qui s'effacent** : les œuvres de fiction (2027-2046) apparaissent effacées (image floue, bordure en pointillés) et se restaurent dès qu'on les découvre (à l'écran, au clavier, par la visite guidée). Le texte reste toujours lisible ; effet coupé avec `prefers-reduced-motion` ou `prefers-contrast: more`. | Compteur « Souvenirs restaurés : n / 20 » et bouton pour désactiver l'effet, dans la barre de visite guidée. |
| **Visite guidée** : boutons « Précédent / Suivant », progression annoncée (« Œuvre 3 sur 21 »), flèches du clavier quand une carte a le focus. | Barre « Visite guidée » juste au-dessus de la frise. |
| **Version « Facile à lire » (FALC)** de certaines œuvres (2026, 2031, 2038). | Bouton dépliable « Facile à lire » sous le texte de la carte. |
| **Le casino du croupier** (défi CGI) : roulette, blackjack, machine à sous, boutique de boosters, classeur de 21 cartes. | Cliquer **5 fois le guide** en bas de page (pied de page). |
| **Le Gardien détective** (défi Deliwrapp) : chatbot IA qui vous soupçonne d'être une IA. | Bouton **« Contrôle IA · Détective »** en bas à droite de l'écran. |
| **Pit, la mascotte** (défi CESI) : guide qui réagit à la visite (accueil, sieste, erreur, réussite). | En bas à gauche de l'écran ; réductible, muet, réglable. |
| **Casse-site** (défi Capgemini) : casse-briques détourné où la brique, c'est le musée. Au marteau, chaque élément se désintègre en particules qui retombent en sable ; une baguette les remet en place. | Bouton **« Casser le musée »** dans la nav en haut, ou **« Casser »** en haut à gauche de chaque fenêtre (casino…). |

Le contenu daté **après 2026 est de la fiction assumée** : chaque carte concernée porte le badge « Fiction »,
et le pied de page le rappelle. 2026 (la Nuit de l'Info) est réel et sourcé.

---

## Lancer le projet

### Prérequis
- [Node.js](https://nodejs.org/) **20 ou plus** (`node -v`), et Git.

### Démarrer
```sh
git clone https://github.com/PierreCuv/nuit-de-l-info-2026.git
cd nuit-de-l-info-2026
npm install
npm run dev          # http://localhost:5173/
```

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement (rechargement automatique) |
| `npm test` | tests (Vitest) |
| `npm run coverage` | tests + couverture (texte + LCOV dans `coverage/`) |
| `npm run build` | version de production dans `dist/` |
| `npm run preview` | sert `dist/` en local |
| `npm run fiche -- --titre … --annee …` | crée une fiche de la frise (voir `data/frise/LISEZMOI.md`) |

### L'IA (chatbot détective et conseils du croupier)
`npm run dev` ne sert **pas** le dossier `api/`. Pour tester l'IA en local :
```sh
cp .env.example .env     # puis renseigner LLM_API_KEY, LLM_API_URL, LLM_MODEL
npx vercel dev           # sert le site + /api/chat et /api/casino
```
Toute API compatible « OpenAI chat completions » convient (exemples dans `.env.example` : Mistral, Groq,
Gemini, OpenAI, Ollama). Sans ces variables, les deux fonctions répondent 503 : le chatbot affiche « Mode hors-ligne »,
le croupier donne son conseil calculé sans l'IA, et le reste du musée fonctionne normalement. En production, les variables vont dans l'hébergeur, jamais dans le repo.

---

## Stack et architecture
- **Vite + HTML/CSS/JavaScript natif**, sans framework ni TypeScript ([décision 0003](memos/decisions/0003-stack-vite-js.md)).
- **4 dépendances, toutes de développement** : `vite`, `vitest`, `@vitest/coverage-v8`, `happy-dom`.
  Aucune bibliothèque n'est envoyée au navigateur.
- **Tests Vitest** : 232 tests ; couverture du dossier `src/` : 98,5 % instructions, 91,1 % branches,
  99,6 % lignes (`npm run coverage`, au moment de l'écriture).
- **IA côté serveur uniquement** : deux fonctions au format Vercel, `api/chat.js` (détective) et `api/casino.js`
  (croupier), appellent le LLM par `fetch` via un module commun `api/_llm.js` ; la clé reste dans les variables
  d'environnement de l'hébergeur.
- La logique pure (règles des jeux, probabilités, tours du chatbot, frise) vit dans `src/lib/` et est testée ;
  l'affichage vit dans `src/components/`.

```
index.html                 la page unique (en-tête, frise, pied de page)
src/main.js                assemble frise, visite guidée, casino, chatbot
src/lib/                   logique pure testée : frise, fiches, chronologie, detective, casino/ (jeux, collection, probabilités…)
src/components/            carte, visite, souvenirs, chatbot, mascotte, avatar, casino/ (table, jeux, boutique, classeur, verrous, bonus, sons, ia)
src/styles/                base.css, visite.css, souvenirs.css, casino.css, chatbot.css, mascotte.css, casse-site.css
src/lib/casse-site.js      Casse-site : physique des particules (grille 2 px, vol, sable, poids), pure et testée
src/components/casse-site*.js  Casse-site : affichage canvas + outils, « photo » des éléments, boutons de lancement
data/frise/*.json          les 21 fiches (une par année) + LISEZMOI.md (règles d'écriture)
api/_llm.js                appel LLM commun (fetch, sans SDK) ; le « _ » : pas une route
api/chat.js                fonction serveur du chatbot ; api/prompts/detective.md = persona du Gardien
api/casino.js              fonction serveur du conseil du croupier ; api/prompts/croupier.md = persona du croupier
tests/                     tests de la mascotte
public/                    404.html « Mise perdue », favicon.svg, avatars/ (5 poses)
memos/                     mémoire de l'équipe : décisions et une fiche par tâche
```

---

## Accessibilité
Le sujet demande un musée « accessible au plus grand nombre ». Audit complet (détail :
[`memos/taches/a11y-audit.md`](memos/taches/a11y-audit.md)), grille WCAG 2.2 AA :

- **Lighthouse Accessibilité 100/100** (mobile et bureau), y compris fenêtres du casino et du chatbot ouvertes (mode « snapshot »).
- **Clavier** : lien d'évitement « Aller au contenu », tout se joue au clavier (frise, visite guidée, 3 jeux, boutique,
  classeur, chatbot), focus visible jaune (contraste 13,2:1), modales natives `<dialog>` (Échap, retour du focus).
- **Lecteurs d'écran** : landmarks, un seul `h1`, `aria-live` sur tout ce qui bouge (jeux, croupier, visite, chatbot),
  noms accessibles qui reprennent le texte visible, couleur jamais seule porteuse d'info (« Rouge »/« Noir » écrits à la roulette).
- **Vue et zoom** : contrastes texte ≥ 4,5:1 mesurés, 320 px et zoom 200 % sans texte coupé ni focus masqué,
  `prefers-contrast: more`, mode contraste élevé Windows.
- **Mouvement et son** : `prefers-reduced-motion` respecté partout, rien ne clignote plus de 3 fois/s,
  sons du casino coupés par défaut.
- **Rien d'obligatoire** : le casino n'est jamais requis (« Visite libre »), le chatbot est optionnel et se quitte à tout moment.
- **FALC** : version « Facile à lire » sur 3 œuvres (2026, 2031, 2038), champ `falc` disponible pour les autres.

Reste à faire par un humain : passage au lecteur d'écran NVDA et test clavier réel de bout en bout (**à compléter**).

---

## Défis partenaires
Les défis sont intégrés **dans** le musée, pas à côté ([décision 0002](memos/decisions/0002-defis-retenus.md) pour les 4 premiers ; CESI ajouté ensuite, issue #37).

### CGI · All in sur l'expérience utilisateur
**Où :** bas de la page d'accueil → cliquer **5 fois le petit guide** du pied de page (il râle, puis « C'est l'heure du
du-du-duel ! ») → la table du croupier s'ouvre. Ensuite, un seul clic suffit pour y revenir.

**Le principe :** les souvenirs du futur se sont effacés ; chaque **carte à collectionner** du casino restaure **une année
de la frise**. On gagne des jetons (fictifs) en cliquant le croupier, on les mise à la **roulette** (européenne, tapis
multi-paris), au **blackjack** ou à la **machine à sous** ; une victoire rapporte des jetons dorés, échangés à la
**boutique** contre des boosters de 5 cartes (au moins une nouvelle garantie, 3 doublons = 1 carte manquante).
Le **classeur** montre la collection et emmène directement à l'année choisie dans la frise.

| Critère de la fiche | Comment on y répond |
|---|---|
| Inspiré du casino | Roulette, blackjack, machine à sous, jetons, jackpot, boosters, croupier. |
| Intégré au musée, vraie valeur | Gagner une carte = débloquer la lecture d'une année de la frise (`src/components/casino/verrou.js`) ; le classeur renvoie vers l'œuvre. |
| Mécanique détournée | On ne gagne pas d'argent mais des **souvenirs** ; on collectionne l'histoire du futur. |
| IA utile | Bouton **« Conseil du croupier »** dans chaque jeu : la probabilité exacte est calculée par le code (`src/lib/casino/conseil.js`, testée), puis le **LLM la reformule** en conseil de croupier via `api/casino.js` (persona `api/prompts/croupier.md` : garder le chiffre exact, n'en inventer aucun, jamais d'incitation au jeu d'argent réel). Côté navigateur (`src/components/casino/ia.js`) : **3 appels au LLM au plus par visite**, réponses en cache par jeu et probabilité, abandon après 5 s ; au-delà, ou sans clé LLM, le croupier dit sa phrase de repli, avec la même probabilité exacte. Coût et quota maîtrisés, et le jeu ne dépend jamais de l'IA. |
| Qualité UX | Tout au clavier, Lighthouse a11y 100, jeux dessinés en SVG/CSS (zéro image), animations coupables, partie sauvegardée en `localStorage`. |
| Qualité technique | Règles des jeux en fonctions pures testées (`src/lib/casino/`), table chargée à la demande (`import()`). |
| Aucun argent réel | Mention « Jeu sans argent réel — jetons fictifs » à la table et sur la 404 ; à 0 jeton, message de prévention officiel avec lien joueurs-info-service.fr. |

**Bonus (références casino en plus) :**

| Bonus | Comment le déclencher |
|---|---|
| Page 404 « Mise perdue… » | ouvrir une adresse qui n'existe pas sur le site en ligne (ex. `/jackpot`) ; en local : `/404.html` |
| Mode aléatoire « Faites vos jeux » | bouton 🎲 dans le bandeau au-dessus de la frise : une année au hasard |
| Sons du casino (coupés par défaut) | bouton 🔇/🔊 « Sons du casino » (bandeau ou table) ; sons synthétisés, aucun fichier |
| Easter egg : code Konami | ↑ ↑ ↓ ↓ ← → ← → B A : « JACKPOT », +77 jetons |
| Easter egg : « allin » | taper a-l-l-i-n au clavier (hors champ de saisie) : +1 jeton doré |
| Easter egg : la lune ×7 | cliquer 7 fois le logo lune « Musée de l'Humanité » : « 7, 7, 7 ! », +7 jetons |
| Avatars | le guide devient croupier : avatar de l'équipe (`public/avatars/`) |
| Répliques du croupier | cliquer le croupier à sa table |
| Démo en ligne | **à compléter** (URL du site, issue #8) |

### Capgemini · Casse-site
**Où :** bouton **« Casser le musée »** dans la nav en haut de la page. Dans une fenêtre (le casino par exemple),
bouton **« Casser »** en haut à gauche de la fenêtre. Jamais obligatoire : **Échap** ou **✖ Quitter** remet tout en place.

**Le principe :** un casse-briques où **la brique, c'est le site lui-même**. On ne casse pas des briques dessinées : on
casse les vrais titres, cartes, boutons et images du musée. Chaque élément touché se **désintègre en particules de 2 px**,
avec ses vraies couleurs, en une onde qui part du point d'impact ; les particules sont projetées, retombent et
s'entassent en **sable** au bas de l'écran, en pente naturelle.

| Outil | Ce qu'il fait |
|---|---|
| 🔨 **Marteau** | Clic sur un élément : il part en poussière. Clic sur le sable : souffle les particules. |
| ✨ **Restaurer** | Clic ou glisser comme un pinceau : les particules touchées retournent à leur place ; l'élément réapparaît quand il est complet. |
| 🎲 **Casser au hasard** | Un élément visible au hasard. |
| 💥 **Tout casser** | Toute la page (même hors écran, même ce qui flotte : nav, chatbot, barre de progression, trait de la frise), en une seule onde depuis le centre de l'écran. |
| 🧱 **Tout réparer** | Toutes les particules rentrent chez elles. |

**Mécaniques :**
- **Défilement libre** pendant le jeu : les particules restent attachées à la page, le sol suit le bas de l'écran.
- **Poids** : trop de débris et la page **s'enfonce sous leur poids** (descente qui accélère) ; « Tout casser » fait
  tomber tout en bas. Elle ne remonte jamais seule : on garde la main sur le défilement.
- **Dans le casino** : le jeu se met dans la fenêtre, casse ses jeux et la fenêtre elle-même, et défile avec elle.

| Critère de la fiche | Comment on y répond |
|---|---|
| Originalité | Le site devient le niveau : chaque œuvre du musée est une brique. On détruit le musée… puis on le restaure, comme les souvenirs du futur. |
| Mécaniques | Désintégration en onde, chute avec gravité, sable qui dévale les pentes, souffle, restauration au pinceau, poids qui fait couler la page. |
| Réalisation | Physique en tableaux typés (`src/lib/casse-site.js`, testée) ; un seul `<canvas>` à la résolution de l'écran ; chaque élément est « photographié » sans bibliothèque (fonds, dégradés, bordures, images, chaque mot à sa place). « Tout casser » sur la frise : **133 000 particules en 0,2 s**, le casino entier : 188 000. Le jeu est rendu à 60 pas/s, médiane 0,3 ms de travail par image. |
| Accessibilité | Tout au clavier (barre d'outils, Échap), annonces `aria-live` (« Le titre part en poussière : 4 200 particules ! »), descente sans animation avec `prefers-reduced-motion`, focus rendu au bouton en sortant. |
| Plaisir | Effet immédiat, rien à perdre : tout se répare d'un clic. |

**Léger (Red Bull) :** zéro dépendance, chargé seulement au premier clic (`import()`, 20 Ko, 8 Ko gzip) ; boucle
arrêtée quand l'onglet est caché ; budget de **600 000 particules** (~115 Mo) au-delà duquel le bas de page tient bon.

**Présentation orale de 5 min :** à préparer (issue #29).

### Red Bull · Prends tes ailes !
**Objectif :** moins de 300 Mo de mémoire pendant la visite (notre cible interne : moins de 150 Mo hors jeux).
**Résultat mesuré :** l'onglet du musée occupe **35 Mo** à l'accueil, **48 Mo** casino compris, **172 Mo au pic**
(casse-briques « Casse-site » en pleine démolition). Le tas JavaScript ne dépasse jamais **25 Mo**.
**Aucune fuite JavaScript** : tas, nœuds DOM et écouteurs reviennent au même niveau à chaque fermeture.

#### Mesures (4 décembre 2026, build de production, Chrome 1366×800, Windows 11)
Parcours scripté complet : accueil → défilement de toute la frise → visite guidée (Suivant ×21) → casino (roulette,
blackjack, machine à sous, boutique, classeur) → chatbot ouvert puis fermé → Casse-site (« Tout casser » puis quitter)
→ DOOM (« iddqd » puis Quitter) → page 404 → retour à l'accueil. Relevés après passage du ramasse-miettes, sauf « en cours ».

| Moment du parcours | Onglet (Mo) | Tas JS (Mo) | Nœuds DOM | Écouteurs | Transféré (cumul) |
|---|---:|---:|---:|---:|---:|
| Accueil chargé | **35,1** | 1,0 | 836 | 60 | **62 Ko** |
| Frise entièrement défilée | 36,9 | 1,0 | 946 | 60 | 68 Ko |
| Visite guidée terminée (21 œuvres) | 40,1 | 1,1 | 946 | 60 | 88 Ko |
| Casino ouvert, 3 jeux joués | 48,9 | 1,4 | 1 868 | 104 | 120 Ko |
| Casino fermé | 47,7 | 1,2 | 1 091 | 70 | 120 Ko |
| Chatbot ouvert puis fermé | 47,7 | 1,2 | 1 131 | 77 | 120 Ko |
| Casse-site en pleine démolition | 154,3 | 22,0 | 1 260 | 88 | 130 Ko |
| Casse-site quitté | 57,6 | 1,5 | 1 152 | 77 | 130 Ko |
| DOOM en cours | 94,3 | 2,9 | 1 195 | 84 | 2 044 Ko |
| DOOM quitté (fin du parcours) | 62,2 | 1,5 | 1 154 | 81 | 2 044 Ko |
| **Pic** (3 parcours enchaînés, Casse-site) | **171,5** | **24,4** | | | |
| Page 404 | 51,8 | 2,0 | | | 2 063 Ko |
| **Retour à l'accueil** | **55,5** | 2,5 | | | **2 064 Ko** |

- **Onglet** = mémoire privée du processus de rendu de l'onglet (ce qu'affiche la colonne « Empreinte mémoire » du
  Gestionnaire de tâches de Chrome). C'est la mémoire du site.
- **Chrome entier** (navigateur + GPU + onglet), pour être complets : 217 Mo sans le musée, 332 Mo à l'accueil,
  582 Mo au pic. Les ~217 Mo de départ sont ceux de Chrome lui-même, quel que soit le site.
- **Poids transféré** : 62 Ko pour ouvrir le musée (avant le passage des avatars en WebP : 173 Ko).
  Les ~1,9 Mo de plus viennent de DOOM (`doom.wasm`, 4,4 Mo non compressé), téléchargés seulement si on tape « iddqd ».
- **Build** (`npm run build`) : JS 61,6 Ko (23,1 Ko gzip) au chargement ; à la demande : table du casino 33,1 Ko
  (12,4 Ko gzip) et Casse-site 20,2 Ko (8,4 Ko gzip) ; CSS 49,2 Ko (11,5 Ko gzip).

**Détection de fuite** (salles interactives rejouées 3 fois de suite, `TOURS=3`) :

| Après le tour | 1 | 2 | 3 |
|---|---:|---:|---:|
| Tas JS, casino fermé (Mo) | 1,2 | 1,6 | 1,7 |
| Nœuds DOM / écouteurs, casino fermé | 1 091 / 70 | 1 137 / 77 | 1 137 / 77 |
| Onglet, DOOM quitté (Mo) | 62,2 | 75,4 | 87,7 |

Le tas, le DOM et les écouteurs restent stables : rien n'est retenu par notre code. Seul l'onglet garde ~12 Mo
par partie de DOOM : le moteur est bien détruit (l'iframe est retirée, ses `ArrayBuffer` sont libérés, testé sur
5 parties), mais Chrome garde en réserve la mémoire du WebAssembly compilé. Elle est rendue au changement de page
(87,7 → 51,8 Mo sur la 404). Le pic du Casse-site est voulu : il est plafonné par `MAX_PARTICULES`
(600 000 particules ≈ 115 Mo, `src/components/casse-site.js`) et tout est rendu en quittant le jeu.

#### Méthode (reproductible)
```sh
npm run build && npx vite preview --port 4917        # terminal 1 : build de production
npm i --no-save puppeteer-core                       # terminal 2 : outil de mesure, PAS ajouté aux dépendances
node scripts/mesure-memoire.mjs                      # parcours complet, tableau des relevés
TOURS=3 node scripts/mesure-memoire.mjs              # salles interactives rejouées 3 fois (fuites)
```
`scripts/mesure-memoire.mjs` pilote un vrai Chrome (chemin à passer en 2e argument hors Windows) par le protocole
DevTools : `HeapProfiler.collectGarbage` puis `Runtime.getHeapUsage` (tas JS), `Performance.getMetrics` (nœuds,
écouteurs), `Network.loadingFinished` (octets transférés), et la mémoire privée des processus Chrome (PowerShell).
Le musée est ouvert dans un nouvel onglet : son processus de rendu est celui qui apparaît après le premier relevé.

**À la main** : Chrome → Plus d'outils → Gestionnaire de tâches (colonne « Empreinte mémoire » de l'onglet), et
DevTools → Memory → *Heap snapshot* avant et après la visite (icône poubelle = ramasse-miettes avant la capture).

#### Techniques employées
- **Zéro bibliothèque côté navigateur** : HTML, CSS et JS natifs, aucun framework ; les 4 dépendances ne servent qu'au
  build et aux tests (`package.json`).
- **IA côté serveur uniquement** (`api/chat.js`, `api/casino.js`) : aucun modèle dans le navigateur. Le conseiller du
  casino limite ses appels (3 au plus, délai max 5 s, `src/components/casino/ia.js`).
- **Chargement à la demande** (`import()` dynamique) : la table du casino au premier duel
  (`src/components/casino/casino.js`), le Casse-site au premier clic (`src/components/casse-site-lanceur.js`), DOOM
  seulement sur la route secrète `#/iddqd` (`src/components/doom.js`) ; la fenêtre du chatbot est construite à sa
  première ouverture (`src/components/chatbot.js`).
- **Libérer en fermant** : DOOM tourne dans une iframe **retirée du DOM** en quittant, ce qui arrête le moteur et
  libère sa mémoire (`src/components/doom.js`) ; les fenêtres du casino sont retirées du DOM et leurs abonnements
  détachés (`src/components/casino/modal.js`) ; le Casse-site arrête sa boucle `requestAnimationFrame`, retire ses
  canvas et tous ses écouteurs d'un coup (`AbortController`, `src/components/casse-site.js`).
- **Écouteurs nettoyables** : `AbortController` / `{ signal }` dans le chatbot, la mascotte, les souvenirs et le
  Casse-site (`src/components/chatbot.js`, `mascotte.js`, `souvenirs.js`, `casse-site.js`) ; écouteur de défilement `passive`.
- **Rien ne tourne hors écran** : le Casse-site met sa boucle en pause quand l'onglet est caché (`visibilitychange`) ;
  la mascotte coupe son minuteur d'inactivité et déconnecte son `IntersectionObserver` (`src/components/mascotte.js`) ;
  la frise cesse d'observer chaque carte une fois apparue (`src/main.js`).
- **Budget mémoire explicite** pour le jeu le plus lourd : plafond `MAX_PARTICULES` et tableaux typés
  (`Float32Array`, `Uint32Array`…) pour les particules (`src/lib/casse-site.js`).
- **Images légères** : illustrations de la frise en SVG généré (`data:` URL, `src/lib/frise.js`), jeux du casino
  dessinés en SVG/CSS ; les 5 avatars passés de PNG à **WebP** (714 Ko → 100 Ko, rendu identique), dimensionnés pour
  un écran HD, `loading="lazy"` et `decoding="async"` (`src/components/avatar.js`, `src/components/carte.js`).
- **Sons sans fichier** : bips Web Audio synthétisés ; l'`AudioContext` n'est créé qu'au premier son et fermé quand
  on coupe le son ou que l'onglet passe en arrière-plan (`src/components/casino/sons.js`, `bonus.js`).
- **Animations légères** : `transform`/`opacity`, pas de `filter`/`backdrop-filter` sur le casino, tout coupé avec
  `prefers-reduced-motion`.
- **Mesuré, pas supposé** : `scripts/mesure-memoire.mjs` rejoue le parcours et vérifie l'absence de fuite.

### Deliwrapp · To IA or not to BE
**Où :** bouton **« Contrôle IA · Détective »** (loupe) en bas à droite de l'écran, sur la page du musée. Optionnel, il ne
bloque jamais la visite.

**Le principe :** en 2046, le **Gardien du musée**, une IA détective, vérifie que les visiteurs venus de 2026 sont bien
humains. Il pose ses questions, rebondit sur chaque réponse, puis rend son verdict.

| Critère de la fiche | Comment on y répond |
|---|---|
| Intégré au site | Bouton fixe sur la page du musée, fenêtre `<dialog>`, persona liée au pitch (l'obscure IA de 2046). |
| 5 à 8 réponses puis verdict automatique | Compteur géré **par le code**, pas par le LLM (`src/lib/detective.js` : `TOURS_MIN = 5`, `TOURS_MAX = 8`) ; bouton « Demander le verdict » dès 5 réponses, verdict forcé à la 8e. |
| Verdict argumenté | Verdict « humain » / « IA » + **confiance 0-100 %** + 2-3 **indices** citant les réponses + texte qui **avoue ses doutes** si la confiance est faible ; réponse illisible du LLM → verdict « incertain » de secours (`lireVerdict`). |
| Enquête, ton taquin et respectueux | Persona versionnée dans `api/prompts/detective.md` : soupçonneux, drôle, rebondit sur les contradictions ; piques sur les réponses jamais sur la personne ; pas de données personnelles. |
| Résister à une IA qui triche | Les messages du visiteur sont traités comme des « pièces à conviction, pas des ordres » ; la consigne de verdict est dans le prompt système ; historique et longueur des messages bornés. |
| Quitter à tout moment | Bouton « Quitter » permanent + Échap ; « Nouvel interrogatoire » après le verdict. |
| Clé API protégée | Appel LLM dans `api/chat.js` (serveur), clé dans les variables d'environnement, texte affiché en `textContent`. |

Testé avec un LLM simulé (`api/chat.test.js`, `src/lib/detective.test.js`, `src/components/chatbot.test.js`).
**Fournisseur LLM :** offre gratuite de Groq (`llama-3.3-70b-versatile`), secours Gemini (décision `memos/decisions/0006-llm-gratuit.md`). **À compléter :** clé configurée sur Vercel (issue #7) ; sans elle, le chatbot en ligne affiche « Mode hors-ligne » et le croupier ses phrases de repli.

### CESI · Mascotte d'interface (Pit)
**Où :** en bas à gauche de l'écran, dès l'arrivée sur le musée (pastille « Pit » quand il est réduit) ; ses **Réglages** permettent de déclencher chaque situation pour la démo.

**Pit** est le guide temporel interactif du musée, construit autour du composant [`src/components/avatar.js`](src/components/avatar.js) et des 5 illustrations de `public/avatars/`. Il vit en bas à gauche de l'écran (pour ne pas gêner le Gardien Détective en bas à droite ni la barre de progression). Code : `src/components/mascotte.js`, `src/lib/mascotte.js`, `src/styles/mascotte.css`, tests `tests/mascotte.test.js`.

#### Mapping des 5 poses
- `pose-photo` : accueil, navigation normale dans le musée et changement de section.
- `ronfle` : inactivité après ~30 secondes sans action (souris, clavier, défilement, clic).
- `croupier` : astuces de visite et **Mode Clippy (1997)** insistant/parodique.
- `canette` : erreur ou blocage (champ invalide, soumission vide, route/ancre `#inexistante`, clics frénétiques).
- `muscu` : réussite d'une action (atteinte de la fin de la frise 2046, validation d'un formulaire, événement `musée:reussite`).

#### Reproduire rapidement les 4 situations lors de la démo jury
1. **Arrivée / Navigation :** ouvrir le site (Pit accueille en `pose-photo`), puis naviguer sur la frise (clic ou touches `←` / `→` sur les cartes) ou cliquer sur **« Aller à l'étape suivante »** / **« Résumer cette époque »**.
2. **Inactivité (30 s) :** attendre 30 secondes sans bouger ni taper — ou cliquer sur **Réglages → « Tester sieste (30 s) »** pour la démo rapide (`ronfle`).
3. **Erreur / Blocage :** naviguer vers une ancre inconnue (ex. `#introuvable`), soumettre un formulaire invalide/vide (ex. dans le chatbot), cliquer frénétiquement 5 fois sur un élément, ou cliquer sur **Réglages → « Tester alerte erreur »** (`canette` + bouton *« Corriger / Focus sur le champ »*).
4. **Réussite d'une action :** atteindre la carte **2046** en bas de la frise (ou envoyer `window.dispatchEvent(new CustomEvent('musée:reussite', { detail: { message: 'Bravo !' } }))`) (`muscu`).

Les autres modules (Casino CGI, Casse-site Capgemini, Chatbot Deliwrapp) peuvent aussi solliciter Pit via `notifierMascotte(type, detail)` ou les `CustomEvent` `musée:erreur` / `musée:reussite`.

#### Contrôle utilisateur, persistance & bonus « Mode Clippy »
- **Réduire / Faire taire / Rappeler :** bouton **Réduire** (ou touche `Échap`) pour replier Pit en pastille discrète (`aria-expanded="false"`), bouton **Faire taire** pour le mode muet, et la pastille **Pit** en bas à gauche permet de le rappeler à tout moment.
- **Curseur d'intrusion (*Silencieuse ↔ Bavarde*) :** dans **Réglages**, le curseur à 4 paliers (*Silencieuse*, *Discrète*, *Équilibrée*, *Bavarde*) règle la fréquence des interventions. En *Discrète*, Pit n'ouvre pas sa bulle tout seul et affiche un badge numéroté sur la pastille.
- **Persistance :** l'état réduit/ouvert, le palier d'intrusion et le Mode Clippy sont sauvegardés dans `localStorage` (`musee2046_pete_prefs`) et restaurés au rechargement de la page (`F5`).
- **Bonus « Mode Clippy (1997) » :** dans **Réglages**, cocher **« Mode Clippy (1997) — insistant et parodique »** passe Pit en `croupier` avec répliques parodiques et boutons *« Oui, aide-moi Pit »* / *« Non, laisse-moi tranquille »*.

---

## Équipe et méthode
**Équipe (12 personnes) : à compléter** (prénoms et rôles, par le chef d'équipe).

**Méthode :** chaque membre travaillait avec un ou plusieurs agents IA de code (Claude Code, Antigravity…),
en parallèle sur le même dépôt :
- **Une tâche = une branche = une PR**, relue avant merge ; `npm test` et `npm run build` verts obligatoires ;
  toute logique arrive avec ses tests.
- **Mémoire partagée dans git** (`memos/`) : une fiche par tâche (`memos/taches/`), une fiche par décision
  (`memos/decisions/`), pour que n'importe quel agent reprenne le travail d'un autre en 2 minutes.
- Règles communes à tous les agents : [`AGENTS.md`](AGENTS.md). Un skill projet aide à écrire les fiches de la frise
  (`.claude/skills/ajouter-evenement/`).

---

## Licences et crédits
- **Fiction signalée** : toutes les œuvres de 2027 à 2046 sont inventées (badge « Fiction », rappel en pied de page) ;
  elles n'attribuent aucun fait à de vraies personnes ou entreprises.
- **Faits réels** : 2026, la Nuit de l'Info (source : <https://www.nuitdelinfo.com/>). Les sources sont exigées dans
  chaque fiche réelle (`data/frise/LISEZMOI.md`).
- **Code et visuels tiers** : aucun. Pas de bibliothèque embarquée, pas de police externe, pas d'image ni de son
  téléchargés : illustrations SVG/CSS et sons synthétisés écrits par l'équipe.
- Avatars du guide/croupier (`public/avatars/`, 5 PNG) : avatar de l'équipe, **origine et auteur à compléter**.
- Sujet et fiches des défis (`Context/*.pdf`) : © Nuit de l'Info et partenaires (CGI, Capgemini, Red Bull, Deliwrapp).
- Prévention jeu : texte et lien [joueurs-info-service.fr](https://www.joueurs-info-service.fr/).
- **Licence du code : à compléter** (aucun fichier `LICENSE` dans le dépôt pour l'instant).

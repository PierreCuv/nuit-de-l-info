# 05 — Livraison, organisation, jury

## Calendrier de la nuit (indicatif)
| Heure | Jalon |
|---|---|
| 16h39-18h | Lecture sujet, décisions : stack, salles, DA, répartition. Écrites dans `memos/decisions/`. |
| dès 17h | **Lead : inscription aux 4 défis + setup Toyota** (template, SonarCloud, protection de `main`). |
| 18h-19h | Squelette en ligne (hall + plan + 1 salle vide) **déployé**. |
| 19h-02h | Salles en parallèle, frise, visite guidée. |
| 02h | **Gel des fonctionnalités** : plus rien de nouveau. |
| 02h-06h | Contenu, accessibilité, corrections, perf. |
| 06h-07h30 | Rendu : vérif finale, captures, texte de présentation. |
| 08h01 | Fin. Rien n'est accepté après. |

## Stack (proposition, à acter en décision)
Les défis fixent le cadre : tests avec couverture (Toyota), IA côté serveur (Deliwrapp, CGI), ≤ 300 Mo (Red Bull).
- Front **statique et léger** : HTML/CSS/JS natifs, outillés avec **Vite** (build) + **Vitest** (tests, couverture LCOV).
- **Une seule fonction serveur** pour les appels LLM (chatbot + IA du casino), clé API en variable d'environnement.
- Hébergement qui sert le statique **et** la fonction (type Vercel/Netlify). GitHub Pages seul ne suffit pas.
- Contenu en fichiers de données (voir `02`).

## Défis partenaires retenus (fiches 06 à 09)
| Défi | Partenaire | À rendre / à prouver |
|---|---|---|
| All in sur l'expérience utilisateur | CGI | Fonction casino + IA intégrée au musée ; démo en ligne (+1) ; easter eggs (+1 chacun) |
| Développez façon TPS | Toyota | CI Toyota, Quality Gate vert, ≥ 20 commits sur `main`, couverture de tests |
| Prends tes ailes ! | Red Bull | ≤ 300 Mo en visite + **techniques documentées** dans le README |
| To IA or not to BE | Deliwrapp | Chatbot détective, 5-8 réponses, verdict argumenté |
Seul le leader (Pierre) inscrit l'équipe et dépose les rendus sur nuitdelinfo.com.

## Rendu
- URL publique qui marche, repo propre, README à jour (comment lancer, qui a fait quoi).
- README : une section par défi (où le trouver dans le site, comment il répond aux critères ; mesures mémoire pour Red Bull).
- Vérifier sur mobile et au clavier avant 07h30.

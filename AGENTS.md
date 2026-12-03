# AGENTS.md — Nuit de l'Info 2026

Règles communes à **tous** les agents (Claude, Codex, Cursor…), sur tous les PC.
Plusieurs agents travaillent **en même temps** sur ce repo : la seule mémoire partagée est git.

## Le projet en 5 lignes
- Défi : **le musée des réussites de l'Humanité 2006 → 2046**, en site web.
- Fenêtre : jeu. 3 déc. 2026 **16h39** → ven. 4 déc. **08h01**. Rendu figé à 08h01, rien après.
- Équipe de 12 humains + leurs agents.
- Exigence forte du sujet : musée **accessible au plus grand nombre** (voir `Context/expertise/04`).
- Ton : rêve, inspiration, optimisme, humour bienvenu (« n'oubliez pas de vous amuser »).
- **4 défis partenaires** visés, chacun avec ses contraintes (voir le tableau ci-dessous) :
  CGI casino + IA · **Toyota qualité/CI (règles imposées à tous)** · Red Bull ≤ 300 Mo · Deliwrapp chatbot détective.

## Contraintes non négociables (issues des défis)
- **Repo public** : aucun secret, aucune clé API commitée. Clés → variables d'environnement de l'hébergeur.
- **Merge sur `main` uniquement si CI + Quality Gate SonarCloud verts** (Toyota). On corrige, on ne contourne pas.
- **Toute logique = tests dans la même PR**, avec rapport de couverture (Toyota). La couverture ne baisse pas.
- **Ne jamais modifier le fichier d'appel du workflow Toyota** (3 lignes, template imposé).
- **Mémoire du site ≤ 300 Mo** (Red Bull) : pas de lib lourde, pas d'IA exécutée dans le navigateur, lazy-load.
- IA (chatbot, casino) **côté serveur uniquement**.

## Lire avant de coder (dans cet ordre, seulement ce qui concerne ta tâche)
1. `memos/README.md` — comment fonctionne la mémoire collective (**obligatoire**).
2. `memos/decisions/` — décisions déjà prises : ne pas les rediscuter.
3. `gh pr list` + `memos/taches/` — qui fait quoi maintenant (les tâches en cours sont dans les PR ouvertes).
4. `Context/expertise/` — le sujet découpé par domaine :
   | Fichier | Pour qui |
   |---|---|
   | `01-sujet-decrypte.md` | tout le monde |
   | `02-contenu-2006-2046.md` | contenu, rédaction des œuvres/salles |
   | `03-scenographie-ux.md` | front, design, parcours de visite |
   | `04-accessibilite.md` | **tout dev front** |
   | `05-livraison-jury.md` | lead, déploiement, démo |
   | `06-defi-cgi-casino.md` | fonctionnalité casino + IA |
   | `07-defi-toyota-tps.md` | **tout le monde** (CI, tests, merge) |
   | `08-defi-redbull-memoire.md` | tout dev front, perf |
   | `09-defi-deliwrapp-chatbot.md` | chatbot détective, backend IA |
   | `10-stack-vite-js.md` | **tout agent qui code** (structure, commandes, règles) |

PDF sources : `Context/*.pdf` (sujet + 4 défis).

## Règles de travail
- **Une tâche = une branche = une PR.** Jamais de commit direct sur `main`.
  ```sh
  git switch main && git pull
  git switch -c <zone>/<slug>          # ex. salle/energie, front/navigation
  # créer memos/taches/<slug>.md, commit, puis :
  git push -u origin HEAD
  gh pr create --draft --fill          # la PR brouillon = ta réservation, visible de tous
  ```
- **Sous-agents** (lancés par un agent) : pas de branche ni de PR à eux, ils travaillent sur la
  branche de leur parent, qui reste responsable des commits.
- Avant de prendre une tâche : `gh pr list` pour vérifier que personne ne l'a déjà.
- **Prendre une PR existante** (la continuer, la relire, la corriger) : vérifier qu'elle n'est pas déjà prise,
  puis la réserver par un commentaire. Jamais travailler sur une PR prise par un autre.
  ```sh
  gh pr view <n> --comments                       # 1. lire les commentaires
  # 2. dernier commentaire « 🔒 Pris par » sans « 🔓 Libéré » après lui -> PR prise : en choisir une autre
  gh pr comment <n> --body "🔒 Pris par <prénom> / <agent> / <PC> — <HH:MM> — <relecture|correction|suite>"
  gh pr view <n> --comments                       # 3. relire : si un autre « 🔒 » est arrivé avant le tien, il gagne,
                                                  #    tu postes « 🔓 Libéré » et tu passes à autre chose
  ```
  Fini ou abandon : `gh pr comment <n> --body "🔓 Libéré par <prénom> / <agent> — <ce qui est fait / reste>"`.
  Le créateur d'une PR n'a pas besoin de la réserver : sa PR brouillon est déjà sa réservation.
- Commits petits et fréquents (≤ 30 min), `git push` à chaque fois. Rebase régulier sur `main`
  (`git pull --rebase origin main`). Conflit : garder les deux intentions ; jamais `--force` sur
  `main` (`--force-with-lease` toléré sur ta propre branche seulement).
- Fini : `gh pr ready`, CI + Quality Gate verts, relecture rapide (humain ou autre agent), puis merge
  **sans squash** (`gh pr merge --merge`) : chaque commit compte pour le kaizen Toyota (≥ 20 sur `main`).
  Supprimer la branche après merge. PR courtes : viser < 2 h de vie.
- Ne touche qu'aux fichiers de ta tâche. Fichier partagé (layout, styles globaux, config) → PR à
  part, minuscule, mergée vite.
- Messages de commit et titres de PR : `<zone>: <quoi>` (ex. `salle-energie: ajoute la fusion 2031`).
- Le plus simple qui marche. Pas de dépendance ajoutée sans décision dans `memos/decisions/`.
- Contenu du futur (2027-2046) = **fiction assumée**, toujours signalée comme telle sur le site.
- Aucune donnée perso, aucun secret dans le repo.
- `git add <fichiers>` explicites, jamais `git add .` / `-A` ; vérifier `git status` avant commit.
  Un fichier local qui traîne → l'ajouter au `.gitignore` (dans une PR), pas le committer.

## Mémoire après compaction / nouvelle session
Ton memo `memos/taches/<slug>.md` est ta mémoire. Après un compact, un `/clear` ou au redémarrage,
**relis-le avant toute action**. Claude Code le fait automatiquement via `CLAUDE.local.md` (voir
`CLAUDE.md`) ; les autres outils utilisent `AGENTS.local.md` (ignoré par git) comme pense-bête.

## Stack (décidée, voir `memos/decisions/0003-stack-vite-js.md`)
**Vite + HTML/CSS/JavaScript natif**, tests **Vitest** (+ couverture LCOV), backend IA = fonction JS `api/chat.js`.
Pas de framework, pas de TypeScript, pas de Python. Avant d'écrire du code : lire `Context/expertise/10-stack-vite-js.md`.

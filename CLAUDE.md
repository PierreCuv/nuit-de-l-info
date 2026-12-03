# CLAUDE.md

@AGENTS.md

## Spécifique Claude Code

### Démarrage de session (obligatoire, une fois)
Plugins minimum : **ponytail** et **skill-creator**. `.claude/settings.json` les déclare :
Claude Code propose de les installer à l'ouverture du dossier (accepter).
Si `/ponytail-help` ou le skill `skill-creator` est absent de la session, lancer :

```sh
claude plugin marketplace add DietrichGebert/ponytail
claude plugin marketplace add anthropics/claude-plugins-official
claude plugin install ponytail@ponytail
claude plugin install skill-creator@claude-plugins-official
```
puis demander à l'humain de relancer la session (`/exit` puis `claude`).

### Habitudes
- Mode ponytail `full` par défaut : solution la plus simple qui marche.
- Un besoin répété par plusieurs agents (ex. « ajouter une salle au musée ») → en faire un skill
  projet avec `skill-creator`, dans `.claude/skills/<nom>/SKILL.md`, et le committer.
- **Mémoire locale anti-compact** : dès que ta tâche démarre, crée/écrase `CLAUDE.local.md`
  (ignoré par git, propre à ce PC) avec :
  ```md
  # Ma tâche en cours
  Branche : <zone>/<slug> · PR : #<n>
  @memos/taches/<slug>.md
  ## Notes perso (non partagées)
  - 
  ```
  Claude Code le recharge à chaque session **et après chaque compact** : le memo de tâche importé
  revient donc toujours dans le contexte. Changement de tâche → mettre à jour la ligne `@`.
- Contexte qui gonfle : écrire l'état dans ton memo de tâche **avant** de lancer `/compact` ou
  `/clear`, puis repartir du memo. Ne jamais laisser l'auto-compact décider de ce qu'on garde.
- Ne pas utiliser la mémoire perso `~/.claude/.../memory` pour ce projet : tout va dans `memos/`
  (les autres PC ne la voient pas).

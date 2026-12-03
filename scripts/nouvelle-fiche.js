// Usage : npm run fiche -- --titre "..." --annee 2031 --categorie energie --qui "..." --histoire "..." --pourquoi "..." [--source URL] [--alt "..."] [--falc "version facile à lire"]
import { parseArgs } from 'node:util';
import { writeFileSync, readdirSync } from 'node:fs';
import { creerFiche, CATEGORIES } from '../src/lib/chronologie.js';

const options = Object.fromEntries(
  ['titre', 'annee', 'categorie', 'qui', 'histoire', 'pourquoi', 'source', 'alt', 'falc'].map((n) => [n, { type: 'string' }]),
);
try {
  const { values } = parseArgs({ options });
  const { nom, contenu } = creerFiche(values);
  const dossier = new URL('../data/frise/', import.meta.url);
  // Une fiche par année : la frise affiche une carte par an (id carte-<annee>, casino).
  const existante = readdirSync(dossier).find((f) => f.startsWith(`${contenu.annee}-`));
  if (existante) throw new Error(`${contenu.annee} a déjà sa fiche (data/frise/${existante}) : modifiez-la plutôt`);
  const chemin = new URL(nom, dossier);
  writeFileSync(chemin, `${JSON.stringify(contenu, null, 2)}\n`);
  console.log(`Fiche créée : data/frise/${nom}`);
} catch (erreur) {
  console.error(`Fiche refusée : ${erreur.message}\nCatégories : ${Object.keys(CATEGORIES).join(', ')}`);
  process.exitCode = 1;
}

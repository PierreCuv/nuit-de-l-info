// Usage : npm run fiche -- --titre "..." --annee 2031 --categorie energie --qui "..." --histoire "..." --pourquoi "..." [--source URL] [--alt "..."]
import { parseArgs } from 'node:util';
import { writeFileSync, existsSync } from 'node:fs';
import { creerFiche, CATEGORIES } from '../src/lib/chronologie.js';

const options = Object.fromEntries(
  ['titre', 'annee', 'categorie', 'qui', 'histoire', 'pourquoi', 'source', 'alt'].map((n) => [n, { type: 'string' }]),
);
const { values } = parseArgs({ options });

try {
  const { nom, contenu } = creerFiche(values);
  const chemin = new URL(`../data/frise/${nom}`, import.meta.url);
  if (existsSync(chemin)) throw new Error(`${nom} existe déjà`);
  writeFileSync(chemin, `${JSON.stringify(contenu, null, 2)}\n`);
  console.log(`Fiche créée : data/frise/${nom}`);
} catch (erreur) {
  console.error(`Fiche refusée : ${erreur.message}\nCatégories : ${Object.keys(CATEGORIES).join(', ')}`);
  process.exitCode = 1;
}

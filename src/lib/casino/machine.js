import { choisir } from './hasard.js';

/** Symboles des rouleaux : des réussites de l'Humanité. */
export const SYMBOLES = [
  { id: 'fusee', emoji: '🚀', nom: 'fusée' },
  { id: 'ampoule', emoji: '💡', nom: 'ampoule' },
  { id: 'adn', emoji: '🧬', nom: 'ADN' },
  { id: 'planete', emoji: '🌍', nom: 'planète' },
  { id: 'atome', emoji: '⚛️', nom: 'atome' },
  { id: 'pousse', emoji: '🌱', nom: 'pousse' },
];

/** 3 symboles identiques : 6 combinaisons sur 216. */
export const PROBA_JACKPOT = 6 / 216;
/** Exactement 2 symboles identiques : 3 × 6 × 5 combinaisons sur 216. */
export const PROBA_PAIRE = 90 / 216;

/** @returns {string[]} 3 identifiants de symboles */
export const tirerRouleaux = (rng) => [0, 1, 2].map(() => choisir(SYMBOLES, rng).id);

/**
 * @param {string[]} rouleaux
 * @returns {{ type: 'jackpot'|'paire'|'perdu', mult: number }}
 */
export function resultatMachine([a, b, c]) {
  if (a === b && b === c) return { type: 'jackpot', mult: 10 };
  if (a === b || b === c || a === c) return { type: 'paire', mult: 2 };
  return { type: 'perdu', mult: 0 };
}

/** @param {string} id */
export const symbole = (id) => SYMBOLES.find((s) => s.id === id);

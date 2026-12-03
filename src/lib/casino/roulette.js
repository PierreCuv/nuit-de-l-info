import { entier } from './hasard.js';

/** Roulette européenne : 0 (vert) + 1 à 36. */
const ROUGES = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

/** Les paris possibles : cases gagnantes et multiplicateur (mise rendue comprise). */
export const PARIS = {
  rouge: { libelle: 'Rouge', cases: 18, mult: 2 },
  noir: { libelle: 'Noir', cases: 18, mult: 2 },
  pair: { libelle: 'Pair', cases: 18, mult: 2 },
  impair: { libelle: 'Impair', cases: 18, mult: 2 },
  numero: { libelle: 'Numéro', cases: 1, mult: 36 },
};

/** @param {number} n @returns {'vert'|'rouge'|'noir'} */
export function couleur(n) {
  if (n === 0) return 'vert';
  return ROUGES.has(n) ? 'rouge' : 'noir';
}

/** Tire une case de 0 à 36. */
export const lancerRoulette = (rng) => entier(37, rng);

/**
 * @param {{ type: keyof typeof PARIS, numero?: number }} pari
 * @param {number} n case tirée
 */
export function pariGagne(pari, n) {
  switch (pari.type) {
    case 'rouge':
    case 'noir':
      return couleur(n) === pari.type;
    case 'pair':
      return n !== 0 && n % 2 === 0;
    case 'impair':
      return n % 2 === 1;
    case 'numero':
      return n === pari.numero;
    default:
      throw new Error(`Pari inconnu : ${pari.type}`);
  }
}

/** Multiplicateur obtenu : celui du pari s'il gagne, 0 sinon. */
export const multiplicateurRoulette = (pari, n) => (pariGagne(pari, n) ? PARIS[pari.type].mult : 0);

/** Probabilité de gagner ce pari (cases gagnantes / 37). */
export const probaRoulette = (pari) => PARIS[pari.type].cases / 37;

import { entier } from './hasard.js';

/** Roulette européenne : 0 (vert) + 1 à 36. */
const ROUGES = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const NUMEROS = Array.from({ length: 37 }, (_, i) => i);

/** Ordre des cases sur une vraie roue européenne (sens horaire, depuis le 0). */
export const ORDRE_ROUE = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22,
  18, 29, 7, 28, 12, 35, 3, 26,
];

/** @param {number} n @returns {'vert'|'rouge'|'noir'} */
export function couleur(n) {
  if (n === 0) return 'vert';
  return ROUGES.has(n) ? 'rouge' : 'noir';
}

/**
 * Paris « extérieurs » du tapis. Un plein (un seul numéro) a pour clé `n<numéro>`, ex. `n17`.
 * test : le numéro est-il gagnant ; mult : gain (mise rendue comprise).
 */
export const PARIS = {
  rouge: { libelle: 'Rouge', mult: 2, test: (n) => couleur(n) === 'rouge' },
  noir: { libelle: 'Noir', mult: 2, test: (n) => couleur(n) === 'noir' },
  pair: { libelle: 'Pair', mult: 2, test: (n) => n !== 0 && n % 2 === 0 },
  impair: { libelle: 'Impair', mult: 2, test: (n) => n % 2 === 1 },
  manque: { libelle: '1 à 18', mult: 2, test: (n) => n >= 1 && n <= 18 },
  passe: { libelle: '19 à 36', mult: 2, test: (n) => n >= 19 },
  douzaine1: { libelle: '1re douzaine', mult: 3, test: (n) => n >= 1 && n <= 12 },
  douzaine2: { libelle: '2e douzaine', mult: 3, test: (n) => n >= 13 && n <= 24 },
  douzaine3: { libelle: '3e douzaine', mult: 3, test: (n) => n >= 25 },
  colonne1: { libelle: '1re colonne', mult: 3, test: (n) => n > 0 && n % 3 === 1 },
  colonne2: { libelle: '2e colonne', mult: 3, test: (n) => n > 0 && n % 3 === 2 },
  colonne3: { libelle: '3e colonne', mult: 3, test: (n) => n > 0 && n % 3 === 0 },
};

const estPlein = (cle) => /^n\d+$/.test(cle);

/** Numéros gagnants d'un pari. */
export function couverture(cle) {
  if (estPlein(cle)) return [Number(cle.slice(1))];
  if (!PARIS[cle]) throw new Error(`Pari inconnu : ${cle}`);
  return NUMEROS.filter(PARIS[cle].test);
}

export const multiplicateur = (cle) => (estPlein(cle) ? 36 : PARIS[cle].mult);
export const libellePari = (cle) => (estPlein(cle) ? `Numéro ${cle.slice(1)}` : PARIS[cle].libelle);

/** Tire une case de 0 à 36. */
export const lancerRoulette = (rng) => entier(37, rng);

/**
 * Gain total (mises rendues comprises) pour un tirage.
 * @param {Record<string, number>} mises clé du pari → jetons posés
 */
export const gainRoulette = (mises, n) =>
  Object.entries(mises).reduce((s, [cle, m]) => s + (couverture(cle).includes(n) ? m * multiplicateur(cle) : 0), 0);

/** Un plein gagnant dans ces mises ? (bonus de jetons dorés) */
export const pleinGagnant = (mises, n) => Object.keys(mises).some((cle) => cle === `n${n}`);

/** Probabilité de gagner au moins un pari : numéros couverts / 37. */
export function probaRoulette(mises) {
  const couverts = new Set(Object.keys(mises).flatMap(couverture));
  return couverts.size / 37;
}

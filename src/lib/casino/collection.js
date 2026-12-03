import { choisir, entier } from './hasard.js';

/** Réglages du jeu (cahier des charges §3). */
export const REGLES = {
  jetonsDepart: 100,
  gainClic: 5,
  prixBooster: 150,
  tailleBooster: 3,
  doublonsReroll: 3,
  chanceBooster: 0.15,
  prixConseil: 10,
};

/** Années du musée : 1 carte = 1 année de la frise. */
export const ANNEES = Array.from({ length: 21 }, (_, i) => 2026 + i);

const POIDS = { commune: 6, rare: 3, legendaire: 1 };

/** @param {number} annee @returns {'commune'|'rare'|'legendaire'} */
export function rarete(annee) {
  if ([2030, 2038, 2046].includes(annee)) return 'legendaire';
  if (annee % 4 === 0) return 'rare';
  return 'commune';
}

/** État de départ : des jetons et la carte de l'année « aujourd'hui » (2026). */
export const etatInitial = () => ({
  jetons: REGLES.jetonsDepart,
  cartes: { 2026: 1 },
  boosters: 0,
  visiteLibre: false,
});

export const possede = (etat, annee) => (etat.cartes[annee] ?? 0) > 0;
export const estDebloquee = (etat, annee) => etat.visiteLibre || possede(etat, annee);
export const nbObtenues = (etat, annees = ANNEES) => annees.filter((a) => possede(etat, a)).length;

/** Nombre total de doublons (exemplaires en trop). */
export const nbDoublons = (etat) =>
  Object.values(etat.cartes).reduce((s, n) => s + Math.max(0, n - 1), 0);

export const crediter = (etat, n) => ({ ...etat, jetons: etat.jetons + n });

/** Retire la mise. @returns {object|null} null si la mise est invalide ou trop haute. */
export function miser(etat, mise) {
  if (!Number.isInteger(mise) || mise <= 0 || mise > etat.jetons) return null;
  return { ...etat, jetons: etat.jetons - mise };
}

/**
 * Paie une partie déjà misée. Une victoire peut offrir un booster (toujours sur un jackpot).
 * @returns {{ etat: object, gain: number, booster: boolean }}
 */
export function payer(etat, mise, mult, rng = Math.random, { jackpot = false } = {}) {
  const gain = Math.floor(mise * mult);
  const victoire = mult > 1;
  const booster = victoire && (jackpot || rng() < REGLES.chanceBooster);
  return {
    etat: { ...crediter(etat, gain), boosters: etat.boosters + (booster ? 1 : 0) },
    gain,
    booster,
  };
}

/** @returns {object|null} null si pas assez de jetons */
export function acheterBooster(etat) {
  if (etat.jetons < REGLES.prixBooster) return null;
  return { ...etat, jetons: etat.jetons - REGLES.prixBooster, boosters: etat.boosters + 1 };
}

/** Tire une année, pondérée par la rareté. */
export function tirerCarte(annees = ANNEES, rng = Math.random) {
  const total = annees.reduce((s, a) => s + POIDS[rarete(a)], 0);
  let n = entier(total, rng);
  for (const a of annees) {
    n -= POIDS[rarete(a)];
    if (n < 0) return a;
  }
  return annees.at(-1);
}

const ajouter = (etat, annee) => ({ ...etat, cartes: { ...etat.cartes, [annee]: (etat.cartes[annee] ?? 0) + 1 } });

/**
 * Ouvre un booster.
 * @returns {{ etat: object, tirage: { annee: number, nouvelle: boolean }[] }|null}
 */
export function ouvrirBooster(etat, annees = ANNEES, rng = Math.random) {
  if (etat.boosters < 1) return null;
  let suivant = { ...etat, boosters: etat.boosters - 1 };
  const tirage = [];
  for (let i = 0; i < REGLES.tailleBooster; i++) {
    const annee = tirerCarte(annees, rng);
    tirage.push({ annee, nouvelle: !possede(suivant, annee) });
    suivant = ajouter(suivant, annee);
  }
  return { etat: suivant, tirage };
}

export const peutReroll = (etat, annees = ANNEES) =>
  nbDoublons(etat) >= REGLES.doublonsReroll && nbObtenues(etat, annees) < annees.length;

/**
 * Échange 3 doublons contre une carte pas encore obtenue (garantie).
 * @returns {{ etat: object, annee: number }|null}
 */
export function reroll(etat, annees = ANNEES, rng = Math.random) {
  if (!peutReroll(etat, annees)) return null;
  const cartes = { ...etat.cartes };
  let aRetirer = REGLES.doublonsReroll;
  for (const a of Object.keys(cartes)) {
    while (aRetirer > 0 && cartes[a] > 1) {
      cartes[a]--;
      aRetirer--;
    }
  }
  const annee = choisir(annees.filter((a) => !possede(etat, a)), rng);
  return { etat: ajouter({ ...etat, cartes }, annee), annee };
}

/** Le visiteur choisit de tout débloquer sans jouer (accessibilité). */
export const activerVisiteLibre = (etat) => ({ ...etat, visiteLibre: true });

import { choisir, entier } from './hasard.js';

/**
 * Réglages du jeu.
 * Deux monnaies fictives : les jetons (pour miser, gagnés en cliquant le croupier)
 * et les jetons dorés (gagnés en remportant une partie, ils achètent les boosters).
 */
export const REGLES = {
  jetonsDepart: 100,
  doresDepart: 2, // de quoi ouvrir un premier booster tout de suite
  gainClic: 5,
  prixBooster: 2, // en jetons dorés
  tailleBooster: 5,
  doublonsReroll: 3,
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

/** État de départ : des jetons, 2 jetons dorés et la carte de l'année « aujourd'hui » (2026). */
export const etatInitial = () => ({
  jetons: REGLES.jetonsDepart,
  dores: REGLES.doresDepart,
  cartes: { 2026: 1 },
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
 * Paie une partie déjà misée. Victoire (gain > mise) = jetons dorés.
 * @param {number} gain jetons rendus au joueur, mise comprise
 * @param {number} bonusDores jetons dorés en cas de victoire (1 par défaut, plus pour un exploit)
 * @returns {{ etat: object, gain: number, dores: number }}
 */
export function payer(etat, mise, gain, bonusDores = 1) {
  const g = Math.floor(gain);
  const dores = g > mise ? bonusDores : 0;
  return { etat: { ...crediter(etat, g), dores: etat.dores + dores }, gain: g, dores };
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
 * Achète et ouvre un booster contre des jetons dorés.
 * Garantie : au moins une carte nouvelle tant qu'il en manque.
 * @returns {{ etat: object, tirage: { annee: number, nouvelle: boolean }[] }|null}
 */
export function ouvrirBooster(etat, annees = ANNEES, rng = Math.random) {
  if (etat.dores < REGLES.prixBooster) return null;
  const annees5 = Array.from({ length: REGLES.tailleBooster }, () => tirerCarte(annees, rng));
  const manquantes = annees.filter((a) => !possede(etat, a));
  if (manquantes.length && annees5.every((a) => possede(etat, a))) annees5[annees5.length - 1] = choisir(manquantes, rng);

  let suivant = { ...etat, dores: etat.dores - REGLES.prixBooster };
  const tirage = annees5.map((annee) => {
    const nouvelle = !possede(suivant, annee);
    suivant = ajouter(suivant, annee);
    return { annee, nouvelle };
  });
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

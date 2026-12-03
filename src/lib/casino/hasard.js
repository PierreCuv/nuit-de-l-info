/**
 * Hasard injectable : chaque fonction reçoit `rng` (0 <= rng() < 1), Math.random par défaut.
 * Les tests passent une suite de valeurs fixes → résultats déterministes.
 */

/** Entier dans [0, n[. */
export const entier = (n, rng = Math.random) => Math.floor(rng() * n);

/** Un élément au hasard. */
export const choisir = (liste, rng = Math.random) => liste[entier(liste.length, rng)];

/** Copie mélangée (Fisher-Yates). */
export function melanger(liste, rng = Math.random) {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = entier(i + 1, rng);
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

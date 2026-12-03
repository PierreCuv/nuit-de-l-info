// Logique pure des « souvenirs qui s'effacent » : sauvegarde et compteur.

/** Clé localStorage. Valeur : {"restaures":[2027,2031],"effet":true} */
export const CLE = 'musee-souvenirs';

/**
 * Lit la sauvegarde ; toute valeur absente ou corrompue donne un état neuf.
 * @param {string|null} texte
 * @returns {{ restaures: Set<number>, effet: boolean }}
 */
export function lireSauvegarde(texte) {
  let d = null;
  try {
    d = JSON.parse(texte);
  } catch {
    /* valeur corrompue : on repart de zéro */
  }
  const annees = Array.isArray(d?.restaures) ? d.restaures.filter(Number.isInteger) : [];
  return { restaures: new Set(annees), effet: d?.effet !== false };
}

/** @param {{ restaures: Set<number>, effet: boolean }} etat */
export const ecrireSauvegarde = ({ restaures, effet }) =>
  JSON.stringify({ restaures: [...restaures].sort((a, b) => a - b), effet });

/**
 * Nombre de souvenirs restaurés parmi les années affichées.
 * @param {Set<number>} restaures
 * @param {number[]} annees
 */
export const compter = (restaures, annees) => annees.filter((a) => restaures.has(a)).length;

/** @param {number} n @param {number} total */
export const texteCompteur = (n, total) =>
  `Souvenirs restaurés : ${n} / ${total}` + (total > 0 && n >= total ? ' — la mémoire du futur est sauvée !' : '');

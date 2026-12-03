import { listerSalles, chargerSalle } from './salles.js';

/** Année qui sépare le réel (≤) de la fiction (>). */
export const AUJOURDHUI = 2026;

/**
 * Aplatit les salles en une frise : toutes les œuvres, triées par année (tri stable),
 * chacune complétée de `salleId` et `salleTitre`. Fonction pure.
 * @param {{ id: string, titre: string, oeuvres: object[] }[]} salles
 * @returns {object[]}
 */
export function construireFrise(salles) {
  return salles
    .flatMap((s) => s.oeuvres.map((o) => ({ ...o, salleId: s.id, salleTitre: s.titre })))
    .sort((a, b) => a.annee - b.annee);
}

/** Charge toutes les salles du plan (à la demande, seulement quand on ouvre la frise) et construit la frise. */
export async function chargerFrise() {
  const salles = await Promise.all(listerSalles().map((s) => chargerSalle(s.id)));
  return construireFrise(salles.filter(Boolean));
}

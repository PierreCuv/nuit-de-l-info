import { describe, it, expect } from 'vitest';
import { fiches } from './fiches.js';
import { validerFiche, ANNEE_DEBUT, ANNEE_FIN } from './chronologie.js';

describe('fiches de la frise (data/frise/*.json)', () => {
  it('chaque fiche est valide', () => {
    for (const fiche of fiches) expect(validerFiche(fiche), fiche.titre).toEqual([]);
  });

  it('exactement une fiche par année, de 2026 à 2046, dans l\'ordre', () => {
    const attendu = Array.from({ length: ANNEE_FIN - ANNEE_DEBUT + 1 }, (_, i) => ANNEE_DEBUT + i);
    expect(fiches.map((f) => f.annee)).toEqual(attendu);
  });
});

import { describe, it, expect } from 'vitest';
import { chargerFiches } from './fiches.js';
import { validerFiche, ANNEE_DEBUT, ANNEE_FIN } from './chronologie.js';

describe('fiches de la frise (data/frise/*.json)', async () => {
  const fiches = await chargerFiches();

  it('il y a des fiches', () => {
    expect(fiches.length).toBeGreaterThan(0);
  });

  it('chaque fiche est valide', () => {
    for (const fiche of fiches) expect(validerFiche(fiche), fiche.titre).toEqual([]);
  });

  it('les titres sont uniques', () => {
    const titres = fiches.map((f) => f.titre);
    expect(new Set(titres).size).toBe(titres.length);
  });

  it('la frise couvre tout le parcours, jusqu\'en 2046', () => {
    const annees = fiches.map((f) => f.annee);
    expect(Math.min(...annees)).toBeLessThanOrEqual(ANNEE_DEBUT + 1);
    expect(Math.max(...annees)).toBe(ANNEE_FIN);
  });
});

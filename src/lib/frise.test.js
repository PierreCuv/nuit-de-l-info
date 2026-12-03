import { describe, it, expect } from 'vitest';
import { construireFrise, chargerFrise, AUJOURDHUI } from './frise.js';

describe('construireFrise', () => {
  it('trie toutes les œuvres par année et ajoute leur salle', () => {
    const frise = construireFrise([
      { id: 'a', titre: 'Salle A', oeuvres: [{ titre: 'A2030', annee: 2030 }, { titre: 'A2010', annee: 2010 }] },
      { id: 'b', titre: 'Salle B', oeuvres: [{ titre: 'B2020', annee: 2020 }] },
    ]);
    expect(frise.map((o) => o.titre)).toEqual(['A2010', 'B2020', 'A2030']);
    expect(frise[1]).toMatchObject({ salleId: 'b', salleTitre: 'Salle B' });
  });

  it('renvoie une frise vide sans salle', () => {
    expect(construireFrise([])).toEqual([]);
  });
});

describe('chargerFrise', () => {
  it('contient les œuvres du musée, réel jusqu\'à aujourd\'hui puis fiction', async () => {
    const frise = await chargerFrise();
    expect(frise.length).toBeGreaterThan(0);
    for (const o of frise) {
      expect(o.epoque, o.titre).toBe(o.annee <= AUJOURDHUI ? 'reel' : 'fiction');
    }
  });
});

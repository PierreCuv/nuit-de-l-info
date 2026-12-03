import { describe, it, expect } from 'vitest';
import { listerSalles, chargerSalle } from './salles.js';

describe('salles', () => {
  it('chaque salle du plan a un fichier de contenu', async () => {
    for (const { id } of listerSalles()) {
      const salle = await chargerSalle(id);
      expect(salle, id).not.toBeNull();
      expect(salle.oeuvres.length, id).toBeGreaterThan(0);
    }
  });

  it('chaque œuvre est marquée réel ou fiction, et le réel a une source', async () => {
    for (const { id } of listerSalles()) {
      for (const o of (await chargerSalle(id)).oeuvres) {
        expect(['reel', 'fiction'], o.titre).toContain(o.epoque);
        if (o.epoque === 'reel') expect(o.source, o.titre).toBeTruthy();
      }
    }
  });

  it('renvoie null pour une salle inconnue', async () => {
    expect(await chargerSalle('nexiste-pas')).toBeNull();
  });
});

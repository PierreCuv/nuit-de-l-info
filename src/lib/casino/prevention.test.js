import { describe, it, expect } from 'vitest';
import { vientDePasserAZero, repliqueCroupier, MERCIS, ARRET_TROP_TOT, PREVENTION } from './prevention.js';

describe('prévention', () => {
  it('détecte le passage à 0, une seule fois', () => {
    expect(vientDePasserAZero(10, 0)).toBe(true);
    expect(vientDePasserAZero(0, 0)).toBe(false); // déjà à 0 (ou solde initial nul)
    expect(vientDePasserAZero(10, 5)).toBe(false);
  });
  it('texte officiel repris tel quel', () => {
    expect(PREVENTION.risques).toBe('Les jeux d’argent et de hasard peuvent être dangereux : pertes d’argent, conflits familiaux, addiction…');
    expect(PREVENTION.conseilsApres).toBe(' (09 74 75 13 13 – appel non surtaxé).');
  });
  it('répliques tournantes, sans « arrêté trop tôt » juste après une ruine', () => {
    expect(MERCIS.map((_, i) => repliqueCroupier(i))).toEqual(MERCIS);
    const apres = MERCIS.map((_, i) => repliqueCroupier(i, true));
    expect(apres).not.toContain(ARRET_TROP_TOT);
  });
});

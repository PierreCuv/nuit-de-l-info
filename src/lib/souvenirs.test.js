import { describe, it, expect } from 'vitest';
import { lireSauvegarde, ecrireSauvegarde, compter, texteCompteur } from './souvenirs.js';

describe('lireSauvegarde', () => {
  it('relit ce que ecrireSauvegarde a écrit', () => {
    const texte = ecrireSauvegarde({ restaures: new Set([2031, 2027]), effet: false });
    expect(texte).toBe('{"restaures":[2027,2031],"effet":false}');
    expect(lireSauvegarde(texte)).toEqual({ restaures: new Set([2027, 2031]), effet: false });
  });

  it.each([null, '', '{pas du json', '42', '"texte"', '{"restaures":"2027"}', '[]'])(
    'repart de zéro si la valeur est absente ou corrompue : %s',
    (texte) => {
      expect(lireSauvegarde(texte)).toEqual({ restaures: new Set(), effet: true });
    },
  );

  it('ignore les entrées qui ne sont pas des années', () => {
    expect(lireSauvegarde('{"restaures":[2030,"x",null,2.5,2040],"effet":true}').restaures).toEqual(new Set([2030, 2040]));
  });
});

describe('compteur', () => {
  it('ne compte que les années affichées', () => {
    expect(compter(new Set([2027, 2099]), [2027, 2028])).toBe(1);
  });

  it('félicite le visiteur quand tout est restauré', () => {
    expect(texteCompteur(3, 20)).toBe('Souvenirs restaurés : 3 / 20');
    expect(texteCompteur(20, 20)).toBe('Souvenirs restaurés : 20 / 20 — la mémoire du futur est sauvée !');
    expect(texteCompteur(0, 0)).toBe('Souvenirs restaurés : 0 / 0');
  });
});

import { describe, it, expect } from 'vitest';
import { detecteurCode, anneeAuHasard, programme, KONAMI, ALL_IN, MELODIES } from './bonus.js';

const taper = (code, touches) => touches.map(detecteurCode(code));

describe('codes secrets', () => {
  it('reconnaît le code Konami, insensible à la casse', () => {
    const touches = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'B', 'a'];
    expect(taper(KONAMI, touches).at(-1)).toBe(true);
    expect(taper(KONAMI, touches).slice(0, -1)).not.toContain(true);
  });
  it('une erreur repart de zéro, une touche de départ relance le code', () => {
    expect(taper(ALL_IN, [...'alxallin']).at(-1)).toBe(true);
    expect(taper(ALL_IN, [...'aallin']).at(-1)).toBe(true);
    expect(taper(ALL_IN, [...'allxn'])).not.toContain(true);
  });
  it('se réarme après un succès', () => {
    expect(taper(ALL_IN, [...'allinallin']).filter(Boolean)).toHaveLength(2);
  });
});

describe('mode aléatoire', () => {
  it("évite l'année actuelle", () => {
    expect(anneeAuHasard([2026, 2027, 2028], 2026, () => 0)).toBe(2027);
    expect(anneeAuHasard([2026, 2027, 2028], 2026, () => 0.99)).toBe(2028);
  });
  it('rend la seule année possible', () => {
    expect(anneeAuHasard([2026], 2026, () => 0.5)).toBe(2026);
  });
});

describe('sons', () => {
  it('enchaîne les notes et reste court', () => {
    expect(programme('perdu', 1)).toEqual([{ freq: 392, debut: 1, fin: 1.12 }, { freq: 330, debut: 1.12, fin: 1.32 }]);
    for (const nom of Object.keys(MELODIES)) expect(programme(nom).at(-1).fin).toBeLessThanOrEqual(0.6);
    expect(programme('inconnu')).toEqual([]);
  });
});

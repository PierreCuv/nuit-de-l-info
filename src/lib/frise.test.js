import { describe, it, expect } from 'vitest';
import { cartesFrise, imageParDefaut, progression } from './frise.js';

describe('cartesFrise', () => {
  it('donne une carte par an de 2026 à 2046 par défaut', () => {
    const cartes = cartesFrise();
    expect(cartes).toHaveLength(21);
    expect(cartes[0].annee).toBe(2026);
    expect(cartes.at(-1).annee).toBe(2046);
  });

  it('marque comme fiction les années après 2026', () => {
    const [aujourdhui, demain] = cartesFrise(2026, 2027);
    expect(aujourdhui.fiction).toBe(false);
    expect(demain.fiction).toBe(true);
  });

  it('reprend la fiche de data/frise et ajoute image et alt', () => {
    const [carte] = cartesFrise(2030, 2030);
    expect(carte.titre).toBe('Plus un seul toit sans soleil');
    expect(carte.texte).toMatch(/^Un peintre en bâtiment/);
    expect(carte.image).toBe(imageParDefaut(2030));
    expect(carte.alt).toContain('2030');
  });

  it('renvoie une liste vide si debut > fin', () => {
    expect(cartesFrise(2040, 2030)).toEqual([]);
  });
});

describe('imageParDefaut', () => {
  it('produit un SVG en data URL, différent selon l’année', () => {
    const url = imageParDefaut(2042);
    expect(url.startsWith('data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(url)).toContain('<svg');
    expect(imageParDefaut(2043)).not.toBe(url);
  });
});

describe('progression', () => {
  it.each([
    [0, 2000, 1000, 0],
    [500, 2000, 1000, 0.5],
    [1000, 2000, 1000, 1],
    [1500, 2000, 1000, 1],
    [-50, 2000, 1000, 0],
    [0, 800, 1000, 1],
  ])('haut=%i total=%i fenetre=%i -> %d', (haut, total, fenetre, attendu) => {
    expect(progression(haut, total, fenetre)).toBe(attendu);
  });
});

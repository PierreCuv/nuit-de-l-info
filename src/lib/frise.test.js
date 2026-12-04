import { describe, it, expect } from 'vitest';
import { cartesFrise, imageParDefaut, indexCarteSuivante, nbColonnes, progression, texteProgression } from './frise.js';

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
    expect(carte.titre).toBe("Un Prosit aller qui termine à l'heure...");
    expect(carte.texte).toMatch(/^Après de longues années/);
    expect(carte.image).toBe(imageParDefaut(2030));
    expect(carte.alt).toBe(''); // image par défaut décorative
    expect(carte).not.toHaveProperty('falc');
  });

  it('transmet la version FALC quand la fiche en a une (au moins 3 fiches)', () => {
    const avecFalc = cartesFrise().filter((c) => c.falc);
    expect(avecFalc.length).toBeGreaterThanOrEqual(3);
    expect(cartesFrise(2031, 2031)[0].falc).toMatch(/^En 2031/);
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

describe('indexCarteSuivante', () => {
  it.each([
    [5, 'ArrowRight', 6],
    [5, 'ArrowLeft', 4],
    [5, 'ArrowDown', 7],
    [5, 'ArrowUp', 3],
    [20, 'ArrowRight', 20],
    [0, 'ArrowLeft', 0],
    [19, 'ArrowDown', 20],
    [20, 'ArrowDown', 20],
    [1, 'ArrowUp', 0],
    [-1, 'ArrowRight', 0],
    [-1, 'ArrowDown', 0],
    [-1, 'ArrowLeft', 20],
    [-1, 'ArrowUp', 20],
  ])('index=%i touche=%s -> %i', (index, touche, attendu) => {
    expect(indexCarteSuivante(index, touche, 21)).toBe(attendu);
  });

  it('ignore les autres touches et les listes vides', () => {
    expect(indexCarteSuivante(3, 'Enter', 21)).toBeNull();
    expect(indexCarteSuivante(-1, 'ArrowRight', 0)).toBeNull();
  });
});

describe('indexCarteSuivante selon les colonnes', () => {
  it('↑/↓ sautent du nombre de colonnes affichées', () => {
    expect(indexCarteSuivante(5, 'ArrowDown', 21, 1)).toBe(6);
    expect(indexCarteSuivante(5, 'ArrowUp', 21, 1)).toBe(4);
    expect(indexCarteSuivante(5, 'ArrowDown', 21, 2)).toBe(7);
    expect(indexCarteSuivante(5, 'ArrowRight', 21, 1)).toBe(6);
  });
});

describe('nbColonnes', () => {
  it.each([
    [[10, 300, 10, 300], 2],
    [[40, 40, 40], 1],
    [[10, 300], 2],
    [[10], 1],
    [[], 1],
  ])('%j -> %i', (gauches, attendu) => {
    expect(nbColonnes(gauches)).toBe(attendu);
  });
});

describe('texteProgression', () => {
  it("annonce la position ou le nombre d'œuvres", () => {
    expect(texteProgression(2, 21)).toBe('Œuvre 3 sur 21');
    expect(texteProgression(-1, 21)).toBe('21 œuvres à découvrir');
  });
});

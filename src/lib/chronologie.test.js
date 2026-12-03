import { describe, it, expect } from 'vitest';
import {
  epoqueDe, validerFiche, trierFiches, slugifier, creerFiche,
} from './chronologie.js';

const fiche = (extra = {}) => ({
  titre: 'Un titre', annee: 2030, categorie: 'espace', qui: 'Un collectif',
  histoire: 'Une histoire.', pourquoi: 'Parce que.', ...extra,
});

describe('epoqueDe', () => {
  it('2026 est réel, 2027 est fiction', () => {
    expect(epoqueDe(2026)).toBe('reel');
    expect(epoqueDe(2027)).toBe('fiction');
  });
});

describe('validerFiche', () => {
  it('accepte une fiche complète', () => {
    expect(validerFiche(fiche())).toEqual([]);
  });

  it('signale les champs texte manquants ou vides', () => {
    expect(validerFiche(fiche({ titre: ' ', histoire: undefined }))).toEqual(['titre manquant', 'histoire manquant']);
  });

  it('refuse une année hors de 2026-2046 ou non entière', () => {
    expect(validerFiche(fiche({ annee: 2050 }))).toHaveLength(1);
    expect(validerFiche(fiche({ annee: 2030.5 }))).toHaveLength(1);
    expect(validerFiche(fiche({ annee: '2030' }))).toHaveLength(1);
  });

  it('refuse une catégorie inconnue, y compris une clé du prototype', () => {
    expect(validerFiche(fiche({ categorie: 'magie' }))[0]).toContain('categorie inconnue');
    expect(validerFiche(fiche({ categorie: 'toString' }))[0]).toContain('categorie inconnue');
  });

  it('accepte une version FALC seulement si c’est un texte non vide', () => {
    expect(validerFiche(fiche({ falc: 'Un texte simple.' }))).toEqual([]);
    expect(validerFiche(fiche({ falc: ' ' }))).toEqual(['falc doit être un texte non vide']);
    expect(validerFiche(fiche({ falc: 3 }))).toEqual(['falc doit être un texte non vide']);
  });

  it('accepte seulement une source http(s)', () => {
    expect(validerFiche(fiche({ source: 'javascript:alert(1)' }))).toEqual(['source doit être une URL http(s)']);
    expect(validerFiche(fiche({ source: 'http://exemple.org' }))).toEqual([]);
  });

  it('exige une source pour le réel seulement', () => {
    expect(validerFiche(fiche({ annee: 2026 }))).toEqual(['source obligatoire pour un événement réel']);
    expect(validerFiche(fiche({ annee: 2026, source: 'https://exemple.org' }))).toEqual([]);
  });

  it('ne plante pas sur une valeur vide', () => {
    expect(validerFiche(undefined).length).toBeGreaterThan(0);
  });
});

describe('trierFiches', () => {
  const desordre = [fiche({ titre: 'B', annee: 2040 }), fiche({ titre: 'A', annee: 2040 }), fiche({ titre: 'C', annee: 2031 })];

  it('trie par année puis par titre, sans modifier l\'entrée', () => {
    expect(trierFiches(desordre).map((f) => f.titre)).toEqual(['C', 'A', 'B']);
    expect(desordre[0].titre).toBe('B');
  });
});

describe('slugifier', () => {
  it('retire accents, ponctuation et tirets en bord', () => {
    expect(slugifier('Fusion à Brest !')).toBe('fusion-a-brest');
    expect(slugifier("L'été des 3 soleils")).toBe('l-ete-des-3-soleils');
  });
});

describe('creerFiche', () => {
  it('produit le nom de fichier et convertit l\'année', () => {
    const { nom, contenu } = creerFiche(fiche({ annee: '2033', titre: 'Le Grand Départ' }));
    expect(nom).toBe('2033-le-grand-depart.json');
    expect(contenu.annee).toBe(2033);
  });

  it('retire les champs optionnels vides', () => {
    const { contenu } = creerFiche(fiche({ source: '', alt: '' }));
    expect(contenu).not.toHaveProperty('source');
    expect(contenu).not.toHaveProperty('alt');
  });

  it('refuse un titre qui donnerait un nom de fichier vide', () => {
    expect(() => creerFiche(fiche({ titre: '!!!' }))).toThrow('titre sans lettre ni chiffre');
  });

  it('lève une erreur lisible si la fiche est invalide', () => {
    expect(() => creerFiche(fiche({ annee: 1999 }))).toThrow('annee');
  });
});

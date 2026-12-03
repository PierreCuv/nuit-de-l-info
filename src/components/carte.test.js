// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { creerCarte } from './carte.js';

const base = { annee: 2031, titre: 'Titre', texte: 'Texte', image: 'img.svg', alt: 'Alt' };

describe('creerCarte', () => {
  it('pose l’année sur l’axe et affiche la carte', () => {
    const li = creerCarte(base);
    expect(li.tagName).toBe('LI');
    expect(li.querySelector('.etape__annee').textContent).toBe('2031');
    const carte = li.querySelector('.carte');
    expect(carte.tabIndex).toBe(0);
    expect(carte.getAttribute('aria-labelledby')).toBe('carte-2031');
    expect(carte.querySelector('img').alt).toBe('Alt');
    expect(carte.querySelector('.carte__annee').textContent).toBe('2031');
    expect(carte.querySelector('h2').textContent).toBe('Titre');
  });

  it('ajoute le badge Fiction seulement si demandé', () => {
    expect(creerCarte(base).querySelector('.carte__fiction')).toBeNull();
    expect(creerCarte({ ...base, fiction: true }).querySelector('.carte__fiction').textContent).toBe('Fiction');
  });

  it('n’interprète pas le HTML du texte', () => {
    const li = creerCarte({ ...base, texte: '<b>x</b>' });
    expect(li.querySelector('b')).toBeNull();
  });
});

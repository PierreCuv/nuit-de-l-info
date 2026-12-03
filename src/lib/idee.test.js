import { describe, it, expect } from 'vitest';
import { validerIdee, urlIdee, DEPOT, TITRE_MAX, DESCRIPTION_MAX } from './idee.js';

const valide = { annee: '2050', titre: 'Le vélo volant', description: 'Un vélo qui décolle sur les pistes cyclables.' };

describe('validerIdee', () => {
  it('accepte une idée complète', () => {
    expect(validerIdee(valide)).toEqual({});
  });

  it.each(['', '2026', '2046', '1999', '-2050', 'abc', '2050.5', '0x7FF', '10000', '99999', '20 50'])(
    'refuse l\'année « %s » (impossible)',
    (annee) => {
      expect(validerIdee({ ...valide, annee })).toHaveProperty('annee');
    },
  );

  it.each(['2047', '2100', ' 2500 ', '9999', 2060])('accepte l\'année « %s » (après 2046)', (annee) => {
    expect(validerIdee({ ...valide, annee })).toEqual({});
  });

  it('refuse un titre vide ou trop long', () => {
    expect(validerIdee({ ...valide, titre: '   ' })).toHaveProperty('titre');
    expect(validerIdee({ ...valide, titre: 'x'.repeat(TITRE_MAX + 1) })).toHaveProperty('titre');
    expect(validerIdee({ ...valide, titre: 'x'.repeat(TITRE_MAX) })).toEqual({});
  });

  it('refuse une description trop courte ou trop longue', () => {
    expect(validerIdee({ ...valide, description: 'court' })).toHaveProperty('description');
    expect(validerIdee({ ...valide, description: 'x'.repeat(DESCRIPTION_MAX + 1) })).toHaveProperty('description');
  });

  it('signale plusieurs erreurs à la fois, en texte', () => {
    const erreurs = validerIdee({ annee: '', titre: '', description: '' });
    expect(Object.keys(erreurs)).toEqual(['annee', 'titre', 'description']);
    for (const message of Object.values(erreurs)) expect(message).toMatch(/\.$/);
  });
});

describe('urlIdee', () => {
  it('pointe vers une nouvelle issue du dépôt, déjà remplie', () => {
    const url = new URL(urlIdee(valide));
    expect(url.origin + url.pathname).toBe(`https://github.com/${DEPOT}/issues/new`);
    expect(url.searchParams.get('title')).toBe('Idée d\'événement 2050 : Le vélo volant');
    expect(url.searchParams.get('body')).toContain('Un vélo qui décolle');
    expect(url.searchParams.get('body')).toContain('Année : 2050 (fiction)');
  });

  it('encode correctement les caractères spéciaux', () => {
    const url = new URL(urlIdee({ ...valide, titre: 'A&B #1 ?', description: 'x=1&y=2 & plus encore' }));
    expect(url.searchParams.get('title')).toContain('A&B #1 ?');
    expect(url.searchParams.get('body')).toContain('x=1&y=2 & plus encore');
  });
});

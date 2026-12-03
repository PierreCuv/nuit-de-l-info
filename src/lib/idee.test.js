import { describe, it, expect } from 'vitest';
import { validerIdee, urlIdee, DEPOT, TITRE_MAX, DESCRIPTION_MAX } from './idee.js';

const valide = { annee: '2035', titre: 'Le vélo volant', description: 'Un vélo qui décolle sur les pistes cyclables.' };

describe('validerIdee', () => {
  it('accepte une idée complète', () => {
    expect(validerIdee(valide)).toEqual({});
  });

  it.each(['', '2026', '2047', 'abc', '2035.5'])('refuse l\'année « %s »', (annee) => {
    expect(validerIdee({ ...valide, annee })).toHaveProperty('annee');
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
    expect(url.searchParams.get('title')).toBe('Idée d\'événement 2035 : Le vélo volant');
    expect(url.searchParams.get('body')).toContain('Un vélo qui décolle');
    expect(url.searchParams.get('body')).toContain('Année : 2035 (fiction)');
  });

  it('encode correctement les caractères spéciaux', () => {
    const url = new URL(urlIdee({ ...valide, titre: 'A&B #1 ?', description: 'x=1&y=2 & plus encore' }));
    expect(url.searchParams.get('title')).toContain('A&B #1 ?');
    expect(url.searchParams.get('body')).toContain('x=1&y=2 & plus encore');
  });
});

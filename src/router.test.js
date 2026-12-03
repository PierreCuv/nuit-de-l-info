import { describe, it, expect } from 'vitest';
import { lireRoute } from './router.js';

describe('lireRoute', () => {
  it.each([
    ['', { page: 'hall' }],
    ['#/', { page: 'hall' }],
    ['#/plan', { page: 'plan' }],
    ['#/frise', { page: 'frise' }],
    ['#/hall', { page: 'introuvable' }],
    ['#/salle/espace', { page: 'salle', id: 'espace' }],
    ['#/salle', { page: 'introuvable' }],
    ['#/nimporte/quoi/la', { page: 'introuvable' }],
  ])('%s', (hash, attendu) => {
    expect(lireRoute(hash)).toEqual(attendu);
  });
});

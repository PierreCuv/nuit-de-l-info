// @vitest-environment happy-dom
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { construirePage } from './page.js';

const reelle = { titre: 'Un fait', annee: 2026, categorie: 'espace', qui: 'Des gens', histoire: 'h', pourquoi: 'p', source: 'https://exemple.org' };
const future = { titre: 'Un rêve', annee: 2031, categorie: 'energie', qui: 'Un collectif', histoire: 'h', pourquoi: 'p' };

function monter(fiches) {
  const racine = document.createElement('div');
  racine.append(...construirePage(fiches));
  return racine;
}

describe('construirePage', () => {
  it('a un seul h1 et une section par année avec une ancre', () => {
    const page = monter([reelle, future]);
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('#an-2026')).not.toBeNull();
    expect(page.querySelector('#an-2031')).not.toBeNull();
  });

  it('la navigation pointe vers chaque année', () => {
    const liens = [...monter([reelle, future]).querySelectorAll('nav a')].map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['#an-2026', '#an-2031']);
  });

  it('une fiche fiction est étiquetée en texte, une fiche réelle porte sa source', () => {
    const page = monter([reelle, future]);
    expect(page.querySelector('.fiche.fiction').textContent).toContain('Fiction');
    expect(page.querySelector('.fiche.fiction a')).toBeNull();
    expect(page.querySelector('.fiche.reel a').getAttribute('href')).toBe('https://exemple.org');
  });

  it('n\'interprète jamais le texte comme du HTML', () => {
    const page = monter([{ ...future, titre: '<img src=x onerror=alert(1)>' }]);
    expect(page.querySelector('img')).toBeNull();
    expect(page.querySelector('h3').textContent).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('main (page déroulante)', () => {
  beforeAll(async () => {
    document.body.innerHTML = '<main id="contenu"></main>';
    await import('./main.js');
    await vi.waitFor(() => expect(document.querySelector('h1')).not.toBeNull(), { timeout: 5000 });
  });

  it('affiche la frise construite à partir de data/frise', () => {
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelectorAll('.annee').length).toBeGreaterThan(10);
  });
});

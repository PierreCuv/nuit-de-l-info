// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { afficherFrise, suivreProgression } from './main.js';

describe('suivreProgression', () => {
  it('met à jour --progression au chargement et au défilement', () => {
    const barre = document.createElement('div');
    suivreProgression(barre);
    expect(barre.style.getPropertyValue('--progression')).not.toBe('');
    barre.style.removeProperty('--progression');
    dispatchEvent(new Event('scroll'));
    expect(barre.style.getPropertyValue('--progression')).not.toBe('');
  });
});

describe('afficherFrise', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('affiche 21 étapes, toutes visibles sans IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const ol = document.createElement('ol');
    afficherFrise(ol);
    expect(ol.children).toHaveLength(21);
    expect(ol.querySelectorAll('.visible')).toHaveLength(21);
  });

  it('révèle une étape quand elle entre dans la vue', () => {
    let rappel;
    const observe = vi.fn();
    const unobserve = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb) { rappel = cb; }
        observe = observe;
        unobserve = unobserve;
      },
    );
    const ol = document.createElement('ol');
    afficherFrise(ol);
    expect(observe).toHaveBeenCalledTimes(21);

    const [premiere, seconde] = ol.children;
    const vues = [];
    ol.addEventListener('visible', (ev) => vues.push(ev.target));
    rappel([{ isIntersecting: true, target: premiere }, { isIntersecting: false, target: seconde }]);
    expect(premiere.classList.contains('visible')).toBe(true);
    expect(seconde.classList.contains('visible')).toBe(false);
    expect(unobserve).toHaveBeenCalledWith(premiere);
    expect(vues).toEqual([premiere]); // les souvenirs écoutent cet événement
  });
});

describe('chargement de la page', () => {
  it('monte la frise et la barre de visite guidée quand #frise existe', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    document.body.innerHTML = '<ol id="frise"></ol>';
    vi.resetModules();
    await import('./main.js');
    expect(document.querySelectorAll('#frise .carte')).toHaveLength(21);
    expect(document.querySelector('nav.visite')?.nextElementSibling?.id).toBe('frise');
    expect(document.querySelector('nav.visite .souvenirs__compteur')).not.toBeNull();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it('monte le chatbot et la mascotte Pete quand #contenu existe', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    document.body.innerHTML = '<main id="contenu"><ol id="frise"></ol></main>';
    vi.resetModules();
    await import('./main.js');
    expect(document.querySelector('.detective-lanceur')).not.toBeNull();
    expect(document.querySelector('.mascotte')).not.toBeNull();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });
});

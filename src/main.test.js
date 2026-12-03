// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { afficherFrise, naviguerAuClavier, suivreProgression } from './main.js';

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
    rappel([{ isIntersecting: true, target: premiere }, { isIntersecting: false, target: seconde }]);
    expect(premiere.classList.contains('visible')).toBe(true);
    expect(seconde.classList.contains('visible')).toBe(false);
    expect(unobserve).toHaveBeenCalledWith(premiere);
  });
});

describe('naviguerAuClavier', () => {
  it('déplace le focus avec les flèches : ±1 an en horizontal, ±2 ans en vertical', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const ol = document.createElement('ol');
    document.body.append(ol);
    afficherFrise(ol);
    naviguerAuClavier(ol);
    const cartes = [...ol.querySelectorAll('.carte')];
    const appuyer = (key) => {
      const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      return ev;
    };

    expect(appuyer('ArrowRight').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(cartes[0]); // 2026
    appuyer('ArrowRight');
    expect(document.activeElement).toBe(cartes[1]); // 2027
    appuyer('ArrowDown');
    expect(document.activeElement).toBe(cartes[3]); // 2029, même côté que 2027
    appuyer('ArrowUp');
    expect(document.activeElement).toBe(cartes[1]);
    appuyer('ArrowLeft');
    expect(document.activeElement).toBe(cartes[0]);
    appuyer('ArrowLeft');
    expect(document.activeElement).toBe(cartes[0]); // butée à 2026
    expect(appuyer('Enter').defaultPrevented).toBe(false);
    ol.remove();
    vi.unstubAllGlobals();
  });
});

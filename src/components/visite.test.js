// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { afficherFrise } from '../main.js';
import { installerVisite, naviguerAuClavier } from './visite.js';

const monter = (avecVisite = true) => {
  vi.stubGlobal('IntersectionObserver', undefined);
  const ol = document.createElement('ol');
  document.body.append(ol);
  afficherFrise(ol);
  const barre = avecVisite ? installerVisite(ol) : (naviguerAuClavier(ol), null);
  return { ol, barre, cartes: [...ol.querySelectorAll('.carte')] };
};

const appuyer = (cible, key, options = {}) => {
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  cible.dispatchEvent(ev);
  return ev;
};

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('installerVisite', () => {
  it('Précédent / Suivant déplacent le focus, annoncent la progression et se désactivent aux bornes', () => {
    const { barre, cartes } = monter();
    const [prec, suiv] = barre.querySelectorAll('button');
    const statut = barre.querySelector('[aria-live="polite"]');

    expect(barre.getAttribute('aria-label')).toBe('Visite guidée');
    expect(statut.textContent).toBe('21 œuvres à découvrir');
    expect(prec.disabled).toBe(true);
    expect(suiv.disabled).toBe(false);

    suiv.click();
    expect(document.activeElement).toBe(cartes[0]);
    expect(statut.textContent).toBe('Œuvre 1 sur 21');
    expect(prec.disabled).toBe(true);

    suiv.click();
    expect(document.activeElement).toBe(cartes[1]);
    expect(statut.textContent).toBe('Œuvre 2 sur 21');
    expect(prec.disabled).toBe(false);

    cartes[20].focus();
    expect(statut.textContent).toBe('Œuvre 21 sur 21');
    expect(suiv.disabled).toBe(true);

    prec.click();
    expect(document.activeElement).toBe(cartes[19]);
    expect(suiv.disabled).toBe(false);
  });

  it('défile en douceur, sauf si le visiteur réduit les animations', () => {
    const { barre, cartes } = monter();
    const suiv = barre.querySelectorAll('button')[1];
    const vu = vi.fn();
    cartes[0].scrollIntoView = vu;
    suiv.click();
    expect(vu).toHaveBeenLastCalledWith({ block: 'center', behavior: 'smooth' });

    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    cartes[0].blur();
    cartes[1].scrollIntoView = vu;
    suiv.click();
    expect(vu).toHaveBeenLastCalledWith({ block: 'center', behavior: 'auto' });
  });
});

describe('naviguerAuClavier', () => {
  it('flèches depuis une carte : ±1 an, ↑/↓ = une colonne (1 colonne ici), butée aux extrémités', () => {
    const { cartes } = monter(false);
    cartes[0].focus();
    expect(appuyer(cartes[0], 'ArrowRight').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(cartes[1]);
    appuyer(cartes[1], 'ArrowDown');
    expect(document.activeElement).toBe(cartes[2]);
    appuyer(cartes[2], 'ArrowUp');
    appuyer(cartes[1], 'ArrowLeft');
    expect(document.activeElement).toBe(cartes[0]);
    appuyer(cartes[0], 'ArrowLeft');
    expect(document.activeElement).toBe(cartes[0]);
    expect(appuyer(cartes[0], 'Enter').defaultPrevented).toBe(false);
  });

  it('↑/↓ sautent de deux ans quand les cartes sont en quinconce', () => {
    const { cartes } = monter(false);
    cartes.forEach((c, i) => Object.defineProperty(c, 'offsetLeft', { value: i % 2 ? 600 : 0 }));
    cartes[1].focus();
    appuyer(cartes[1], 'ArrowDown');
    expect(document.activeElement).toBe(cartes[3]);
  });

  it('laisse les flèches tranquilles hors des cartes, avec un modificateur, dans un champ ou sous une modale', () => {
    const { ol, cartes } = monter(false);
    expect(appuyer(document.body, 'ArrowDown').defaultPrevented).toBe(false);
    expect(appuyer(ol, 'ArrowDown').defaultPrevented).toBe(false);

    cartes[0].focus();
    expect(appuyer(cartes[0], 'ArrowRight', { shiftKey: true }).defaultPrevented).toBe(false);

    const champ = document.createElement('input');
    cartes[0].append(champ);
    expect(appuyer(champ, 'ArrowRight').defaultPrevented).toBe(false);

    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    expect(appuyer(cartes[0], 'ArrowRight').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(cartes[0]);
  });
});

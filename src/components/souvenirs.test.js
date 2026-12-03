// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { afficherFrise } from '../main.js';
import { installerSouvenirs } from './souvenirs.js';
import { CLE } from '../lib/souvenirs.js';

const monter = (hote) => {
  vi.stubGlobal('IntersectionObserver', undefined);
  const ol = document.createElement('ol');
  document.body.append(ol);
  afficherFrise(ol);
  const souvenirs = installerSouvenirs(ol, hote);
  const etape = (annee) => ol.querySelector(`[data-annee="${annee}"]`);
  const compteur = document.querySelector('.souvenirs__compteur');
  const bascule = document.querySelector('.souvenirs__bascule');
  return { ol, souvenirs, etape, compteur, bascule };
};

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('installerSouvenirs', () => {
  it('efface les 20 cartes de fiction, pas 2026, sans toucher au texte', () => {
    const { ol, etape, compteur } = monter();
    expect(ol.querySelectorAll('.effacee')).toHaveLength(20);
    expect(etape(2026).classList.contains('effacee')).toBe(false);
    expect(etape(2027).querySelector('h2').textContent).not.toBe('');
    expect(compteur.getAttribute('aria-live')).toBe('polite');
    expect(compteur.textContent).toBe('Souvenirs restaurés : 0 / 20');
    expect(compteur.parentElement.nextElementSibling).toBe(ol);
  });

  it('restaure une carte vue, focalisée ou cliquée, et mémorise la progression', () => {
    const { etape, compteur } = monter();
    etape(2027).dispatchEvent(new Event('visible', { bubbles: true }));
    etape(2028).querySelector('.carte').focus();
    etape(2029).querySelector('h2').click();
    etape(2026).querySelector('.carte').focus(); // réel : rien à restaurer
    etape(2027).querySelector('.carte').focus(); // déjà restaurée : pas de doublon
    etape(2030).classList.add('etape--verrouillee');
    etape(2030).querySelector('.carte').focus(); // verrouillée par le casino : pas encore

    for (const a of [2027, 2028, 2029]) expect(etape(a).classList.contains('effacee')).toBe(false);
    expect(compteur.textContent).toBe('Souvenirs restaurés : 3 / 20');
    expect(JSON.parse(localStorage.getItem(CLE)).restaures).toEqual([2027, 2028, 2029]);
  });

  it('reprend la progression sauvegardée, même si la valeur est corrompue', () => {
    localStorage.setItem(CLE, '{"restaures":[2030,2031],"effet":true}');
    let m = monter();
    expect(m.etape(2030).classList.contains('effacee')).toBe(false);
    expect(m.compteur.textContent).toBe('Souvenirs restaurés : 2 / 20');
    document.body.replaceChildren();

    localStorage.setItem(CLE, '{oups');
    m = monter();
    expect(m.compteur.textContent).toBe('Souvenirs restaurés : 0 / 20');
  });

  it('le bouton désactive puis réactive l’effet, préférence mémorisée', () => {
    const { ol, bascule } = monter();
    expect(bascule.textContent).toBe("Désactiver l'effet");
    bascule.click();
    expect(ol.classList.contains('souvenirs-off')).toBe(true);
    expect(bascule.textContent).toBe("Réactiver l'effet");
    expect(JSON.parse(localStorage.getItem(CLE)).effet).toBe(false);
    document.body.replaceChildren();

    const m = monter();
    expect(m.ol.classList.contains('souvenirs-off')).toBe(true);
    m.bascule.click();
    expect(m.ol.classList.contains('souvenirs-off')).toBe(false);
  });

  it('fonctionne sans localStorage (accès refusé)', () => {
    vi.stubGlobal('localStorage', undefined);
    const { etape, compteur } = monter();
    etape(2040).querySelector('.carte').focus();
    expect(compteur.textContent).toBe('Souvenirs restaurés : 1 / 20');
  });

  it('se pose dans l’hôte donné et se nettoie à la fermeture', () => {
    const hote = document.createElement('nav');
    document.body.append(hote);
    const { souvenirs, etape, compteur } = monter(hote);
    expect(hote.contains(compteur)).toBe(true);
    souvenirs.fermer();
    expect(document.querySelector('.souvenirs')).toBeNull();
    etape(2035).querySelector('.carte').focus();
    expect(etape(2035).classList.contains('effacee')).toBe(true);
  });
});

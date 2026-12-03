// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { boitePseudo, peint, photographier, photographierPseudo } from './casse-site-photo.js';

// Style calculé minimal : l'élément et ses pseudo-éléments ont chacun le leur.
const style = (s) => ({ backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', visibility: 'visible', display: 'block',
  position: 'static', overflowX: 'visible', overflowY: 'visible', borderLeftWidth: '0px', content: 'none', transform: 'none', ...s });

function fauxContexte(journal) {
  return new Proxy({}, {
    get: (_, nom) => (...args) => {
      journal.push([nom, ...args]);
      if (nom === 'createLinearGradient') return { addColorStop: (o, c) => journal.push(['stop', o, c]) };
      return undefined;
    },
    set: (_, nom, v) => journal.push(['=', nom, v]),
  });
}

describe('casse-site-photo', () => {
  let journal;
  afterEach(() => vi.restoreAllMocks());

  function preparer(styles) {
    journal = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => fauxContexte(journal));
    vi.spyOn(window, 'getComputedStyle').mockImplementation((n, p) => style(styles[(p ?? '') + n.id] ?? {}));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50, width: 200, height: 400, right: 300, bottom: 450 });
    document.body.innerHTML = '<ol id="frise"></ol>';
    return document.getElementById('frise');
  }

  it('peint : couleur opaque ou dégradé, pas transparent', () => {
    expect(peint(style({}))).toBe(false);
    expect(peint(style({ backgroundColor: 'rgb(200, 2, 3)' }))).toBe(true);
    expect(peint(style({ backgroundImage: 'linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))' }))).toBe(true);
    // Fond presque de la couleur de la page (ici noire) ou dégradé radial (ciel étoilé) : rien à casser.
    expect(peint(style({ backgroundColor: 'rgba(10, 29, 30, 0.85)' }))).toBe(false);
    expect(peint(style({ backgroundImage: 'radial-gradient(rgb(255, 255, 255), rgb(0, 0, 0))' }))).toBe(false);
  });

  it('boitePseudo : le trait de la frise (absolu, centré par translate) est placé à l’écran', () => {
    const frise = preparer({
      frise: { position: 'relative', borderLeftWidth: '0px' },
      '::beforefrise': { content: '""', position: 'absolute', left: '100px', top: '-32px', width: '4px', height: '400px',
        backgroundColor: 'rgb(255, 212, 92)', transform: 'matrix(1, 0, 0, 1, -2, 0)' },
    });
    expect(boitePseudo(frise, 'before')).toEqual({ left: 198, top: 18, width: 4, height: 400, right: 202, bottom: 418 });
    expect(boitePseudo(frise, 'after')).toBeNull(); // pas de contenu
  });

  it('boitePseudo : rien si l’hôte n’est pas positionné ou si le pseudo n’est pas peint', () => {
    const frise = preparer({
      '::beforefrise': { content: '""', position: 'absolute', width: '4px', height: '4px', backgroundColor: 'red' },
      '::afterfrise': { content: '""', position: 'absolute', width: '4px', height: '4px' },
    });
    expect(boitePseudo(frise, 'before')).toBeNull();
    preparer({ frise: { position: 'relative' }, '::afterfrise': { content: '""', position: 'absolute', width: '4px', height: '4px' } });
    expect(boitePseudo(document.getElementById('frise'), 'after')).toBeNull();
  });

  it('un fond en dégradé devient un dégradé du canvas, avec ses couleurs', () => {
    const frise = preparer({ frise: { backgroundImage: 'linear-gradient(160deg, rgb(210, 20, 30), rgb(40, 250, 60))' } });
    photographier(frise, { x: 100, y: 50, l: 200, h: 400 }, 1);
    expect(journal.some(([nom]) => nom === 'createLinearGradient')).toBe(true);
    expect(journal.filter(([nom]) => nom === 'stop').map(([, o, c]) => [o, c])).toEqual([[0, 'rgb(210, 20, 30)'], [1, 'rgb(40, 250, 60)']]);
  });

  it('les pseudo-éléments peints sont dessinés avec leur hôte, sauf s’ils sont déjà cassés à part', () => {
    const styles = {
      frise: { position: 'relative' },
      '::beforefrise': { content: '""', position: 'absolute', width: '4px', height: '40px', backgroundColor: 'rgb(250, 9, 9)' },
    };
    const frise = preparer(styles);
    photographier(frise, { x: 100, y: 50, l: 200, h: 400 }, 1);
    expect(journal).toContainEqual(['=', 'fillStyle', 'rgb(250, 9, 9)']);
    journal.length = 0;
    frise.dataset.casseCache = 'before';
    photographier(frise, { x: 100, y: 50, l: 200, h: 400 }, 1);
    expect(journal).not.toContainEqual(['=', 'fillStyle', 'rgb(250, 9, 9)']);
    journal.length = 0;
    photographierPseudo(frise, 'before', { x: 100, y: 50, l: 4, h: 40 }, 2);
    expect(journal).toContainEqual(['scale', 2, 2]);
  });

  it('bordure gauche, images, canvas et texte rogné', () => {
    preparer({ frise: { borderLeftWidth: '6px', borderLeftStyle: 'solid', borderLeftColor: 'rgb(255, 212, 92)', overflowY: 'hidden' } });
    const frise = document.getElementById('frise');
    frise.innerHTML = '<img id="i"><canvas id="c"></canvas>Bonjour';
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 0, top: 0, height: 16 }) });
    photographier(frise, { x: 100, y: 50, l: 200, h: 400 }, 1);
    expect(journal).toContainEqual(['fillRect', 100, 50, 6, 400]);
    expect(journal.filter(([nom]) => nom === 'drawImage')).toHaveLength(2);
    expect(journal).toContainEqual(['clip']);
    expect(journal.some(([nom, mot]) => nom === 'fillText' && mot === 'Bonjour')).toBe(true);
  });
});

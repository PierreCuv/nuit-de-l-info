// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { activerCasseSite } from './casse-site.js';

// happy-dom n'a pas de canvas : un faux contexte 2D suffit pour tester le branchement au DOM.
function fauxContexte(canvas) {
  return new Proxy({}, {
    get(_, nom) {
      if (nom === 'getImageData' || nom === 'createImageData') {
        return (a, b, l = a, h = b) => {
          const data = new Uint8ClampedArray((nom === 'getImageData' ? canvas.width * canvas.height : l * h) * 4);
          if (nom === 'getImageData') data.fill(255); // pixels opaques : tout donne du sable
          return { data };
        };
      }
      if (nom === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: () => true,
  });
}

describe('casse-site : mode démolition', () => {
  let quitter;
  let rappel;
  let bouton;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function () { return fauxContexte(this); });
    vi.stubGlobal('requestAnimationFrame', vi.fn((f) => { rappel = f; return 1; }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    document.body.innerHTML = '<button id="lanceur" data-casse-site-ignorer>Casser</button><main><h1>Titre</h1><p>Texte</p></main>';
    bouton = document.getElementById('lanceur');
    quitter = activerCasseSite({ retourFocus: bouton });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const barre = () => document.querySelector('[role="toolbar"]');
  const bouton_ = (texte) => [...barre().querySelectorAll('button')].find((b) => b.textContent.includes(texte));

  it('ajoute la toile, la barre d\'outils et démarre la boucle', () => {
    expect(document.querySelector('.casse-site-toile')).not.toBeNull();
    expect(barre().getAttribute('aria-label')).toBe('Outils de démolition');
    expect(document.activeElement).toBe(bouton_('Marteau'));
    expect(requestAnimationFrame).toHaveBeenCalled();
    quitter();
  });

  it('change d\'outil avec aria-pressed', () => {
    bouton_('Restaurer').click();
    expect(bouton_('Restaurer').getAttribute('aria-pressed')).toBe('true');
    expect(bouton_('Marteau').getAttribute('aria-pressed')).toBe('false');
    quitter();
  });

  it('quitter retire tout, arrête la boucle et rend le focus', () => {
    bouton_('Quitter').click();
    expect(document.querySelector('.casse-site-toile')).toBeNull();
    expect(barre()).toBeNull();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(document.activeElement).toBe(bouton);
  });

  it('Échap quitte le mode', () => {
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(barre()).toBeNull();
  });

  it('« Casser au hasard » annonce le résultat', () => {
    bouton_('hasard').click();
    expect(barre().querySelector('[aria-live]').textContent).toMatch(/cassé|Plus rien/);
    bouton_('Tout réparer').click();
    expect(barre().querySelector('[aria-live]').textContent).toContain('reconstruit');
    quitter();
    expect(document.querySelectorAll('[style*="hidden"]')).toHaveLength(0);
  });

  it('casse un élément, le fait tomber, le pulvérise puis le répare', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 16, top: 16, width: 64, height: 16 });
    vi.spyOn(document, 'createRange').mockReturnValue({ setStart() {}, setEnd() {}, getBoundingClientRect: () => ({ left: 16, top: 16, width: 30, height: 16 }) });
    const titre = document.querySelector('h1');
    document.elementFromPoint = () => titre;
    const toile = document.querySelector('.casse-site-toile');
    const cliquer = (x, y) => toile.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true }));
    const annonce = () => barre().querySelector('[aria-live]').textContent;

    cliquer(20, 20); // le marteau casse le titre
    expect(titre.style.visibility).toBe('hidden');
    expect(annonce()).toMatch(/Le titre cassé en \d+ briques/);

    for (let t = 0; t < 400; t++) rappel(t * 17); // ~7 s de jeu : tout est tombé au sol
    cliquer(20, innerHeight - 4);
    expect(annonce()).toBe('Brique pulvérisée en sable !');

    bouton_('Restaurer').click();
    cliquer(20, innerHeight - 4);
    expect(annonce()).toMatch(/morceaux retournent/);

    bouton_('Tout réparer').click();
    for (let t = 400; t < 800; t++) rappel(t * 17);
    expect(titre.style.visibility).toBe('');
    expect(annonce()).toBe('Un morceau du musée est réparé.');

    document.dispatchEvent(new Event('visibilitychange'));
    quitter();
  });
});

// @vitest-environment happy-dom
import { describe, it, expect, beforeAll } from 'vitest';

const attendreRendu = () => new Promise((r) => setTimeout(r, 0));

describe('main', () => {
  beforeAll(async () => {
    document.body.innerHTML = '<main id="contenu"></main>';
    location.hash = '';
    await import('./main.js');
    await attendreRendu();
  });

  it('affiche le hall au démarrage et met le focus sur le titre', () => {
    const h1 = document.querySelector('h1');
    expect(h1.textContent).toContain('2006');
    expect(document.activeElement).toBe(h1);
    expect(document.title).toContain('Musée 2046');
  });

  it('change de page quand le hash change', async () => {
    location.hash = '#/salle/espace';
    dispatchEvent(new HashChangeEvent('hashchange'));
    await attendreRendu();
    expect(document.querySelector('h1').textContent).toBe("Salle de l'Espace");
  });
});

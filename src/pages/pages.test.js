// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { hall } from './hall.js';
import { plan } from './plan.js';
import { salle } from './salle.js';
import { introuvable } from './introuvable.js';

const h1 = (noeuds) => noeuds.find((n) => n.tagName === 'H1').textContent;

describe('pages', () => {
  it('chaque page a un seul h1', async () => {
    for (const noeuds of [hall(), plan(), await salle('espace'), introuvable()]) {
      expect(noeuds.filter((n) => n.tagName === 'H1')).toHaveLength(1);
    }
  });

  it('le plan liste les salles avec un lien', () => {
    const liens = plan()[1].querySelectorAll('a');
    expect(liens.length).toBeGreaterThan(0);
    expect(liens[0].getAttribute('href')).toMatch(/^#\/salle\//);
  });

  it('une œuvre fiction est étiquetée en texte, pas seulement en couleur', async () => {
    const noeuds = await salle('espace');
    const fiction = noeuds.find((n) => n.classList?.contains('fiction'));
    expect(fiction.textContent).toContain('Fiction');
  });

  it('une salle inconnue affiche la page introuvable', async () => {
    expect(h1(await salle('nexiste-pas'))).toBe('Salle introuvable');
  });
});

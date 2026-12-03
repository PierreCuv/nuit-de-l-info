// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { hall } from './hall.js';
import { plan } from './plan.js';
import { salle } from './salle.js';
import { introuvable } from './introuvable.js';
import { frise } from './frise.js';

const h1 = (noeuds) => noeuds.find((n) => n.tagName === 'H1').textContent;

describe('pages', () => {
  it('chaque page a un seul h1', async () => {
    for (const noeuds of [hall(), plan(), await salle('espace'), introuvable(), await frise()]) {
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

  it("la frise : œuvres dans l'ordre, repère 2026 entre réel et fiction, liens vers les salles", async () => {
    const items = [...(await frise())[1].children];
    const annees = items.map((li) => Number(li.querySelector('time')?.textContent ?? 2026.5));
    expect(annees).toEqual([...annees].sort((a, b) => a - b));
    const repere = items.findIndex((li) => li.classList.contains('repere'));
    expect(items[repere].textContent).toContain("2026 : aujourd'hui");
    expect(items.slice(0, repere).every((li) => li.textContent.includes('Réel'))).toBe(true);
    expect(items.slice(repere + 1).every((li) => li.textContent.includes('Fiction'))).toBe(true);
    expect(items[0].querySelector('a').getAttribute('href')).toBe('#/salle/espace');
  });
});

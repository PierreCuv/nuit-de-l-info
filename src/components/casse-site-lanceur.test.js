// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { installerCasseSite } from './casse-site-lanceur.js';

describe('casse-site-lanceur', () => {
  it('ajoute un seul bouton « Casser » à chaque fenêtre, présente ou ajoutée plus tard', async () => {
    document.body.innerHTML = '<button id="nav">Casser le musée</button><dialog id="a"></dialog>';
    installerCasseSite(document.getElementById('nav'));
    expect(document.querySelectorAll('#a .casse-site-lanceur')).toHaveLength(1);
    const b = document.createElement('dialog');
    const enveloppe = document.createElement('div');
    enveloppe.append(document.createElement('dialog'));
    document.body.append(b, enveloppe);
    await new Promise((r) => setTimeout(r, 0)); // l'observateur passe après coup
    expect(b.querySelectorAll('.casse-site-lanceur')).toHaveLength(1);
    expect(enveloppe.querySelectorAll('.casse-site-lanceur')).toHaveLength(1);
    // Jamais deux fois, et le bouton ne se casse pas lui-même.
    installerCasseSite(null);
    expect(document.querySelectorAll('#a .casse-site-lanceur')).toHaveLength(1);
    expect(b.querySelector('.casse-site-lanceur').hasAttribute('data-casse-site-ignorer')).toBe(true);
  });

  it('le clic charge le jeu et le lance (puis Échap le quitte)', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, {
      get: (_, nom) => (nom === 'createImageData' ? (l, h) => ({ data: new Uint8ClampedArray(l * h * 4) }) : () => {}),
    }));
    vi.stubGlobal('requestAnimationFrame', () => 1);
    document.body.innerHTML = '<button id="nav">Casser le musée</button>';
    installerCasseSite(document.getElementById('nav'));
    document.getElementById('nav').click();
    await vi.waitFor(() => expect(document.querySelector('.casse-site-barre')).not.toBeNull());
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.querySelector('.casse-site-barre')).toBeNull();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});

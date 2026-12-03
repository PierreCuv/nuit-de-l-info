// @vitest-environment happy-dom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { installerDoom } from './doom.js';

const taper = (mot, cible = document.body) =>
  [...mot].forEach((key) => cible.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
const attendreRoute = () => new Promise((r) => setTimeout(r, 0));

describe('easter egg DOOM', () => {
  let doom;
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {})); // happy-dom ne charge pas les iframes
  afterEach(() => {
    doom?.retirer();
    vi.restoreAllMocks();
    history.replaceState(null, '', '/');
    document.body.replaceChildren();
  });

  it('« iddqd » ouvre la route secrète avec l’iframe du jeu, Quitter la retire', async () => {
    const bouton = document.body.appendChild(document.createElement('button'));
    bouton.focus();
    doom = installerDoom();
    expect(document.querySelector('iframe')).toBeNull(); // rien chargé avant
    taper('iddqd');
    await attendreRoute();
    expect(location.hash).toBe('#/iddqd');
    const iframe = document.querySelector('dialog.doom iframe');
    expect(iframe.getAttribute('src')).toBe('/doom/index.html');
    expect(document.querySelector('.doom-avertissement').textContent).toMatch(/jeu violent/);
    iframe.dispatchEvent(new Event('load'));
    document.querySelector('.doom-quitter').click();
    expect(document.querySelector('dialog.doom')).toBeNull();
    expect(location.hash).toBe('');
    expect(document.activeElement).toBe(bouton);
  });

  it('ignore la frappe dans un champ, ferme sur Échap (cancel) ou message de l’iframe', () => {
    doom = installerDoom();
    const champ = document.body.appendChild(document.createElement('input'));
    taper('iddqd', champ);
    expect(location.hash).toBe('');

    doom.ouvrir();
    doom.ouvrir(); // une seule fois
    expect(document.querySelectorAll('dialog.doom')).toHaveLength(1);
    document.querySelector('dialog.doom').dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(document.querySelector('dialog.doom')).toBeNull();

    doom.ouvrir();
    const iframe = document.querySelector('iframe');
    window.dispatchEvent(new MessageEvent('message', { data: 'doom:quitter', source: window }));
    expect(document.querySelector('iframe')).toBe(iframe); // source étrangère ignorée
    window.dispatchEvent(new MessageEvent('message', { data: 'doom:quitter', source: iframe.contentWindow }));
    expect(document.querySelector('iframe')).toBeNull();
    doom.fermer(); // déjà fermé : sans effet
  });

  it('ouvre directement sur #/iddqd et ferme quand la route change', async () => {
    history.replaceState(null, '', '/#/iddqd');
    doom = installerDoom();
    expect(document.querySelector('dialog.doom')).not.toBeNull();
    location.hash = '#contenu';
    await attendreRoute();
    expect(document.querySelector('dialog.doom')).toBeNull();
    expect(location.hash).toBe('#contenu');
  });

  it('l’événement musee:doom est annulé et ouvre DOOM', async () => {
    doom = installerDoom();
    const ev = new CustomEvent('musee:doom', { cancelable: true });
    document.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    await attendreRoute();
    expect(document.querySelector('dialog.doom iframe')).not.toBeNull();
  });
});

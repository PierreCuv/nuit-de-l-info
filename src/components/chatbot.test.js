// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { monterChatbot, interrogerDetective } from './chatbot.js';

describe('interrogerDetective', () => {
  it('retourne la réponse du serveur quand /api/chat répond OK', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Réponse LLM', soupcon: 64, termine: false, verdict: null, source: 'llm' }),
    });
    const res = await interrogerDetective([{ role: 'user', contenu: 'Salut' }], fetchMock, '/api/chat');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.message).toBe('Réponse LLM');
    expect(res.source).toBe('llm');
  });

  it('bascule sur le moteur local si /api/chat échoue ou est absent', async () => {
    const fetchEchec = vi.fn().mockRejectedValue(new Error('réseau coupé'));
    const res1 = await interrogerDetective([{ role: 'user', contenu: 'Salut' }], fetchEchec);
    expect(res1.source).toBe('simulation');

    const res2 = await interrogerDetective([{ role: 'user', contenu: 'Salut' }], null);
    expect(res2.source).toBe('simulation');
  });
});

describe('monterChatbot (UI accessible)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('monte le lanceur seul et crée la modale <dialog> à la demande au premier clic', () => {
    const instance = monterChatbot(document.body);
    expect(document.querySelector('.detective-lanceur')).not.toBeNull();
    expect(document.querySelector('dialog')).toBeNull();

    instance.lanceur.click();
    const dialog = document.querySelector('dialog');
    expect(dialog).not.toBeNull();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(instance.lanceur.getAttribute('aria-expanded')).toBe('true');

    // Vérifie accessibilité de base
    const log = dialog.querySelector('[role="log"]');
    expect(log.getAttribute('aria-live')).toBe('polite');
    const label = dialog.querySelector('label[for="detective-saisie"]');
    expect(label).not.toBeNull();
    expect(dialog.querySelector('.detective__quitter')).not.toBeNull();

    instance.detruire();
    expect(document.querySelector('.detective-lanceur')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('affiche une erreur textuelle si on soumet un message vide et échappe le HTML via textContent', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: '<script>alert("xss")</script> Bien tenté !',
        soupcon: 72,
        termine: false,
        verdict: null,
        source: 'llm',
      }),
    });

    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();

    const saisie = document.getElementById('detective-saisie');
    const formulaire = document.querySelector('.detective__formulaire');
    const erreur = document.querySelector('.detective__erreur');

    // Message vide -> erreur accessible
    formulaire.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(erreur.textContent).toContain('Écrivez au moins');
    expect(fetchMock).not.toHaveBeenCalled();

    // Message valide avec balises HTML -> rendu strictement en texte (zéro XSS)
    saisie.value = '<img src=x onerror=alert(1)> Bonjour';
    saisie.dispatchEvent(new Event('input'));
    expect(document.querySelector('.detective__label-ligne span').textContent).toBe('36 / 600');

    // Envoi par touche Entrée
    saisie.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(3));

    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelectorAll('.detective__texte')[1].textContent).toBe('<img src=x onerror=alert(1)> Bonjour');
    expect(document.querySelectorAll('.detective__texte')[2].textContent).toContain('Bien tenté');
    expect(document.querySelector('.detective__jauge-texte').textContent).toContain('72 %');

    instance.detruire();
  });

  it('affiche le verdict argumenté à la fin et permet de recommencer ou quitter (bouton + Échap)', async () => {
    let appel = 0;
    const fetchMock = vi.fn().mockImplementation(async () => {
      appel += 1;
      if (appel < 5) {
        return {
          ok: true,
          json: async () => ({
            message: `Question ${appel + 1}`,
            soupcon: 40,
            termine: false,
            verdict: null,
            source: 'llm',
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          message: 'Mon verdict est prêt !',
          soupcon: 25,
          termine: true,
          verdict: {
            decision: 'HUMAIN',
            confiance: 86,
            resume: 'Humain très probable.',
            indices: ['Humour spontané', 'Détails concrets'],
            doute: 'Une IA bien entraînée aurait pu imiter ce ton.',
          },
          source: 'llm',
        }),
      };
    });

    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();

    const saisie = document.getElementById('detective-saisie');
    const formulaire = document.querySelector('.detective__formulaire');

    for (let i = 1; i <= 5; i++) {
      saisie.value = `Réponse humaine numéro ${i}`;
      formulaire.dispatchEvent(new Event('submit', { cancelable: true }));
      await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1 + i * 2));
    }

    await vi.waitFor(() => expect(document.querySelector('.detective__verdict')).not.toBeNull());
    expect(document.querySelector('.detective__verdict-badge').textContent).toBe('Humain confirmé');
    expect(document.querySelector('.detective__verdict-confiance').textContent).toBe('Confiance : 86 %');
    expect(document.querySelectorAll('.detective__verdict-indices li')).toHaveLength(2);
    expect(document.querySelector('.detective__verdict-doute').textContent).toContain('IA bien entraînée');
    expect(formulaire.hidden).toBe(true);

    // Recommencer réinitialise la partie
    document.querySelector('.detective__recommencer').click();
    expect(document.querySelector('.detective__verdict')).toBeNull();
    expect(formulaire.hidden).toBe(false);
    expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1);

    // Quitter via Échap (événement cancel) puis réouverture repart sur une partie neuve
    const dialog = document.querySelector('dialog');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(instance.lanceur.getAttribute('aria-expanded')).toBe('false');

    instance.ouvrir();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1);

    // Quitter via le bouton Quitter
    document.querySelector('.detective__quitter').click();
    expect(dialog.hasAttribute('open')).toBe(false);

    instance.detruire();
  });

  it('gère un départ pendant une requête en cours sans planter et supporte showModal/close natifs', async () => {
    let resoudre;
    const fetchLent = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resoudre = resolve;
      }),
    );

    const instance = monterChatbot(document.body, { fetchImpl: fetchLent });
    // Fermer avant même d'ouvrir ne plante pas
    instance.fermer();

    instance.ouvrir();
    const dialog = document.querySelector('dialog');
    // Simule un navigateur avec showModal / close natifs
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));

    const saisie = document.getElementById('detective-saisie');
    saisie.value = 'En attente…';
    document.querySelector('.detective__formulaire').dispatchEvent(new Event('submit', { cancelable: true }));

    // Quitte pendant que la requête est en vol
    instance.fermer();
    expect(dialog.close).toHaveBeenCalledTimes(1);

    // Résout la requête après fermeture -> ignorée proprement
    resoudre({
      ok: true,
      json: async () => ({ message: 'Tardif', soupcon: 50, termine: false }),
    });
    await Promise.resolve();

    // Réouverture via showModal
    instance.ouvrir();
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    instance.detruire();
  });
});

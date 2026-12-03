// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { monterChatbot, interrogerDetective, MESSAGE_HORS_LIGNE } from './chatbot.js';

const repondre = (corps, status = 200) => ({ ok: status < 400, status, json: async () => corps });
const question = (tour, texte = `Question ${tour + 1}`, peutConclure = tour >= 5) =>
  repondre({ type: 'question', fini: false, tour, peutConclure, texte });
const verdict = {
  type: 'verdict', fini: true, tour: 5, verdict: 'humain', confiance: 86,
  indices: ['Humour spontané', 'Détails concrets'], texte: 'Humain très probable, mais une IA bien entraînée…',
};

function corpsEnvoye(fetchMock, n) {
  return JSON.parse(fetchMock.mock.calls[n][1].body);
}

function envoyer(texte) {
  document.getElementById('detective-saisie').value = texte;
  document.querySelector('.detective__formulaire').dispatchEvent(new Event('submit', { cancelable: true }));
}

describe('interrogerDetective', () => {
  it('envoie le contrat { historique, message, finir } et renvoie la réponse du serveur', async () => {
    const fetchMock = vi.fn().mockResolvedValue(question(1, 'Et votre café ?'));
    const res = await interrogerDetective({ historique: [], message: 'Salut', finir: false }, fetchMock, '/api/chat');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/chat');
    expect(corpsEnvoye(fetchMock, 0)).toEqual({ historique: [], message: 'Salut', finir: false });
    expect(res).toEqual({ ok: true, donnees: expect.objectContaining({ texte: 'Et votre café ?' }) });
  });

  it('annonce clairement le mode hors-ligne (503, réseau coupé) et relaie les autres erreurs', async () => {
    expect(await interrogerDetective({ historique: [] }, vi.fn().mockResolvedValue(repondre({ erreur: 'x' }, 503))))
      .toEqual({ ok: false, erreur: MESSAGE_HORS_LIGNE });
    expect(await interrogerDetective({ historique: [] }, vi.fn().mockRejectedValue(new Error('réseau'))))
      .toEqual({ ok: false, erreur: MESSAGE_HORS_LIGNE });
    expect(await interrogerDetective({ historique: [] }, vi.fn().mockResolvedValue(repondre({ erreur: 'Trop long.' }, 400))))
      .toEqual({ ok: false, erreur: 'Trop long.' });
    const pasJson = { ok: false, status: 500, json: async () => { throw new Error('html'); } };
    expect(await interrogerDetective({ historique: [] }, vi.fn().mockResolvedValue(pasJson)))
      .toEqual({ ok: false, erreur: MESSAGE_HORS_LIGNE });
  });
});

describe('monterChatbot (UI accessible)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('crée la modale à la demande, demande la 1re question et reste accessible', async () => {
    const fetchMock = vi.fn().mockResolvedValue(question(0, 'Bienvenue, visiteur.'));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    expect(document.querySelector('dialog')).toBeNull();

    instance.lanceur.click();
    const dialog = document.querySelector('dialog');
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(instance.lanceur.getAttribute('aria-expanded')).toBe('true');
    expect(corpsEnvoye(fetchMock, 0)).toEqual({ historique: [], message: '', finir: false });
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));

    const log = dialog.querySelector('[role="log"]');
    expect(log.getAttribute('aria-live')).toBe('polite');
    expect(dialog.querySelector('label[for="detective-saisie"]')).not.toBeNull();
    expect(dialog.querySelector('.detective__quitter')).not.toBeNull();

    instance.detruire();
    expect(document.querySelector('.detective-lanceur')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
  });

  it('refuse un message vide, échappe le HTML et ajoute les bulles sans recréer les anciennes', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(question(0))
      .mockResolvedValueOnce(question(1, '<script>alert("xss")</script> Bien tenté !'));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));
    const premiere = document.querySelector('.detective__bulle');

    envoyer('   ');
    expect(document.querySelector('.detective__erreur').textContent).toContain('Écrivez au moins');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const saisie = document.getElementById('detective-saisie');
    saisie.value = '<img src=x onerror=alert(1)> Bonjour';
    saisie.dispatchEvent(new Event('input'));
    expect(document.querySelector('.detective__label-ligne span').textContent).toBe('36 / 500');
    saisie.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(3));

    expect(corpsEnvoye(fetchMock, 1)).toEqual({
      historique: [{ role: 'gardien', texte: 'Question 1' }],
      message: '<img src=x onerror=alert(1)> Bonjour',
      finir: false,
    });
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
    const textes = document.querySelectorAll('.detective__texte');
    expect(textes[1].textContent).toBe('<img src=x onerror=alert(1)> Bonjour');
    expect(textes[2].textContent).toContain('Bien tenté');
    // aria-live : la 1re bulle est toujours le même nœud (append, pas replaceChildren)
    expect(document.querySelector('.detective__bulle')).toBe(premiere);
    instance.detruire();
  });

  it('affiche le mode hors-ligne au visiteur et lui rend son message', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(question(0))
      .mockResolvedValueOnce(repondre({ erreur: 'LLM non configuré' }, 503));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));

    envoyer('Je suis bien humain');
    await vi.waitFor(() => expect(document.querySelector('.detective__erreur').textContent).toBe(MESSAGE_HORS_LIGNE));
    expect(document.getElementById('detective-saisie').value).toBe('Je suis bien humain');
    expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1);
    instance.detruire();
  });

  it('propose « Demander le verdict » dès peutConclure, affiche le verdict et y met le focus', async () => {
    let tour = 0;
    const fetchMock = vi.fn().mockImplementation(async (_url, init) =>
      (JSON.parse(init.body).finir ? repondre(verdict) : question(tour++)));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();
    const conclure = document.querySelector('.detective__conclure');
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));

    for (let i = 1; i <= 5; i++) {
      expect(conclure.hidden).toBe(true);
      envoyer(`Réponse humaine numéro ${i}`);
      await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1 + i * 2));
    }
    expect(conclure.hidden).toBe(false);
    expect(document.querySelector('.detective__progression').textContent).toContain('Réponse 5');

    conclure.click();
    await vi.waitFor(() => expect(document.querySelector('.detective__verdict')).not.toBeNull());
    expect(corpsEnvoye(fetchMock, 6)).toMatchObject({ message: '', finir: true });
    expect(corpsEnvoye(fetchMock, 6).historique).toHaveLength(11);
    const badge = document.querySelector('.detective__verdict-badge');
    expect(badge.textContent).toBe('Verdict : humain');
    expect(document.activeElement).toBe(badge);
    expect(document.querySelector('.detective__verdict-confiance').textContent).toBe('Confiance : 86 %');
    expect(document.querySelectorAll('.detective__verdict-indices li')).toHaveLength(2);
    expect(document.querySelector('.detective__formulaire').hidden).toBe(true);

    // Nouvel interrogatoire : partie neuve
    document.querySelector('.detective__recommencer').click();
    expect(document.querySelector('.detective__verdict')).toBeNull();
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));
    expect(document.querySelector('.detective__formulaire').hidden).toBe(false);

    // Échap ferme ; le bouton Quitter du verdict aussi
    const dialog = document.querySelector('dialog');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(instance.lanceur.getAttribute('aria-expanded')).toBe('false');
    instance.detruire();
  });

  it('verdict sans indices ni libellé connu : affiche « indécis » sans liste', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(question(0))
      .mockResolvedValueOnce(repondre({ ...verdict, verdict: 'bizarre', indices: [] }));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.ouvrir();
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));
    envoyer('8e réponse');
    await vi.waitFor(() => expect(document.querySelector('.detective__verdict')).not.toBeNull());
    expect(document.querySelector('.detective__verdict-badge').textContent).toBe('Verdict : indécis');
    expect(document.querySelector('.detective__verdict-indices')).toBeNull();
    document.querySelector('.detective__verdict .detective__quitter').click();
    expect(document.querySelector('dialog').hasAttribute('open')).toBe(false);
    instance.detruire();
  });

  it('ignore une réponse périmée arrivée après Quitter puis Rouvrir', async () => {
    let resoudreLente;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(question(0, 'Accueil partie 1'))
      .mockReturnValueOnce(new Promise((r) => { resoudreLente = r; }))
      .mockResolvedValueOnce(question(0, 'Accueil partie 2'));
    const instance = monterChatbot(document.body, { fetchImpl: fetchMock });
    instance.fermer(); // fermer avant d'ouvrir ne plante pas
    instance.ouvrir();
    const dialog = document.querySelector('dialog');
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    await vi.waitFor(() => expect(document.querySelectorAll('.detective__bulle')).toHaveLength(1));

    envoyer('Réponse lente');
    instance.fermer();
    expect(dialog.close).toHaveBeenCalledTimes(1);
    instance.ouvrir();
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(document.querySelector('.detective__texte').textContent).toBe('Accueil partie 2'));

    resoudreLente(question(1, 'REPONSE PERIMEE'));
    await new Promise((r) => setTimeout(r, 0));
    const textes = [...document.querySelectorAll('.detective__texte')].map((p) => p.textContent);
    expect(textes).toEqual(['Accueil partie 2']);
    instance.detruire();
  });
});

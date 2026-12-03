import { describe, it, expect, vi } from 'vitest';
import {
  chargerPromptDetective,
  validerHistorique,
  extraireJsonReponse,
  construireConsigneTour,
  creerGestionnaireChat,
} from './chat.js';
import { analyserReponses } from '../src/lib/detective.js';

function creerReponseHttp() {
  const entetes = {};
  let corps = '';
  return {
    statusCode: 200,
    entetes,
    setHeader(nom, valeur) {
      entetes[nom.toLowerCase()] = valeur;
    },
    end(texte) {
      corps = texte;
    },
    json() {
      return JSON.parse(corps);
    },
  };
}

function creerHistorique(nbReponsesVisiteur) {
  const liste = [{ role: 'assistant', contenu: 'Bonjour visiteur.' }];
  for (let i = 1; i <= nbReponsesVisiteur; i++) {
    liste.push({ role: 'user', contenu: `Ma réponse numéro ${i} un peu improvisée.` });
    if (i < nbReponsesVisiteur) {
      liste.push({ role: 'assistant', contenu: `Question suivante ${i + 1} ?` });
    }
  }
  return liste;
}

describe('helpers api/chat.js', () => {
  it('charge le prompt système versionné detective.md', () => {
    const prompt = chargerPromptDetective();
    expect(prompt).toContain('Sentinelle');
    expect(prompt).toContain('pretPourVerdict');
    // Second appel utilise le cache
    expect(chargerPromptDetective()).toBe(prompt);
  });

  it('valide l’historique entrant et rejette les entrées invalides', () => {
    expect(validerHistorique(null).ok).toBe(false);
    expect(validerHistorique([]).ok).toBe(false);
    expect(validerHistorique(Array.from({ length: 21 }, () => ({ role: 'user', contenu: 'a' }))).ok).toBe(false);
    expect(validerHistorique([null]).ok).toBe(false);
    expect(validerHistorique([{ role: 'system', contenu: 'hack' }]).ok).toBe(false);
    expect(validerHistorique([{ role: 'user', contenu: '   ' }]).ok).toBe(false);
    expect(validerHistorique([{ role: 'assistant', contenu: 'Salut' }]).ok).toBe(false);

    const tropDeTours = Array.from({ length: 9 }, (_, i) => ({ role: 'user', contenu: `Rep ${i}` }));
    expect(validerHistorique(tropDeTours).ok).toBe(false);

    const valide = validerHistorique([{ role: 'user', contenu: '  Salut détective ! ' }]);
    expect(valide.ok).toBe(true);
    expect(valide.reponses).toEqual(['Salut détective !']);
  });

  it('extrait un objet JSON même entouré de balises markdown', () => {
    expect(extraireJsonReponse(null)).toBeNull();
    expect(extraireJsonReponse('pas de json')).toBeNull();
    expect(extraireJsonReponse('{invalide}')).toBeNull();
    expect(extraireJsonReponse('[1, 2]')).toBeNull();
    expect(extraireJsonReponse('```json\n{"message":"Ok","soupcon":40}\n```')).toEqual({
      message: 'Ok',
      soupcon: 40,
    });
  });

  it('construit les consignes adaptées à chaque phase (avant 5, 5..7, 8)', () => {
    const analyse = analyserReponses(['Test']);
    expect(construireConsigneTour(2, analyse)).toContain('INTERDICTION de conclure');
    expect(construireConsigneTour(6, analyse)).toContain('PEUX rendre ton verdict');
    expect(construireConsigneTour(8, analyse)).toContain('DERNIER TOUR');
  });
});

describe('gestionnaire HTTP /api/chat', () => {
  it('rejette les méthodes autres que POST et les corps/modes invalides', async () => {
    const handler = creerGestionnaireChat({ env: {} });

    const resGet = creerReponseHttp();
    await handler({ method: 'GET' }, resGet);
    expect(resGet.statusCode).toBe(405);
    expect(resGet.entetes.allow).toBe('POST');

    const resMauvaisJson = creerReponseHttp();
    await handler({ method: 'POST', body: '{cassé' }, resMauvaisJson);
    expect(resMauvaisJson.statusCode).toBe(400);

    const resMode = creerReponseHttp();
    await handler({ method: 'POST', body: JSON.stringify({ mode: 'inconnu', messages: [] }) }, resMode);
    expect(resMode.statusCode).toBe(400);

    const resMsg = creerReponseHttp();
    await handler({ method: 'POST', body: { messages: [] } }, resMsg);
    expect(resMsg.statusCode).toBe(400);
  });

  it('bascule en simulation locale quand LLM_API_KEY est absente', async () => {
    const handler = creerGestionnaireChat({ env: {} });
    const res = creerReponseHttp();
    await handler({ method: 'POST', body: { messages: creerHistorique(1) } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.entetes['cache-control']).toBe('no-store');
    const data = res.json();
    expect(data.source).toBe('simulation');
    expect(data.termine).toBe(false);
    expect(data.message.length).toBeGreaterThan(10);
  });

  it('appelle le LLM via fetch et empêche un verdict prématuré avant 5 tours', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                message: 'Tiens donc, un amateur de café ?',
                soupcon: 68,
                pretPourVerdict: true,
                verdict: { decision: 'IA', confiance: 90, resume: 'Trop tôt', indices: ['x'], doute: 'y' },
              }),
            },
          },
        ],
      }),
    });

    const handler = creerGestionnaireChat({
      fetchImpl: fetchMock,
      env: {
        LLM_API_KEY: 'cle-test-factice',
        LLM_API_URL: 'https://exemple.test/v1/chat/completions',
        LLM_MODEL: 'modele-test',
      },
      promptSysteme: 'Prompt test',
    });

    const res = creerReponseHttp();
    await handler({ method: 'POST', body: { messages: creerHistorique(2) } }, res);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://exemple.test/v1/chat/completions');
    expect(options.headers.Authorization).toBe('Bearer cle-test-factice');
    const corpsEnvoye = JSON.parse(options.body);
    expect(corpsEnvoye.model).toBe('modele-test');
    // Un seul message system puis premier message user (compatibilité Gemini / Mistral / Groq / OpenAI)
    expect(corpsEnvoye.messages[0].role).toBe('system');
    expect(corpsEnvoye.messages[0].content).toContain('Bonjour visiteur.');
    expect(corpsEnvoye.messages[1].role).toBe('user');

    const data = res.json();
    expect(res.statusCode).toBe(200);
    expect(data.source).toBe('llm');
    expect(data.termine).toBe(false);
    expect(data.verdict).toBeNull();
    expect(data.soupcon).toBe(68);
  });

  it('force le verdict à la 8e réponse même si le LLM oublie pretPourVerdict', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                message: 'Voici ma conclusion finale !',
                soupcon: 77,
                pretPourVerdict: false,
                verdict: {
                  decision: 'IA',
                  confiance: 81,
                  resume: 'Trop lisse pour être humain.',
                  indices: ['Style très régulier', 'Aucune hésitation'],
                  doute: 'Peut-être juste très appliqué.',
                },
              }),
            },
          },
        ],
      }),
    });

    const handler = creerGestionnaireChat({
      fetchImpl: fetchMock,
      env: { LLM_API_KEY: 'cle-test-factice' },
      promptSysteme: 'Prompt test',
    });

    const res = creerReponseHttp();
    await handler({ method: 'POST', body: { messages: creerHistorique(8) } }, res);

    const data = res.json();
    expect(data.source).toBe('llm');
    expect(data.termine).toBe(true);
    expect(data.verdict.decision).toBe('IA');
    expect(data.verdict.confiance).toBe(81);
    expect(data.verdict.indices).toHaveLength(2);
  });

  it('bascule sur le moteur local en secours si le LLM renvoie une erreur HTTP ou un JSON cassé', async () => {
    const fetchErreur = vi.fn().mockResolvedValue({ ok: false, status: 503 });
    const handlerErreur = creerGestionnaireChat({
      fetchImpl: fetchErreur,
      env: { LLM_API_KEY: 'cle-test-factice' },
      promptSysteme: 'Prompt test',
    });

    const res1 = creerReponseHttp();
    await handlerErreur({ method: 'POST', body: { messages: creerHistorique(3) } }, res1);
    expect(res1.statusCode).toBe(200);
    expect(res1.json().source).toBe('simulation');

    const fetchCasse = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'pas du tout du json' } }] }),
    });
    const handlerCasse = creerGestionnaireChat({
      fetchImpl: fetchCasse,
      env: { LLM_API_KEY: 'cle-test-factice' },
      promptSysteme: 'Prompt test',
    });

    const res2 = creerReponseHttp();
    await handlerCasse({ method: 'POST', body: { messages: creerHistorique(3) } }, res2);
    expect(res2.statusCode).toBe(200);
    expect(res2.json().source).toBe('simulation');
  });

  it('essaie le modèle suivant dans LLM_MODEL si le premier renvoie 503', async () => {
    const fetchFallback = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, text: async () => 'high demand' })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  message: 'Pris le relais sur le modèle de secours !',
                  soupcon: 55,
                  pretPourVerdict: false,
                  verdict: null,
                }),
              },
            },
          ],
        }),
      });

    const handler = creerGestionnaireChat({
      fetchImpl: fetchFallback,
      env: {
        LLM_API_KEY: 'cle-test-factice',
        LLM_MODEL: 'modele-sature, modele-secours',
      },
      promptSysteme: 'Prompt test',
    });

    const res = creerReponseHttp();
    await handler({ method: 'POST', body: { messages: creerHistorique(1) } }, res);

    expect(fetchFallback).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchFallback.mock.calls[0][1].body).model).toBe('modele-sature');
    expect(JSON.parse(fetchFallback.mock.calls[1][1].body).model).toBe('modele-secours');
    expect(res.json().source).toBe('llm');
    expect(res.json().message).toContain('secours');
  });
});

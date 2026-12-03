import { describe, it, expect, vi, afterEach } from 'vitest';
import handler, { traiterChat, appelerLLM } from './chat.js';
import { TOURS_MAX, TOURS_MIN } from '../src/lib/detective.js';

function partie(n) {
  const h = [];
  for (let i = 0; i < n; i++) {
    h.push({ role: 'gardien', texte: `q${i}` }, { role: 'visiteur', texte: `r${i}` });
  }
  h.push({ role: 'gardien', texte: 'q' });
  return h;
}

const fauxLLM = (reponse) => vi.fn(async () => reponse);

describe('traiterChat (LLM simulé)', () => {
  it('ouvre la partie avec une première question', async () => {
    const llm = fauxLLM('Bonsoir. Quel temps faisait-il en 2026 ?');
    const { status, corps } = await traiterChat({}, { llm, prompt: 'P' });
    expect(status).toBe(200);
    expect(corps).toMatchObject({ type: 'question', tour: 0, fini: false, peutConclure: false, toursMax: TOURS_MAX });
    expect(llm.mock.calls[0][1]).toEqual({ maxTokens: 250 });
  });

  it('enchaîne les questions et autorise la conclusion dès le minimum', async () => {
    const llm = fauxLLM('Hmm, suspect.');
    const { corps } = await traiterChat({ historique: partie(TOURS_MIN - 1), message: 'oui' }, { llm, prompt: 'P' });
    expect(corps).toMatchObject({ type: 'question', tour: TOURS_MIN, peutConclure: true, texte: 'Hmm, suspect.' });
  });

  it('rend le verdict au dernier tour, sans demander au LLM', async () => {
    const llm = fauxLLM('{"verdict":"humain","confiance":70,"indices":["a","b"],"texte":"Humain !"}');
    const { status, corps } = await traiterChat({ historique: partie(TOURS_MAX - 1), message: 'fin' }, { llm, prompt: 'P' });
    expect(status).toBe(200);
    expect(corps).toMatchObject({ type: 'verdict', fini: true, verdict: 'humain', confiance: 70, indices: ['a', 'b'], tour: TOURS_MAX });
    expect(llm.mock.calls[0][1]).toEqual({ maxTokens: 600 });
  });

  it('renvoie 400 sur une entrée invalide, sans appeler le LLM', async () => {
    const llm = fauxLLM('x');
    expect((await traiterChat({ message: 7 }, { llm, prompt: 'P' })).status).toBe(400);
    expect((await traiterChat({ historique: partie(2) }, { llm, prompt: 'P' })).status).toBe(400);
    expect(llm).not.toHaveBeenCalled();
  });

  it('renvoie une erreur aimable si le LLM échoue', async () => {
    const enPanne = vi.fn(async () => { throw new Error('boom'); });
    const r = await traiterChat({}, { llm: enPanne, prompt: 'P' });
    expect(r.status).toBe(502);
    expect(r.corps.erreur).toMatch(/musée/);
    const nonConfigure = vi.fn(async () => { throw Object.assign(new Error('x'), { status: 503 }); });
    expect((await traiterChat({}, { llm: nonConfigure, prompt: 'P' })).status).toBe(503);
  });

  it('utilise le prompt versionné par défaut', async () => {
    const llm = fauxLLM('Bonsoir');
    await traiterChat({}, { llm });
    expect(llm.mock.calls[0][0][0].content).toMatch(/Gardien du Musée/);
  });
});

describe('appelerLLM', () => {
  const env = { LLM_API_URL: 'https://llm.test/v1/chat/completions', LLM_API_KEY: 'k', LLM_MODEL: 'm' };
  afterEach(() => vi.unstubAllGlobals());

  it('refuse sans configuration (503)', async () => {
    await expect(appelerLLM([], { maxTokens: 10 }, {})).rejects.toMatchObject({ status: 503 });
  });

  it('envoie la requête et lit le texte', async () => {
    const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: ' Salut ' } }] }) }));
    vi.stubGlobal('fetch', fetch);
    expect(await appelerLLM([{ role: 'user', content: 'x' }], { maxTokens: 10 }, env)).toBe('Salut');
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe(env.LLM_API_URL);
    expect(options.headers.Authorization).toBe('Bearer k');
    expect(JSON.parse(options.body)).toEqual({ model: 'm', messages: [{ role: 'user', content: 'x' }], max_tokens: 10 });
  });

  it('échoue sur une erreur HTTP ou une réponse vide', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 429 })));
    await expect(appelerLLM([], { maxTokens: 10 }, env)).rejects.toThrow(/429/);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ choices: [] }) })));
    await expect(appelerLLM([], { maxTokens: 10 }, env)).rejects.toThrow(/vide/);
  });
});

describe('handler', () => {
  function fausseRes() {
    const res = { headers: {} };
    res.setHeader = (k, v) => { res.headers[k] = v; };
    res.status = (s) => { res.code = s; return res; };
    res.json = (j) => { res.corps = j; return res; };
    return res;
  }

  it('refuse les méthodes autres que POST', async () => {
    const res = fausseRes();
    await handler({ method: 'GET' }, res);
    expect(res.code).toBe(405);
    expect(res.headers.Allow).toBe('POST');
  });

  it('valide un corps texte avant d’appeler le LLM', async () => {
    const res = fausseRes();
    await handler({ method: 'POST', body: 'pas du json' }, res);
    expect(res.code).toBe(400);
    const res2 = fausseRes();
    await handler({ method: 'POST', body: '{"message":5}' }, res2);
    expect(res2.code).toBe(400);
  });

  it('renvoie 503 si le LLM n’est pas configuré', async () => {
    const res = fausseRes();
    const sauvegarde = process.env.LLM_API_KEY;
    delete process.env.LLM_API_KEY;
    await handler({ method: 'POST', body: {} }, res);
    if (sauvegarde !== undefined) process.env.LLM_API_KEY = sauvegarde;
    expect(res.code).toBe(503);
  });
});

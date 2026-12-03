import { describe, it, expect, vi } from 'vitest';
import handler, { traiterCasino, raccourcir, FAITS_MAX, TEXTE_MAX } from './casino.js';
import { conseilMachine } from '../src/lib/casino/conseil.js';

const fauxLLM = (reponse) => vi.fn(async () => reponse);
const faits = conseilMachine().faits;

describe('traiterCasino (LLM simulé)', () => {
  it('reformule les faits avec le prompt du croupier, réponse courte et rapide', async () => {
    const llm = fauxLLM('Jackpot à 2,7 % : un pari de rêveur, comme la fusion en 2006 !');
    const { status, corps } = await traiterCasino({ faits }, { llm });
    expect(status).toBe(200);
    expect(corps).toEqual({ texte: 'Jackpot à 2,7 % : un pari de rêveur, comme la fusion en 2006 !' });
    const [messages, options] = llm.mock.calls[0];
    expect(messages[0]).toMatchObject({ role: 'system', content: expect.stringMatching(/Croupier du Musée/) });
    expect(messages[0].content).toMatch(/argent réel/);
    expect(messages[1]).toEqual({ role: 'user', content: `FAITS : ${faits}` });
    expect(options).toEqual({ maxTokens: 120, delai: 4500 });
  });

  it('renvoie 400 sur une entrée invalide, sans appeler le LLM', async () => {
    const llm = fauxLLM('x');
    for (const corps of [null, 'texte', {}, { faits: 5 }, { faits: '   ' }, { faits: 'a'.repeat(FAITS_MAX + 1) }]) {
      expect((await traiterCasino(corps, { llm, prompt: 'P' })).status).toBe(400);
    }
    expect(llm).not.toHaveBeenCalled();
  });

  it('transmet 503 sans clé et 502 si le LLM échoue, sans détail technique', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {});
    const nonConfigure = vi.fn(async () => { throw Object.assign(new Error('LLM non configuré'), { status: 503 }); });
    expect((await traiterCasino({ faits }, { llm: nonConfigure, prompt: 'P' })).status).toBe(503);
    const enPanne = vi.fn(async () => { throw new Error('LLM : HTTP 429'); });
    const r = await traiterCasino({ faits }, { llm: enPanne, prompt: 'P' });
    expect(r).toEqual({ status: 502, corps: { erreur: 'Le croupier fait une pause.' } });
    expect(erreur).toHaveBeenCalledWith('api/casino :', 'LLM : HTTP 429');
    erreur.mockRestore();
  });

  it('raccourcit une réponse trop longue, ou la refuse si elle n’a pas de fin de phrase', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {});
    const long = `Première phrase. ${'bla '.repeat(150)}`;
    const ok = await traiterCasino({ faits }, { llm: fauxLLM(long), prompt: 'P' });
    expect(ok.corps.texte).toBe('Première phrase.');
    const sansPoint = await traiterCasino({ faits }, { llm: fauxLLM('x'.repeat(TEXTE_MAX + 1)), prompt: 'P' });
    expect(sansPoint.status).toBe(502);
    erreur.mockRestore();
  });

  it('raccourcir laisse les textes courts intacts', () => {
    expect(raccourcir('Court !')).toBe('Court !');
    expect(raccourcir('Un. Deux ? Trois', 12)).toBe('Un. Deux ?');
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

  it('valide un corps texte illisible', async () => {
    const res = fausseRes();
    await handler({ method: 'POST', body: 'pas du json' }, res);
    expect(res.code).toBe(400);
  });

  it('renvoie 503 sans clé, sans la divulguer', async () => {
    const erreur = vi.spyOn(console, 'error').mockImplementation(() => {});
    const sauvegarde = process.env.LLM_API_KEY;
    delete process.env.LLM_API_KEY;
    const res = fausseRes();
    await handler({ method: 'POST', body: JSON.stringify({ faits }) }, res);
    if (sauvegarde !== undefined) process.env.LLM_API_KEY = sauvegarde;
    expect(res.code).toBe(503);
    expect(res.corps).toEqual({ erreur: 'Le croupier fait une pause.' });
    erreur.mockRestore();
  });
});

// Appel LLM commun aux fonctions serveur (chat, casino). Le « _ » : Vercel n'en fait pas une route.

/**
 * Appelle un LLM au format « chat completions » (OpenAI et compatibles), via fetch, sans SDK.
 * Variables : LLM_API_URL (URL complète de l'endpoint), LLM_API_KEY, LLM_MODEL.
 */
export async function appelerLLM(messages, { maxTokens, delai = 20000 }, env = process.env) {
  const { LLM_API_URL, LLM_API_KEY, LLM_MODEL } = env;
  if (!LLM_API_URL || !LLM_API_KEY || !LLM_MODEL) {
    throw Object.assign(new Error('LLM non configuré'), { status: 503 });
  }
  const reponse = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({ model: LLM_MODEL, messages, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(delai),
  });
  if (!reponse.ok) throw new Error(`LLM : HTTP ${reponse.status}`);
  const donnees = await reponse.json();
  const texte = donnees.choices?.[0]?.message?.content;
  if (typeof texte !== 'string' || !texte.trim()) throw new Error('LLM : réponse vide');
  return texte.trim();
}

/** Lit le corps JSON d'une requête Vercel (déjà parsé, ou texte brut). null si illisible. */
export function lireCorps(req) {
  if (typeof req.body !== 'string') return req.body;
  try { return JSON.parse(req.body); } catch { return null; }
}

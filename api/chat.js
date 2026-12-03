// Fonction serveur (format Vercel) du chatbot détective, défi Deliwrapp.
// POST /api/chat  { historique: [{ role: 'gardien'|'visiteur', texte }], message?, finir? }
// La clé reste chez l'hébergeur (process.env), jamais dans le repo ni dans le navigateur.
import { readFileSync } from 'node:fs';
import {
  validerRequete, etapeSuivante, construireMessages, lireVerdict, TOURS_MIN, TOURS_MAX,
} from '../src/lib/detective.js';

const PROMPT_DETECTIVE = readFileSync(new URL('./prompts/detective.md', import.meta.url), 'utf8');

/**
 * Appelle un LLM au format « chat completions » (OpenAI et compatibles), via fetch, sans SDK.
 * Variables : LLM_API_URL (URL complète de l'endpoint), LLM_API_KEY, LLM_MODEL.
 */
export async function appelerLLM(messages, { maxTokens }, env = process.env) {
  const { LLM_API_URL, LLM_API_KEY, LLM_MODEL } = env;
  if (!LLM_API_URL || !LLM_API_KEY || !LLM_MODEL) {
    throw Object.assign(new Error('LLM non configuré'), { status: 503 });
  }
  const reponse = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({ model: LLM_MODEL, messages, max_tokens: maxTokens }),
    signal: AbortSignal.timeout(20000),
  });
  if (!reponse.ok) throw new Error(`LLM : HTTP ${reponse.status}`);
  const donnees = await reponse.json();
  const texte = donnees.choices?.[0]?.message?.content;
  if (typeof texte !== 'string' || !texte.trim()) throw new Error('LLM : réponse vide');
  return texte.trim();
}

/** Cœur testable : le LLM est injecté. Renvoie { status, corps }. */
export async function traiterChat(corpsRequete, { llm, prompt = PROMPT_DETECTIVE }) {
  const requete = validerRequete(corpsRequete);
  if (requete.erreur) return { status: 400, corps: { erreur: requete.erreur } };

  const etape = etapeSuivante(requete);
  if (etape.etape === 'invalide') {
    return { status: 400, corps: { erreur: `message vide : il faut répondre (verdict possible dès ${TOURS_MIN} réponses).` } };
  }

  const messages = construireMessages(prompt, requete, etape);
  let brut;
  try {
    brut = await llm(messages, { maxTokens: etape.etape === 'verdict' ? 600 : 250 });
  } catch (e) {
    console.error('api/chat :', e.message);
    const status = e.status ?? 502;
    return { status, corps: { erreur: 'Le gardien est momentanément indisponible. Le musée, lui, reste ouvert !' } };
  }

  const base = { tour: etape.tours, toursMin: TOURS_MIN, toursMax: TOURS_MAX };
  if (etape.etape === 'verdict') {
    return { status: 200, corps: { ...base, type: 'verdict', fini: true, ...lireVerdict(brut) } };
  }
  return {
    status: 200,
    corps: { ...base, type: 'question', fini: false, peutConclure: etape.tours >= TOURS_MIN, texte: brut },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erreur: 'POST uniquement.' });
  }
  let corps = req.body;
  if (typeof corps === 'string') {
    try { corps = JSON.parse(corps); } catch { corps = null; }
  }
  const { status, corps: reponse } = await traiterChat(corps, { llm: appelerLLM });
  return res.status(status).json(reponse);
}

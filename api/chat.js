// Fonction serveur (format Vercel) du chatbot détective, défi Deliwrapp.
// POST /api/chat  { historique: [{ role: 'gardien'|'visiteur', texte }], message?, finir? }
// La clé reste chez l'hébergeur (process.env), jamais dans le repo ni dans le navigateur.
import { readFileSync } from 'node:fs';
import {
  validerRequete, etapeSuivante, construireMessages, lireVerdict, TOURS_MIN, TOURS_MAX,
} from '../src/lib/detective.js';
import { appelerLLM, lireCorps } from './_llm.js';

export { appelerLLM };

const PROMPT_DETECTIVE = readFileSync(new URL('./prompts/detective.md', import.meta.url), 'utf8');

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
  const { status, corps: reponse } = await traiterChat(lireCorps(req), { llm: appelerLLM });
  return res.status(status).json(reponse);
}

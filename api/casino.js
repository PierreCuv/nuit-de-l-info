// Fonction serveur (format Vercel) du conseil du croupier, défi CGI.
// POST /api/casino  { faits: string }  →  200 { texte }  |  400/405/502/503 { erreur }
// Contrat du client : src/components/casino/ia.js (texte ≤ 400 caractères, réponse en < 5 s, sinon repli).
// La fréquence d'appel est limitée côté front (quelques appels par visite, avec cache).
import { readFileSync } from 'node:fs';
import { appelerLLM, lireCorps } from './_llm.js';

const PROMPT_CROUPIER = readFileSync(new URL('./prompts/croupier.md', import.meta.url), 'utf8');
export const FAITS_MAX = 1500;
export const TEXTE_MAX = 400;

/** Coupe un texte trop long à la dernière fin de phrase avant `max`. null si impossible. */
export function raccourcir(texte, max = TEXTE_MAX) {
  if (texte.length <= max) return texte;
  const debut = texte.slice(0, max);
  const fin = Math.max(...['.', '!', '?', '…'].map((c) => debut.lastIndexOf(c)));
  return fin > 0 ? debut.slice(0, fin + 1) : null;
}

/** Cœur testable : le LLM est injecté. Renvoie { status, corps }. */
export async function traiterCasino(corpsRequete, { llm, prompt = PROMPT_CROUPIER }) {
  const faits = corpsRequete?.faits;
  if (typeof faits !== 'string' || !faits.trim() || faits.length > FAITS_MAX) {
    return { status: 400, corps: { erreur: `faits : texte non vide de ${FAITS_MAX} caractères au plus.` } };
  }
  const messages = [
    { role: 'system', content: prompt },
    { role: 'user', content: `FAITS : ${faits.trim()}` },
  ];
  let texte;
  try {
    // 4,5 s : le client abandonne à 5 s et dit sa phrase de repli.
    texte = raccourcir(await llm(messages, { maxTokens: 120, delai: 4500 }));
  } catch (e) {
    console.error('api/casino :', e.message);
    return { status: e.status ?? 502, corps: { erreur: 'Le croupier fait une pause.' } };
  }
  if (!texte) {
    console.error('api/casino : réponse trop longue sans fin de phrase');
    return { status: 502, corps: { erreur: 'Le croupier fait une pause.' } };
  }
  return { status: 200, corps: { texte } };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erreur: 'POST uniquement.' });
  }
  const { status, corps } = await traiterCasino(lireCorps(req), { llm: appelerLLM });
  return res.status(status).json(corps);
}

/**
 * Fonction serverless Vercel (zéro SDK, appel LLM via `fetch`).
 * Sert le chatbot détective (défi Deliwrapp) et reste extensible via `mode` (ex. défi CGI).
 */
import { readFileSync } from 'node:fs';
import {
  MIN_TOURS,
  MAX_TOURS,
  validerMessage,
  peutConclure,
  doitConclure,
  bornerEntier,
  analyserReponses,
  normaliserVerdict,
  genererReponseLocale,
} from '../src/lib/detective.js';

const URL_LLM_DEFAUT = 'https://api.openai.com/v1/chat/completions';
const MODELE_LLM_DEFAUT = 'gpt-4o-mini';
const MAX_MESSAGES_HISTORIQUE = 20;
const DELAI_LLM_MS = 20000;

let cachePromptDetective = null;

/**
 * Charge le prompt système versionné `api/prompts/detective.md` (mis en cache en mémoire).
 * @returns {string}
 */
export function chargerPromptDetective() {
  if (cachePromptDetective) return cachePromptDetective;
  const chemin = new URL('./prompts/detective.md', import.meta.url);
  cachePromptDetective = readFileSync(chemin, 'utf8');
  return cachePromptDetective;
}

/**
 * Valide et nettoie l'historique reçu par l'API.
 * @param {unknown} brut
 * @returns {{ ok: true, messages: Array<{ role: 'user' | 'assistant', contenu: string }>, reponses: string[] } | { ok: false, erreur: string }}
 */
export function validerHistorique(brut) {
  if (!Array.isArray(brut) || brut.length === 0) {
    return { ok: false, erreur: 'Le champ messages doit être un tableau non vide.' };
  }
  if (brut.length > MAX_MESSAGES_HISTORIQUE) {
    return { ok: false, erreur: 'Historique de conversation trop long.' };
  }

  const messages = [];
  for (const entree of brut) {
    if (!entree || typeof entree !== 'object') {
      return { ok: false, erreur: 'Format de message invalide.' };
    }
    const role = entree.role;
    if (role !== 'user' && role !== 'assistant') {
      return { ok: false, erreur: 'Rôle de message non autorisé.' };
    }
    const verif = validerMessage(entree.contenu);
    if (!verif.valide) {
      return { ok: false, erreur: verif.erreur };
    }
    messages.push({ role, contenu: verif.texte });
  }

  if (messages[messages.length - 1].role !== 'user') {
    return { ok: false, erreur: 'Le dernier message doit provenir du visiteur.' };
  }

  const reponses = messages.filter((m) => m.role === 'user').map((m) => m.contenu);
  if (reponses.length > MAX_TOURS) {
    return { ok: false, erreur: `Nombre maximal de réponses (${MAX_TOURS}) dépassé.` };
  }

  return { ok: true, messages, reponses };
}

/**
 * Extrait un objet JSON depuis une réponse LLM (même entourée de blocs Markdown ```json).
 * @param {string} texte
 * @returns {Record<string, unknown> | null}
 */
export function extraireJsonReponse(texte) {
  if (typeof texte !== 'string') return null;
  const nettoye = texte.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const debut = nettoye.indexOf('{');
  const fin = nettoye.lastIndexOf('}');
  if (debut === -1 || fin === -1 || fin <= debut) return null;
  try {
    const objet = JSON.parse(nettoye.slice(debut, fin + 1));
    return objet && typeof objet === 'object' && !Array.isArray(objet) ? objet : null;
  } catch {
    return null;
  }
}

/**
 * Construit les instructions dynamiques de tour (le code pilote toujours la fin de partie).
 * @param {number} tour
 * @param {ReturnType<typeof analyserReponses>} analyse
 * @returns {string}
 */
export function construireConsigneTour(tour, analyse) {
  const indices = [...analyse.indicesIA, ...analyse.indicesHumain];
  const noteCapteurs =
    indices.length > 0
      ? `Observations automatiques des capteurs (score IA estimé ${analyse.scoreIA}/100) : ${indices.join(' ')}`
      : `Score IA estimé par les capteurs : ${analyse.scoreIA}/100.`;

  if (doitConclure(tour)) {
    return (
      `État de l'enquête : réponse ${tour}/${MAX_TOURS} (DERNIER TOUR). ` +
      `Tu DOIS rendre ton verdict final maintenant (pretPourVerdict: true et objet verdict complet avec decision, confiance, resume, indices et doute). ` +
      noteCapteurs
    );
  }
  if (peutConclure(tour)) {
    return (
      `État de l'enquête : réponse ${tour}/${MAX_TOURS}. ` +
      `Tu PEUX rendre ton verdict final si tu as assez d'indices (pretPourVerdict: true + verdict complet), ` +
      `ou poser encore une question ciblée pour lever un doute (pretPourVerdict: false, verdict: null). ` +
      noteCapteurs
    );
  }
  return (
    `État de l'enquête : réponse ${tour}/${MAX_TOURS} (minimum ${MIN_TOURS} réponses avant verdict). ` +
    `INTERDICTION de conclure maintenant : mets pretPourVerdict: false et verdict: null, et pose ta question suivante. ` +
    noteCapteurs
  );
}

/**
 * Formate les messages pour rester compatible avec tous les fournisseurs (OpenAI, Groq, Gemini, Mistral) :
 * un unique message `system`, puis alternance à partir du premier message `user`.
 * @param {string} promptSysteme
 * @param {string} consigneTour
 * @param {Array<{ role: 'user' | 'assistant', contenu: string }>} messages
 */
export function preparerMessagesLlm(promptSysteme, consigneTour, messages) {
  let ouverture = '';
  let reste = messages;
  if (messages[0]?.role === 'assistant') {
    ouverture = `\n\nMessage d'ouverture déjà affiché au visiteur :\n« ${messages[0].contenu} »`;
    reste = messages.slice(1);
  }
  return [
    { role: 'system', content: `${promptSysteme}${ouverture}\n\n${consigneTour}` },
    ...reste.map((m) => ({ role: m.role, content: m.contenu })),
  ];
}

/**
 * Appelle un endpoint LLM compatible OpenAI Chat Completions via `fetch` natif.
 */
async function appelerLlm({ fetchImpl, url, cleApi, modele, promptSysteme, consigneTour, messages }) {
  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), DELAI_LLM_MS);
  try {
    const corps = {
      model: modele,
      temperature: 0.7,
      messages: preparerMessagesLlm(promptSysteme, consigneTour, messages),
    };

    const reponse = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleApi}`,
      },
      body: JSON.stringify(corps),
      signal: controleur.signal,
    });

    if (!reponse.ok) {
      const detail = typeof reponse.text === 'function' ? (await reponse.text()).slice(0, 200) : '';
      throw new Error(`HTTP ${reponse.status}${detail ? ` — ${detail}` : ''}`);
    }

    const donnees = await reponse.json();
    const contenu = donnees?.choices?.[0]?.message?.content;
    const json = extraireJsonReponse(contenu);
    if (!json || typeof json.message !== 'string' || !json.message.trim()) {
      throw new Error('Réponse JSON LLM invalide');
    }
    return json;
  } finally {
    clearTimeout(minuterie);
  }
}

/**
 * Normalise le corps HTTP (objet déjà parsé par Vercel ou chaîne JSON brute).
 * @param {unknown} corps
 */
function lireCorps(corps) {
  if (corps && typeof corps === 'object') return corps;
  if (typeof corps === 'string' && corps.trim()) {
    try {
      return JSON.parse(corps);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Envoie une réponse JSON avec en-têtes sans cache.
 */
function repondreJson(res, statut, charge) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(charge));
}

/**
 * Fabrique le gestionnaire HTTP avec dépendances injectables (pour les tests sans vraie API).
 */
export function creerGestionnaireChat({
  fetchImpl = globalThis.fetch,
  env = process.env,
  promptSysteme,
} = {}) {
  return async function gestionnaireChat(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return repondreJson(res, 405, { erreur: 'Méthode non autorisée. Utilisez POST.' });
    }

    const corps = lireCorps(req.body);
    if (!corps) {
      return repondreJson(res, 400, { erreur: 'Corps JSON invalide.' });
    }

    const mode = corps.mode ?? 'detective';
    if (mode !== 'detective') {
      return repondreJson(res, 400, { erreur: `Mode « ${String(mode)} » non pris en charge.` });
    }

    const verif = validerHistorique(corps.messages);
    if (!verif.ok) {
      return repondreJson(res, 400, { erreur: verif.erreur });
    }

    const { messages, reponses } = verif;
    const tour = reponses.length;
    const cleApi = typeof env?.LLM_API_KEY === 'string' ? env.LLM_API_KEY.trim() : '';

    // Sans clé configurée : mode simulation locale transparent (pratique en dev et avant choix fournisseur).
    if (!cleApi) {
      return repondreJson(res, 200, genererReponseLocale(messages));
    }

    const analyse = analyserReponses(reponses);
    const url = (env?.LLM_API_URL || URL_LLM_DEFAUT).trim();
    const modeles = (env?.LLM_MODEL || MODELE_LLM_DEFAUT)
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    const prompt = promptSysteme ?? chargerPromptDetective();
    const consigneTour = construireConsigneTour(tour, analyse);

    let brut = null;
    for (const modele of modeles) {
      try {
        brut = await appelerLlm({
          fetchImpl,
          url,
          cleApi,
          modele,
          promptSysteme: prompt,
          consigneTour,
          messages,
        });
        break;
      } catch (erreur) {
        console.warn(`[api/chat] Échec modèle (${url} · ${modele}) :`, erreur?.message ?? erreur);
      }
    }

    if (!brut) {
      // Secours local pour garantir que la démo jury ne plante jamais sur une panne réseau/LLM.
      return repondreJson(res, 200, genererReponseLocale(messages));
    }

    // Le code contrôle toujours la fenêtre 5..8 tours et la structure du verdict.
    const termine = doitConclure(tour) || (peutConclure(tour) && Boolean(brut.pretPourVerdict));
    const soupcon =
      typeof brut.soupcon === 'number' && Number.isFinite(brut.soupcon)
        ? bornerEntier(brut.soupcon, 0, 100)
        : analyse.scoreIA;

    return repondreJson(res, 200, {
      message: brut.message.trim(),
      soupcon,
      termine,
      verdict: termine ? normaliserVerdict(brut.verdict, reponses) : null,
      source: 'llm',
    });
  };
}

export default creerGestionnaireChat();

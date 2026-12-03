// Logique pure du chatbot détective (défi Deliwrapp) : validation, tours, verdict.
// Le code décide de la fin de partie, pas le LLM.

export const TOURS_MIN = 5;
export const TOURS_MAX = 8;
export const MESSAGE_MAX = 500;
export const TEXTE_MAX = 1000;
export const HISTORIQUE_MAX = TOURS_MAX * 2;

const ROLES = { gardien: 'assistant', visiteur: 'user' };

/** Valide le corps de la requête. Renvoie { erreur } ou { historique, message, finir }. */
export function validerRequete(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) {
    return { erreur: 'Corps JSON attendu.' };
  }
  const historique = corps.historique ?? [];
  if (!Array.isArray(historique) || historique.length > HISTORIQUE_MAX) {
    return { erreur: `historique : tableau de ${HISTORIQUE_MAX} messages maximum.` };
  }
  for (const m of historique) {
    if (!m || !Object.hasOwn(ROLES, m.role) || typeof m.texte !== 'string' || m.texte.length > TEXTE_MAX) {
      return { erreur: 'historique : chaque message a un role (gardien|visiteur) et un texte court.' };
    }
  }
  let message = corps.message ?? '';
  if (typeof message !== 'string') return { erreur: 'message : texte attendu.' };
  message = message.trim();
  if (message.length > MESSAGE_MAX) {
    return { erreur: `message : ${MESSAGE_MAX} caractères maximum.` };
  }
  if (compterTours(historique) >= TOURS_MAX) {
    return { erreur: 'Partie terminée : le verdict a déjà été rendu.' };
  }
  return { historique, message, finir: corps.finir === true };
}

/** Nombre de réponses du visiteur dans l'historique. */
export function compterTours(historique) {
  return historique.filter((m) => m.role === 'visiteur').length;
}

/**
 * Décide de l'étape suivante.
 * 'ouverture' : première question ; 'question' : on continue ; 'verdict' : fin de partie.
 */
export function etapeSuivante({ historique, message, finir }) {
  const tours = compterTours(historique) + (message ? 1 : 0);
  if (tours === 0) return { etape: 'ouverture', tours };
  if (tours >= TOURS_MAX || (finir && tours >= TOURS_MIN)) return { etape: 'verdict', tours };
  if (!message) return { etape: 'invalide', tours };
  return { etape: 'question', tours };
}

/** Construit les messages (format chat « system / user / assistant ») envoyés au LLM. */
export function construireMessages(promptSysteme, { historique, message }, { etape, tours }) {
  const conversation = historique.map((m) => ({ role: ROLES[m.role], content: m.texte }));
  if (message) conversation.push({ role: 'user', content: message });

  if (etape === 'ouverture') {
    return [
      { role: 'system', content: promptSysteme },
      { role: 'user', content: '[Un visiteur de 2026 franchit la porte du musée. Présente-toi en une phrase et pose ta première question.]' },
    ];
  }
  if (etape === 'verdict') {
    // La consigne va dans le prompt système : un visiteur ne peut pas l'imiter avec le même poids.
    const fin = conversation.at(-1)?.role === 'user' ? [] : [{ role: 'user', content: '[Le visiteur attend le verdict.]' }];
    return [
      { role: 'system', content: `${promptSysteme}\n\n${consigneVerdict(tours)}` },
      ...conversation,
      ...fin,
    ];
  }
  const consigne = `\n\n[Tour ${tours} sur ${TOURS_MAX} maximum. Ne rends pas encore de verdict : rebondis et pose ta question suivante.]`;
  return [{ role: 'system', content: promptSysteme + consigne }, ...conversation];
}

function consigneVerdict(tours) {
  return `[Fin de l'interrogatoire après ${tours} réponses. Rends ton verdict. Réponds UNIQUEMENT avec un objet JSON, sans texte autour :
{"verdict": "humain" ou "ia", "confiance": entier de 0 à 100, "indices": [2 ou 3 phrases courtes qui citent des réponses précises du visiteur], "texte": "ton verdict théâtral et bienveillant, 2 à 4 phrases, qui avoue tes doutes si ta confiance est faible"}]`;
}

const VERDICT_SECOURS = {
  verdict: 'incertain',
  confiance: 0,
  indices: [],
  texte: "Mes circuits de déduction ont surchauffé : impossible de trancher. Vous gardez votre mystère… et le musée reste ouvert, humain ou non !",
};

/** Lit la réponse brute du LLM et en tire un verdict sûr, quoi qu'il ait répondu. */
export function lireVerdict(brut) {
  const debut = brut.indexOf('{');
  const fin = brut.lastIndexOf('}');
  if (debut === -1 || fin < debut) return { ...VERDICT_SECOURS };
  let donnees;
  try {
    donnees = JSON.parse(brut.slice(debut, fin + 1));
  } catch {
    return { ...VERDICT_SECOURS };
  }
  const verdict = ['humain', 'ia'].includes(donnees.verdict) ? donnees.verdict : 'incertain';
  const confiance = Number.isFinite(donnees.confiance)
    ? Math.round(Math.min(100, Math.max(0, donnees.confiance)))
    : 0;
  const indices = Array.isArray(donnees.indices)
    ? donnees.indices.filter((i) => typeof i === 'string' && i.trim()).slice(0, 3).map((i) => i.trim().slice(0, 300))
    : [];
  const texte = typeof donnees.texte === 'string' && donnees.texte.trim()
    ? donnees.texte.trim().slice(0, TEXTE_MAX)
    : VERDICT_SECOURS.texte;
  return { verdict, confiance: verdict === 'incertain' ? 0 : confiance, indices, texte };
}

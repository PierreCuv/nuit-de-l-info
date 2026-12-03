/**
 * Logique pure du chatbot détective (défi Deliwrapp « To IA or not to BE »).
 * Zéro dépendance DOM : partagée entre le front et la fonction serveur `api/chat.js`.
 */

export const MIN_TOURS = 5;
export const MAX_TOURS = 8;
export const MAX_LONGUEUR_MESSAGE = 600;

export const MESSAGE_ACCUEIL =
  "Halte là, visiteur de 2026 ! Ici Sentinelle, détective du Musée des réussites de l'Humanité (2046). " +
  "Mes capteurs détectent une aura étrangement… optimisée autour de vous. " +
  "Vous avez entre 5 et 8 réponses pour me prouver que vous n'êtes pas une IA infiltrée. " +
  "Première question : quel petit raté ou moment absurde de votre semaine vous a fait sourire ?";

const MOTIFS_IA = [
  /\ben tant qu['’]/i,
  /\bd['’]une part\b/i,
  /\bd['’]autre part\b/i,
  /\bil est important de\b/i,
  /\ben conclusion\b/i,
  /\bcependant\b|\bnéanmoins\b|\btoutefois\b/i,
  /\bperspective\b|\bnuancé[es]?\b|\bfascinant[es]?\b/i,
  /\babsolument\b|\btout à fait\b|\bbien sûr\b/i,
];

const MOTIFS_LISTE = /(^|\n)\s*([-*•]|\d+[.)])\s+/;
const MOTIFS_TYPO_SOIGNEE = /[’«»—–]|^[ÉÈÊÀÇŒ]/;

const MOTIFS_HUMAIN = [
  /\b(bah|bof|franchement|ouais|mdr|lol|ptdr|grave|jsp|genre|truc|bref|euh|hein|perso|carrément|hyper|pff)\b/i,
  /[?!]{2,}|\.\.\./,
];

const QUESTIONS_ENQUETE = [
  "Intéressant… Si le musée exposait votre pire invention imaginaire de 2034, à quoi servirait-elle et quel serait son défaut ridicule ?",
  "Hmm, je note. Sans réfléchir : préférez-vous une chaussette humide à gauche ou un réveil qui parle trop fort à 6 h ? Justifiez vite.",
  "Pas mal esquivé. Une IA adorerait lisser sa réponse : citez une petite incohérence ou mauvaise habitude que vous assumez totalement.",
  "Mes circuits frémissent… Imaginez un toast qui tombe toujours côté confiture en 2046 : comment réagissez-vous sur le moment, mot pour mot ?",
  "Attention, terrain glissant : si je vous demande un avis tranché et parfaitement injuste sur les ananas sur la pizza, vous dites quoi ?",
  "Votre dossier s'épaissit. Racontez-moi un détail banal de l'endroit où vous êtes là maintenant — un truc qu'un modèle statistique n'inventerait pas.",
  "Dernière chance avant mon verdict définitif : pourquoi devrais-je vous laisser entrer dans le musée plutôt que de vous renvoyer au centre de données ?",
];

/**
 * Borne un entier entre `min` et `max`.
 * @param {number} valeur
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function bornerEntier(valeur, min, max) {
  if (!Number.isFinite(valeur)) return min;
  return Math.round(Math.min(max, Math.max(min, valeur)));
}

/**
 * Valide et nettoie un message saisi par le visiteur.
 * @param {unknown} brut
 * @returns {{ valide: true, texte: string } | { valide: false, erreur: string }}
 */
export function validerMessage(brut) {
  if (typeof brut !== 'string') {
    return { valide: false, erreur: 'Votre réponse doit être du texte.' };
  }
  const texte = brut.trim();
  if (!texte) {
    return { valide: false, erreur: 'Écrivez au moins quelques mots pour répondre au détective.' };
  }
  if (texte.length > MAX_LONGUEUR_MESSAGE) {
    return {
      valide: false,
      erreur: `Réponse trop longue (${texte.length} caractères, maximum ${MAX_LONGUEUR_MESSAGE}).`,
    };
  }
  return { valide: true, texte };
}

/**
 * Indique si le détective a déjà assez de matière pour rendre son verdict.
 * @param {number} tour
 * @returns {boolean}
 */
export function peutConclure(tour) {
  return tour >= MIN_TOURS;
}

/**
 * Indique si le verdict doit tomber automatiquement.
 * @param {number} tour
 * @returns {boolean}
 */
export function doitConclure(tour) {
  return tour >= MAX_TOURS;
}

/**
 * Libellé accessible de l'avancement de l'interrogatoire.
 * @param {number} tour
 * @returns {string}
 */
export function libelleProgression(tour) {
  if (tour <= 0) return `Prêt · ${MIN_TOURS} à ${MAX_TOURS} réponses`;
  const courant = Math.min(tour, MAX_TOURS);
  return `Réponse ${courant} / ${MAX_TOURS}`;
}

/**
 * Libellé textuel du niveau de soupçon (ne jamais reposer sur la couleur seule).
 * @param {number} score 0 (très humain) à 100 (très IA)
 * @returns {string}
 */
export function libelleSoupcon(score) {
  if (score < 35) return 'Piste plutôt humaine';
  if (score <= 65) return 'Doute sérieux';
  return 'Forte suspicion IA';
}

/**
 * Libellé lisible d'une décision de verdict.
 * @param {'HUMAIN' | 'IA' | 'INCERTAIN'} decision
 * @returns {string}
 */
export function libelleVerdict(decision) {
  if (decision === 'HUMAIN') return 'Humain confirmé';
  if (decision === 'IA') return 'IA démasquée';
  return 'Verdict incertain';
}

/**
 * Crée l'état initial d'une partie.
 */
export function creerPartie() {
  return {
    statut: 'en-cours',
    tour: 0,
    soupcon: 50,
    source: null,
    messages: [{ role: 'assistant', contenu: MESSAGE_ACCUEIL }],
    verdict: null,
  };
}

/**
 * Extrait uniquement les réponses du visiteur depuis l'historique.
 * @param {Array<{ role: string, contenu: string }>} messages
 * @returns {string[]}
 */
export function extraireReponsesVisiteur(messages) {
  return messages.filter((m) => m.role === 'user').map((m) => m.contenu);
}

/**
 * Ajoute une réponse valide du visiteur et incrémente le compteur de tours.
 * @param {ReturnType<typeof creerPartie>} partie
 * @param {string} brut
 * @returns {{ ok: true, partie: ReturnType<typeof creerPartie>, texte: string } | { ok: false, erreur: string }}
 */
export function ajouterReponseVisiteur(partie, brut) {
  if (partie.statut !== 'en-cours') {
    return { ok: false, erreur: "L'interrogatoire est déjà terminé." };
  }
  if (partie.tour >= MAX_TOURS) {
    return { ok: false, erreur: 'Nombre maximal de réponses atteint.' };
  }
  const verification = validerMessage(brut);
  if (!verification.valide) {
    return { ok: false, erreur: verification.erreur };
  }
  return {
    ok: true,
    texte: verification.texte,
    partie: {
      ...partie,
      tour: partie.tour + 1,
      messages: [...partie.messages, { role: 'user', contenu: verification.texte }],
    },
  };
}

/**
 * Quitte l'interrogatoire à tout moment.
 * @param {ReturnType<typeof creerPartie>} partie
 */
export function quitterPartie(partie) {
  return { ...partie, statut: 'quitte' };
}

/**
 * Analyse stylistique légère des réponses visiteur.
 * Sert d'appui au mode simulation locale et d'indices supplémentaires pour le LLM.
 * @param {string[]} reponses
 */
export function analyserReponses(reponses) {
  let score = 50;
  const indicesIA = [];
  const indicesHumain = [];
  const vues = new Set();
  let nbRepetitions = 0;
  let nbTournuresIA = 0;
  let nbListes = 0;
  let nbTypoSoignee = 0;
  let nbFamilier = 0;
  let nbSansMajusculeOuPoint = 0;
  let totalCaracteres = 0;

  for (const rep of reponses) {
    const propre = rep.trim();
    totalCaracteres += propre.length;

    const cle = propre.toLowerCase().replace(/\s+/g, ' ');
    if (vues.has(cle)) nbRepetitions += 1;
    vues.add(cle);

    if (MOTIFS_IA.some((motif) => motif.test(propre))) nbTournuresIA += 1;
    if (MOTIFS_LISTE.test(propre) || propre.includes('—')) nbListes += 1;
    if (MOTIFS_TYPO_SOIGNEE.test(propre)) nbTypoSoignee += 1;
    if (MOTIFS_HUMAIN.some((motif) => motif.test(propre))) nbFamilier += 1;
    if (/^[a-zà-öø-ÿ]/.test(propre) || !/[.!?…]$/.test(propre)) nbSansMajusculeOuPoint += 1;
  }

  const moyenneLongueur = reponses.length > 0 ? Math.round(totalCaracteres / reponses.length) : 0;

  if (nbTournuresIA > 0) {
    score += Math.min(28, nbTournuresIA * 12);
    indicesIA.push(
      `Tournures très calibrées (« en tant que », « cependant », « d'une part »…) repérées sur ${nbTournuresIA} réponse(s).`,
    );
  }
  if (nbListes > 0) {
    score += Math.min(20, nbListes * 10);
    indicesIA.push('Mise en forme structurée (listes ou tirets cadratins), très prisée des modèles de langage.');
  }
  if (nbTypoSoignee > 0) {
    score += Math.min(24, nbTypoSoignee * 10);
    indicesIA.push(
      `Typographie d'édition (apostrophes courbes, guillemets ou majuscules accentuées) sur ${nbTypoSoignee} réponse(s) : rare en saisie directe.`,
    );
  }
  if (reponses.length >= 3 && nbSansMajusculeOuPoint === 0 && moyenneLongueur >= 70) {
    score += 16;
    indicesIA.push(
      `Ponctuation et majuscules irréprochables sur ${reponses.length}/${reponses.length} réponses (${moyenneLongueur} car. en moyenne) : prose suspectement lisse.`,
    );
  }
  if (reponses.length >= 2 && moyenneLongueur >= 150 && nbSansMajusculeOuPoint === 0) {
    score += 14;
    indicesIA.push(`Réponses longues (${moyenneLongueur} car. en moyenne) et ponctuées au cordeau.`);
  }
  if (nbRepetitions > 0) {
    score += 12;
    indicesIA.push('Répétition mot pour mot repérée — léger parfum de boucle logique.');
  }
  if (nbFamilier > 0) {
    score -= Math.min(26, nbFamilier * 11);
    indicesHumain.push(`Registre familier ou spontané relevé sur ${nbFamilier} réponse(s).`);
  }
  if (nbSansMajusculeOuPoint > 0) {
    score -= Math.min(18, nbSansMajusculeOuPoint * 7);
    indicesHumain.push('Ponctuation relâchée ou minuscules en début de phrase : une imperfection bien humaine.');
  }
  if (reponses.length >= 2 && moyenneLongueur <= 65 && nbTournuresIA === 0) {
    score -= 10;
    indicesHumain.push(`Réponses brèves et directes (${moyenneLongueur} car. en moyenne), sans grand discours diplomatique.`);
  }

  return {
    scoreIA: bornerEntier(score, 5, 95),
    moyenneLongueur,
    indicesIA,
    indicesHumain,
  };
}

/**
 * Extrait un court mot/passage saillant d'une réponse pour rebondir dessus.
 * @param {string} texte
 * @returns {string}
 */
export function extraireMotMarquant(texte) {
  const mots = texte
    .replace(/[^\p{L}\p{N}'’-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((m) => m.length >= 5);
  return mots[0] ?? texte.trim().slice(0, 24);
}

/**
 * Construit un verdict argumenté local à partir des réponses du visiteur.
 * @param {string[]} reponses
 */
export function construireVerdictLocal(reponses) {
  const analyse = analyserReponses(reponses);
  let decision = 'INCERTAIN';
  let confiance = 52;
  let resume =
    "Affaire coriace ! Vous oscillez entre maladresse chaleureuse et logique un peu trop propre. Je reste sur mes gardes.";
  let doute =
    "Un humain peut écrire très proprement, et une IA bien briefée sait imiter la spontanéité : difficile d'être catégorique.";

  if (analyse.scoreIA >= 62) {
    decision = 'IA';
    confiance = bornerEntier(55 + (analyse.scoreIA - 50), 60, 94);
    resume =
      "Bip-bip, grillé ! Trop de structure, trop de diplomatie : vous sentez la carte graphique fraîchement ventilée.";
    doute =
      "J'admets une marge d'erreur : vous êtes peut-être simplement un humain très rigoureux ou amateur de belles phrases.";
  } else if (analyse.scoreIA <= 38) {
    decision = 'HUMAIN';
    confiance = bornerEntier(55 + (50 - analyse.scoreIA), 60, 94);
    resume =
      "Verdict : humain authentique ! Vos réponses ont cette petite étincelle imprévisible qu'aucun algorithme ne réussit encore sans forcer.";
    doute =
      "Cela dit, une IA bien maline à qui l'on demande de jouer les distraits aurait pu me tendre un piège subtil.";
  }

  const indices = [...analyse.indicesIA, ...analyse.indicesHumain].slice(0, 3);
  if (indices.length === 0) {
    indices.push(
      `Échange de ${reponses.length} réponses (${analyse.moyenneLongueur} caractères en moyenne), au ton équilibré sans tic flagrant.`,
    );
  }
  const dernier = reponses[reponses.length - 1];
  if (dernier && indices.length < 3) {
    indices.push(`Dernière réplique notée au dossier autour de « ${extraireMotMarquant(dernier)} ».`);
  }

  return { decision, confiance, resume, indices, doute };
}

/**
 * Normalise un verdict (issu du LLM ou du moteur local) dans un format garanti.
 * @param {unknown} brut
 * @param {string[]} reponses
 */
export function normaliserVerdict(brut, reponses) {
  const secours = construireVerdictLocal(reponses);
  if (!brut || typeof brut !== 'object') return secours;

  const decisionBrute = typeof brut.decision === 'string' ? brut.decision.trim().toUpperCase() : '';
  const decision =
    decisionBrute === 'HUMAIN' || decisionBrute === 'IA' || decisionBrute === 'INCERTAIN'
      ? decisionBrute
      : secours.decision;

  const confiance =
    typeof brut.confiance === 'number' && Number.isFinite(brut.confiance)
      ? bornerEntier(brut.confiance, 0, 100)
      : secours.confiance;

  const resume =
    typeof brut.resume === 'string' && brut.resume.trim().length > 0
      ? brut.resume.trim()
      : secours.resume;

  const indicesPropres = Array.isArray(brut.indices)
    ? brut.indices
        .filter((i) => typeof i === 'string' && i.trim().length > 0)
        .map((i) => i.trim())
        .slice(0, 4)
    : [];

  const doute =
    typeof brut.doute === 'string' && brut.doute.trim().length > 0
      ? brut.doute.trim()
      : secours.doute;

  return {
    decision,
    confiance,
    resume,
    indices: indicesPropres.length > 0 ? indicesPropres : secours.indices,
    doute,
  };
}

/**
 * Applique la réponse du backend en imposant côté code la règle des 5 à 8 tours.
 * @param {ReturnType<typeof creerPartie>} partie
 * @param {{ message: string, soupcon?: number, termine?: boolean, verdict?: unknown, source?: string }} reponse
 */
export function appliquerReponseServeur(partie, reponse) {
  const reponses = extraireReponsesVisiteur(partie.messages);
  const message =
    typeof reponse?.message === 'string' && reponse.message.trim().length > 0
      ? reponse.message.trim()
      : "Hmm, je reprends mon souffle numérique… dites-m'en un peu plus.";

  const soupcon =
    typeof reponse?.soupcon === 'number' && Number.isFinite(reponse.soupcon)
      ? bornerEntier(reponse.soupcon, 0, 100)
      : partie.soupcon;

  const doitFinir = doitConclure(partie.tour);
  const veutFinir = peutConclure(partie.tour) && Boolean(reponse?.termine);
  const estTermine = doitFinir || veutFinir;

  return {
    ...partie,
    statut: estTermine ? 'termine' : 'en-cours',
    soupcon,
    source: reponse?.source ?? partie.source,
    messages: [...partie.messages, { role: 'assistant', contenu: message }],
    verdict: estTermine ? normaliserVerdict(reponse?.verdict, reponses) : null,
  };
}

/**
 * Moteur de simulation local (utilisé sans clé LLM ou en secours).
 * Rebondit sur la dernière réponse, fait évoluer le soupçon et conclut entre 5 et 8 tours.
 * @param {Array<{ role: string, contenu: string }>} historique
 */
export function genererReponseLocale(historique) {
  const reponses = extraireReponsesVisiteur(historique);
  const tour = reponses.length;
  const analyse = analyserReponses(reponses);
  const derniere = reponses[tour - 1] ?? '';
  const mot = extraireMotMarquant(derniere);

  const estConfirme = tour >= MIN_TOURS + 1 && (analyse.scoreIA >= 76 || analyse.scoreIA <= 24);
  if (doitConclure(tour) || estConfirme) {
    const verdict = construireVerdictLocal(reponses);
    return {
      message: `Assez entendu ! Après ${tour} réponses, mon dossier est clos : ${verdict.resume}`,
      soupcon: analyse.scoreIA,
      termine: true,
      verdict,
      source: 'simulation',
    };
  }

  let pique = `« ${mot} », vraiment ? Je note ça dans mon carnet.`;
  if (analyse.scoreIA >= 65) {
    pique = `« ${mot} »… quelle formulation bien peignée ! Mes voyants passent à l'orange.`;
  } else if (analyse.scoreIA <= 35) {
    pique = `« ${mot} » ? C'est presque trop spontané pour être honnête… mais je reste méfiant.`;
  }

  const question = QUESTIONS_ENQUETE[(tour - 1) % QUESTIONS_ENQUETE.length];
  return {
    message: `${pique} ${question}`,
    soupcon: analyse.scoreIA,
    termine: false,
    verdict: null,
    source: 'simulation',
  };
}

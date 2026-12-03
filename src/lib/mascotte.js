/**
 * Logique pure de « Pete », la mascotte interactive du Musée (Défi CESI).
 * Aucune dépendance au DOM : machine à états, sélection de pose, niveaux d'intrusion,
 * mode Clippy, calcul d'inactivité et persistance localStorage.
 */

export const CLE_PREFS_MASCOTTE = 'musee2046_pete_prefs';
export const DELAI_INACTIVITE_DEFAUT = 30_000;
export const COOLDOWN_EQUILIBRE_MS = 12_000;
export const COOLDOWN_BAVARDE_MS = 2_500;
export const COOLDOWN_CLIPPY_MS = 1_500;
export const SEUIL_CLICS_FRENETIQUES = 5;
export const FENETRE_CLICS_FRENETIQUES_MS = 1_500;

export const NIVEAUX_INTRUSION = [
  { valeur: 0, id: 'silencieuse', libelle: 'Silencieuse', description: 'En veille totale jusqu’à rappel manuel.' },
  { valeur: 1, id: 'discrete', libelle: 'Discrète', description: 'Ne s’ouvre pas seule : signale via un badge discret.' },
  { valeur: 2, id: 'equilibree', libelle: 'Équilibrée', description: 'Réagit aux erreurs, à la veille (30 s) et aux étapes clés.' },
  { valeur: 3, id: 'bavarde', libelle: 'Bavarde', description: 'Commente chaque étape et partage des anecdotes.' },
];

export const POSES_PAR_SITUATION = {
  accueil: 'pose-photo',
  navigation: 'pose-photo',
  inactivite: 'ronfle',
  astuce: 'croupier',
  clippy: 'croupier',
  erreur: 'canette',
  blocage: 'canette',
  clic_frenetique: 'canette',
  reussite: 'muscu',
  fin_frise: 'muscu',
};

export const PREFS_DEFAUT = Object.freeze({
  reduit: false,
  niveau: 2,
  modeClippy: false,
});

const REPLIQUES_CLIPPY = [
  'On dirait que vous essayez de sauver l’Humanité en 2026 ! Voulez-vous que j’appuie sur un bouton au hasard ?',
  'On dirait que vous explorez les archives du futur ! Besoin d’un trombone quantique pour trier les siècles ?',
  'Bonjour ! J’ai remarqué que vous respirez encore en 2026. Souhaitez-vous une visite turbo-assistée ?',
  'On dirait que vous hésitez devant une réussite humaine ! Je peux vous montrer l’étape suivante si vous insistez.',
];

const ASTUCES_VISITE = [
  'Astuce : utilisez les flèches ← / → sur une carte de la frise pour voyager d’année en année sans la souris.',
  'Astuce : après 2026, toutes les cartes marquées « Fiction » sont des futurs imaginés — gardez votre esprit critique !',
  'Astuce : appuyez sur Échap à tout moment pour me réduire en pastille discrète en bas à gauche.',
  'Astuce : en bas à droite, le Gardien Détective vous interroge pour vérifier que vous n’êtes pas une IA !',
];

/** Normalise un niveau d'intrusion entre 0 et 3 (2 par défaut). */
export function normaliserNiveau(niveau) {
  const n = Number(niveau);
  if (!Number.isInteger(n) || n < 0 || n > 3) return PREFS_DEFAUT.niveau;
  return n;
}

/** Retourne les métadonnées d'un niveau d'intrusion. */
export function infosNiveau(niveau) {
  return NIVEAUX_INTRUSION[normaliserNiveau(niveau)];
}

/** Normalise un objet de préférences utilisateur. */
export function normaliserPrefs(brut) {
  if (!brut || typeof brut !== 'object') return { ...PREFS_DEFAUT };
  return {
    reduit: typeof brut.reduit === 'boolean' ? brut.reduit : PREFS_DEFAUT.reduit,
    niveau: normaliserNiveau(brut.niveau),
    modeClippy: typeof brut.modeClippy === 'boolean' ? brut.modeClippy : PREFS_DEFAUT.modeClippy,
  };
}

/** Charge les préférences depuis `stockage` sans jamais lever d'exception. */
export function chargerPrefs(stockage = globalThis.localStorage) {
  try {
    const brut = stockage?.getItem?.(CLE_PREFS_MASCOTTE);
    if (!brut) return { ...PREFS_DEFAUT };
    return normaliserPrefs(JSON.parse(brut));
  } catch {
    return { ...PREFS_DEFAUT };
  }
}

/** Sauvegarde les préférences dans `stockage` et retourne les prefs normalisées. */
export function sauvegarderPrefs(prefs, stockage = globalThis.localStorage) {
  const propre = normaliserPrefs(prefs);
  try {
    stockage?.setItem?.(CLE_PREFS_MASCOTTE, JSON.stringify(propre));
  } catch {
    // Stockage indisponible ou quota atteint : on continue en mémoire.
  }
  return propre;
}

/** Indique si le délai d'inactivité est dépassé. */
export function estInactif(dernierActiviteMs, maintenantMs, delaiMs = DELAI_INACTIVITE_DEFAUT) {
  return maintenantMs - dernierActiviteMs >= delaiMs;
}

/** Temps restant (ms) avant passage en mode sieste (`ronfle`). */
export function tempsRestantInactivite(dernierActiviteMs, maintenantMs, delaiMs = DELAI_INACTIVITE_DEFAUT) {
  return Math.max(0, delaiMs - (maintenantMs - dernierActiviteMs));
}

/** Enregistre un clic horodaté et détecte un enchaînement frénétique. */
export function enregistrerClicFrenetique(
  historique,
  maintenantMs,
  { seuil = SEUIL_CLICS_FRENETIQUES, fenetreMs = FENETRE_CLICS_FRENETIQUES_MS } = {},
) {
  const recents = historique.filter((t) => maintenantMs - t <= fenetreMs);
  recents.push(maintenantMs);
  const declenche = recents.length >= seuil;
  return {
    historique: declenche ? [] : recents,
    declenche,
  };
}

/** Sélectionne la pose d'avatar pour une situation et le mode Clippy. */
export function selectionnerPose(situation, { modeClippy = false } = {}) {
  if (modeClippy && situation !== 'erreur' && situation !== 'blocage' && situation !== 'clic_frenetique' && situation !== 'reussite' && situation !== 'fin_frise') {
    return 'croupier';
  }
  return POSES_PAR_SITUATION[situation] ?? 'pose-photo';
}

/** Indique si une étape de navigation mérite une réaction en mode Équilibré. */
export function estEtapeMajeure(detail = {}) {
  if (detail.majeure === true || detail.verrouillee === true) return true;
  const annee = Number(detail.annee);
  if (!Number.isFinite(annee)) return false;
  return annee === 2026 || annee === 2046 || annee % 5 === 0;
}

/** Construit le texte, la pose et les boutons d'action concrets pour une situation donnée. */
export function construireReaction(situation, detail = {}, { modeClippy = false, indexAstuce = 0 } = {}) {
  const pose = selectionnerPose(situation, { modeClippy });

  if (modeClippy && (situation === 'clippy' || situation === 'accueil' || situation === 'navigation' || situation === 'astuce')) {
    const replique = REPLIQUES_CLIPPY[Math.abs(indexAstuce) % REPLIQUES_CLIPPY.length];
    return {
      situation: 'clippy',
      pose: 'croupier',
      titre: 'Pete · Mode Clippy (1997)',
      message: detail.message || replique,
      prioritaire: true,
      actionPrincipale: { type: 'clippy_oui', label: 'Oui, aide-moi Pete' },
      actionSecondaire: { type: 'clippy_non', label: 'Non, laisse-moi tranquille' },
    };
  }

  switch (situation) {
    case 'inactivite':
      return {
        situation,
        pose,
        titre: 'Rêverie temporelle…',
        message:
          detail.message
          || 'Zzz… Hein ?! J’étais parti en 2046 vérifier si le café existe encore ! On continue la visite ?',
        prioritaire: true,
        actionPrincipale: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
        actionSecondaire: { type: 'astuce', label: 'Astuce de visite' },
      };

    case 'erreur':
    case 'blocage':
      return {
        situation,
        pose,
        titre: 'Oups, petit coup de mou !',
        message:
          detail.message
          || 'Un champ ou une route fait de la résistance. Une gorgée de carburant temporel et je vous guide !',
        prioritaire: true,
        actionPrincipale: detail.selecteur || detail.element
          ? { type: 'focus_champ', label: 'Corriger / Focus sur le champ' }
          : { type: 'haut_page', label: 'Revenir à l’accueil' },
        actionSecondaire: { type: 'reinitialiser', label: 'Réinitialiser' },
      };

    case 'clic_frenetique':
      return {
        situation,
        pose,
        titre: 'Doucement sur le bouton !',
        message:
          detail.message
          || 'Doucement, vous allez fissurer le continuum espace-temps ! Besoin d’un coup de main ?',
        prioritaire: true,
        actionPrincipale: { type: 'astuce', label: 'Astuce de visite' },
        actionSecondaire: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
      };

    case 'reussite':
      return {
        situation,
        pose,
        titre: 'Bien joué !',
        message: detail.message || 'Bravo ! Encore une belle réussite ajoutée aux archives de l’Humanité.',
        prioritaire: true,
        actionPrincipale: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
        actionSecondaire: null,
      };

    case 'fin_frise':
      return {
        situation,
        pose,
        titre: 'Horizon 2046 atteint !',
        message:
          detail.message
          || 'Vous avez traversé vingt ans de progrès ! Et maintenant, qu’inventerons-nous pour la suite ?',
        prioritaire: true,
        actionPrincipale: { type: 'haut_page', label: 'Retour en haut' },
        actionSecondaire: { type: 'astuce', label: 'Astuce de visite' },
      };

    case 'astuce': {
      const astuce = ASTUCES_VISITE[Math.abs(indexAstuce) % ASTUCES_VISITE.length];
      return {
        situation,
        pose,
        titre: 'Conseil du guide Pete',
        message: detail.message || astuce,
        prioritaire: false,
        actionPrincipale: { type: 'resumer_epoque', label: 'Résumer cette époque' },
        actionSecondaire: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
      };
    }

    case 'navigation': {
      if (detail.verrouillee) {
        const anneeTxt = detail.annee ? ` ${detail.annee}` : '';
        return {
          situation,
          pose: 'croupier',
          titre: `Souvenir${anneeTxt} effacé !`,
          message:
            detail.message
            || `Ce souvenir${anneeTxt} s’est effacé… Gagnez sa carte au casino du croupier en bas de page, ou activez la visite libre !`,
          prioritaire: false,
          actionPrincipale: { type: 'aller_casino', label: 'Aller au casino' },
          actionSecondaire: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
        };
      }
      const labelAnnee = detail.annee ? `Cap sur ${detail.annee}` : 'Nouvelle étape';
      const resume = detail.titre
        ? `${detail.annee ? `${detail.annee} — ` : ''}${detail.titre}.${detail.fiction ? ' (Futur imaginé)' : ''}`
        : 'Vous avancez dans le musée ! Cliquez sur « Résumer cette époque » ou passez à la suite.';
      return {
        situation,
        pose,
        titre: labelAnnee,
        message: detail.message || resume,
        prioritaire: false,
        actionPrincipale: { type: 'resumer_epoque', label: 'Résumer cette époque' },
        actionSecondaire: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
      };
    }

    case 'accueil':
    default:
      return {
        situation: 'accueil',
        pose,
        titre: 'Salut, moi c’est Pete !',
        message:
          detail.message
          || 'Guide temporel du musée (2026 → 2046). Je veille sur vos souvenirs du futur — réglez mon bavardage quand vous voulez !',
        prioritaire: false,
        actionPrincipale: { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
        actionSecondaire: { type: 'astuce', label: 'Astuce de visite' },
      };
  }
}

/**
 * Crée une machine à états pure pour Pete.
 * Gère les préférences, l'ouverture/réduction, le badge discret, le cooldown anti-spam et le mode Clippy.
 */
export function creerEtatMascotte(prefsInitiales = PREFS_DEFAUT) {
  let prefs = normaliserPrefs(prefsInitiales);
  let pose = prefs.modeClippy ? 'croupier' : 'pose-photo';
  let reaction = construireReaction('accueil', {}, { modeClippy: prefs.modeClippy, indexAstuce: 0 });
  let badge = false;
  let dernierEnvoiMs = -Infinity;
  let compteurAstuce = 0;

  function cooldownPour() {
    if (prefs.modeClippy) return COOLDOWN_CLIPPY_MS;
    if (prefs.niveau === 3) return COOLDOWN_BAVARDE_MS;
    if (prefs.niveau === 2) return COOLDOWN_EQUILIBRE_MS;
    return Infinity;
  }

  function snapshot() {
    return {
      prefs: { ...prefs },
      pose,
      reaction,
      badge,
      panneauOuvert: !prefs.reduit,
      silencieuse: prefs.niveau === 0,
    };
  }

  /**
   * Traite un événement déclencheur en fonction du niveau d'intrusion et du cooldown.
   * Retourne `{ affiche, annonce, etat }` où `annonce` indique s'il faut mettre à jour la zone aria-live.
   */
  function recevoir(situation, detail = {}, maintenantMs = Date.now()) {
    const force = detail.force === true;
    const memeMoment = maintenantMs - dernierEnvoiMs < 800;

    if (!force && prefs.niveau === 0) {
      return { affiche: false, annonce: false, etat: snapshot() };
    }

    const estErreurOuSucces =
      situation === 'erreur'
      || situation === 'blocage'
      || situation === 'clic_frenetique'
      || situation === 'reussite'
      || situation === 'fin_frise';
    const estImportant = estErreurOuSucces || situation === 'inactivite';

    // En mode Équilibré, la navigation ordinaire ne s'affiche que sur les étapes majeures + cooldown.
    if (!force && !prefs.modeClippy && prefs.niveau === 2 && situation === 'navigation' && !estEtapeMajeure(detail)) {
      return { affiche: false, annonce: false, etat: snapshot() };
    }

    // Anti-spam par cooldown (les erreurs/réussites critiques contournent le long cooldown mais pas le double-tir < 800ms).
    if (!force) {
      if (memeMoment) return { affiche: false, annonce: false, etat: snapshot() };
      if (!estImportant && maintenantMs - dernierEnvoiMs < cooldownPour()) {
        return { affiche: false, annonce: false, etat: snapshot() };
      }
    }

    compteurAstuce += 1;
    reaction = construireReaction(situation, detail, {
      modeClippy: prefs.modeClippy,
      indexAstuce: compteurAstuce,
    });
    pose = reaction.pose;
    dernierEnvoiMs = maintenantMs;

    // En mode Discrète (1) sans Mode Clippy : ne s'ouvre pas tout seul, affiche un badge discret.
    if (!force && prefs.niveau === 1 && !prefs.modeClippy) {
      if (!estImportant && situation !== 'astuce') {
        return { affiche: false, annonce: false, etat: snapshot() };
      }
      badge = true;
      return { affiche: false, annonce: false, etat: snapshot() };
    }

    // Sinon (Équilibré, Bavarde, Mode Clippy ou action forcée), Pete ouvre sa bulle.
    prefs = { ...prefs, reduit: false };
    badge = false;
    return { affiche: true, annonce: true, etat: snapshot() };
  }

  function reduire() {
    prefs = { ...prefs, reduit: true };
    return snapshot();
  }

  function rappeler() {
    prefs = { ...prefs, reduit: false };
    badge = false;
    return snapshot();
  }

  function faireTaire() {
    prefs = { ...prefs, niveau: 0, reduit: true };
    badge = false;
    return snapshot();
  }

  function definirNiveau(niveau) {
    const n = normaliserNiveau(niveau);
    prefs = { ...prefs, niveau: n };
    if (n === 0) {
      prefs.reduit = true;
      badge = false;
    }
    return snapshot();
  }

  function definirModeClippy(actif, maintenantMs = Date.now()) {
    const etatClippy = Boolean(actif);
    prefs = { ...prefs, modeClippy: etatClippy };
    if (etatClippy) {
      if (prefs.niveau === 0) prefs = { ...prefs, niveau: 2 };
      return recevoir('clippy', { force: true }, maintenantMs).etat;
    }
    pose = 'pose-photo';
    reaction = construireReaction('accueil', {
      message: 'Mode Clippy désactivé. Promis, je range le nœud papillon et je redeviens raisonnable !',
    });
    return snapshot();
  }

  return {
    getEtat: snapshot,
    recevoir,
    reduire,
    rappeler,
    faireTaire,
    definirNiveau,
    definirModeClippy,
  };
}

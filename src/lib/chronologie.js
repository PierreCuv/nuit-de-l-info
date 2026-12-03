// Logique pure de la frise déroulante : validation, tri, regroupement, création de fiche.

export const ANNEE_DEBUT = 2026;
export const ANNEE_FIN = 2046;
/** Année « d'aujourd'hui » : avant ou pendant = réel, après = fiction. */
export const AUJOURDHUI = 2026;

export const CATEGORIES = {
  sante: 'Santé et vivant',
  espace: 'Espace',
  energie: 'Énergie',
  numerique: 'Numérique et IA',
  climat: 'Climat et planète',
  societe: 'Société et savoir',
  insolite: 'Collection insolite',
};

const CHAMPS_TEXTE = ['titre', 'qui', 'histoire', 'pourquoi'];

/** @param {number} annee */
export function epoqueDe(annee) {
  return annee <= AUJOURDHUI ? 'reel' : 'fiction';
}

/**
 * Renvoie la liste des problèmes d'une fiche (vide si elle est valide).
 * @param {object} fiche
 * @returns {string[]}
 */
export function validerFiche(fiche) {
  const erreurs = [];
  for (const champ of CHAMPS_TEXTE) {
    if (typeof fiche?.[champ] !== 'string' || fiche[champ].trim() === '') erreurs.push(`${champ} manquant`);
  }
  if (!Number.isInteger(fiche?.annee) || fiche.annee < ANNEE_DEBUT || fiche.annee > ANNEE_FIN) {
    erreurs.push(`annee doit être un entier entre ${ANNEE_DEBUT} et ${ANNEE_FIN}`);
  }
  if (!(fiche?.categorie in CATEGORIES)) {
    erreurs.push(`categorie inconnue (${Object.keys(CATEGORIES).join(', ')})`);
  }
  if (epoqueDe(fiche?.annee) === 'reel' && !fiche?.source) erreurs.push('source obligatoire pour un événement réel');
  return erreurs;
}

/** Tri par année puis par titre (ordre stable et prévisible). */
export function trierFiches(fiches) {
  return [...fiches].sort((a, b) => a.annee - b.annee || a.titre.localeCompare(b.titre, 'fr'));
}

/**
 * Regroupe des fiches par année, dans l'ordre chronologique.
 * @returns {{ annee: number, fiches: object[] }[]}
 */
export function grouperParAnnee(fiches) {
  const groupes = [];
  for (const fiche of trierFiches(fiches)) {
    const dernier = groupes.at(-1);
    if (dernier?.annee === fiche.annee) dernier.fiches.push(fiche);
    else groupes.push({ annee: fiche.annee, fiches: [fiche] });
  }
  return groupes;
}

/** « Fusion à Brest ! » -> « fusion-a-brest » */
export function slugifier(texte) {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Prépare le fichier d'une nouvelle fiche. Lève une erreur si elle est invalide.
 * @param {object} entree champs de la fiche (annee peut être une chaîne)
 * @returns {{ nom: string, contenu: object }}
 */
export function creerFiche(entree) {
  const contenu = { ...entree, annee: Number(entree.annee) };
  for (const champ of ['source', 'alt']) if (!contenu[champ]) delete contenu[champ];
  const erreurs = validerFiche(contenu);
  if (erreurs.length > 0) throw new Error(erreurs.join(' ; '));
  return { nom: `${contenu.annee}-${slugifier(contenu.titre)}.json`, contenu };
}

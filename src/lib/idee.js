// Logique pure du formulaire « Et toi, qu'inventeras-tu ? » : validation et lien de proposition.
// Aucune donnée n'est envoyée ni stockée par le site : le visiteur envoie lui-même son idée via GitHub.

export const DEPOT = 'PierreCuv/nuit-de-l-info';
export const ANNEE_MIN = 2027;
export const ANNEE_MAX = 2046;
export const TITRE_MAX = 80;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 1000;

/**
 * Vérifie une idée. Renvoie un objet { champ: message } vide si tout est correct.
 * @param {{ annee: string|number, titre: string, description: string }} idee
 * @returns {{ annee?: string, titre?: string, description?: string }}
 */
export function validerIdee({ annee, titre, description }) {
  const erreurs = {};
  const an = Number(annee);
  if (!Number.isInteger(an) || an < ANNEE_MIN || an > ANNEE_MAX) {
    erreurs.annee = `Choisissez une année entre ${ANNEE_MIN} et ${ANNEE_MAX}.`;
  }
  const t = titre.trim();
  if (t === '' || t.length > TITRE_MAX) {
    erreurs.titre = `Donnez un titre à votre idée (${TITRE_MAX} caractères maximum).`;
  }
  const d = description.trim();
  if (d.length < DESCRIPTION_MIN || d.length > DESCRIPTION_MAX) {
    erreurs.description = `Décrivez votre idée en quelques phrases (de ${DESCRIPTION_MIN} à ${DESCRIPTION_MAX} caractères).`;
  }
  return erreurs;
}

/**
 * Lien vers un formulaire GitHub « nouvelle issue » déjà rempli avec l'idée.
 * @param {{ annee: string|number, titre: string, description: string }} idee
 * @returns {string}
 */
export function urlIdee({ annee, titre, description }) {
  const params = new URLSearchParams({
    title: `Idée d'événement ${annee} : ${titre.trim()}`,
    body: `Année : ${annee} (fiction)\n\n${description.trim()}\n\n_Proposé depuis le musée des réussites de l'Humanité._`,
  });
  return `https://github.com/${DEPOT}/issues/new?${params}`;
}

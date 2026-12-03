// Chargement automatique des fiches : tout fichier déposé dans data/frise/ est trouvé sans rien enregistrer.
const fichiers = import.meta.glob('../../data/frise/*.json', { import: 'default' });

/** Charge toutes les fiches de la frise (fichiers JSON petits, chargés à la demande). */
export function chargerFiches() {
  return Promise.all(Object.values(fichiers).map((charger) => charger()));
}

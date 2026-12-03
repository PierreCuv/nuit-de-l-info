import musee from '../../data/musee.json';

// Une salle = un fichier JSON chargé à la demande (défi Red Bull : rien de plus en mémoire que nécessaire).
const fichiers = import.meta.glob('../../data/salles/*.json', { import: 'default' });

/** Liste légère des salles (pour le plan). */
export function listerSalles() {
  return musee.salles;
}

/**
 * Charge le contenu complet d'une salle, ou null si elle n'existe pas.
 * @param {string} id
 */
export async function chargerSalle(id) {
  const charger = fichiers[`../../data/salles/${id}.json`];
  return charger ? charger() : null;
}

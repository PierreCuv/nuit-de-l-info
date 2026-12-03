import { trierFiches } from './chronologie.js';

// Toutes les fiches de data/frise/, triées par année. Un fichier déposé là est trouvé sans rien enregistrer.
// eager : un seul lot dans le bundle (~10 ko) plutôt qu'une requête par fiche.
export const fiches = trierFiches(
  Object.values(import.meta.glob('../../data/frise/*.json', { eager: true, import: 'default' })),
);

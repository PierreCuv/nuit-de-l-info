/**
 * Traduit un hash d'URL en route. Fonction pure.
 * @param {string} hash ex. "#/salle/espace"
 * @returns {{ page: string, id?: string }}
 */
export function lireRoute(hash) {
  const morceaux = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (morceaux.length === 0) return { page: 'hall' };
  if (morceaux.length === 1 && ['plan', 'frise'].includes(morceaux[0])) return { page: morceaux[0] };
  if (morceaux.length === 2 && morceaux[0] === 'salle') return { page: 'salle', id: morceaux[1] };
  return { page: 'introuvable' };
}

/**
 * Crée un élément. Les enfants texte passent par des nœuds texte (jamais innerHTML).
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {...(Node|string)} enfants
 */
export function el(tag, attrs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [nom, valeur] of Object.entries(attrs)) noeud.setAttribute(nom, valeur);
  noeud.append(...enfants);
  return noeud;
}

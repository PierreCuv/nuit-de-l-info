const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

/**
 * Image ronde de remplacement (SVG en data URL) : une planète et son satellite,
 * orienté différemment chaque année. Zéro fichier, zéro requête.
 * @param {number} annee
 * @returns {string}
 */
export function imageParDefaut(annee) {
  const angle = (annee * 37) % 360;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
    `<defs><radialGradient id="f" cx="35%" cy="30%"><stop offset="0" stop-color="#1f4fb8"/><stop offset="1" stop-color="#061433"/></radialGradient></defs>` +
    `<circle cx="100" cy="100" r="98" fill="url(#f)" stroke="#2f6bff" stroke-opacity=".5" stroke-width="2"/>` +
    `<circle cx="100" cy="100" r="34" fill="#2f6bff" opacity=".8"/>` +
    `<g transform="rotate(${angle} 100 100)">` +
    `<ellipse cx="100" cy="100" rx="72" ry="26" fill="none" stroke="#ffd400" stroke-opacity=".7" stroke-width="2"/>` +
    `<circle cx="172" cy="100" r="13" fill="#ffd400"/></g>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Une carte par an, de `debut` à `fin` inclus. Contenu provisoire en lorem ipsum.
 * @param {number} debut
 * @param {number} fin
 * @returns {{ annee: number, titre: string, texte: string, image: string, alt: string, fiction: boolean }[]}
 */
export function cartesFrise(debut = 2026, fin = 2046) {
  const cartes = [];
  for (let annee = debut; annee <= fin; annee++) {
    cartes.push({
      annee,
      titre: `Réussite ${annee}`,
      texte: LOREM,
      image: imageParDefaut(annee),
      alt: `Illustration provisoire de l'année ${annee}`,
      fiction: annee > 2026,
    });
  }
  return cartes;
}

/**
 * Avancement du défilement, entre 0 et 1.
 * @param {number} haut position de défilement (scrollY)
 * @param {number} total hauteur totale de la page
 * @param {number} fenetre hauteur visible
 * @returns {number}
 */
export function progression(haut, total, fenetre) {
  const course = total - fenetre;
  if (course <= 0) return 1;
  return Math.min(1, Math.max(0, haut / course));
}

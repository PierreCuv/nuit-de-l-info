import { fiches } from './fiches.js';
import { epoqueDe } from './chronologie.js';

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
 * Cartes de la frise, de `debut` à `fin` inclus, construites depuis les fiches de data/frise/.
 * @param {number} debut
 * @param {number} fin
 * L'image par défaut est décorative (même planète pour toutes) : alt vide sauf si la fiche en fournit un.
 * @returns {{ annee: number, titre: string, texte: string, image: string, alt: string, fiction: boolean, falc?: string }[]}
 */
export function cartesFrise(debut = 2026, fin = 2046) {
  return fiches
    .filter(({ annee }) => annee >= debut && annee <= fin)
    .map(({ annee, titre, histoire, alt, falc }) => ({
      annee,
      titre,
      texte: histoire,
      image: imageParDefaut(annee),
      alt: alt ?? '',
      fiction: epoqueDe(annee) === 'fiction',
      ...(falc && { falc }),
    }));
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

/** Sens de chaque flèche : ±1 = année voisine, ±'ligne' = même colonne une ligne plus loin. */
const FLECHES = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 'ligne', ArrowUp: '-ligne' };

/**
 * Nombre de colonnes réellement affichées, d'après la position horizontale des cartes
 * (2 sur grand écran, cartes en quinconce ; 1 sous 800 px, toutes à droite de l'axe).
 * @param {number[]} gauches offsetLeft des premières cartes, dans l'ordre
 * @returns {number} au moins 1
 */
export function nbColonnes(gauches) {
  const i = gauches.indexOf(gauches[0], 1);
  return i > 0 ? i : Math.max(1, gauches.length);
}

/**
 * Carte à atteindre depuis `index` pour une touche fléchée.
 * ←/→ : année précédente/suivante. ↑/↓ : même colonne, une ligne plus haut/bas
 * (saut de `colonnes` années). On s'arrête aux extrémités.
 * @param {number} index index courant, ou -1 si aucune carte n'a le focus
 * @param {string} touche valeur de KeyboardEvent.key
 * @param {number} total nombre de cartes
 * @param {number} [colonnes] nombre de colonnes affichées
 * @returns {number|null} nouvel index, ou null si la touche n'est pas gérée / liste vide
 */
export function indexCarteSuivante(index, touche, total, colonnes = 2) {
  const sens = FLECHES[touche];
  if (sens === undefined || total <= 0) return null;
  const decalage = sens === 'ligne' ? colonnes : sens === '-ligne' ? -colonnes : sens;
  if (index < 0) return decalage > 0 ? 0 : total - 1; // premier appui : on entre dans la frise
  return Math.min(total - 1, Math.max(0, index + decalage));
}

/**
 * Texte de progression de la visite guidée.
 * @param {number} index carte courante, -1 si la visite n'a pas commencé
 * @param {number} total
 * @returns {string}
 */
export function texteProgression(index, total) {
  return index < 0 ? `${total} œuvres à découvrir` : `Œuvre ${index + 1} sur ${total}`;
}

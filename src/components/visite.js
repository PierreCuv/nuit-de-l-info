import '../styles/visite.css';
import { indexCarteSuivante, nbColonnes, texteProgression } from '../lib/frise.js';
import { el, bouton, mouvementReduit } from './casino/outils.js';

/**
 * Visite guidée de la frise : boutons « Précédent / Suivant », progression annoncée,
 * et flèches du clavier quand le focus est sur une carte.
 */

const cartesDe = (liste) => [...liste.querySelectorAll('.carte')];
const indexDe = (cartes, noeud) => cartes.findIndex((c) => c.contains(noeud));

/** Met le focus sur la carte et la centre à l'écran (sans animation si mouvement réduit). */
function allerA(carte) {
  carte.focus({ preventScroll: true });
  carte.scrollIntoView?.({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' });
}

/**
 * Flèches du clavier, seulement quand une carte de la frise a le focus :
 * ←/→ année précédente/suivante, ↑/↓ même colonne une ligne plus loin.
 * Ailleurs (page, champ de saisie, modale ouverte), les flèches gardent leur comportement normal.
 * @param {HTMLElement} liste
 */
export function naviguerAuClavier(liste) {
  liste.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open]')) return;

    const cartes = cartesDe(liste);
    const actuelle = indexDe(cartes, ev.target);
    if (actuelle < 0) return;
    const colonnes = nbColonnes(cartes.slice(0, 3).map((c) => c.offsetLeft));
    const suivante = indexCarteSuivante(actuelle, ev.key, cartes.length, colonnes);
    if (suivante === null) return;

    ev.preventDefault(); // sinon la page défile en plus
    allerA(cartes[suivante]);
  });
}

/**
 * Barre de visite guidée posée juste avant la frise.
 * @param {HTMLElement} liste
 * @returns {HTMLElement}
 */
export function installerVisite(liste) {
  let courant = -1;
  const aller = (touche) => {
    const cartes = cartesDe(liste);
    const i = indexCarteSuivante(courant, touche, cartes.length);
    if (i !== null) allerA(cartes[i]);
  };
  const prec = bouton('Précédent', () => aller('ArrowLeft'));
  const suiv = bouton('Suivant', () => aller('ArrowRight'));
  const statut = el('p', { class: 'visite__statut', 'aria-live': 'polite' });
  const barre = el('nav', { class: 'visite', 'aria-label': 'Visite guidée' }, prec, statut, suiv);

  const maj = () => {
    const total = cartesDe(liste).length;
    statut.textContent = texteProgression(courant, total);
    prec.disabled = courant <= 0;
    suiv.disabled = courant >= total - 1;
  };
  liste.addEventListener('focusin', (ev) => {
    const i = indexDe(cartesDe(liste), ev.target);
    if (i >= 0) {
      courant = i;
      maj();
    }
  });

  naviguerAuClavier(liste);
  liste.before(barre);
  maj();
  return barre;
}

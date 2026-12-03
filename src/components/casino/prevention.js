import { el, bouton } from './outils.js';
import { ouvrirModal } from './modal.js';
import { PREVENTION } from '../../lib/casino/prevention.js';
import { REGLES, crediter } from '../../lib/casino/collection.js';

/**
 * Fenêtre de prévention, ouverte quand le visiteur tombe à 0 jeton.
 * <dialog> modal (titre lié, Échap, focus rendu) via ouvrirModal.
 */
export function ouvrirPrevention(ctx) {
  return ouvrirModal({
    titre: PREVENTION.titre,
    classe: 'modal--prevention',
    contenu: (fermer) => [
      el('p', { text: PREVENTION.risques }),
      el('p', {},
        PREVENTION.conseilsAvant,
        el('a', { href: PREVENTION.url, target: '_blank', rel: 'noopener' }, PREVENTION.site, ' (nouvel onglet)'),
        PREVENTION.conseilsApres),
      el('div', { class: 'jeu__actions' },
        bouton('Recharger mes jetons (fictifs)', () => {
          ctx.magasin.maj(crediter(ctx.magasin.etat, REGLES.jetonsDepart));
          fermer();
        }),
        bouton('Retour au musée', () => {
          // Ferme toutes les fenêtres du casino, de la plus haute à la table : le focus revient au guide.
          [...document.querySelectorAll('dialog[open]')].reverse().forEach((d) => d.close());
        })),
    ],
  });
}

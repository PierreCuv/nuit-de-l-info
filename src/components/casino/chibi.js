import { el } from './outils.js';
import { creerAvatar } from '../avatar.js';

/** Le chibi râle aux clics 1 à 4 ; au 5e c'est l'heure du duel. */
export const RALES = ['Hé !', 'Arrête…', 'Ça chatouille !', 'Dernier avertissement !'];
export const DUEL = "C'est l'heure du du-du-duel !";

/**
 * Chibi cliquable en pied de page.
 * Après le premier duel, un seul clic suffit pour revenir à la table.
 * @param {HTMLElement} conteneur
 * @param {{ ouvrir: () => void, delaiDuel?: (ms: number) => Promise<void> }} options
 */
export function installerChibi(conteneur, { ouvrir, delaiDuel = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let clics = 0;
  let decouvert = false;
  const bulle = el('p', { class: 'chibi__bulle', 'aria-live': 'polite' });
  const bouton = el(
    'button',
    { type: 'button', class: 'chibi', 'aria-label': 'Le guide du musée. Clique-le… si tu oses.' },
    creerAvatar('pose-photo', { taille: 140, decoratif: true }),
  );

  bouton.addEventListener('click', async () => {
    if (decouvert) {
      ouvrir();
      return;
    }
    clics++;
    if (clics < 5) {
      bulle.textContent = RALES[clics - 1];
      bouton.classList.remove('chibi--secoue');
      void bouton.offsetWidth; // relance l'animation
      bouton.classList.add('chibi--secoue');
      return;
    }
    clics = 0;
    decouvert = true;
    bulle.textContent = DUEL;
    bouton.setAttribute('aria-label', 'Le croupier du musée. Retourner à sa table.');
    await delaiDuel(900);
    ouvrir();
  });

  conteneur.replaceChildren(el('div', { class: 'chibi-zone' }, bulle, bouton));
  return bouton;
}

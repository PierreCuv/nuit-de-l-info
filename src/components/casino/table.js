import { el, bouton, attendre } from './outils.js';
import { creerAvatar } from '../avatar.js';
import { conseillerLocal } from './ia.js';
import { svg } from './visuels.js';
import { sons, boutonSons } from './sons.js';
import { compteurs } from './commun.js';
import { ouvrirRoulette } from './roulette-ui.js';
import { ouvrirBlackjack } from './blackjack-ui.js';
import { ouvrirMachine } from './machine-ui.js';
import { ouvrirBoutique } from './booster-ui.js';
import { ouvrirClasseur } from './classeur-ui.js';
import { REGLES, crediter } from '../../lib/casino/collection.js';

export const MERCIS = [
  'Un pourboire ? Merci !',
  'Tiens, des jetons.',
  'Allez, je te fais crédit.',
  'La maison régale !',
  "Il n'y a pas de perdants, seulement des personnes qui ont arrêté trop tôt.",
];

/** Comptoir du croupier : SVG constant, tapis vert, bois, jetons. */
const COMPTOIR = `<svg viewBox="0 0 400 130" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
<rect x="0" y="22" width="400" height="108" rx="10" fill="#5a2f17"/>
<rect x="-4" y="10" width="408" height="24" rx="8" fill="#8a4f2a"/>
<rect x="-4" y="10" width="408" height="6" rx="3" fill="#b06a3b"/>
<rect x="22" y="46" width="356" height="70" rx="8" fill="#0f6b3a" stroke="#ffd400" stroke-width="3"/>
<text x="200" y="90" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#ffd400" letter-spacing="3">CASINO DU MUSÉE</text>
<g stroke="#fff" stroke-width="2" stroke-dasharray="4 3">
<circle cx="300" cy="6" r="10" fill="#d62f2f"/><circle cx="324" cy="6" r="10" fill="#1f4fb8"/><circle cx="312" cy="-4" r="10" fill="#111"/>
<circle cx="82" cy="6" r="10" fill="#ffd400"/>
</g></svg>`;

/** Petites icônes des tuiles (SVG constants). */
const ICONES = {
  roulette: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#6b3a1c"/><circle cx="24" cy="24" r="18" fill="none" stroke="#c62828" stroke-width="6" stroke-dasharray="4.7 4.7"/><circle cx="24" cy="24" r="18" fill="none" stroke="#151515" stroke-width="6" stroke-dasharray="4.7 4.7" stroke-dashoffset="4.7"/><circle cx="24" cy="24" r="9" fill="#e8c66a"/><circle cx="24" cy="9" r="2.6" fill="#fff"/></svg>`,
  blackjack: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="10" width="22" height="30" rx="3" fill="#fff" transform="rotate(-12 17 25)"/><rect x="20" y="8" width="22" height="30" rx="3" fill="#fff" stroke="#ddd" transform="rotate(10 31 23)"/><text x="31" y="28" text-anchor="middle" font-size="14" fill="#c62828" transform="rotate(10 31 23)">♥</text><text x="14" y="30" font-size="12" fill="#111" transform="rotate(-12 17 25)">A</text></svg>`,
  machine: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="6" width="34" height="38" rx="6" fill="#c62828"/><rect x="9" y="16" width="26" height="14" rx="3" fill="#fff"/><path d="M17 16v14M27 16v14" stroke="#ccc"/><rect x="5" y="6" width="34" height="7" rx="3" fill="#ffd400"/><path d="M41 30V14" stroke="#aaa" stroke-width="3"/><circle cx="41" cy="12" r="4" fill="#ffd400"/></svg>`,
  boutique: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 6h24l-2 4 2 4v24l-2 4 2 4H12l2-4-2-4V14l2-4z" fill="#7b4dff"/><circle cx="24" cy="25" r="8" fill="#ffd400"/><path d="M12 14h24M12 38h24" stroke="#fff" stroke-dasharray="2 2"/></svg>`,
  classeur: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="6" width="34" height="38" rx="4" fill="#1f4fb8"/><rect x="14" y="11" width="9" height="12" rx="1.5" fill="#ffd400"/><rect x="26" y="11" width="9" height="12" rx="1.5" fill="#fff"/><rect x="14" y="27" width="9" height="12" rx="1.5" fill="#fff"/><rect x="26" y="27" width="9" height="12" rx="1.5" fill="#8fb3ff"/><circle cx="8" cy="14" r="2" fill="#ccc"/><circle cx="8" cy="34" r="2" fill="#ccc"/></svg>`,
};

const tuile = (cle, titre, sous, onclick) =>
  el('button', { type: 'button', class: `tuile tuile--${cle}`, onclick },
    svg(ICONES[cle]),
    el('span', { class: 'tuile__titre', text: titre }),
    el('span', { class: 'tuile__sous', text: sous }));

/**
 * Table du croupier (hub) dans un <dialog> : le croupier derrière son comptoir, les compteurs,
 * et 5 tuiles qui ouvrent chacune sa fenêtre : 3 jeux, la boutique, le classeur.
 */
export function creerTable(
  magasin,
  { rng = Math.random, delai = attendre, conseiller = conseillerLocal, allerA = () => {}, quandFerme = () => {} } = {},
) {
  const ctx = { magasin, rng, delai, conseiller };
  const bulle = el('p', { class: 'casino__bulle', 'aria-live': 'polite' });
  let dernierClic = 0;
  let cible = null;
  const dire = (t) => { bulle.textContent = t; };

  const croupier = el('button', {
    type: 'button',
    class: 'casino__croupier',
    'aria-label': `Le croupier. Clique-le pour gagner ${REGLES.gainClic} jetons.`,
    onclick: () => {
      const maintenant = Date.now();
      if (maintenant - dernierClic < 250) return; // pas d'autoclic
      dernierClic = maintenant;
      magasin.maj(crediter(magasin.etat, REGLES.gainClic));
      dire(`${MERCIS[Math.floor(magasin.etat.jetons / REGLES.gainClic) % MERCIS.length]} +${REGLES.gainClic} jetons.`);
      sons.jouer('jeton');
      croupier.classList.remove('casino__croupier--clic');
      void croupier.offsetWidth;
      croupier.classList.add('casino__croupier--clic');
    },
  }, creerAvatar('pose-photo', { taille: 230, decoratif: true }), creerAvatar('croupier', { taille: 230, decoratif: true }));

  const comptoir = svg(COMPTOIR);
  comptoir.classList.add('casino__comptoir');

  const versAnnee = (annee) => {
    cible = annee;
    dialog.close();
  };
  const classeur = () => ouvrirClasseur(ctx, { allerVers: versAnnee });

  const dialog = el('dialog', { class: 'casino', 'aria-labelledby': 'casino-titre' },
    el('div', { class: 'casino__scene' }, bulle, croupier, comptoir),
    el('div', { class: 'casino__panneau' },
      el('div', { class: 'casino__haut' },
        el('h2', { id: 'casino-titre', text: 'La table du croupier' }),
        boutonSons(),
        bouton('Quitter la table', () => dialog.close())),
      compteurs(magasin),
      el('p', { class: 'jeu__aide', text: 'Clique sur le croupier pour gagner des jetons. Gagne une partie pour gagner des jetons dorés, échange-les contre des boosters : chaque carte restaure une année de la frise.' }),
      el('p', { class: 'casino__mention', text: 'Jeu sans argent réel — jetons fictifs. Ici, on ne gagne que des souvenirs.' }),
      el('nav', { class: 'casino__tuiles', 'aria-label': 'Jeux et collection' },
        tuile('roulette', 'Roulette', 'Mise sur ton numéro', () => ouvrirRoulette(ctx)),
        tuile('blackjack', 'Blackjack', 'Approche-toi de 21', () => ouvrirBlackjack(ctx)),
        tuile('machine', 'Machine à sous', 'Tire le levier', () => ouvrirMachine(ctx)),
        tuile('boutique', 'Boutique', 'Boosters contre jetons dorés', () => ouvrirBoutique(ctx, { versClasseur: classeur })),
        tuile('classeur', 'Classeur', 'Ta collection de cartes', classeur))));

  // L'événement close arrive après coup : on décide ici où va le focus (année choisie ou chibi).
  dialog.addEventListener('close', () => {
    const annee = cible;
    cible = null;
    if (annee) allerA(annee);
    else quandFerme();
  });

  async function ouvrir() {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.classList.remove('casino--costume');
    dire("C'est l'heure du du-du-duel ! … Une seconde, j'enfile mon costume.");
    await delai(900);
    dialog.classList.add('casino--costume');
    dire('Bienvenue à ma table ! Choisis ton jeu.');
  }

  return { dialog, ouvrir, ctx };
}

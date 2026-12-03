import { melanger } from './hasard.js';

const RANGS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'];
const ENSEIGNES = ['♠', '♥', '♦', '♣'];

/** Multiplicateur de la mise selon l'issue (mise rendue comprise). */
export const GAINS = { blackjack: 2.5, gagne: 2, egalite: 1, perdu: 0 };

/** Jeu de 52 cartes mélangé. */
export function creerSabot(rng) {
  const cartes = [];
  for (const enseigne of ENSEIGNES) for (const rang of RANGS) cartes.push({ rang, enseigne });
  return melanger(cartes, rng);
}

const valeurCarte = ({ rang }) => {
  if (rang === 'A') return 11;
  if (['V', 'D', 'R'].includes(rang)) return 10;
  return Number(rang);
};

/** Valeur d'une main : les as valent 11, ou 1 si la main dépasse 21. */
export function valeurMain(main) {
  let total = main.reduce((s, c) => s + valeurCarte(c), 0);
  let as = main.filter((c) => c.rang === 'A').length;
  while (total > 21 && as > 0) {
    total -= 10;
    as--;
  }
  return total;
}

const estBlackjack = (main) => main.length === 2 && valeurMain(main) === 21;

/** Le croupier tire jusqu'à 17 puis on compare. */
function conclure(partie) {
  let { sabot, croupier } = partie;
  while (valeurMain(croupier) < 17 && sabot.length) {
    croupier = [...croupier, sabot[0]];
    sabot = sabot.slice(1);
  }
  const j = valeurMain(partie.joueur);
  const c = valeurMain(croupier);
  let issue;
  if (c > 21 || j > c) issue = 'gagne';
  else if (j === c) issue = 'egalite';
  else issue = 'perdu';
  return { ...partie, sabot, croupier, fini: true, issue };
}

/**
 * Nouvelle donne : 2 cartes chacun. Blackjack d'entrée = partie finie.
 * @returns {{ sabot: object[], joueur: object[], croupier: object[], fini: boolean, issue: null|'blackjack'|'gagne'|'egalite'|'perdu' }}
 */
export function nouvellePartie(rng, sabot = creerSabot(rng)) {
  const [j1, c1, j2, c2, ...reste] = sabot;
  const partie = { sabot: reste, joueur: [j1, j2], croupier: [c1, c2], fini: false, issue: null };
  const bjJoueur = estBlackjack(partie.joueur);
  const bjCroupier = estBlackjack(partie.croupier);
  if (bjJoueur || bjCroupier) {
    const issue = bjJoueur && bjCroupier ? 'egalite' : bjJoueur ? 'blackjack' : 'perdu';
    return { ...partie, fini: true, issue };
  }
  return partie;
}

/** Le joueur tire une carte. Plus de 21 = perdu. */
export function tirer(partie) {
  if (partie.fini) return partie;
  const [carte, ...sabot] = partie.sabot;
  const joueur = [...partie.joueur, carte];
  if (valeurMain(joueur) > 21) return { ...partie, sabot, joueur, fini: true, issue: 'perdu' };
  if (valeurMain(joueur) === 21) return conclure({ ...partie, sabot, joueur });
  return { ...partie, sabot, joueur };
}

/** Le joueur s'arrête : le croupier joue. */
export const rester = (partie) => (partie.fini ? partie : conclure(partie));

/**
 * Probabilité de dépasser 21 en tirant une carte, sur les cartes que le joueur ne voit pas
 * (le sabot + la carte cachée du croupier).
 */
export function probaDepasser(partie) {
  const inconnues = [...partie.sabot, partie.croupier[1]];
  const depasse = inconnues.filter((c) => valeurMain([...partie.joueur, c]) > 21).length;
  return depasse / inconnues.length;
}

/** Texte lisible d'une carte, ex. « 10♥ ». */
export const nomCarte = ({ rang, enseigne }) => `${rang}${enseigne}`;

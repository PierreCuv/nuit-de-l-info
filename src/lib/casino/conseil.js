import { probaRoulette, PARIS } from './roulette.js';
import { PROBA_JACKPOT, PROBA_PAIRE } from './machine.js';
import { probaDepasser, valeurMain } from './blackjack.js';

/** 0.4865 → « 48,6 % » */
export const pourcent = (p) =>
  `${(Math.floor(p * 1000) / 10).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;

/**
 * Conseil du croupier : la probabilité est calculée ici (fiable, testée).
 * `texte` sert de repli quand l'IA est indisponible ; `faits` est ce qu'on envoie à l'IA pour qu'elle le reformule.
 * @returns {{ jeu: string, proba: number, faits: string, texte: string }}
 */
export function conseilRoulette(pari) {
  const proba = probaRoulette(pari);
  const libelle = pari.type === 'numero' ? `le numéro ${pari.numero ?? '?'}` : PARIS[pari.type].libelle.toLowerCase();
  const faits = `Roulette européenne, pari sur ${libelle} : ${PARIS[pari.type].cases} cases gagnantes sur 37, soit ${pourcent(proba)}. Gain x${PARIS[pari.type].mult}.`;
  const texte =
    pari.type === 'numero'
      ? `Un seul numéro ? ${pourcent(proba)} de chances, mon ami. Ça paie 36 fois, mais c'est un pari de rêveur !`
      : `${PARIS[pari.type].libelle} ? ${pourcent(proba)} de chances : presque une sur deux. C'est le zéro vert qui fait pencher la balance vers la maison.`;
  return { jeu: 'roulette', proba, faits, texte };
}

export function conseilBlackjack(partie) {
  const proba = probaDepasser(partie);
  const total = valeurMain(partie.joueur);
  const faits = `Blackjack : le joueur a ${total}. Probabilité de dépasser 21 en tirant une carte : ${pourcent(proba)}.`;
  const texte =
    proba >= 0.5
      ? `Tu as ${total}. Si tu tires, ${pourcent(proba)} de risque de sauter. Moi, je resterais…`
      : `Tu as ${total}. Seulement ${pourcent(proba)} de risque de dépasser 21 : tire, la chance sourit aux audacieux !`;
  return { jeu: 'blackjack', proba, faits, texte };
}

export function conseilMachine() {
  const proba = PROBA_JACKPOT;
  const faits = `Machine à sous, 3 rouleaux de 6 symboles : jackpot (3 identiques) ${pourcent(proba)}, soit 1 chance sur 36 ; paire ${pourcent(PROBA_PAIRE)}.`;
  const texte = `Jackpot ? 1 chance sur 36 (${pourcent(proba)}). Mais une paire tombe ${pourcent(PROBA_PAIRE)} du temps : ça rembourse le double !`;
  return { jeu: 'machine', proba, faits, texte };
}

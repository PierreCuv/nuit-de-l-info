/**
 * Prévention « jeu responsable » (défi CGI : aucun argent réel, pas d'incitation).
 * Texte officiel de prévention en France, repris tel quel.
 */
export const PREVENTION = {
  titre: 'Attention : ici les jetons sont fictifs, mais dans la vraie vie…',
  risques: 'Les jeux d\u2019argent et de hasard peuvent être dangereux : pertes d\u2019argent, conflits familiaux, addiction…',
  conseilsAvant: 'Retrouvez nos conseils sur ',
  site: 'joueurs-info-service.fr',
  url: 'https://www.joueurs-info-service.fr',
  conseilsApres: ' (09 74 75 13 13 – appel non surtaxé).',
};

/** Vrai quand une partie vient de faire passer le solde de jetons de positif à 0 (une fois par passage). */
export const vientDePasserAZero = (avant, apres) => avant > 0 && apres <= 0;

/** Répliques du croupier quand on le clique à sa table. */
export const ARRET_TROP_TOT = "Il n'y a pas de perdants, seulement des personnes qui ont arrêté trop tôt.";
export const MERCIS = ['Un pourboire ? Merci !', 'Tiens, des jetons.', 'Allez, je te fais crédit.', 'La maison régale !', ARRET_TROP_TOT];

/**
 * Réplique n° `rang` (tournante). Juste après une ruine, jamais « arrêté trop tôt » :
 * ce serait une incitation à rejouer, la prévention passe avant.
 */
export function repliqueCroupier(rang, apresRuine = false) {
  const liste = apresRuine ? MERCIS.filter((r) => r !== ARRET_TROP_TOT) : MERCIS;
  return liste[rang % liste.length];
}

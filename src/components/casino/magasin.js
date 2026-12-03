import { charger, sauver } from '../../lib/casino/sauvegarde.js';

/** État du joueur partagé par le chibi, la table et la frise ; sauvegardé à chaque changement. */
export function creerMagasin(stockage = globalThis.localStorage) {
  let etat = charger(stockage);
  const abonnes = new Set();
  return {
    get etat() {
      return etat;
    },
    maj(nouvel) {
      etat = nouvel;
      sauver(etat, stockage);
      abonnes.forEach((f) => f(etat));
    },
    abonner(f) {
      abonnes.add(f);
      f(etat);
      return () => abonnes.delete(f);
    },
  };
}

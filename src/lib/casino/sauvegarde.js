import { etatInitial } from './collection.js';

const CLE = 'musee-casino-v1';

const entierPositif = (n) => Number.isInteger(n) && n >= 0;

/** Garde seulement des valeurs valides : un stockage abîmé ne casse jamais le site. */
function nettoyer(brut) {
  const base = etatInitial();
  if (!brut || typeof brut !== 'object') return base;
  const cartes = {};
  if (brut.cartes && typeof brut.cartes === 'object') {
    for (const [annee, n] of Object.entries(brut.cartes)) if (entierPositif(n)) cartes[annee] = n;
  }
  return {
    jetons: entierPositif(brut.jetons) ? brut.jetons : base.jetons,
    cartes: Object.keys(cartes).length ? cartes : base.cartes,
    boosters: entierPositif(brut.boosters) ? brut.boosters : base.boosters,
    visiteLibre: brut.visiteLibre === true,
  };
}

/** Lit l'état du visiteur. Stockage absent, bloqué ou corrompu → état de départ. */
export function charger(stockage = globalThis.localStorage) {
  try {
    const texte = stockage?.getItem(CLE);
    return texte ? nettoyer(JSON.parse(texte)) : etatInitial();
  } catch {
    return etatInitial();
  }
}

/** Enregistre l'état. Échec silencieux (navigation privée, quota). */
export function sauver(etat, stockage = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE, JSON.stringify(etat));
  } catch {
    /* le jeu continue sans sauvegarde */
  }
}

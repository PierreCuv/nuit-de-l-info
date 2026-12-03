import { choisir } from './hasard.js';

/** Codes secrets (easter eggs) : suite de touches `KeyboardEvent.key`, en minuscules. */
export const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
export const ALL_IN = [...'allin'];

/**
 * Détecteur de code secret : `taper(touche)` rend true quand la suite vient d'être complétée.
 * Une erreur repart de zéro (ou de 1 si la touche fautive est le début du code).
 */
export function detecteurCode(code) {
  let i = 0;
  return (touche) => {
    const t = String(touche).toLowerCase();
    i = t === code[i] ? i + 1 : t === code[0] ? 1 : 0;
    if (i < code.length) return false;
    i = 0;
    return true;
  };
}

/** Mode aléatoire « Faites vos jeux » : une année au hasard, différente de l'actuelle si possible. */
export function anneeAuHasard(annees, actuelle, rng = Math.random) {
  const autres = annees.filter((a) => a !== actuelle);
  return choisir(autres.length ? autres : annees, rng);
}

/** Sons synthétisés (aucun fichier) : suites de [fréquence Hz, durée s]. Courts : ≤ 0,6 s. */
export const MELODIES = {
  jeton: [[880, 0.06], [1320, 0.08]],
  gagne: [[523, 0.1], [659, 0.1], [784, 0.16]],
  perdu: [[392, 0.12], [330, 0.2]],
  jackpot: [[784, 0.08], [784, 0.08], [784, 0.08], [1047, 0.3]],
};

/** Programme d'une mélodie : départ et fin de chaque note, en secondes depuis `debut`. */
export function programme(nom, debut = 0) {
  let t = debut;
  return (MELODIES[nom] ?? []).map(([freq, duree]) => {
    const note = { freq, debut: t, fin: t + duree };
    t += duree;
    return note;
  });
}

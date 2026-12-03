import { detecteurCode } from './casino/bonus.js';

/** Easter egg DOOM : le code « iddqd » (mode dieu de DOOM) ouvre la route secrète. */
export const IDDQD = [...'iddqd'];
export const ROUTE_DOOM = '#/iddqd';
export const MESSAGE_QUITTER = 'doom:quitter';

/** Rend `taper(touche)` qui vaut true quand « iddqd » vient d'être tapé. */
export const detecteurDoom = () => detecteurCode(IDDQD);

/** Frappe à ignorer : dans un champ de saisie ou une boîte de dialogue (chatbot, casino…). */
export const frappeIgnoree = (cible) =>
  Boolean(cible?.closest?.('input, textarea, select, [contenteditable], dialog'));

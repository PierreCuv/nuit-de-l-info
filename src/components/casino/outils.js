/**
 * Crée un élément sans innerHTML : le texte passe par textContent.
 * attrs : class, text, on<evenement> (écouteur), le reste en attributs (true = attribut vide).
 */
export function el(tag, attrs = {}, ...enfants) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  n.append(...enfants.flat().filter((e) => e != null && e !== false));
  return n;
}

/** Bouton texte, emoji décoratif caché aux lecteurs d'écran. */
export const bouton = (texte, onclick, emoji) =>
  el('button', { type: 'button', onclick }, emoji ? el('span', { 'aria-hidden': 'true', text: `${emoji} ` }) : null, texte);

export const mouvementReduit = () =>
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Pause d'animation, supprimée si le visiteur réduit les animations. */
export const attendre = (ms) => new Promise((r) => setTimeout(r, mouvementReduit() ? 0 : ms));

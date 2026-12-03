/**
 * Boutons qui lancent le mode démolition (défi Capgemini) : celui de la nav, et un petit « 🔨 Casser »
 * ajouté à chaque fenêtre modale (casino…), puisqu'une modale rend le reste de la page inerte.
 * Le jeu lui-même n'est téléchargé qu'au premier clic (budget Red Bull).
 */

/** @param {HTMLElement} bouton */
export function brancherLanceur(bouton) {
  bouton.addEventListener('click', async () => {
    const { activerCasseSite } = await import('./casse-site.js');
    activerCasseSite({ retourFocus: bouton });
  });
}

/** Ajoute un bouton « 🔨 Casser » à une fenêtre (une seule fois). */
export function equiperFenetre(fenetre) {
  if (fenetre.querySelector(':scope > .casse-site-lanceur')) return;
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'casse-site-lanceur';
  bouton.dataset.casseSiteIgnorer = '';
  bouton.textContent = '🔨 Casser';
  bouton.title = 'Mode démolition : casser cette fenêtre';
  bouton.style.cssText = 'position:fixed;left:.5rem;top:.5rem;z-index:5;font:inherit;padding:.3rem .6rem;'
    + 'border:2px solid #ffd45c;border-radius:.6rem;background:#0f1d4a;color:#fff;cursor:pointer';
  brancherLanceur(bouton);
  fenetre.append(bouton);
}

/** Bouton de la nav + chaque fenêtre `<dialog>` présente ou ajoutée plus tard. */
export function installerCasseSite(boutonNav, racine = document.body) {
  if (boutonNav) brancherLanceur(boutonNav);
  racine.querySelectorAll('dialog').forEach(equiperFenetre);
  new MutationObserver((changements) => {
    for (const { addedNodes } of changements) {
      for (const n of addedNodes) {
        if (n instanceof HTMLDialogElement) equiperFenetre(n);
        else if (n instanceof HTMLElement) n.querySelectorAll('dialog').forEach(equiperFenetre);
      }
    }
  }).observe(racine, { childList: true, subtree: true });
}

import { el } from './outils.js';

let compteur = 0;

/**
 * Fenêtre modale native (<dialog>) : focus piégé, Échap pour fermer, retirée du DOM à la fermeture,
 * focus rendu à l'élément qui l'a ouverte.
 * @param {{ titre: string, classe?: string, contenu: (fermer: () => void, auNettoyage: (f: () => void) => void) => Node[] }} options
 */
export function ouvrirModal({ titre, classe = '', contenu }) {
  const id = `modal-titre-${++compteur}`;
  const nettoyages = [];
  const retour = document.activeElement;
  const corps = el('div', { class: 'modal__corps' });
  const dialog = el('dialog', { class: `modal ${classe}`, 'aria-labelledby': id },
    el('header', { class: 'modal__tete' },
      el('h2', { id, text: titre }),
      el('button', { type: 'button', class: 'modal__fermer', 'aria-label': 'Fermer', text: '×', onclick: () => dialog.close() })),
    corps);
  corps.append(...contenu(() => dialog.close(), (f) => nettoyages.push(f)));
  dialog.addEventListener('close', () => {
    nettoyages.forEach((f) => f());
    dialog.remove();
    if (retour?.isConnected) retour.focus();
  });
  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  return dialog;
}

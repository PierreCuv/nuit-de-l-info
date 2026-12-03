import '../styles/doom.css';
import { detecteurDoom, frappeIgnoree, ROUTE_DOOM, MESSAGE_QUITTER } from '../lib/doom.js';

/**
 * Easter egg : taper « iddqd » (hors champ) ou l'événement `musee:doom` sur document ouvre la route secrète `#/iddqd`, qui affiche DOOM shareware
 * dans une iframe (public/doom/). Rien n'est chargé avant l'ouverture ; en quittant (bouton, Échap),
 * l'iframe est retirée du DOM : le moteur s'arrête et sa mémoire est libérée.
 */
export function installerDoom({ win = window, doc = document } = {}) {
  let ouvert = null;

  const fermer = () => {
    if (!ouvert) return;
    const { dialog, retour } = ouvert;
    ouvert = null;
    dialog.close?.();
    dialog.remove(); // emporte l'iframe : fin du moteur
    if (win.location.hash === ROUTE_DOOM) win.history.replaceState(null, '', win.location.pathname + win.location.search);
    retour?.focus?.();
  };

  const ouvrir = () => {
    if (ouvert) return;
    const dialog = doc.createElement('dialog');
    dialog.className = 'doom';
    dialog.setAttribute('aria-labelledby', 'doom-titre');
    dialog.innerHTML = `
      <div class="doom-barre">
        <h2 id="doom-titre">Salle secrète : DOOM (1993)</h2>
        <button type="button" class="doom-quitter">Quitter et revenir au musée</button>
      </div>
      <p class="doom-avertissement">Easter egg, jeu violent — DOOM shareware 1993, id Software. Sans son.
        Échap : retour au musée · Q : menu du jeu · flèches, Ctrl (tir), Espace (ouvrir).</p>
      <iframe class="doom-jeu" src="/doom/index.html" title="DOOM shareware, jouable au clavier"></iframe>`;
    const iframe = dialog.querySelector('iframe');
    dialog.querySelector('.doom-quitter').addEventListener('click', fermer);
    dialog.addEventListener('cancel', (ev) => { ev.preventDefault(); fermer(); });
    iframe.addEventListener('load', () => iframe.focus());
    ouvert = { dialog, iframe, retour: doc.activeElement };
    doc.body.append(dialog);
    dialog.showModal?.();
  };

  const suivreRoute = () => (win.location.hash === ROUTE_DOOM ? ouvrir() : fermer());

  const taper = detecteurDoom();
  const auClavier = (ev) => {
    if (frappeIgnoree(ev.target)) return;
    if (taper(ev.key)) win.location.hash = ROUTE_DOOM;
  };

  // 2e déclencheur : le formulaire de sortie (PR #40) envoie `musee:doom` ; annuler = « DOOM s'en charge ».
  const auSignal = (ev) => {
    ev.preventDefault();
    win.location.hash = ROUTE_DOOM;
  };

  // Échap dans le jeu : l'iframe a le focus, elle prévient le musée.
  const auMessage = (ev) => {
    if (ouvert && ev.source === ouvert.iframe.contentWindow && ev.data === MESSAGE_QUITTER) fermer();
  };

  doc.addEventListener('keydown', auClavier);
  doc.addEventListener('musee:doom', auSignal);
  win.addEventListener('hashchange', suivreRoute);
  win.addEventListener('message', auMessage);
  suivreRoute();

  return {
    ouvrir,
    fermer,
    retirer() {
      fermer();
      doc.removeEventListener('keydown', auClavier);
      doc.removeEventListener('musee:doom', auSignal);
      win.removeEventListener('hashchange', suivreRoute);
      win.removeEventListener('message', auMessage);
    },
  };
}

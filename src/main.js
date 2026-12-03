import { lireRoute } from './router.js';
import { hall } from './pages/hall.js';
import { plan } from './pages/plan.js';
import { salle } from './pages/salle.js';
import { frise } from './pages/frise.js';
import { introuvable } from './pages/introuvable.js';

const pages = { hall, plan, salle, frise, introuvable };
const main = document.getElementById('contenu');

async function afficher() {
  const { page, id } = lireRoute(location.hash);
  main.replaceChildren(...(await pages[page](id)));
  const titre = main.querySelector('h1');
  document.title = `${titre.textContent} · Musée 2046`;
  // Accessibilité : annoncer la nouvelle page aux lecteurs d'écran et au clavier.
  titre.setAttribute('tabindex', '-1');
  titre.focus();
}

addEventListener('hashchange', afficher);
afficher();

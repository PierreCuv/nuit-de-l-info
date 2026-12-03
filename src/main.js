import { lireRoute } from './router.js';
import { hall } from './pages/hall.js';
import { plan } from './pages/plan.js';
import { salle } from './pages/salle.js';
import { introuvable } from './pages/introuvable.js';

const pages = { hall, plan, salle, introuvable };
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

// Défi Capgemini : le mode démolition n'est téléchargé qu'au premier clic (budget Red Bull).
const boutonCasse = document.getElementById('casse-site');
boutonCasse?.addEventListener('click', async () => {
  const { activerCasseSite } = await import('./components/casse-site.js');
  activerCasseSite({ retourFocus: boutonCasse });
});
afficher();

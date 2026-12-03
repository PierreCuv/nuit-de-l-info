import { chargerFiches } from '../lib/fiches.js';
import { el } from '../lib/dom.js';
import { construirePage } from './page.js';

const main = document.getElementById('contenu');

async function demarrer() {
  try {
    main.replaceChildren(...construirePage(await chargerFiches()));
  } catch {
    main.replaceChildren(el('h1', {}, 'La frise est indisponible'), el('p', {}, 'Rechargez la page dans un instant.'));
  }
}

demarrer();

import { el } from '../lib/dom.js';
import { chargerFrise, AUJOURDHUI } from '../lib/frise.js';

function etape(o) {
  const etiquette = o.epoque === 'fiction' ? 'Fiction' : 'Réel';
  return el('li', { class: `oeuvre ${o.epoque}` },
    el('p', { class: 'etiquette' }, el('time', { datetime: String(o.annee) }, String(o.annee)), ` · ${etiquette}`),
    el('p', {}, el('a', { href: `#/salle/${o.salleId}` }, o.titre), ` · ${o.salleTitre}`),
  );
}

export async function frise() {
  const oeuvres = await chargerFrise();
  const repere = el('li', { class: 'repere' }, el('h2', {}, `${AUJOURDHUI} : aujourd'hui`),
    el('p', {}, 'Avant : le réel. Après : la fiction, des souvenirs du futur.'));
  return [
    el('h1', {}, 'Frise chronologique 2006 → 2046'),
    el('ol', { class: 'frise' },
      ...oeuvres.filter((o) => o.annee <= AUJOURDHUI).map(etape),
      repere,
      ...oeuvres.filter((o) => o.annee > AUJOURDHUI).map(etape),
    ),
  ];
}

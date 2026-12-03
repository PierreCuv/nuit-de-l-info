import { el } from '../lib/dom.js';
import { CATEGORIES, ANNEE_DEBUT, ANNEE_FIN, epoqueDe, grouperParAnnee } from '../lib/chronologie.js';

function carte(fiche) {
  const epoque = epoqueDe(fiche.annee);
  // Réel / fiction : libellé en texte, la couleur n'est qu'un renfort (WCAG 1.4.1).
  const etiquette = epoque === 'fiction' ? 'Fiction (souvenir du futur)' : 'Réel';
  const article = el('article', { class: `fiche ${epoque}` },
    el('h3', {}, fiche.titre),
    el('p', { class: 'etiquette' }, `${etiquette} · ${CATEGORIES[fiche.categorie]} · ${fiche.qui}`),
    el('p', {}, fiche.histoire),
    el('p', {}, el('strong', {}, 'Pourquoi c\'est une réussite : '), fiche.pourquoi),
  );
  if (fiche.source) article.append(el('p', {}, el('a', { href: fiche.source, rel: 'noopener' }, 'Source')));
  return article;
}

function annee({ annee: an, fiches }) {
  return el('li', { class: 'annee', id: `an-${an}` },
    el('h2', {}, String(an)),
    ...fiches.map(carte),
  );
}

/** Navigation par année : de simples liens d'ancre, utilisables au clavier. */
function navigation(groupes) {
  const liste = el('ol', { class: 'annees' });
  for (const { annee: an } of groupes) liste.append(el('li', {}, el('a', { href: `#an-${an}` }, String(an))));
  return el('nav', { class: 'navigation-annees', 'aria-label': 'Aller à une année' }, liste);
}

/**
 * Construit toute la page (une seule page qui défile) à partir des fiches.
 * @param {object[]} fiches
 * @returns {Node[]}
 */
export function construirePage(fiches) {
  const groupes = grouperParAnnee(fiches);
  return [
    el('section', { class: 'accueil' },
      el('h1', {}, `Le musée des réussites de l'Humanité, ${ANNEE_DEBUT} → ${ANNEE_FIN}`),
      el('p', {}, `Nous sommes en ${ANNEE_DEBUT}. Faites défiler : vingt ans de réussites imaginées, une année après l'autre.`),
      el('p', { class: 'etiquette' }, `Tout ce qui est daté après ${ANNEE_DEBUT} est de la fiction, assumée et joyeuse.`),
    ),
    navigation(groupes),
    el('ol', { class: 'chronologie' }, ...groupes.map(annee)),
    el('section', { class: 'sortie' },
      el('h2', {}, `${ANNEE_FIN} : et toi, qu'inventeras-tu ?`),
      el('p', {}, 'Le musée ne demande qu\'à grandir. Les prochaines réussites, c\'est vous.'),
      el('p', {}, el('a', { href: '#contenu' }, 'Remonter au début')),
    ),
  ];
}

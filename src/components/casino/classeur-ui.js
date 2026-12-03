import { el, bouton } from './outils.js';
import { carteSouvenir } from './visuels.js';
import { ouvrirModal } from './modal.js';
import { compteurs } from './commun.js';
import {
  ANNEES, REGLES, nbDoublons, nbObtenues, peutReroll, reroll, activerVisiteLibre,
} from '../../lib/casino/collection.js';

const PAR_PAGE = 9;

/** Classeur façon TCG : pages de 9 pochettes, cartes manquantes en pochette vide. */
export function ouvrirClasseur(ctx, { allerVers = () => {} } = {}) {
  return ouvrirModal({
    titre: 'Mon classeur',
    classe: 'modal--classeur',
    contenu: (fermer, auNettoyage) => {
      const { magasin, rng } = ctx;
      const pages = Math.ceil(ANNEES.length / PAR_PAGE);
      let page = 0;
      const grille = el('ul', { class: 'classeur__page' });
      const numero = el('span', { class: 'classeur__numero' });
      const stats = el('p', { class: 'classeur__stats' });
      const annonce = el('p', { class: 'jeu__annonce', 'aria-live': 'polite' });
      const actions = el('div', { class: 'jeu__actions' });

      function afficher() {
        const e = magasin.etat;
        grille.replaceChildren(...ANNEES.slice(page * PAR_PAGE, (page + 1) * PAR_PAGE).map((a) => {
          const n = e.cartes[a] ?? 0;
          if (!n) {
            return el('li', { class: 'pochette pochette--vide' },
              el('span', { class: 'pochette__annee', text: String(a) }),
              el('span', { class: 'pochette__inconnue', 'aria-hidden': 'true', text: '?' }),
              el('span', { class: 'pochette__statut', text: 'Pas encore obtenue' }));
          }
          // Nom du bouton = la carte elle-même + consigne masquée (pas d'aria-label qui cacherait le texte visible).
          return el('li', { class: 'pochette', 'data-annee': a },
            el('button', { type: 'button', class: 'pochette__bouton', onclick: () => { fermer(); allerVers(a); } },
              carteSouvenir(a),
              n > 1 ? el('span', { class: 'pochette__nombre', text: `x${n}` }) : null,
              el('span', { class: 'sr-only', text: `, voir cette année dans la frise${n > 1 ? `, ${n} exemplaires` : ''}` })));
        }));
        numero.textContent = `Page ${page + 1} / ${pages}`;
        stats.textContent = `${nbObtenues(e)}/${ANNEES.length} cartes · ${nbDoublons(e)} doublon${nbDoublons(e) > 1 ? 's' : ''}`;
        actions.replaceChildren(
          bouton(`Échanger ${REGLES.doublonsReroll} doublons contre une carte manquante`, () => {
            if (!peutReroll(magasin.etat)) return annoncer(`Il te faut ${REGLES.doublonsReroll} doublons et au moins une carte manquante.`);
            const r = reroll(magasin.etat, ANNEES, rng);
            magasin.maj(r.etat);
            page = Math.floor(ANNEES.indexOf(r.annee) / PAR_PAGE);
            afficher();
            grille.querySelector(`[data-annee="${r.annee}"]`)?.classList.add('pochette--nouvelle');
            annoncer(`Échange réussi : la carte ${r.annee} rejoint ton classeur !`);
          }, '🔄'),
          magasin.etat.visiteLibre
            ? el('p', { class: 'jeu__aide', text: 'Visite libre activée : toute la frise est visible.' })
            : bouton('Visite libre : tout débloquer sans jouer', () => {
              magasin.maj(activerVisiteLibre(magasin.etat));
              annoncer('Passe VIP : toute la frise est visible, même sans les cartes.');
              afficher();
            }, '🎟️'),
        );
      }
      const annoncer = (t) => { annonce.textContent = t; };
      const tourner = (d) => {
        page = (page + d + pages) % pages;
        afficher();
        grille.classList.remove('classeur__page--tourne');
        void grille.offsetWidth;
        grille.classList.add('classeur__page--tourne');
      };

      afficher();
      return [
        el('div', { class: 'jeu__barre' }, compteurs(magasin, auNettoyage), stats),
        el('div', { class: 'classeur' },
          el('div', { class: 'classeur__anneaux', 'aria-hidden': 'true' }, el('span'), el('span'), el('span')),
          grille),
        el('div', { class: 'classeur__nav' },
          el('button', { type: 'button', 'aria-label': 'Page précédente', text: '◀', onclick: () => tourner(-1) }),
          numero,
          el('button', { type: 'button', 'aria-label': 'Page suivante', text: '▶', onclick: () => tourner(1) })),
        actions,
        annonce,
      ];
    },
  });
}

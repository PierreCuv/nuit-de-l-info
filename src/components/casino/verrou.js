import { el, bouton } from './outils.js';
import { estDebloquee, nbObtenues, activerVisiteLibre, ANNEES } from '../../lib/casino/collection.js';

const anneeDe = (etape) => Number(etape.querySelector('h2[id^="carte-"]')?.id.slice(6));

/** Floute les années non débloquées de la frise, sans toucher au composant carte. */
export function appliquerVerrous(liste, etat) {
  for (const etape of liste.querySelectorAll('.etape')) {
    const annee = anneeDe(etape);
    const carte = etape.querySelector('.carte');
    const contenu = etape.querySelector('.carte__contenu');
    const image = etape.querySelector('.carte__image');
    if (!annee || !carte || !contenu) continue;
    const ouverte = estDebloquee(etat, annee);
    etape.classList.toggle('etape--verrouillee', !ouverte);
    let mot = carte.querySelector('.verrou');
    if (ouverte) {
      mot?.remove();
      contenu.removeAttribute('aria-hidden');
      image?.removeAttribute('aria-hidden');
      carte.removeAttribute('aria-label');
      carte.setAttribute('aria-labelledby', `carte-${annee}`);
    } else if (!mot) {
      mot = el('p', { class: 'verrou', text: `Souvenir effacé. Gagne la carte ${annee} au casino du croupier.` });
      carte.append(mot);
      contenu.setAttribute('aria-hidden', 'true');
      image?.setAttribute('aria-hidden', 'true'); // son alt dévoilerait le souvenir effacé
      carte.removeAttribute('aria-labelledby');
      carte.setAttribute('aria-label', `${annee} : souvenir effacé. Gagne sa carte au casino ou active la visite libre.`);
    }
  }
}

/**
 * Bandeau au-dessus de la frise : progression + explication + bouton « Visite libre ».
 * Se met à jour avec le magasin.
 */
export function installerVerrous(liste, magasin) {
  const texte = el('p');
  const libre = bouton('Visite libre : tout afficher sans jouer', () => magasin.maj(activerVisiteLibre(magasin.etat)));
  const bandeau = el('div', { class: 'casino-bandeau' }, texte, libre);
  liste.before(bandeau);
  magasin.abonner((etat) => {
    appliquerVerrous(liste, etat);
    const n = nbObtenues(etat);
    const toutes = etat.visiteLibre || n === ANNEES.length;
    libre.hidden = toutes;
    texte.textContent = toutes
      ? 'Toutes les cartes sont débloquées. Bonne visite !'
      : `Cartes gagnées ${n} / ${ANNEES.length}. Les autres souvenirs se sont effacés : réveille le guide en bas de page (clique-le 5 fois) pour les regagner au casino.`;
  });
  return bandeau;
}

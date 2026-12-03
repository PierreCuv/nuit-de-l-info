import { el, bouton } from './outils.js';
import { carteSouvenir, dosSouvenir, paquetBooster, jeton, RARETES, titreAnnee } from './visuels.js';
import { ouvrirModal } from './modal.js';
import { compteurs } from './commun.js';
import { REGLES, ouvrirBooster, rarete } from '../../lib/casino/collection.js';

/**
 * Boutique + ouverture de booster façon TCG :
 * 1. on déchire le paquet, 2. les cartes sortent face cachée, 3. on les retourne une par une.
 */
export function ouvrirBoutique(ctx, { versClasseur = () => {} } = {}) {
  return ouvrirModal({
    titre: 'Boutique de souvenirs',
    classe: 'modal--boutique',
    contenu: (fermer, auNettoyage) => {
      const { magasin, rng, delai } = ctx;
      const scene = el('div', { class: 'boutique__scene' });
      const annonce = el('p', { class: 'jeu__annonce', 'aria-live': 'polite' });
      const annoncer = (t) => { annonce.textContent = t; };

      function vitrine() {
        const paquet = paquetBooster();
        paquet.classList.add('paquet--vitrine');
        scene.replaceChildren(
          el('div', { class: 'boutique__vitrine' },
            paquet,
            el('div', { class: 'boutique__offre' },
              el('h3', { text: 'Booster « Souvenirs du futur »' }),
              el('p', { text: `${REGLES.tailleBooster} cartes, dont au moins une que tu n’as pas encore. Chaque nouvelle carte restaure une année de la frise.` }),
              el('p', { class: 'boutique__prix' }, jeton(0, { dore: true, taille: 30 }), jeton(0, { dore: true, taille: 30 }), ` ${REGLES.prixBooster} jetons dorés`),
              el('p', { class: 'jeu__aide', text: 'Les jetons dorés se gagnent en remportant une partie : roulette, blackjack ou machine à sous.' }),
              bouton('Acheter et ouvrir', acheter, '🎁'))),
        );
      }

      function acheter() {
        const r = ouvrirBooster(magasin.etat, undefined, rng);
        if (!r) return annoncer(`Il te faut ${REGLES.prixBooster} jetons dorés. Gagne une partie pour en obtenir !`);
        magasin.maj(r.etat);
        annoncer('Booster acheté ! Déchire-le.');
        dechirer(r.tirage);
      }

      function dechirer(tirage) {
        const paquet = paquetBooster();
        const action = el('button', { type: 'button', class: 'boutique__paquet' }, paquet, el('span', { class: 'boutique__consigne', text: 'Déchirer le paquet' }));
        action.addEventListener('click', async () => {
          if (paquet.classList.contains('paquet--ouvert')) return;
          paquet.classList.add('paquet--ouvert');
          await delai(700);
          reveler(tirage);
        }, { once: false });
        scene.replaceChildren(action);
        action.focus();
      }

      function reveler(tirage) {
        let i = 0;
        const pile = el('button', { type: 'button', class: 'boutique__pile' });
        const consigne = el('span', { class: 'boutique__consigne' });
        const reveles = el('ol', { class: 'boutique__reveles', 'aria-label': 'Cartes obtenues' });
        const majPile = () => {
          const restantes = tirage.length - i;
          pile.replaceChildren(...Array.from({ length: restantes }, (_, k) => {
            const dos = dosSouvenir();
            dos.style.setProperty('--k', String(k));
            return dos;
          }));
          pile.setAttribute('aria-label', `Retourner la carte ${i + 1} sur ${tirage.length}`);
          consigne.textContent = `Retourner la carte (${i + 1}/${tirage.length})`;
        };
        pile.addEventListener('click', () => {
          if (i >= tirage.length) return;
          const { annee, nouvelle } = tirage[i];
          const r = rarete(annee);
          const flip = el('li', { class: `retourne retourne--${r}` },
            el('div', { class: 'retourne__interieur' }, dosSouvenir(), carteSouvenir(annee)),
            nouvelle ? el('span', { class: 'badge-nouvelle', text: 'Nouvelle !' }) : el('span', { class: 'badge-doublon', text: 'Doublon' }));
          reveles.append(flip);
          void flip.offsetWidth;
          flip.classList.add('retourne--face');
          annoncer(`${annee}, ${titreAnnee(annee)}, ${RARETES[r]}. ${nouvelle ? 'Nouvelle carte !' : 'Doublon.'}`);
          i++;
          if (i < tirage.length) majPile();
          else fin(tirage);
        });
        majPile();
        scene.replaceChildren(el('div', { class: 'boutique__ouverture' }, el('div', { class: 'boutique__pile-zone' }, pile, consigne), reveles));
        pile.focus();
      }

      function fin(tirage) {
        const nouvelles = tirage.filter((c) => c.nouvelle).length;
        const zone = scene.querySelector('.boutique__pile-zone');
        const suite = el('div', { class: 'boutique__fin' },
          el('p', { text: `${nouvelles} nouvelle${nouvelles > 1 ? 's' : ''} carte${nouvelles > 1 ? 's' : ''} : ${nouvelles ? 'des années de la frise sont restaurées !' : 'tes doublons pourront être échangés dans le classeur.'}` }),
          bouton('Ouvrir un autre booster', acheter, '🎁'),
          bouton('Voir le classeur', () => { fermer(); versClasseur(); }, '📒'),
          bouton('Retour à la boutique', vitrine));
        zone.replaceWith(suite);
        suite.querySelector('button').focus();
      }

      vitrine();
      return [el('div', { class: 'jeu__barre' }, compteurs(magasin, auNettoyage)), scene, annonce];
    },
  });
}

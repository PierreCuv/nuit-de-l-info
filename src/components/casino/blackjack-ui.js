import { el, bouton } from './outils.js';
import { carteJeu, jeton } from './visuels.js';
import { ouvrirModal } from './modal.js';
import { creerTableDeJeu, selecteurJetons } from './commun.js';
import { nouvellePartie, tirer, rester, valeurMain, GAINS } from '../../lib/casino/blackjack.js';
import { conseilBlackjack } from '../../lib/casino/conseil.js';

const ISSUES = { blackjack: 'Blackjack !', gagne: 'Gagné !', egalite: 'Égalité, mise rendue.', perdu: 'Perdu…' };
const BONUS = { blackjack: 2, gagne: 1, egalite: 0, perdu: 0 };

/** Ouvre la table de blackjack. */
export function ouvrirBlackjack(ctx) {
  return ouvrirModal({
    titre: 'Blackjack',
    classe: 'modal--blackjack',
    contenu: (fermer, auNettoyage) => {
      const t = creerTableDeJeu(ctx, auNettoyage);
      const selecteur = selecteurJetons(10);
      let mise = 0;
      let partie = null;
      let affichees = { joueur: 0, croupier: 0, cachee: false };
      const enCours = () => partie && !partie.fini;

      const mainCroupier = el('div', { class: 'bj__main', role: 'group', 'aria-label': 'Main du croupier' });
      const mainJoueur = el('div', { class: 'bj__main', role: 'group', 'aria-label': 'Ta main' });
      const totalCroupier = el('span', { class: 'bj__total' });
      const totalJoueur = el('span', { class: 'bj__total' });
      const cercle = el('div', { class: 'bj__cercle', 'aria-live': 'polite' });
      const boutonsJeu = el('div', { class: 'jeu__actions' });

      const majMise = () => {
        cercle.replaceChildren(...(mise ? [jeton(mise >= 100 ? 100 : mise >= 50 ? 50 : mise >= 25 ? 25 : mise >= 10 ? 10 : 5, { taille: 46 }), el('span', { text: `${mise} jetons` })] : [el('span', { text: 'Mise' })]));
      };

      /** Ajoute seulement les nouvelles cartes (animation de distribution) ; retourne la carte cachée à la fin. */
      function afficherMains() {
        const cachee = enCours();
        const ajoute = (conteneur, cartes, deja, decalage) => {
          cartes.slice(deja).forEach((c, i) => {
            const carte = carteJeu(c);
            carte.classList.add('cj--entree');
            carte.style.animationDelay = `${(i + decalage) * 0.18}s`;
            conteneur.append(carte);
          });
        };
        if (!partie) return;
        if (affichees.joueur === 0) {
          mainJoueur.replaceChildren();
          mainCroupier.replaceChildren();
        }
        ajoute(mainJoueur, partie.joueur, affichees.joueur, 0);
        if (affichees.croupier === 0) {
          ajoute(mainCroupier, partie.croupier.slice(0, 1), 0, 1);
          const dos = carteJeu(partie.croupier[1], { cachee: true });
          dos.classList.add('cj--entree', 'bj__cachee');
          dos.style.animationDelay = '.54s';
          mainCroupier.append(dos);
        }
        if (!cachee && affichees.cachee) {
          const dos = mainCroupier.querySelector('.bj__cachee');
          const face = carteJeu(partie.croupier[1]);
          face.classList.add('cj--retournee');
          dos.replaceWith(face);
          ajoute(mainCroupier, partie.croupier, 2, 0);
        } else if (!cachee && affichees.croupier === 0) {
          // partie finie dès la donne (blackjack) : on montre tout
          mainCroupier.querySelector('.bj__cachee')?.replaceWith(carteJeu(partie.croupier[1]));
          ajoute(mainCroupier, partie.croupier, 2, 0);
        }
        affichees = { joueur: partie.joueur.length, croupier: partie.croupier.length, cachee };
        totalJoueur.textContent = String(valeurMain(partie.joueur));
        totalCroupier.textContent = cachee ? String(valeurMain(partie.croupier.slice(0, 1))) : String(valeurMain(partie.croupier));
      }

      function conclure() {
        afficherMains();
        if (!partie.fini) {
          t.annoncer(`Tu as ${valeurMain(partie.joueur)}. Tirer ou rester ?`);
          return;
        }
        const resultat = t.regler(mise, mise * GAINS[partie.issue], BONUS[partie.issue]);
        const gagne = partie.issue === 'blackjack' || partie.issue === 'gagne';
        t.annoncer(`${ISSUES[partie.issue]} ${resultat}`, gagne ? 'gagne' : partie.issue === 'perdu' ? 'perdu' : '');
        t.dire(gagne ? 'Bien joué ! Je n’ai rien vu venir.' : partie.issue === 'perdu' ? 'La maison l’emporte !' : 'Match nul, on rejoue ?');
        mise = 0;
        majMise();
      }

      const jouer = (action) => () => {
        if (!enCours()) return t.annoncer('Pose ta mise et distribue d’abord.');
        partie = action(partie);
        conclure();
      };

      boutonsJeu.append(
        bouton('Distribuer', () => {
          if (enCours()) return t.annoncer('Finis d’abord cette main.');
          if (!mise) return t.annoncer('Clique sur un jeton puis sur « Miser » pour poser ta mise.');
          if (!t.prendreMise(mise)) return;
          partie = nouvellePartie(t.rng);
          affichees = { joueur: 0, croupier: 0, cachee: false };
          t.dire('Cartes !');
          conclure();
        }, '🂠'),
        bouton('Tirer', jouer(tirer)),
        bouton('Rester', jouer(rester)),
        t.boutonConseil(() => {
          if (enCours()) return conseilBlackjack(partie);
          t.dire('Distribue d’abord, je te conseillerai ensuite !');
          return null;
        }),
      );
      majMise();

      return [
        el('div', { class: 'jeu__barre' }, t.compteurs, t.croupier),
        el('div', { class: 'bj' },
          el('div', { class: 'bj__zone' }, el('p', { class: 'bj__label' }, 'Croupier ', totalCroupier), mainCroupier),
          el('p', { class: 'bj__regle', text: 'Le blackjack paie 3 pour 2 · Le croupier tire jusqu’à 17' }),
          el('div', { class: 'bj__zone' }, mainJoueur, el('p', { class: 'bj__label' }, 'Toi ', totalJoueur)),
          cercle),
        el('div', { class: 'bj__mise' },
          selecteur.el,
          bouton('Miser', () => {
            if (enCours()) return t.annoncer('La main est en cours.');
            if (mise + selecteur.valeur() > ctx.magasin.etat.jetons) return t.annoncer('Pas assez de jetons.', 'perdu');
            mise += selecteur.valeur();
            majMise();
          }, '➕'),
          bouton('Effacer', () => { if (!enCours()) { mise = 0; majMise(); } })),
        boutonsJeu,
        t.annonce,
      ];
    },
  });
}

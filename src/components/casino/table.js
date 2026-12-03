import { el, bouton, attendre } from './outils.js';
import { creerAvatar } from '../avatar.js';
import { conseillerLocal } from './ia.js';
import { cartesFrise } from '../../lib/frise.js';
import {
  REGLES, ANNEES, rarete, miser, payer, crediter, acheterBooster, ouvrirBooster, nbDoublons, peutReroll,
  reroll, activerVisiteLibre, nbObtenues,
} from '../../lib/casino/collection.js';
import { PARIS, couleur, lancerRoulette, multiplicateurRoulette } from '../../lib/casino/roulette.js';
import { tirerRouleaux, resultatMachine, symbole } from '../../lib/casino/machine.js';
import { nouvellePartie, tirer, rester, valeurMain, nomCarte, GAINS } from '../../lib/casino/blackjack.js';
import { conseilRoulette, conseilBlackjack, conseilMachine } from '../../lib/casino/conseil.js';

const TITRES = Object.fromEntries(cartesFrise().map((c) => [c.annee, c.titre]));
const RARETES = { commune: 'Commune', rare: 'Rare', legendaire: 'Légendaire' };
const MISES = [10, 25, 50, 100];
const ISSUES_BJ = { blackjack: 'Blackjack !', gagne: 'Gagné !', egalite: 'Égalité.', perdu: 'Perdu…' };
const ISSUES_MACHINE = { jackpot: 'JACKPOT !', paire: 'Une paire !', perdu: 'Pas de chance.' };
const MERCIS = ['Un pourboire ? Merci !', 'Tiens, des jetons.', 'Allez, je te fais crédit.', 'La maison régale !'];

/** Comptoir du croupier : SVG constant (aucune donnée externe), tapis vert, bois, jetons. */
const COMPTOIR = `<svg viewBox="0 0 400 130" xmlns="http://www.w3.org/2000/svg" focusable="false">
<rect x="0" y="22" width="400" height="108" rx="10" fill="#5a2f17"/>
<rect x="-4" y="10" width="408" height="24" rx="8" fill="#8a4f2a"/>
<rect x="-4" y="10" width="408" height="6" rx="3" fill="#b06a3b"/>
<rect x="22" y="46" width="356" height="70" rx="8" fill="#0f6b3a" stroke="#ffd400" stroke-width="3"/>
<text x="200" y="90" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#ffd400" letter-spacing="3">CASINO DU MUSÉE</text>
<g stroke="#fff" stroke-width="2" stroke-dasharray="4 3">
<circle cx="300" cy="6" r="10" fill="#d62f2f"/><circle cx="324" cy="6" r="10" fill="#1f4fb8"/><circle cx="312" cy="-4" r="10" fill="#111"/>
<circle cx="82" cy="6" r="10" fill="#ffd400"/>
</g></svg>`;

/**
 * Table du croupier dans un <dialog> modal (focus piégé, Échap pour fermer).
 * @param {ReturnType<import('./magasin.js').creerMagasin>} magasin
 */
export function creerTable(
  magasin,
  { rng = Math.random, delai = attendre, conseiller = conseillerLocal, allerA = () => {}, quandFerme = () => {} } = {},
) {
  const solde = el('p', { class: 'casino__solde' });
  const annonce = el('p', { class: 'casino__annonce', 'aria-live': 'polite' });
  const bulle = el('p', { class: 'casino__bulle', 'aria-live': 'polite' });
  const zone = el('section', { class: 'casino__zone', 'aria-labelledby': 'casino-vue' });
  let dernierClic = 0;

  const dire = (t) => { bulle.textContent = t; };
  const annoncer = (t) => { annonce.textContent = t; };

  const croupier = el(
    'button',
    { type: 'button', class: 'casino__croupier', 'aria-label': `Le croupier. Clique-le pour gagner ${REGLES.gainClic} jetons.`, onclick: clicCroupier },
    creerAvatar('pose-photo', { taille: 230, decoratif: true }),
    creerAvatar('croupier', { taille: 230, decoratif: true }),
  );
  const comptoir = el('div', { class: 'casino__comptoir', 'aria-hidden': 'true' });
  comptoir.innerHTML = COMPTOIR; // constante du code, pas de donnée externe

  const dialog = el(
    'dialog',
    { class: 'casino', 'aria-labelledby': 'casino-titre' },
    el('div', { class: 'casino__scene' }, bulle, croupier, comptoir),
    el(
      'div',
      { class: 'casino__panneau' },
      el('div', { class: 'casino__haut' },
        el('h2', { id: 'casino-titre', text: 'La table du croupier' }),
        solde,
        bouton('Quitter la table', () => dialog.close()),
      ),
      el('nav', { class: 'casino__choix', 'aria-label': 'Jeux et collection' },
        bouton('Roulette', () => vue('roulette'), '🎡'),
        bouton('Blackjack', () => vue('blackjack'), '🃏'),
        bouton('Machine à sous', () => vue('machine'), '🎰'),
        bouton('Shop', () => vue('shop'), '🛍️'),
        bouton('Classeur', () => vue('classeur'), '📒'),
      ),
      zone,
      annonce,
    ),
  );
  // L'événement close arrive après coup : on décide ici où va le focus (année choisie ou chibi).
  let cible = null;
  dialog.addEventListener('close', () => {
    const annee = cible;
    cible = null;
    if (annee) allerA(annee);
    else quandFerme();
  });

  magasin.abonner((e) => {
    solde.textContent = `${e.jetons} jetons · ${e.boosters} booster${e.boosters > 1 ? 's' : ''} à ouvrir · ${nbObtenues(e)}/${ANNEES.length} cartes`;
  });

  function clicCroupier() {
    const maintenant = Date.now();
    if (maintenant - dernierClic < 250) return; // pas d'autoclic
    dernierClic = maintenant;
    magasin.maj(crediter(magasin.etat, REGLES.gainClic));
    dire(`${MERCIS[magasin.etat.jetons % MERCIS.length]} +${REGLES.gainClic} jetons.`);
  }

  function prendreMise(mise) {
    const e = miser(magasin.etat, mise);
    if (!e) {
      annoncer('Pas assez de jetons : clique sur le croupier pour en gagner.');
      return false;
    }
    magasin.maj(e);
    return true;
  }

  function regler(mise, mult, options) {
    const r = payer(magasin.etat, mise, mult, rng, options);
    magasin.maj(r.etat);
    const gain = r.gain > 0 ? `Tu récupères ${r.gain} jetons.` : 'La mise est perdue.';
    return `${gain}${r.booster ? ' Bonus : un booster offert, ouvre-le au shop !' : ''}`;
  }

  function champMise() {
    const select = el('select', {}, ...MISES.map((m) => el('option', { value: m, text: `${m} jetons` })));
    return { champ: el('label', { class: 'casino__champ' }, 'Mise ', select), valeur: () => Number(select.value) };
  }

  function boutonConseil(calcul) {
    return bouton(`Conseil du croupier (${REGLES.prixConseil} jetons)`, async () => {
      const conseil = calcul();
      if (!conseil) return;
      if (!prendreMise(REGLES.prixConseil)) return;
      dire('Hmm, laisse-moi réfléchir…');
      dire(await conseiller(conseil));
    }, '💬');
  }

  const VUES = {
    accueil: () => [
      'Choisis ton jeu',
      el('p', { text: 'Clique sur le croupier pour gagner des jetons, joue pour en gagner plus. Les victoires rapportent parfois des boosters de cartes souvenirs : chaque carte restaure une année de la frise.' }),
    ],

    roulette() {
      const mise = champMise();
      const type = el('select', {}, ...Object.entries(PARIS).map(([k, p]) => el('option', { value: k, text: `${p.libelle} (x${p.mult})` })));
      const numero = el('input', { type: 'number', min: 0, max: 36, value: 17 });
      const pari = () => ({ type: type.value, numero: Number(numero.value) });
      const roue = el('p', { class: 'casino__roue', 'aria-hidden': 'true', text: '🎡' });
      let occupe = false;
      const lancer = bouton('Lancer la bille', async () => {
        if (occupe) return;
        const p = pari();
        if (p.type === 'numero' && !(Number.isInteger(p.numero) && p.numero >= 0 && p.numero <= 36)) {
          annoncer('Choisis un numéro entre 0 et 36.');
          return;
        }
        if (!prendreMise(mise.valeur())) return;
        occupe = true;
        roue.classList.add('casino--tourne');
        await delai(900);
        roue.classList.remove('casino--tourne');
        const n = lancerRoulette(rng);
        roue.textContent = String(n);
        roue.dataset.couleur = couleur(n);
        const gagne = multiplicateurRoulette(p, n);
        annoncer(`La bille tombe sur le ${n} ${couleur(n)}. ${gagne ? 'Gagné !' : 'Perdu.'} ${regler(mise.valeur(), gagne)}`);
        occupe = false;
      });
      return [
        'Roulette',
        el('p', { text: 'Pari sur une couleur, la parité ou un numéro. Le zéro est vert : il fait gagner la maison.' }),
        el('div', { class: 'casino__ligne' }, el('label', { class: 'casino__champ' }, 'Pari ', type), el('label', { class: 'casino__champ' }, 'Numéro (0-36) ', numero), mise.champ),
        roue,
        el('div', { class: 'casino__actions' }, lancer, boutonConseil(() => conseilRoulette(pari()))),
      ];
    },

    blackjack() {
      const mise = champMise();
      const mains = el('div', { class: 'casino__mains' }, el('p', { text: 'Approche-toi le plus possible de 21 sans dépasser. Le croupier tire jusqu’à 17.' }));
      let partie = null;
      let miseEnCours = 0;
      const enCours = () => partie && !partie.fini;
      const ligne = (qui, texte) => el('p', {}, el('strong', { text: `${qui} : ` }), texte);
      function afficher() {
        mains.replaceChildren(
          ligne('Ta main', `${partie.joueur.map(nomCarte).join(' ')} (${valeurMain(partie.joueur)})`),
          ligne('Croupier', enCours()
            ? `${nomCarte(partie.croupier[0])} + une carte cachée`
            : `${partie.croupier.map(nomCarte).join(' ')} (${valeurMain(partie.croupier)})`),
        );
        if (partie.fini) annoncer(`${ISSUES_BJ[partie.issue]} ${regler(miseEnCours, GAINS[partie.issue])}`);
        else annoncer(`Tu as ${valeurMain(partie.joueur)}. Tirer ou rester ?`);
      }
      const jouer = (action) => () => {
        if (!enCours()) {
          annoncer('Distribue d’abord les cartes.');
          return;
        }
        partie = action(partie);
        afficher();
      };
      return [
        'Blackjack',
        el('div', { class: 'casino__ligne' }, mise.champ),
        mains,
        el('div', { class: 'casino__actions' },
          bouton('Distribuer', () => {
            if (enCours()) {
              annoncer('Finis d’abord cette main.');
              return;
            }
            if (!prendreMise(mise.valeur())) return;
            miseEnCours = mise.valeur();
            partie = nouvellePartie(rng);
            afficher();
          }),
          bouton('Tirer une carte', jouer(tirer)),
          bouton('Rester', jouer(rester)),
          boutonConseil(() => {
            if (enCours()) return conseilBlackjack(partie);
            dire('Distribue d’abord les cartes, je te conseillerai ensuite !');
            return null;
          }),
        ),
      ];
    },

    machine() {
      const mise = champMise();
      const rouleaux = el('p', { class: 'casino__rouleaux', role: 'img', 'aria-label': 'Rouleaux pas encore lancés' },
        ...[0, 1, 2].map(() => el('span', { text: '❔' })));
      let occupe = false;
      const levier = bouton('Tirer le levier', async () => {
        if (occupe) return;
        if (!prendreMise(mise.valeur())) return;
        occupe = true;
        const tirage = tirerRouleaux(rng);
        rouleaux.classList.add('casino--tourne');
        await delai(800);
        rouleaux.classList.remove('casino--tourne');
        tirage.forEach((id, i) => { rouleaux.children[i].textContent = symbole(id).emoji; });
        rouleaux.setAttribute('aria-label', `Rouleaux : ${tirage.map((id) => symbole(id).nom).join(', ')}`);
        const res = resultatMachine(tirage);
        dialog.classList.toggle('casino--jackpot', res.type === 'jackpot');
        annoncer(`${tirage.map((id) => symbole(id).nom).join(', ')}. ${ISSUES_MACHINE[res.type]} ${regler(mise.valeur(), res.mult, { jackpot: res.type === 'jackpot' })}`);
        occupe = false;
      });
      return [
        'Machine à sous',
        el('p', { text: '3 symboles identiques : jackpot x10 et booster garanti. 2 identiques : x2.' }),
        el('div', { class: 'casino__ligne' }, mise.champ),
        rouleaux,
        el('div', { class: 'casino__actions' }, levier, boutonConseil(conseilMachine)),
      ];
    },

    shop() {
      const resultat = el('ul', { class: 'casino__tirage' });
      const doublons = el('p');
      const carteTiree = ({ annee, nouvelle }) =>
        el('li', { class: `casino__carte casino__carte--${rarete(annee)}` },
          el('strong', { text: String(annee) }), ` ${TITRES[annee]} · ${RARETES[rarete(annee)]} · `,
          el('em', { text: nouvelle ? 'Nouvelle !' : 'Doublon' }));
      const majDoublons = () => {
        doublons.textContent = `Doublons : ${nbDoublons(magasin.etat)}. ${REGLES.doublonsReroll} doublons = 1 carte que tu n’as pas encore, garantie.`;
      };
      majDoublons();
      return [
        'Shop',
        el('p', { text: `Un booster contient ${REGLES.tailleBooster} cartes souvenirs. Chaque nouvelle carte restaure une année de la frise.` }),
        el('div', { class: 'casino__actions' },
          bouton(`Acheter un booster (${REGLES.prixBooster} jetons)`, () => {
            const e = acheterBooster(magasin.etat);
            if (!e) return annoncer(`Il te faut ${REGLES.prixBooster} jetons. Joue ou clique sur le croupier !`);
            magasin.maj(e);
            annoncer('Booster acheté ! Tu peux l’ouvrir.');
          }, '🎁'),
          bouton('Ouvrir un booster', () => {
            const r = ouvrirBooster(magasin.etat, ANNEES, rng);
            if (!r) return annoncer('Aucun booster à ouvrir. Achète-en un ou gagne une partie.');
            magasin.maj(r.etat);
            resultat.replaceChildren(...r.tirage.map(carteTiree));
            majDoublons();
            annoncer(`Booster ouvert : ${r.tirage.map((t) => `${t.annee}${t.nouvelle ? ' (nouvelle)' : ''}`).join(', ')}.`);
          }, '✨'),
        ),
        resultat,
        doublons,
        bouton('Échanger 3 doublons', () => {
          if (!peutReroll(magasin.etat)) return annoncer(`Il te faut ${REGLES.doublonsReroll} doublons et au moins une carte manquante.`);
          const r = reroll(magasin.etat, ANNEES, rng);
          magasin.maj(r.etat);
          resultat.replaceChildren(carteTiree({ annee: r.annee, nouvelle: true }));
          majDoublons();
          annoncer(`Échange réussi : la carte ${r.annee} rejoint ton classeur !`);
        }, '🔄'),
      ];
    },

    classeur() {
      const e = magasin.etat;
      const grille = el('ul', { class: 'casino__classeur' }, ...ANNEES.map((a) => {
        const n = e.cartes[a] ?? 0;
        if (n === 0) {
          return el('li', { class: 'casino__case casino__case--vide' },
            el('span', { class: 'casino__case-annee', text: String(a) }), el('span', { text: 'Verrouillée' }));
        }
        return el('li', { class: `casino__case casino__case--${rarete(a)}` },
          el('button', { type: 'button', onclick: () => { cible = a; dialog.close(); } },
            el('span', { class: 'casino__case-annee', text: String(a) }),
            el('span', { text: TITRES[a] }),
            el('span', { class: 'casino__case-rarete', text: `${RARETES[rarete(a)]}${n > 1 ? ` · x${n}` : ''}` })));
      }));
      const libre = e.visiteLibre
        ? el('p', { text: 'Visite libre activée : toute la frise est visible.' })
        : bouton('Visite libre : tout débloquer sans jouer', () => {
          magasin.maj(activerVisiteLibre(magasin.etat));
          dire('Je te fais un passe VIP : toute la frise est à toi !');
          vue('classeur');
        }, '🎟️');
      return [
        'Classeur',
        el('p', { text: `${nbObtenues(e)}/${ANNEES.length} cartes. Choisis une carte obtenue pour voir son année dans la frise.` }),
        grille,
        libre,
      ];
    },
  };

  function vue(nom) {
    const [titre, ...contenu] = VUES[nom]();
    const h3 = el('h3', { id: 'casino-vue', tabindex: '-1', text: titre });
    zone.replaceChildren(h3, ...contenu);
    annoncer('');
    h3.focus();
  }

  async function ouvrir() {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.classList.remove('casino--costume');
    dire("C'est l'heure du du-du-duel ! … Une seconde, j'enfile mon costume.");
    vue('accueil');
    await delai(800);
    dialog.classList.add('casino--costume');
    dire('Bienvenue à ma table ! Choisis ton jeu.');
  }

  return { dialog, ouvrir, vue };
}

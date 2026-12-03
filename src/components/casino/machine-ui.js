import { el, bouton } from './outils.js';
import { ouvrirModal } from './modal.js';
import { creerTableDeJeu } from './commun.js';
import { SYMBOLES, tirerRouleaux, resultatMachine, symbole } from '../../lib/casino/machine.js';
import { conseilMachine } from '../../lib/casino/conseil.js';

const MISES = [5, 10, 25, 50, 100];
const ISSUES = { jackpot: 'JACKPOT !', paire: 'Une paire !', perdu: 'Pas de chance…' };
const BONUS = { jackpot: 5, paire: 1, perdu: 0 };

const caseSymbole = (s) => el('span', { class: 'rouleau__symbole', text: s.emoji });

/** Un rouleau : une bande de symboles qui défile, puis s'arrête sur le résultat (au centre). */
function creerRouleau(i) {
  const bande = el('div', { class: 'rouleau__bande' });
  const voisin = (id, d) => SYMBOLES[(SYMBOLES.findIndex((s) => s.id === id) + d + SYMBOLES.length) % SYMBOLES.length];
  const arreter = (id) => {
    bande.classList.remove('rouleau__bande--tourne');
    bande.replaceChildren(caseSymbole(voisin(id, -1)), caseSymbole(symbole(id)), caseSymbole(voisin(id, 1)));
    bande.classList.remove('rouleau__bande--arret');
    void bande.offsetWidth;
    bande.classList.add('rouleau__bande--arret');
  };
  arreter(SYMBOLES[i * 2].id);
  return {
    el: el('div', { class: 'rouleau' }, bande),
    lancer() {
      bande.replaceChildren(...[...SYMBOLES, ...SYMBOLES].map(caseSymbole));
      bande.classList.add('rouleau__bande--tourne');
    },
    arreter,
  };
}

/** Ouvre la machine à sous. */
export function ouvrirMachine(ctx) {
  return ouvrirModal({
    titre: 'Machine à sous',
    classe: 'modal--machine',
    contenu: (fermer, auNettoyage) => {
      const t = creerTableDeJeu(ctx, auNettoyage);
      let indexMise = 1;
      let occupe = false;
      const rouleaux = [0, 1, 2].map(creerRouleau);
      const affichageMise = el('output', { class: 'slot__mise-valeur', text: `${MISES[indexMise]}` });
      const ampoules = Array.from({ length: 16 }, () => el('span', { class: 'slot__ampoule' }));
      const ecran = el('div', { class: 'slot__ecran', role: 'img', 'aria-label': 'Rouleaux prêts' }, ...rouleaux.map((r) => r.el), el('div', { class: 'slot__ligne' }));
      const machine = el('div', { class: 'slot' });

      const changerMise = (d) => {
        if (occupe) return;
        indexMise = Math.min(MISES.length - 1, Math.max(0, indexMise + d));
        affichageMise.textContent = String(MISES[indexMise]);
      };

      async function jouer() {
        if (occupe) return;
        const mise = MISES[indexMise];
        if (!t.prendreMise(mise)) return;
        occupe = true;
        machine.classList.remove('slot--jackpot');
        levier.classList.add('slot__levier--tire');
        setTimeout(() => levier.classList.remove('slot__levier--tire'), 400);
        const tirage = tirerRouleaux(t.rng);
        rouleaux.forEach((r) => r.lancer());
        t.annoncer('Les rouleaux tournent…');
        for (let i = 0; i < 3; i++) {
          await ctx.delai(i === 0 ? 900 : 450);
          rouleaux[i].arreter(tirage[i]);
        }
        const noms = tirage.map((id) => symbole(id).nom).join(', ');
        ecran.setAttribute('aria-label', `Rouleaux : ${noms}`);
        const res = resultatMachine(tirage);
        machine.classList.toggle('slot--jackpot', res.type === 'jackpot');
        const resultat = t.regler(mise, mise * res.mult, BONUS[res.type]);
        t.annoncer(`${noms}. ${ISSUES[res.type]} ${resultat}`, res.type === 'perdu' ? 'perdu' : 'gagne');
        t.dire(res.type === 'jackpot' ? 'JACKPOT ! Toute la salle t’applaudit !' : res.type === 'paire' ? 'Pas mal du tout !' : 'Retente ta chance !');
        occupe = false;
      }

      const levier = el('button', { type: 'button', class: 'slot__levier', 'aria-label': 'Tirer le levier', onclick: jouer },
        el('span', { class: 'slot__levier-tige' }), el('span', { class: 'slot__levier-boule' }));

      machine.append(
        el('div', { class: 'slot__fronton' }, el('div', { class: 'slot__ampoules', 'aria-hidden': 'true' }, ...ampoules), el('p', { class: 'slot__titre', text: 'JACKPOT' })),
        el('div', { class: 'slot__corps' }, ecran, levier),
        el('div', { class: 'slot__console' },
          el('div', { class: 'slot__mise' },
            el('button', { type: 'button', class: 'slot__pas', 'aria-label': 'Baisser la mise', text: '−', onclick: () => changerMise(-1) }),
            el('span', { class: 'slot__mise-label' }, 'Mise ', affichageMise),
            el('button', { type: 'button', class: 'slot__pas', 'aria-label': 'Augmenter la mise', text: '+', onclick: () => changerMise(1) })),
          el('button', { type: 'button', class: 'slot__jouer', onclick: jouer, text: 'JOUER' })),
        el('ul', { class: 'slot__gains', 'aria-label': 'Table des gains' },
          el('li', {}, el('span', { 'aria-hidden': 'true', text: '🚀🚀🚀' }), ' 3 identiques : mise x10 + 5 jetons dorés'),
          el('li', {}, el('span', { 'aria-hidden': 'true', text: '🚀🚀❔' }), ' 2 identiques : mise x2 + 1 jeton doré')),
      );

      return [
        el('div', { class: 'jeu__barre' }, t.compteurs, t.croupier),
        machine,
        el('div', { class: 'jeu__actions' }, t.boutonConseil(conseilMachine)),
        t.annonce,
      ];
    },
  });
}

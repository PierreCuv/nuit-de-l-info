import { el, bouton } from './outils.js';
import { jeton } from './visuels.js';
import { creerAvatar } from '../avatar.js';
import { sons } from './sons.js';
import { ouvrirPrevention } from './prevention.js';
import { vientDePasserAZero } from '../../lib/casino/prevention.js';
import { REGLES, miser, payer, nbObtenues, ANNEES } from '../../lib/casino/collection.js';

export const VALEURS_JETONS = [5, 10, 25, 50, 100];

/** Compteurs : jetons, jetons dorés, cartes. Se met à jour avec le magasin. */
export function compteurs(magasin, auNettoyage) {
  const jetons = el('span');
  const dores = el('span');
  const cartes = el('span');
  const boite = el('p', { class: 'compteurs' },
    el('span', { class: 'compteur', title: 'Jetons' }, jeton(25, { taille: 26 }), jetons),
    el('span', { class: 'compteur compteur--dore', title: 'Jetons dorés' }, jeton(0, { dore: true, taille: 26 }), dores),
    el('span', { class: 'compteur', title: 'Cartes' }, el('span', { class: 'compteur__carte', 'aria-hidden': 'true' }), cartes));
  const detacher = magasin.abonner((e) => {
    jetons.textContent = `${e.jetons} jetons`;
    dores.textContent = `${e.dores} doré${e.dores > 1 ? 's' : ''}`;
    cartes.textContent = `${nbObtenues(e)}/${ANNEES.length} cartes`;
  });
  auNettoyage?.(detacher);
  return boite;
}

/** Sélecteur de jeton (5 à 100), comme les piles de jetons d'une table. */
export function selecteurJetons(initial = 10) {
  let valeur = initial;
  const boutons = VALEURS_JETONS.map((v) => {
    const b = el('button', { type: 'button', class: 'choix-jeton', 'aria-pressed': String(v === valeur), 'aria-label': `Jeton de ${v}` }, jeton(v, { taille: 44 }));
    b.addEventListener('click', () => {
      valeur = v;
      boutons.forEach((x, i) => x.setAttribute('aria-pressed', String(VALEURS_JETONS[i] === v)));
    });
    return b;
  });
  return { el: el('div', { class: 'selecteur-jetons', role: 'group', 'aria-label': 'Valeur du jeton' }, ...boutons), valeur: () => valeur };
}

/**
 * Éléments communs d'une table de jeu : compteurs, mini-croupier qui parle, annonce des résultats,
 * mise et paiement, bouton de conseil.
 */
export function creerTableDeJeu(ctx, auNettoyage) {
  const { magasin, rng, conseiller } = ctx;
  const bulle = el('p', { class: 'mini-croupier__bulle', 'aria-live': 'polite' });
  const annonce = el('p', { class: 'jeu__annonce', 'aria-live': 'polite' });
  const dire = (t) => {
    if (ctx.prevention?.isConnected) return; // la prévention passe avant les répliques
    bulle.textContent = t;
  };
  const annoncer = (t, ton = '') => {
    annonce.textContent = t;
    annonce.dataset.ton = ton;
    if (ton) sons.jouer(ton);
  };

  return {
    compteurs: compteurs(magasin, auNettoyage),
    croupier: el('div', { class: 'mini-croupier' }, creerAvatar('croupier', { taille: 90, decoratif: true }), bulle),
    annonce,
    dire,
    annoncer,
    /** Retire la mise ; false (et message) si pas assez de jetons. */
    prendreMise(mise) {
      const e = miser(magasin.etat, mise);
      if (!e) {
        annoncer('Pas assez de jetons : clique sur le croupier à sa table pour en gagner.', 'perdu');
        return false;
      }
      magasin.maj(e);
      ctx.apresRuine = false;
      return true;
    },
    /** Paie et rend la phrase de résultat. */
    regler(mise, gain, bonusDores) {
      const avant = magasin.etat.jetons + mise;
      const r = payer(magasin.etat, mise, gain, bonusDores);
      magasin.maj(r.etat);
      if (vientDePasserAZero(avant, r.etat.jetons)) {
        ctx.apresRuine = true;
        ctx.prevention = ouvrirPrevention(ctx);
      }
      const texte = r.gain > 0 ? `Tu récupères ${r.gain} jetons.` : 'La mise est perdue.';
      return `${texte}${r.dores ? ` +${r.dores} jeton${r.dores > 1 ? 's' : ''} doré${r.dores > 1 ? 's' : ''} !` : ''}`;
    },
    rng,
    boutonConseil(calcul) {
      return bouton(`Conseil du croupier (${REGLES.prixConseil} jetons)`, async () => {
        const conseil = calcul();
        if (!conseil) return;
        const e = miser(magasin.etat, REGLES.prixConseil);
        if (!e) return dire('Un conseil, ça se paie ! Reviens avec des jetons.');
        magasin.maj(e);
        dire('Hmm, laisse-moi réfléchir…');
        dire(await conseiller(conseil));
      }, '💬');
    },
  };
}

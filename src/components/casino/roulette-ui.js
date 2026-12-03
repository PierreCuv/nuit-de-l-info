import { el, bouton } from './outils.js';
import { svg, jeton } from './visuels.js';
import { ouvrirModal } from './modal.js';
import { creerTableDeJeu, selecteurJetons } from './commun.js';
import {
  ORDRE_ROUE, couleur, lancerRoulette, gainRoulette, pleinGagnant, multiplicateur, libellePari,
} from '../../lib/casino/roulette.js';
import { conseilRoulette } from '../../lib/casino/conseil.js';
import { REGLES } from '../../lib/casino/collection.js';

const PAS = 360 / 37;
const C = 160;
const point = (angle, r) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
const TEINTES = { rouge: '#c62828', noir: '#151515', vert: '#0f7a3d' };

/** Roue européenne en SVG : 37 cases dans l'ordre réel, bille qui tourne en sens inverse. */
function creerRoue() {
  const cases = ORDRE_ROUE.map((n, i) => {
    const a0 = i * PAS - PAS / 2;
    const a1 = i * PAS + PAS / 2;
    return `<path d="M ${point(a0, 104)} L ${point(a0, 150)} A 150 150 0 0 1 ${point(a1, 150)} L ${point(a1, 104)} A 104 104 0 0 0 ${point(a0, 104)} Z" fill="${TEINTES[couleur(n)]}" stroke="#d9b45a" stroke-width=".8"/>
<text x="${C}" y="${C - 133}" transform="rotate(${(i * PAS).toFixed(2)} ${C} ${C})" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${n}</text>`;
  }).join('');
  const rayons = Array.from({ length: 8 }, (_, i) => `<line x1="${C}" y1="${C}" x2="${point(i * 45, 70).replace(' ', '" y2="')}" stroke="#e8c66a" stroke-width="4" stroke-linecap="round"/>`).join('');
  const figure = svg(`<svg class="roue" viewBox="0 0 320 320" role="img" aria-label="Roue de la roulette">
<circle cx="${C}" cy="${C}" r="159" fill="#3b1d0e"/>
<circle cx="${C}" cy="${C}" r="155" fill="#6b3a1c" stroke="#d9b45a" stroke-width="2"/>
<g class="roue__plateau">${cases}
<circle cx="${C}" cy="${C}" r="104" fill="#8a5129" stroke="#d9b45a" stroke-width="2"/>
<circle cx="${C}" cy="${C}" r="82" fill="#5a2f17"/>
${rayons}
<circle cx="${C}" cy="${C}" r="18" fill="#e8c66a"/><circle cx="${C}" cy="${C}" r="8" fill="#fff3c4"/>
</g>
<g class="roue__bille"><circle cx="${C}" cy="${C - 112}" r="6.5" fill="#fff" stroke="#999" stroke-width=".8"/></g>
</svg>`);
  const plateau = figure.querySelector('.roue__plateau');
  const bille = figure.querySelector('.roue__bille');
  let angleRoue = 0;
  let angleBille = 0;
  return {
    el: el('div', { class: 'roue-cadre' }, figure),
    /** Anime la roue jusqu'à ce que la bille tombe sur `n`. */
    async tourner(n, delai) {
      angleRoue += 720 + Math.random() * 360;
      const cible = ORDRE_ROUE.indexOf(n) * PAS + angleRoue;
      const limite = angleBille - 1440;
      angleBille = cible - 360 * Math.ceil((cible - limite) / 360);
      plateau.style.transform = `rotate(${angleRoue}deg)`;
      bille.style.transform = `rotate(${angleBille}deg)`;
      await delai(4200);
    },
  };
}

/** Une case du tapis, placée sur une grille (inversée sur mobile en CSS). */
const caseTapis = (cle, texte, { c1, c2 = c1 + 1, r1, r2 = r1 + 1, classe = '' }) =>
  el('button', {
    type: 'button',
    class: `tapis__case ${classe}`,
    'data-cle': cle,
    // --m1/--m2 : colonne sur mobile (tapis vertical, 1-2-3 de gauche à droite)
    style: `--c1:${c1};--c2:${c2};--r1:${r1};--r2:${r2};--m1:${r1 <= 3 ? 5 - r2 : r1};--m2:${r1 <= 3 ? 5 - r1 : r2}`,
  }, el('span', { class: 'tapis__texte', text: texte }), el('span', { class: 'sr-only tapis__nom' }), el('span', { class: 'tapis__mise', 'aria-hidden': 'true' }));

/** Tapis de roulette : 0, numéros 1-36 en 3 lignes, colonnes, douzaines, chances simples. */
function creerTapis(poser) {
  const cases = [caseTapis('n0', '0', { c1: 1, r1: 1, r2: 4, classe: 'tapis__case--vert' })];
  for (let n = 1; n <= 36; n++) {
    cases.push(caseTapis(`n${n}`, String(n), { c1: 2 + Math.floor((n - 1) / 3), r1: 3 - ((n - 1) % 3), classe: `tapis__case--${couleur(n)}` }));
  }
  [3, 2, 1].forEach((col, i) => cases.push(caseTapis(`colonne${col}`, '2 pour 1', { c1: 14, r1: i + 1 })));
  ['1re 12', '2e 12', '3e 12'].forEach((t, i) => cases.push(caseTapis(`douzaine${i + 1}`, t, { c1: 2 + i * 4, c2: 6 + i * 4, r1: 4 })));
  [['manque', '1-18'], ['pair', 'Pair'], ['rouge', 'Rouge'], ['noir', 'Noir'], ['impair', 'Impair'], ['passe', '19-36']]
    .forEach(([cle, t], i) => cases.push(caseTapis(cle, t, { c1: 2 + i * 2, c2: 4 + i * 2, r1: 5, classe: `tapis__case--${cle}` })));

  cases.forEach((b) => b.addEventListener('click', () => poser(b.dataset.cle)));
  return {
    el: el('div', { class: 'tapis', role: 'group', 'aria-label': 'Tapis de mise' }, ...cases),
    maj(mises, gagnant = null) {
      for (const b of cases) {
        const cle = b.dataset.cle;
        const m = mises[cle] ?? 0;
        const marque = b.querySelector('.tapis__mise');
        marque.replaceChildren(...(m ? [jeton(m >= 100 ? 100 : m >= 50 ? 50 : m >= 25 ? 25 : m >= 10 ? 10 : 5, { taille: 26 }), el('span', { text: String(m) })] : []));
        // Nom accessible = texte visible + précisions masquées (WCAG 2.5.3), couleur des numéros dite en texte.
        const visible = b.querySelector('.tapis__texte').textContent;
        const libelle = libellePari(cle);
        const precision = /^n\d+$/.test(cle) ? ` ${couleur(Number(cle.slice(1)))}` : libelle === visible ? '' : `, ${libelle}`;
        b.querySelector('.tapis__nom').textContent = `${precision}, paie ${multiplicateur(cle)} fois${m ? `, ${m} jetons posés` : ''}`;
        b.classList.toggle('tapis__case--gagnante', gagnant !== null && cle === `n${gagnant}`);
      }
    },
  };
}

/** Ouvre la table de roulette. */
export function ouvrirRoulette(ctx) {
  return ouvrirModal({
    titre: 'Roulette',
    classe: 'modal--roulette',
    contenu: (fermer, auNettoyage) => {
      const t = creerTableDeJeu(ctx, auNettoyage);
      const selecteur = selecteurJetons(10);
      let mises = {};
      let dernieres = {};
      let occupe = false;
      const total = () => Object.values(mises).reduce((s, m) => s + m, 0);
      const totalTexte = el('p', { class: 'roulette__total' });
      const historique = el('ol', { class: 'roulette__historique', 'aria-label': 'Derniers numéros' });
      const roue = creerRoue();
      const tapis = creerTapis(poser);
      const maj = (gagnant) => {
        tapis.maj(mises, gagnant);
        totalTexte.textContent = `Mise totale : ${total()} jetons`;
      };

      function poser(cle) {
        if (occupe) return;
        const v = selecteur.valeur();
        if (total() + v > ctx.magasin.etat.jetons) {
          t.annoncer('Tu n’as pas assez de jetons pour cette mise.', 'perdu');
          return;
        }
        mises = { ...mises, [cle]: (mises[cle] ?? 0) + v };
        t.annoncer(`${v} jetons sur ${libellePari(cle)}.`);
        maj();
      }

      async function lancer() {
        if (occupe) return;
        const mise = total();
        if (!mise) return t.annoncer('Pose d’abord tes jetons sur le tapis.');
        if (!t.prendreMise(mise)) return;
        occupe = true;
        t.dire('Rien ne va plus !');
        t.annoncer('La bille tourne…');
        const n = lancerRoulette(t.rng);
        await roue.tourner(n, ctx.delai);
        const gain = gainRoulette(mises, n);
        const bonus = pleinGagnant(mises, n) ? 3 : 1;
        const resultat = t.regler(mise, gain, bonus);
        historique.prepend(el('li', { class: `roulette__boule roulette__boule--${couleur(n)}`, title: `${n} ${couleur(n)}` },
          String(n), el('span', { class: 'sr-only', text: ` ${couleur(n)}` })));
        while (historique.children.length > 8) historique.lastChild.remove();
        t.annoncer(`${n} ${couleur(n)} ! ${gain > mise ? 'Gagné !' : gain > 0 ? 'Une partie revient.' : 'Perdu.'} ${resultat}`, gain > mise ? 'gagne' : 'perdu');
        t.dire(gain > mise ? 'Bravo, la chance te sourit !' : 'La maison gagne… cette fois.');
        dernieres = mises;
        mises = {};
        maj(n);
        occupe = false;
      }

      maj();
      return [
        el('div', { class: 'jeu__barre' }, t.compteurs, t.croupier),
        el('div', { class: 'roulette' },
          el('div', { class: 'roulette__gauche' }, roue.el, historique),
          el('div', { class: 'roulette__droite' },
            el('p', { class: 'jeu__aide', text: 'Choisis un jeton, pose-le sur un numéro ou une chance, puis lance la bille.' }),
            selecteur.el,
            tapis.el,
            totalTexte,
            el('div', { class: 'jeu__actions' },
              bouton('Lancer la bille', lancer, '🎯'),
              bouton('Effacer', () => { if (!occupe) { mises = {}; maj(); } }),
              bouton('Remiser', () => {
                if (occupe) return;
                const somme = Object.values(dernieres).reduce((s, m) => s + m, 0);
                if (!somme) return t.annoncer('Aucune mise précédente.');
                if (somme > ctx.magasin.etat.jetons) return t.annoncer('Pas assez de jetons pour remiser.', 'perdu');
                mises = { ...dernieres };
                maj();
              }),
              t.boutonConseil(() => {
                if (!total()) {
                  t.dire('Pose d’abord tes jetons, je te dirai tes chances !');
                  return null;
                }
                // Le conseil ne doit pas manger les jetons déjà posés (mises retirées seulement au lancer).
                if (total() + REGLES.prixConseil > ctx.magasin.etat.jetons) {
                  t.dire(`Garde tes jetons pour ta mise : un conseil coûte ${REGLES.prixConseil} jetons de plus.`);
                  return null;
                }
                return conseilRoulette(mises);
              })),
            t.annonce)),
      ];
    },
  });
}

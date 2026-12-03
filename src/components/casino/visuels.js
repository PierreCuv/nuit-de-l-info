import { el } from './outils.js';
import { cartesFrise } from '../../lib/frise.js';
import { rarete, ANNEES } from '../../lib/casino/collection.js';

/**
 * Transforme un balisage SVG en élément. N'est appelé qu'avec des gabarits de ce fichier
 * remplis de nombres ou de constantes du code : jamais de texte venant de l'utilisateur.
 */
export function svg(balisage) {
  const t = document.createElement('template');
  t.innerHTML = balisage.trim();
  return t.content.firstElementChild;
}

const COULEURS_JETON = { 5: 'rouge', 10: 'bleu', 25: 'vert', 50: 'violet', 100: 'noir' };

/** Jeton de casino en SVG (bords striés, valeur au centre). Doré = étoile. */
export function jeton(valeur, { dore = false, taille = 40 } = {}) {
  const classe = dore ? 'dore' : COULEURS_JETON[valeur] ?? 'bleu';
  const centre = dore ? '★' : String(valeur);
  const t = Number(taille);
  return svg(`<svg class="jeton jeton--${classe}" viewBox="0 0 40 40" width="${t}" height="${t}" aria-hidden="true" focusable="false">
<circle cx="20" cy="20" r="19" class="jeton__fond"/>
<circle cx="20" cy="20" r="16.5" fill="none" class="jeton__bord" stroke-width="5" stroke-dasharray="6.5 6.45"/>
<circle cx="20" cy="20" r="12.5" class="jeton__coeur"/>
<circle cx="20" cy="20" r="12.5" fill="none" class="jeton__filet" stroke-width="1" stroke-dasharray="2 2"/>
<text x="20" y="20" dy=".36em" text-anchor="middle" class="jeton__texte" font-size="${centre.length > 2 ? 9 : 11}">${centre}</text>
<ellipse cx="14" cy="11" rx="7" ry="3" fill="#fff" opacity=".25" transform="rotate(-30 14 11)"/>
</svg>`);
}

const NOMS_RANG = { A: 'As', V: 'Valet', D: 'Dame', R: 'Roi' };
const NOMS_ENSEIGNE = { '♠': 'pique', '♥': 'cœur', '♦': 'carreau', '♣': 'trèfle' };

/** Carte à jouer dessinée en HTML/CSS. `cachee` : dos visible. */
export function carteJeu({ rang, enseigne }, { cachee = false } = {}) {
  if (cachee) return el('div', { class: 'cj cj--dos', role: 'img', 'aria-label': 'Carte cachée' });
  const rouge = enseigne === '♥' || enseigne === '♦';
  const coin = (classe) => el('span', { class: `cj__coin ${classe}`, 'aria-hidden': 'true' }, el('b', { text: rang }), el('i', { text: enseigne }));
  const figure = NOMS_RANG[rang] && rang !== 'A';
  return el('div', {
    class: `cj${rouge ? ' cj--rouge' : ''}${figure ? ' cj--figure' : ''}`,
    role: 'img',
    'aria-label': `${NOMS_RANG[rang] ?? rang} de ${NOMS_ENSEIGNE[enseigne]}`,
  },
  coin('cj__coin--haut'),
  el('span', { class: 'cj__centre', 'aria-hidden': 'true', text: figure ? `${rang}${enseigne}` : enseigne }),
  coin('cj__coin--bas'));
}

const DONNEES = Object.fromEntries(cartesFrise().map((c) => [c.annee, c]));
const ETOILES = { commune: '★', rare: '★★', legendaire: '★★★' };
export const RARETES = { commune: 'Commune', rare: 'Rare', legendaire: 'Légendaire' };
export const titreAnnee = (annee) => DONNEES[annee]?.titre ?? String(annee);

/** Carte souvenir façon TCG : cadre selon la rareté, illustration de la frise, effet holo pour les rares. */
export function carteSouvenir(annee) {
  const r = rarete(annee);
  const d = DONNEES[annee] ?? { titre: String(annee), image: '', fiction: true };
  return el('article', { class: `souvenir souvenir--${r}`, 'aria-label': `Carte ${annee}, ${d.titre}, ${RARETES[r]}` },
    el('div', { class: 'souvenir__cadre' },
      el('header', { class: 'souvenir__tete' },
        el('span', { class: 'souvenir__annee', text: String(annee) }),
        el('span', { class: 'souvenir__etoiles', 'aria-hidden': 'true', text: ETOILES[r] })),
      el('div', { class: 'souvenir__art' }, el('img', { src: d.image, alt: '', width: 120, height: 120, loading: 'lazy' })),
      el('p', { class: 'souvenir__titre', text: d.titre }),
      el('footer', { class: 'souvenir__pied' },
        el('span', { text: d.fiction ? 'Fiction' : 'Réel' }),
        el('span', { text: `n°${ANNEES.indexOf(annee) + 1}/${ANNEES.length}` }))),
    r === 'commune' ? null : el('div', { class: 'souvenir__holo', 'aria-hidden': 'true' }));
}

/** Dos des cartes souvenirs. */
export const dosSouvenir = () =>
  el('div', { class: 'souvenir souvenir--dos', 'aria-hidden': 'true' },
    el('div', { class: 'souvenir__cadre' },
      el('span', { class: 'souvenir__logo', text: '☾' }),
      el('span', { text: 'Souvenirs du futur' })));

/** Paquet de booster scellé. */
export const paquetBooster = () =>
  el('div', { class: 'paquet', 'aria-hidden': 'true' },
    el('div', { class: 'paquet__haut' }),
    el('div', { class: 'paquet__corps' },
      el('span', { class: 'paquet__logo', text: '☾' }),
      el('strong', { text: 'Souvenirs du futur' }),
      el('span', { class: 'paquet__sous', text: '5 cartes · 2026-2046' })),
    el('div', { class: 'paquet__reflet' }));

import '../styles/souvenirs.css';
import { CLE, lireSauvegarde, ecrireSauvegarde, compter, texteCompteur } from '../lib/souvenirs.js';
import { el, bouton } from './casino/outils.js';

/**
 * « Vos souvenirs du futur commencent déjà à s'effacer » : les cartes de fiction non découvertes
 * sont effacées (CSS seulement, texte toujours lisible) et se restaurent quand elles deviennent
 * visibles (événement `visible` de la frise), prennent le focus (clavier, visite guidée) ou sont cliquées.
 * @param {HTMLElement} liste la frise (<ol>)
 * @param {HTMLElement} [hote] où poser le compteur et le bouton (sinon juste avant la frise)
 * @returns {{ fermer: () => void }}
 */
export function installerSouvenirs(liste, hote) {
  // Stockage absent, refusé (navigation privée stricte) ou plein : la progression reste en mémoire.
  const stocker = (f) => {
    try {
      return f(localStorage);
    } catch {
      return null;
    }
  };
  const etat = lireSauvegarde(stocker((s) => s.getItem(CLE)));
  const sauver = () => stocker((s) => s.setItem(CLE, ecrireSauvegarde(etat)));

  const fictions = [...liste.querySelectorAll('.etape')].filter((e) => e.querySelector('.carte__fiction'));
  const annees = fictions.map((e) => Number(e.dataset.annee));
  fictions.forEach((e, i) => e.classList.toggle('effacee', !etat.restaures.has(annees[i])));

  const compteur = el('p', { class: 'souvenirs__compteur', 'aria-live': 'polite' });
  const bascule = bouton('', () => {
    etat.effet = !etat.effet;
    sauver();
    maj();
  });
  bascule.className = 'souvenirs__bascule';
  const groupe = el('div', { class: 'souvenirs' }, compteur, bascule);

  function maj() {
    compteur.textContent = texteCompteur(compter(etat.restaures, annees), annees.length);
    bascule.textContent = etat.effet ? "Désactiver l'effet" : "Réactiver l'effet";
    liste.classList.toggle('souvenirs-off', !etat.effet);
  }

  const restaurer = (ev) => {
    // Carte verrouillée par le casino : son contenu est caché, elle ne compte pas encore.
    const etape = ev.target.closest?.('.etape.effacee:not(.etape--verrouillee)');
    if (!etape) return;
    etape.classList.remove('effacee');
    etat.restaures.add(Number(etape.dataset.annee));
    sauver();
    maj();
  };
  const fin = new AbortController();
  for (const type of ['visible', 'focusin', 'click']) liste.addEventListener(type, restaurer, { signal: fin.signal });

  maj();
  if (hote) hote.append(groupe);
  else liste.before(groupe);

  return {
    fermer() {
      fin.abort();
      groupe.remove();
    },
  };
}

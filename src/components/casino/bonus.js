import { el, bouton } from './outils.js';
import { sons as sonsPartages, boutonSons } from './sons.js';
import { detecteurCode, anneeAuHasard, KONAMI, ALL_IN } from '../../lib/casino/bonus.js';
import { ANNEES, crediter } from '../../lib/casino/collection.js';

/**
 * Bonus casino (défi CGI) autour de la frise, jamais bloquants :
 * - « Faites vos jeux » : une année au hasard (mode aléatoire) ;
 * - interrupteur des sons (coupés par défaut) ;
 * - easter eggs : code Konami, mot « allin » tapé au clavier, logo cliqué 7 fois.
 * Les messages passent par une bulle `role="status"` (lue par les lecteurs d'écran).
 */
export function installerBonus({ bandeau, magasin, allerA, marque, sons = sonsPartages, rng = Math.random, doc = document }) {
  const bulle = el('p', { class: 'casino-bulle', role: 'status', hidden: true });
  let minuteur;
  const dire = (texte, son) => {
    bulle.textContent = texte;
    bulle.hidden = false;
    if (son) sons.jouer(son);
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { bulle.hidden = true; }, 5000);
  };
  doc.body.append(bulle);

  const auHasard = bouton('Faites vos jeux : une année au hasard', () => {
    const actuelle = Number(doc.activeElement?.closest?.('.carte')?.querySelector('h2')?.id.slice(6));
    const annee = anneeAuHasard(ANNEES, actuelle, rng);
    dire(`Rien ne va plus… la bille s'arrête sur ${annee} !`, 'jeton');
    allerA(annee);
  }, '🎲');
  bandeau?.append(auHasard, boutonSons(sons));

  // Easter eggs au clavier (hors champs de saisie : le chatbot reste tranquille).
  const konami = detecteurCode(KONAMI);
  const allIn = detecteurCode(ALL_IN);
  const auClavier = (ev) => {
    if (ev.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    if (konami(ev.key)) {
      magasin.maj(crediter(magasin.etat, 77));
      dire('Code secret ! JACKPOT : +77 jetons pour ta prochaine partie.', 'jackpot');
    }
    if (allIn(ev.key)) {
      magasin.maj({ ...magasin.etat, dores: magasin.etat.dores + 1 });
      dire('All in sur l\u2019expérience utilisateur ! Le croupier t\u2019offre 1 jeton doré.', 'gagne');
    }
  };
  doc.addEventListener('keydown', auClavier);

  let clicsLogo = 0;
  const auLogo = () => {
    clicsLogo++;
    if (clicsLogo < 7) return;
    clicsLogo = 0;
    magasin.maj(crediter(magasin.etat, 7));
    dire('7 clics sur la lune : 7, 7, 7 ! La maison t\u2019offre 7 jetons.', 'jackpot');
  };
  marque?.addEventListener('click', auLogo);

  // Onglet caché : on libère le haut-parleur (recréé au prochain son).
  const visibilite = () => { if (doc.hidden) sons.couper(); };
  doc.addEventListener('visibilitychange', visibilite);

  return {
    bulle,
    retirer() {
      clearTimeout(minuteur);
      doc.removeEventListener('keydown', auClavier);
      doc.removeEventListener('visibilitychange', visibilite);
      marque?.removeEventListener('click', auLogo);
      sons.couper();
      bulle.remove();
    },
  };
}

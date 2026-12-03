import { cartesFrise, progression } from './lib/frise.js';
import { creerCarte } from './components/carte.js';
import { installerCasino } from './components/casino/casino.js';
import { monterChatbot } from './components/chatbot.js';
import { installerCasseSite } from './components/casse-site-lanceur.js';
import { monterMascotte } from './components/mascotte.js';
import { installerVisite } from './components/visite.js';
import { installerSouvenirs } from './components/souvenirs.js';
import { afficherSortie } from './components/sortie.js';
import { installerDoom } from './components/doom.js';

/**
 * Construit la frise verticale dans `liste` et fait apparaître les étapes au fur et à mesure du défilement.
 * @param {HTMLElement} liste
 */
export function afficherFrise(liste) {
  const etapes = cartesFrise(2026, 2046).map(creerCarte);
  liste.replaceChildren(...etapes);

  // Sans IntersectionObserver (vieux navigateur, tests) : tout est visible d'office.
  if (!globalThis.IntersectionObserver) {
    etapes.forEach((e) => e.classList.add('visible'));
    return;
  }
  const observateur = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          e.target.dispatchEvent(new Event('visible', { bubbles: true })); // écouté par les souvenirs
          observateur.unobserve(e.target);
        }
      }
    },
    { threshold: 0.2 },
  );
  etapes.forEach((e) => observateur.observe(e));
}

/**
 * Remplit la barre de progression 2026 → 2046 selon le défilement de la page.
 * @param {HTMLElement} barre élément qui reçoit la variable CSS --progression
 */
export function suivreProgression(barre) {
  const maj = () => {
    const { scrollHeight, clientHeight } = document.documentElement;
    barre.style.setProperty('--progression', String(progression(scrollY, scrollHeight, clientHeight)));
  };
  addEventListener('scroll', maj, { passive: true });
  maj();
}

const liste = document.getElementById('frise');
if (liste) {
  afficherFrise(liste);
  installerSouvenirs(liste, installerVisite(liste));
}
const barre = document.getElementById('progression');
if (barre) suivreProgression(barre);
if (document.getElementById('contenu')) {
  monterChatbot(document.body);
  monterMascotte(document.body, { frise: liste });
}
const avatarPied = document.getElementById('avatar-pied');
if (avatarPied) installerCasino({ pied: avatarPied, frise: liste });

// Défi Capgemini : bouton de la nav + un bouton dans chaque fenêtre (le jeu est chargé au clic).
installerCasseSite(document.getElementById('casse-site'));

const sortie = document.getElementById('sortie');
if (sortie) afficherSortie(sortie);
installerDoom(); // easter egg : « iddqd » ou 3 mensonges dans le formulaire de sortie (musee:doom)

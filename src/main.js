import { cartesFrise, indexCarteSuivante, progression } from './lib/frise.js';
import { creerCarte } from './components/carte.js';
import { installerCasino } from './components/casino/casino.js';
import { monterChatbot } from './components/chatbot.js';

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

/**
 * Navigation aux flèches : ← / → passent à l'année précédente / suivante (de gauche à droite sur la frise),
 * ↑ / ↓ sautent de deux ans, donc restent du même côté.
 * @param {HTMLElement} liste
 */
export function naviguerAuClavier(liste) {
  addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    // Ne pas détourner les flèches d'un champ de saisie, d'un select, etc.
    const cible = ev.target;
    if (cible instanceof HTMLElement && cible.closest('input, textarea, select, [contenteditable]')) return;

    const cartes = [...liste.querySelectorAll('.carte')];
    const actuelle = cartes.findIndex((c) => c === document.activeElement || c.contains(document.activeElement));
    const suivante = indexCarteSuivante(actuelle, ev.key, cartes.length);
    if (suivante === null) return;

    ev.preventDefault(); // sinon la page défile en plus
    const carte = cartes[suivante];
    carte.focus({ preventScroll: true });
    const reduit = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    carte.scrollIntoView?.({ block: 'center', behavior: reduit ? 'auto' : 'smooth' });
  });
}

const liste = document.getElementById('frise');
if (liste) {
  afficherFrise(liste);
  naviguerAuClavier(liste);
}
const barre = document.getElementById('progression');
if (barre) suivreProgression(barre);
if (document.getElementById('contenu')) monterChatbot(document.body);
const avatarPied = document.getElementById('avatar-pied');
if (avatarPied) installerCasino({ pied: avatarPied, frise: liste });

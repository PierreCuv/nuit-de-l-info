import { el } from '../lib/dom.js';

export function introuvable() {
  return [
    el('h1', {}, 'Salle introuvable'),
    el('p', {}, "Ce souvenir s'est effacé. "),
    el('p', {}, el('a', { href: '#/plan' }, 'Retour au plan')),
  ];
}

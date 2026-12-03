import { el } from '../lib/dom.js';

export function hall() {
  return [
    el('h1', {}, "Musée des réussites de l'Humanité, 2006 → 2046"),
    el('p', {}, "Une IA nous a projetés en 2046. Nous en sommes revenus avec des souvenirs qui s'effacent déjà : vite, exposons-les."),
    el('p', {}, el('a', { href: '#/plan', class: 'bouton' }, 'Entrer dans le musée')),
  ];
}

import { el } from '../lib/dom.js';
import { listerSalles } from '../lib/salles.js';

export function plan() {
  const liste = el('ul', { class: 'plan' });
  for (const s of listerSalles()) {
    liste.append(el('li', {}, el('a', { href: `#/salle/${s.id}` }, s.titre), el('p', {}, s.resume)));
  }
  return [el('h1', {}, 'Plan du musée'), liste];
}

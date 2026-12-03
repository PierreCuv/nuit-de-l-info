import { el } from '../lib/dom.js';
import { chargerSalle } from '../lib/salles.js';
import { introuvable } from './introuvable.js';

function cartel(o) {
  const etiquette = o.epoque === 'fiction' ? 'Fiction (souvenir du futur)' : 'Réel';
  const article = el('article', { class: `oeuvre ${o.epoque}` },
    el('h2', {}, o.titre),
    el('p', { class: 'etiquette' }, `${etiquette} · ${o.annee} · ${o.qui}`),
    el('p', {}, o.histoire),
    el('p', {}, el('strong', {}, 'Pourquoi c\'est une réussite : '), o.pourquoi),
  );
  if (o.source) article.append(el('p', {}, el('a', { href: o.source, rel: 'noopener' }, 'Source')));
  return article;
}

export async function salle(id) {
  const s = await chargerSalle(id);
  if (!s) return introuvable();
  return [el('h1', {}, s.titre), ...s.oeuvres.map(cartel)];
}

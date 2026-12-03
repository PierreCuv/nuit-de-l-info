/**
 * Étape de la frise : l'année posée sur l'axe central + une carte
 * (image ronde, année, titre ; le texte se déplie au survol ou au focus).
 * Composant unique, réutilisé pour chaque année. Le côté (gauche/droite) est géré en CSS.
 * `falc` (facultatif) : version « facile à lire et à comprendre », dépliable sous le texte.
 * @param {{ annee: number, titre: string, texte: string, image: string, alt: string, fiction?: boolean, falc?: string }} carte
 * @returns {HTMLLIElement}
 */
export function creerCarte({ annee, titre, texte, image, alt, fiction = false, falc }) {
  const li = document.createElement('li');
  li.className = 'etape';
  li.dataset.annee = String(annee);

  const repere = document.createElement('span');
  repere.className = 'etape__annee';
  repere.setAttribute('aria-hidden', 'true'); // l'année est déjà lue dans la carte
  repere.textContent = String(annee);

  const carte = document.createElement('article');
  carte.className = 'carte';
  carte.tabIndex = 0; // focus clavier = même effet que le survol
  carte.setAttribute('aria-labelledby', `carte-${annee}`);

  const img = document.createElement('img');
  img.className = 'carte__image';
  img.src = image;
  img.alt = alt;
  img.loading = 'lazy';
  img.width = 120;
  img.height = 120;

  const contenu = document.createElement('div');
  contenu.className = 'carte__contenu';

  const date = document.createElement('p');
  date.className = 'carte__annee';
  date.textContent = String(annee);

  const h2 = document.createElement('h2');
  h2.id = `carte-${annee}`;
  h2.textContent = titre;

  const p = document.createElement('p');
  p.className = 'carte__texte';
  p.textContent = texte;

  contenu.append(date, h2, p);
  if (falc) {
    const details = document.createElement('details');
    details.className = 'carte__falc';
    const resume = document.createElement('summary');
    resume.textContent = 'Facile à lire';
    const texteFalc = document.createElement('p');
    texteFalc.textContent = falc;
    details.append(resume, texteFalc);
    contenu.append(details);
  }
  if (fiction) {
    const badge = document.createElement('p');
    badge.className = 'carte__fiction';
    badge.textContent = 'Fiction';
    contenu.append(badge);
  }

  carte.append(img, contenu);
  li.append(repere, carte);
  return li;
}

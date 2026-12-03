import { validerIdee, urlIdee, ANNEE_MIN, ANNEE_MAX, TITRE_MAX, DESCRIPTION_MAX } from '../lib/idee.js';

function creer(tag, attrs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [nom, valeur] of Object.entries(attrs)) noeud.setAttribute(nom, valeur);
  noeud.append(...enfants);
  return noeud;
}

/** Un champ de formulaire : label lié, champ, message d'erreur en texte relié au champ. */
function champ(nom, libelle, controle) {
  controle.id = `idee-${nom}`;
  controle.name = nom;
  controle.setAttribute('aria-describedby', `idee-${nom}-erreur`);
  return creer('div', { class: 'champ' },
    creer('label', { for: controle.id }, libelle),
    controle,
    creer('p', { class: 'champ__erreur', id: `idee-${nom}-erreur` }),
  );
}

function listeAnnees() {
  const select = creer('select', { required: '' });
  select.append(creer('option', { value: '' }, 'Choisir une année'));
  for (let an = ANNEE_MIN; an <= ANNEE_MAX; an++) select.append(creer('option', { value: String(an) }, String(an)));
  return select;
}

/**
 * Construit la sortie du musée dans `conteneur` : un appel à l'action et un bouton qui ouvre
 * un formulaire (<dialog>) pour proposer une idée d'événement.
 * Rien n'est stocké par le site : l'idée part vers un formulaire GitHub pré-rempli, ouvert par le visiteur.
 * @param {HTMLElement} conteneur
 * @param {(url: string) => unknown} [ouvrir] ouvre le lien (remplaçable dans les tests)
 */
export function afficherSortie(conteneur, ouvrir = (url) => window.open(url, '_blank', 'noopener')) {
  const annee = champ('annee', 'Année de l\'événement', listeAnnees());
  const titre = champ('titre', 'Titre de l\'idée', creer('input', { type: 'text', maxlength: String(TITRE_MAX), autocomplete: 'off' }));
  const description = champ('description', 'Votre idée en quelques phrases',
    creer('textarea', { rows: '5', maxlength: String(DESCRIPTION_MAX) }));

  const annuler = creer('button', { type: 'button', class: 'bouton bouton--discret' }, 'Annuler');
  const envoyer = creer('button', { type: 'submit', class: 'bouton' }, 'Préparer mon idée');
  const formulaire = creer('form', { novalidate: '' },
    annee, titre, description,
    creer('p', { class: 'sortie__aide' },
      'Ne saisissez aucune donnée personnelle. Le site ne garde rien : votre idée s\'ouvre sur GitHub, où vous la publiez vous-même.'),
    creer('div', { class: 'sortie__actions' }, envoyer, annuler),
  );

  const dialogue = creer('dialog', { class: 'dialogue', 'aria-labelledby': 'idee-titre-dialogue' },
    creer('h3', { id: 'idee-titre-dialogue' }, 'Proposer une idée d\'événement'),
    formulaire,
  );

  const declencheur = creer('button', { type: 'button', class: 'bouton' }, 'Proposer une idée d\'événement');
  const statut = creer('p', { class: 'sortie__statut', role: 'status' });

  conteneur.replaceChildren(
    creer('h2', { id: 'sortie-titre' }, 'Et toi, qu\'inventeras-tu ?'),
    creer('p', {}, 'Le musée ne demande qu\'à grandir : imaginez la réussite que vous aimeriez voir dans la frise.'),
    declencheur, statut, dialogue,
  );
  conteneur.setAttribute('aria-labelledby', 'sortie-titre');

  const champs = { annee, titre, description };
  const controle = (nom) => champs[nom].querySelector('select, input, textarea');
  const afficherErreurs = (erreurs) => {
    for (const nom of Object.keys(champs)) {
      champs[nom].querySelector('.champ__erreur').textContent = erreurs[nom] ?? '';
      if (erreurs[nom]) controle(nom).setAttribute('aria-invalid', 'true');
      else controle(nom).removeAttribute('aria-invalid');
    }
  };

  declencheur.addEventListener('click', () => {
    statut.replaceChildren();
    dialogue.showModal();
  });
  annuler.addEventListener('click', () => dialogue.close());

  formulaire.addEventListener('submit', (evenement) => {
    evenement.preventDefault();
    const idee = Object.fromEntries(Object.keys(champs).map((nom) => [nom, controle(nom).value]));
    const erreurs = validerIdee(idee);
    afficherErreurs(erreurs);
    const premiere = Object.keys(erreurs)[0];
    if (premiere) {
      controle(premiere).focus();
      return;
    }
    const url = urlIdee(idee);
    ouvrir(url);
    formulaire.reset();
    dialogue.close();
    statut.replaceChildren(
      'Merci ! Une page GitHub s\'ouvre avec votre idée : il ne reste qu\'à la publier. Rien ne s\'est ouvert ? ',
      creer('a', { href: url, target: '_blank', rel: 'noopener' }, 'Ouvrir la page'),
      '.',
    );
  });
}

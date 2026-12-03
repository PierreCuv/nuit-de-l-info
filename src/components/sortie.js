import { validerIdee, urlIdee, ANNEE_MIN, TITRE_MAX, DESCRIPTION_MAX } from '../lib/idee.js';

/** Nombre de pop-ups « menteur » avant l'easter egg. */
export const MENSONGES_AVANT_OEUF = 3;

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

/** Petite fenêtre modale d'information avec un bouton pour la fermer. */
function fenetre(id, role, titre, texte) {
  const fermer = creer('button', { type: 'button', class: 'bouton' }, 'OK');
  const dialogue = creer('dialog', { class: 'dialogue dialogue--petit', id, role, 'aria-labelledby': `${id}-titre` },
    creer('h3', { id: `${id}-titre` }, titre),
    creer('p', {}, texte),
    fermer,
  );
  fermer.addEventListener('click', () => dialogue.close());
  return dialogue;
}

/**
 * Construit la sortie du musée dans `conteneur` : un appel à l'action et un bouton qui ouvre
 * un formulaire (<dialog>) pour proposer une idée d'événement (année après 2046).
 * Rien n'est stocké par le site : l'idée part vers un formulaire GitHub pré-rempli, ouvert par le visiteur.
 * Année impossible : pop-up « tu es un menteur » ; au 3e pop-up, l'easter egg s'ouvre.
 * @param {HTMLElement} conteneur
 * @param {(url: string) => unknown} [ouvrir] ouvre le lien (remplaçable dans les tests)
 */
export function afficherSortie(conteneur, ouvrir = (url) => window.open(url, '_blank', 'noopener')) {
  const annee = champ('annee', `Année de l'événement (à partir de ${ANNEE_MIN})`,
    creer('input', { type: 'number', inputmode: 'numeric', min: String(ANNEE_MIN), step: '1', autocomplete: 'off' }));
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
  const menteur = fenetre('idee-menteur', 'alertdialog', 'Formulaire impossible', 'Tu es un menteur.');
  // Easter egg : au 3e mensonge, on demande DOOM (événement `musee:doom`, écouté par la page secrète).
  // Si personne ne répond (DOOM absent), cette fenêtre de secours s'affiche.
  const oeuf = fenetre('idee-oeuf', 'dialog', 'Easter egg', 'Bravo, tu as trouvé l\'easter egg ! Un souvenir de 1993 refuse de s\'effacer…');

  const declencheur = creer('button', { type: 'button', class: 'bouton' }, 'Proposer une idée d\'événement');
  const statut = creer('p', { class: 'sortie__statut', role: 'status' });

  conteneur.replaceChildren(
    creer('h2', { id: 'sortie-titre' }, 'Et toi, qu\'inventeras-tu ?'),
    creer('p', {}, 'Le musée ne demande qu\'à grandir : imaginez la réussite que vous aimeriez voir après 2046.'),
    declencheur, statut, dialogue, menteur, oeuf,
  );
  conteneur.setAttribute('aria-labelledby', 'sortie-titre');

  const champs = { annee, titre, description };
  const controle = (nom) => champs[nom].querySelector('input, textarea');
  const afficherErreurs = (erreurs) => {
    for (const nom of Object.keys(champs)) {
      champs[nom].querySelector('.champ__erreur').textContent = erreurs[nom] ?? '';
      if (erreurs[nom]) controle(nom).setAttribute('aria-invalid', 'true');
      else controle(nom).removeAttribute('aria-invalid');
    }
  };

  let mensonges = 0;
  let aCorriger = null; // champ à refocaliser quand le pop-up se ferme
  menteur.addEventListener('close', () => {
    if (mensonges >= MENSONGES_AVANT_OEUF) {
      mensonges = 0;
      dialogue.close();
      const doom = new CustomEvent('musee:doom', { cancelable: true });
      if (document.dispatchEvent(doom)) oeuf.showModal(); // non annulé : pas de DOOM, fenêtre de secours
    } else {
      aCorriger?.focus();
    }
  });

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
      aCorriger = controle(premiere);
      if (erreurs.annee) {
        mensonges += 1;
        menteur.showModal();
      } else {
        aCorriger.focus();
      }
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

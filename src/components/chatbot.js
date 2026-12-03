/**
 * Composant UI du chatbot détective Sentinelle (défi Deliwrapp « To IA or not to BE »).
 * - Modale native <dialog> montée à la demande au premier clic (budget mémoire Red Bull).
 * - Zéro innerHTML sur les contenus externes : tout passe par textContent.
 * - Accessibilité WCAG 2.2 AA : aria-live="polite", label lié, focus géré, bouton « Quitter » permanent.
 */
import '../styles/chatbot.css';
import {
  MAX_LONGUEUR_MESSAGE,
  creerPartie,
  ajouterReponseVisiteur,
  appliquerReponseServeur,
  quitterPartie,
  genererReponseLocale,
  libelleProgression,
  libelleSoupcon,
  libelleVerdict,
} from '../lib/detective.js';

const ENDPOINT_DEFAUT = '/api/chat';

/**
 * Interroge le backend `/api/chat` et bascule sur la simulation locale si le serveur est indisponible.
 * @param {Array<{ role: string, contenu: string }>} messages
 * @param {typeof fetch} fetchImpl
 * @param {string} endpoint
 */
export async function interrogerDetective(messages, fetchImpl = globalThis.fetch, endpoint = ENDPOINT_DEFAUT) {
  if (typeof fetchImpl === 'function') {
    try {
      const reponse = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'detective', messages }),
      });
      if (reponse.ok) {
        const donnees = await reponse.json();
        if (donnees && typeof donnees.message === 'string') {
          return donnees;
        }
      }
    } catch {
      // Secours local ci-dessous (ex. prévisualisation statique sans serveur API)
    }
  }
  return genererReponseLocale(messages);
}

/**
 * Crée une bulle de message en utilisant exclusivement `textContent`.
 * @param {'assistant' | 'user'} role
 * @param {string} contenu
 */
function creerBulleMessage(role, contenu) {
  const article = document.createElement('article');
  article.className = `detective__bulle detective__bulle--${role}`;

  const auteur = document.createElement('p');
  auteur.className = 'detective__auteur';
  auteur.textContent = role === 'assistant' ? 'Sentinelle · Détective' : 'Vous';

  const texte = document.createElement('p');
  texte.className = 'detective__texte';
  texte.textContent = contenu;

  article.append(auteur, texte);
  return article;
}

/**
 * Construit le bloc de verdict argumenté final (décision, confiance, indices, incertitude).
 */
function creerBlocVerdict(verdict, onRecommencer, onQuitter) {
  const section = document.createElement('section');
  section.className = 'detective__verdict';
  section.setAttribute('aria-label', 'Verdict final du détective');

  const entete = document.createElement('div');
  entete.className = 'detective__verdict-entete';

  const badge = document.createElement('p');
  badge.className = 'detective__verdict-badge';
  badge.textContent = libelleVerdict(verdict.decision);

  const confiance = document.createElement('p');
  confiance.className = 'detective__verdict-confiance';
  confiance.textContent = `Confiance : ${verdict.confiance} %`;

  entete.append(badge, confiance);

  const resume = document.createElement('p');
  resume.className = 'detective__verdict-resume';
  resume.textContent = verdict.resume;

  const titreIndices = document.createElement('h3');
  titreIndices.className = 'detective__verdict-sous-titre';
  titreIndices.textContent = 'Indices relevés';

  const listeIndices = document.createElement('ul');
  listeIndices.className = 'detective__verdict-indices';
  for (const indice of verdict.indices) {
    const li = document.createElement('li');
    li.textContent = indice;
    listeIndices.append(li);
  }

  const titreDoute = document.createElement('h3');
  titreDoute.className = 'detective__verdict-sous-titre';
  titreDoute.textContent = 'Ce qui me fait encore douter';

  const doute = document.createElement('p');
  doute.className = 'detective__verdict-doute';
  doute.textContent = verdict.doute;

  const actions = document.createElement('div');
  actions.className = 'detective__verdict-actions';

  const btnRecommencer = document.createElement('button');
  btnRecommencer.type = 'button';
  btnRecommencer.className = 'detective__recommencer';
  btnRecommencer.textContent = 'Nouvel interrogatoire';
  btnRecommencer.addEventListener('click', onRecommencer);

  const btnQuitter = document.createElement('button');
  btnQuitter.type = 'button';
  btnQuitter.className = 'detective__quitter';
  btnQuitter.textContent = 'Quitter';
  btnQuitter.addEventListener('click', onQuitter);

  actions.append(btnRecommencer, btnQuitter);
  section.append(entete, resume, titreIndices, listeIndices, titreDoute, doute, actions);
  return section;
}

/**
 * Monte le bouton flottant du détective dans `conteneur`.
 * La modale `<dialog>` n'est créée qu'au premier clic pour limiter l'empreinte mémoire.
 * @param {HTMLElement} conteneur
 * @param {{ fetchImpl?: typeof fetch, endpoint?: string }} [options]
 */
export function monterChatbot(conteneur, { fetchImpl = globalThis.fetch, endpoint = ENDPOINT_DEFAUT } = {}) {
  const controleur = new AbortController();
  const { signal } = controleur;

  const lanceur = document.createElement('button');
  lanceur.type = 'button';
  lanceur.className = 'detective-lanceur';
  lanceur.setAttribute('aria-haspopup', 'dialog');
  lanceur.setAttribute('aria-expanded', 'false');

  const icone = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icone.setAttribute('class', 'detective-lanceur__icone');
  icone.setAttribute('viewBox', '0 0 24 24');
  icone.setAttribute('aria-hidden', 'true');
  icone.innerHTML =
    '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
    '<path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';

  const texteLanceur = document.createElement('span');
  texteLanceur.textContent = 'Contrôle IA · Détective';
  lanceur.append(icone, texteLanceur);
  conteneur.append(lanceur);

  let dialog = null;
  let partie = creerPartie();
  let enAttente = false;
  let els = null;

  function fermerModale() {
    if (!dialog) return;
    if (partie.statut === 'en-cours') {
      partie = quitterPartie(partie);
    }
    if (dialog.open) {
      dialog.close();
    }
    lanceur.setAttribute('aria-expanded', 'false');
    lanceur.focus();
  }

  function majCompteurCaracteres() {
    els.compteur.textContent = `${els.saisie.value.length} / ${MAX_LONGUEUR_MESSAGE}`;
  }

  function afficherEtat() {
    els.progression.textContent = libelleProgression(partie.tour);
    els.jaugeTexte.textContent = `Soupçon IA : ${partie.soupcon} % · ${libelleSoupcon(partie.soupcon)}`;
    els.jaugeRemplissage.style.setProperty('--soupcon', `${partie.soupcon}%`);

    const enfants = partie.messages.map((m) => creerBulleMessage(m.role, m.contenu));
    if (partie.statut === 'termine' && partie.verdict) {
      enfants.push(creerBlocVerdict(partie.verdict, recommencer, fermerModale));
    }
    els.messages.replaceChildren(...enfants);
    els.messages.scrollTop = els.messages.scrollHeight;

    const saisieActive = partie.statut === 'en-cours' && !enAttente;
    els.saisie.disabled = !saisieActive;
    els.boutonEnvoyer.disabled = !saisieActive;
    els.formulaire.hidden = partie.statut === 'termine';
    els.statut.textContent = enAttente ? 'Sentinelle analyse votre réponse…' : '';
  }

  function recommencer() {
    partie = creerPartie();
    enAttente = false;
    els.erreur.textContent = '';
    els.saisie.value = '';
    majCompteurCaracteres();
    afficherEtat();
    els.saisie.focus();
  }

  async function soumettreReponse() {
    if (enAttente || partie.statut !== 'en-cours') return;
    const ajout = ajouterReponseVisiteur(partie, els.saisie.value);
    if (!ajout.ok) {
      els.erreur.textContent = ajout.erreur;
      els.saisie.focus();
      return;
    }

    els.erreur.textContent = '';
    partie = ajout.partie;
    els.saisie.value = '';
    majCompteurCaracteres();
    enAttente = true;
    afficherEtat();

    const reponse = await interrogerDetective(partie.messages, fetchImpl, endpoint);
    if (signal.aborted || partie.statut === 'quitte') return;

    enAttente = false;
    partie = appliquerReponseServeur(partie, reponse);
    afficherEtat();

    if (partie.statut === 'en-cours') {
      els.saisie.focus();
    }
  }

  function construireModale() {
    dialog = document.createElement('dialog');
    dialog.className = 'detective-modale';
    dialog.setAttribute('aria-labelledby', 'detective-titre');
    dialog.setAttribute('aria-describedby', 'detective-sous-titre');

    const entete = document.createElement('header');
    entete.className = 'detective__entete';

    const identite = document.createElement('div');
    identite.className = 'detective__identite';

    const surtitre = document.createElement('p');
    surtitre.className = 'detective__surtitre';
    surtitre.textContent = 'Contrôle d’entrée 2046 · Optionnel';

    const titre = document.createElement('h2');
    titre.id = 'detective-titre';
    titre.className = 'detective__titre';
    titre.textContent = 'Sentinelle vous soupçonne d’être une IA';

    const sousTitre = document.createElement('p');
    sousTitre.id = 'detective-sous-titre';
    sousTitre.className = 'detective__sous-titre';
    sousTitre.textContent = 'Prouvez votre humanité en 5 à 8 réponses — vous pouvez quitter à tout moment.';

    identite.append(surtitre, titre, sousTitre);

    const btnQuitter = document.createElement('button');
    btnQuitter.type = 'button';
    btnQuitter.className = 'detective__quitter';
    btnQuitter.textContent = 'Quitter';
    btnQuitter.addEventListener('click', fermerModale, { signal });

    entete.append(identite, btnQuitter);

    const barre = document.createElement('div');
    barre.className = 'detective__barre';

    const progression = document.createElement('span');
    progression.className = 'detective__progression';

    const jaugeBloc = document.createElement('div');
    jaugeBloc.className = 'detective__jauge-bloc';

    const jaugeTexte = document.createElement('span');
    jaugeTexte.className = 'detective__jauge-texte';

    const jaugePiste = document.createElement('div');
    jaugePiste.className = 'detective__jauge-piste';
    jaugePiste.setAttribute('aria-hidden', 'true');

    const jaugeRemplissage = document.createElement('div');
    jaugeRemplissage.className = 'detective__jauge-remplissage';
    jaugePiste.append(jaugeRemplissage);
    jaugeBloc.append(jaugeTexte, jaugePiste);
    barre.append(progression, jaugeBloc);

    const messages = document.createElement('div');
    messages.className = 'detective__messages';
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-relevant', 'additions');
    messages.setAttribute('aria-label', 'Conversation avec le détective Sentinelle');

    const pied = document.createElement('div');
    pied.className = 'detective__pied';

    const statut = document.createElement('p');
    statut.className = 'detective__statut';
    statut.setAttribute('role', 'status');
    statut.setAttribute('aria-live', 'polite');

    const erreur = document.createElement('p');
    erreur.className = 'detective__erreur';
    erreur.setAttribute('role', 'alert');

    const formulaire = document.createElement('form');
    formulaire.className = 'detective__formulaire';
    formulaire.noValidate = true;

    const labelLigne = document.createElement('div');
    labelLigne.className = 'detective__label-ligne';

    const label = document.createElement('label');
    label.htmlFor = 'detective-saisie';
    label.textContent = 'Votre réponse au détective';

    const compteur = document.createElement('span');
    compteur.textContent = `0 / ${MAX_LONGUEUR_MESSAGE}`;
    labelLigne.append(label, compteur);

    const champLigne = document.createElement('div');
    champLigne.className = 'detective__champ-ligne';

    const saisie = document.createElement('textarea');
    saisie.id = 'detective-saisie';
    saisie.className = 'detective__saisie';
    saisie.rows = 2;
    saisie.maxLength = MAX_LONGUEUR_MESSAGE;
    saisie.placeholder = 'Répondez naturellement… ou essayez de piéger Sentinelle.';

    const boutonEnvoyer = document.createElement('button');
    boutonEnvoyer.type = 'submit';
    boutonEnvoyer.className = 'detective__envoyer';
    boutonEnvoyer.textContent = 'Envoyer';

    champLigne.append(saisie, boutonEnvoyer);

    const astuce = document.createElement('p');
    astuce.className = 'detective__astuce';
    astuce.textContent = 'Entrée pour envoyer · Maj+Entrée pour un retour à la ligne · Échap pour quitter.';

    formulaire.append(labelLigne, champLigne, astuce);
    pied.append(statut, erreur, formulaire);
    dialog.append(entete, barre, messages, pied);

    formulaire.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        void soumettreReponse();
      },
      { signal },
    );

    saisie.addEventListener('input', majCompteurCaracteres, { signal });
    saisie.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          void soumettreReponse();
        }
      },
      { signal },
    );

    dialog.addEventListener(
      'cancel',
      (e) => {
        e.preventDefault();
        fermerModale();
      },
      { signal },
    );

    conteneur.append(dialog);
    els = {
      progression,
      jaugeTexte,
      jaugeRemplissage,
      messages,
      statut,
      erreur,
      formulaire,
      compteur,
      saisie,
      boutonEnvoyer,
    };
  }

  function ouvrirModale() {
    if (!dialog) {
      construireModale();
    }
    if (partie.statut === 'quitte') {
      partie = creerPartie();
      enAttente = false;
      els.erreur.textContent = '';
      els.saisie.value = '';
      majCompteurCaracteres();
    }
    afficherEtat();

    if (!dialog.open) {
      dialog.showModal();
    }
    lanceur.setAttribute('aria-expanded', 'true');
    if (partie.statut === 'en-cours') {
      els.saisie.focus();
    }
  }

  lanceur.addEventListener('click', ouvrirModale, { signal });

  return {
    lanceur,
    ouvrir: ouvrirModale,
    fermer: fermerModale,
    detruire() {
      controleur.abort();
      lanceur.remove();
      dialog?.remove();
    },
  };
}

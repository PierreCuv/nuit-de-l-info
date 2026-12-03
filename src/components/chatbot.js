/**
 * Composant UI du chatbot détective, le Gardien (défi Deliwrapp « To IA or not to BE »).
 * Contrat d'API : voir api/chat.js et memos/taches/deliwrapp-backend.md (PR #36).
 * - Modale native <dialog> montée à la demande au premier clic (budget mémoire Red Bull).
 * - Zéro innerHTML sur les contenus externes : tout passe par textContent.
 * - Accessibilité WCAG 2.2 AA : log aria-live (ajouts seulement), label lié, focus géré, « Quitter » permanent.
 */
import '../styles/chatbot.css';
import { MESSAGE_MAX, TOURS_MIN, TOURS_MAX } from '../lib/detective.js';

const ENDPOINT_DEFAUT = '/api/chat';
export const MESSAGE_HORS_LIGNE =
  'Mode hors-ligne : le détective IA n’est pas joignable pour l’instant (serveur non configuré ou en panne). '
  + 'Réessayez plus tard, le musée, lui, reste ouvert !';

/**
 * Appelle POST /api/chat. Renvoie { ok: true, donnees } ou { ok: false, erreur } (texte affichable).
 * @param {{ historique: Array<{ role: 'gardien'|'visiteur', texte: string }>, message?: string, finir?: boolean }} corps
 */
export async function interrogerDetective(corps, fetchImpl = globalThis.fetch, endpoint = ENDPOINT_DEFAUT) {
  try {
    const reponse = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
    });
    const donnees = await reponse.json().catch(() => ({}));
    if (reponse.ok && (donnees.type === 'question' || donnees.type === 'verdict')) return { ok: true, donnees };
    // 503 = pas de clé LLM chez l'hébergeur : on le dit clairement au visiteur.
    if (reponse.status === 503) return { ok: false, erreur: MESSAGE_HORS_LIGNE };
    return { ok: false, erreur: typeof donnees.erreur === 'string' ? donnees.erreur : MESSAGE_HORS_LIGNE };
  } catch {
    return { ok: false, erreur: MESSAGE_HORS_LIGNE };
  }
}

const LIBELLES_VERDICT = { humain: 'Verdict : humain', ia: 'Verdict : IA démasquée', incertain: 'Verdict : indécis' };

function creerElement(tag, classe, texte) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texte !== undefined) el.textContent = texte;
  return el;
}

/** Bulle de message (textContent uniquement). */
function creerBulleMessage(role, contenu) {
  const article = creerElement('article', `detective__bulle detective__bulle--${role}`);
  article.append(
    creerElement('p', 'detective__auteur', role === 'gardien' ? 'Le Gardien · Détective' : 'Vous'),
    creerElement('p', 'detective__texte', contenu),
  );
  return article;
}

/** Bloc de verdict final : décision, confiance, indices, texte (qui avoue les doutes). */
function creerBlocVerdict(v, onRecommencer, onQuitter) {
  const section = creerElement('section', 'detective__verdict');
  section.setAttribute('aria-label', 'Verdict final du détective');

  const entete = creerElement('div', 'detective__verdict-entete');
  const badge = creerElement('h3', 'detective__verdict-badge', LIBELLES_VERDICT[v.verdict] ?? LIBELLES_VERDICT.incertain);
  badge.tabIndex = -1;
  entete.append(badge, creerElement('p', 'detective__verdict-confiance', `Confiance : ${v.confiance} %`));

  section.append(entete, creerElement('p', 'detective__verdict-resume', v.texte));
  if (v.indices?.length) {
    const liste = creerElement('ul', 'detective__verdict-indices');
    for (const indice of v.indices) liste.append(creerElement('li', '', indice));
    section.append(creerElement('h4', 'detective__verdict-sous-titre', 'Indices relevés'), liste);
  }

  const actions = creerElement('div', 'detective__verdict-actions');
  const btnRecommencer = creerElement('button', 'detective__recommencer', 'Nouvel interrogatoire');
  btnRecommencer.type = 'button';
  btnRecommencer.addEventListener('click', onRecommencer);
  const btnQuitter = creerElement('button', 'detective__quitter', 'Quitter');
  btnQuitter.type = 'button';
  btnQuitter.addEventListener('click', onQuitter);
  actions.append(btnRecommencer, btnQuitter);
  section.append(actions);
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

  const lanceur = creerElement('button', 'detective-lanceur');
  lanceur.type = 'button';
  lanceur.setAttribute('aria-haspopup', 'dialog');
  lanceur.setAttribute('aria-expanded', 'false');

  const icone = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icone.setAttribute('class', 'detective-lanceur__icone');
  icone.setAttribute('viewBox', '0 0 24 24');
  icone.setAttribute('aria-hidden', 'true');
  icone.innerHTML =
    '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
    '<path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
  lanceur.append(icone, creerElement('span', '', 'Contrôle IA · Détective'));
  conteneur.append(lanceur);

  let dialog = null;
  let els = null;
  // Une partie = un identifiant : toute réponse d'une partie précédente (quittée, recommencée) est ignorée.
  let partieId = 0;
  let historique = [];
  let tour = 0;
  let peutConclure = false;
  let fini = false;
  let enAttente = false;
  let enCours = false;

  function majCompteurCaracteres() {
    els.compteur.textContent = `${els.saisie.value.length} / ${MESSAGE_MAX}`;
  }

  function majControles() {
    els.progression.textContent = `Réponse ${tour} · verdict possible dès ${TOURS_MIN}, au plus tard à ${TOURS_MAX}`;
    const saisieActive = !fini && !enAttente;
    els.saisie.disabled = !saisieActive;
    els.boutonEnvoyer.disabled = !saisieActive;
    els.boutonConclure.hidden = !peutConclure || fini;
    els.boutonConclure.disabled = enAttente;
    els.formulaire.hidden = fini;
    els.statut.textContent = enAttente ? 'Le Gardien réfléchit…' : '';
  }

  /** Ajoute un nœud au log (aria-live n'annonce que les ajouts). */
  function ajouter(noeud) {
    els.messages.append(noeud);
    els.messages.scrollTop = els.messages.scrollHeight;
  }

  /** Envoie une requête au serveur et applique la réponse si la partie n'a pas changé entre-temps. */
  async function envoyer({ message = '', finir = false } = {}) {
    if (enAttente || fini) return;
    const id = partieId;
    enAttente = true;
    els.erreur.textContent = '';
    majControles();

    const res = await interrogerDetective({ historique, message, finir }, fetchImpl, endpoint);
    if (id !== partieId || signal.aborted) return;
    enAttente = false;

    if (!res.ok) {
      els.erreur.textContent = res.erreur;
      if (message) els.saisie.value = message; // rien n'est perdu, le visiteur peut renvoyer
      majCompteurCaracteres();
      majControles();
      els.saisie.focus();
      return;
    }

    const d = res.donnees;
    if (message) {
      historique.push({ role: 'visiteur', texte: message });
      ajouter(creerBulleMessage('visiteur', message));
    }
    tour = d.tour;
    if (d.type === 'verdict') {
      fini = true;
      majControles();
      const bloc = creerBlocVerdict(d, recommencer, fermerModale);
      ajouter(bloc);
      bloc.querySelector('.detective__verdict-badge').focus();
      return;
    }
    historique.push({ role: 'gardien', texte: d.texte });
    peutConclure = d.peutConclure;
    ajouter(creerBulleMessage('gardien', d.texte));
    majControles();
    els.saisie.focus();
  }

  function nouvellePartie() {
    partieId += 1;
    historique = [];
    tour = 0;
    peutConclure = false;
    fini = false;
    enAttente = false;
    enCours = true;
    els.messages.replaceChildren();
    els.erreur.textContent = '';
    els.saisie.value = '';
    majCompteurCaracteres();
    majControles();
    void envoyer(); // première question du Gardien
  }

  function recommencer() {
    nouvellePartie();
    els.saisie.focus();
  }

  function fermerModale() {
    if (!dialog) return;
    partieId += 1; // une réponse encore en vol sera ignorée
    enCours = false;
    if (dialog.open) dialog.close();
    lanceur.setAttribute('aria-expanded', 'false');
    lanceur.focus();
  }

  function soumettreReponse() {
    const message = els.saisie.value.trim();
    if (!message) {
      els.erreur.textContent = 'Écrivez au moins un mot avant d’envoyer.';
      els.saisie.focus();
      return;
    }
    els.saisie.value = '';
    majCompteurCaracteres();
    void envoyer({ message });
  }

  function conclure() {
    const message = els.saisie.value.trim();
    els.saisie.value = '';
    majCompteurCaracteres();
    void envoyer({ message, finir: true });
  }

  function construireModale() {
    dialog = creerElement('dialog', 'detective-modale');
    dialog.setAttribute('aria-labelledby', 'detective-titre');
    dialog.setAttribute('aria-describedby', 'detective-sous-titre');

    const entete = creerElement('header', 'detective__entete');
    const identite = creerElement('div', 'detective__identite');
    const titre = creerElement('h2', 'detective__titre', 'Le Gardien vous soupçonne d’être une IA');
    titre.id = 'detective-titre';
    const sousTitre = creerElement(
      'p',
      'detective__sous-titre',
      `Prouvez votre humanité en ${TOURS_MIN} à ${TOURS_MAX} réponses — vous pouvez quitter à tout moment.`,
    );
    sousTitre.id = 'detective-sous-titre';
    identite.append(creerElement('p', 'detective__surtitre', 'Contrôle d’entrée 2046 · Optionnel'), titre, sousTitre);

    const btnQuitter = creerElement('button', 'detective__quitter', 'Quitter');
    btnQuitter.type = 'button';
    btnQuitter.addEventListener('click', fermerModale, { signal });
    entete.append(identite, btnQuitter);

    const barre = creerElement('div', 'detective__barre');
    const progression = creerElement('span', 'detective__progression');
    barre.append(progression);

    const messages = creerElement('div', 'detective__messages');
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-live', 'polite');
    messages.setAttribute('aria-relevant', 'additions');
    messages.setAttribute('aria-label', 'Conversation avec le détective');

    const pied = creerElement('div', 'detective__pied');
    const statut = creerElement('p', 'detective__statut');
    statut.setAttribute('role', 'status');
    const erreur = creerElement('p', 'detective__erreur');
    erreur.setAttribute('role', 'alert');

    const formulaire = creerElement('form', 'detective__formulaire');
    formulaire.noValidate = true;

    const labelLigne = creerElement('div', 'detective__label-ligne');
    const label = creerElement('label', '', 'Votre réponse au détective');
    label.htmlFor = 'detective-saisie';
    const compteur = creerElement('span', '', `0 / ${MESSAGE_MAX}`);
    labelLigne.append(label, compteur);

    const champLigne = creerElement('div', 'detective__champ-ligne');
    const saisie = creerElement('textarea', 'detective__saisie');
    saisie.id = 'detective-saisie';
    saisie.rows = 2;
    saisie.maxLength = MESSAGE_MAX;
    saisie.placeholder = 'Répondez naturellement… ou essayez de piéger le Gardien.';
    const boutonEnvoyer = creerElement('button', 'detective__envoyer', 'Envoyer');
    boutonEnvoyer.type = 'submit';
    const boutonConclure = creerElement('button', 'detective__conclure', 'Demander le verdict');
    boutonConclure.type = 'button';
    boutonConclure.hidden = true;
    boutonConclure.addEventListener('click', conclure, { signal });
    champLigne.append(saisie, boutonEnvoyer, boutonConclure);

    const astuce = creerElement(
      'p',
      'detective__astuce',
      'Entrée pour envoyer · Maj+Entrée pour un retour à la ligne · Échap pour quitter.',
    );

    formulaire.append(labelLigne, champLigne, astuce);
    pied.append(statut, erreur, formulaire);
    dialog.append(entete, barre, messages, pied);

    formulaire.addEventListener('submit', (e) => {
      e.preventDefault();
      soumettreReponse();
    }, { signal });
    saisie.addEventListener('input', majCompteurCaracteres, { signal });
    saisie.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!saisie.disabled) soumettreReponse();
      }
    }, { signal });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      fermerModale();
    }, { signal });

    conteneur.append(dialog);
    els = { progression, messages, statut, erreur, formulaire, compteur, saisie, boutonEnvoyer, boutonConclure };
  }

  function ouvrirModale() {
    if (!dialog) construireModale();
    if (!dialog.open) dialog.showModal();
    lanceur.setAttribute('aria-expanded', 'true');
    if (!enCours) nouvellePartie();
    els.saisie.focus();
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

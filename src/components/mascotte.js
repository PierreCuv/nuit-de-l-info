/**
 * Composant UI de « Pete », la mascotte interactive du Musée (Défi CESI).
 * - Réutilise `creerAvatar` (src/components/avatar.js) et les 5 poses de `public/avatars/`.
 * - Zéro `innerHTML` : tout texte passe par `textContent`.
 * - Accessibilité WCAG 2.2 AA : clavier (Tab, Entrée, Échap), `aria-live="polite"` non-spam,
 *   `aria-expanded`, `prefers-reduced-motion` respecté, contraste ≥ 4.5:1.
 * - Budget mémoire Red Bull : un seul timer d'inactivité nettoyé + `AbortController`.
 */
import '../styles/mascotte.css';
import { creerAvatar } from './avatar.js';
import {
  DELAI_INACTIVITE_DEFAUT,
  chargerPrefs,
  creerEtatMascotte,
  enregistrerClicFrenetique,
  infosNiveau,
  sauvegarderPrefs,
} from '../lib/mascotte.js';

export const EVENEMENTS_MASCOTTE = Object.freeze({
  BUS: 'musee:mascotte',
  ERREUR: 'musée:erreur',
  ERREUR_ASCII: 'musee:erreur',
  REUSSITE: 'musée:reussite',
  REUSSITE_ASCII: 'musee:reussite',
  NAVIGATION: 'musee:navigation',
  ASTUCE: 'musee:astuce',
});

/**
 * Bus d'événements ouvert pour permettre aux autres modules (Casino, Casse-site, Chatbot)
 * de solliciter Pete sans couplage fort.
 * @param {string} type 'accueil'|'navigation'|'inactivite'|'astuce'|'erreur'|'reussite'|'fin_frise'|'clippy'
 * @param {Record<string, unknown>} [detail]
 * @param {EventTarget} [cible]
 */
export function notifierMascotte(type, detail = {}, cible = globalThis) {
  if (typeof cible?.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
  cible.dispatchEvent(new CustomEvent(EVENEMENTS_MASCOTTE.BUS, { detail: { type, ...detail } }));
}

function creerEl(tag, attrs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [cle, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (cle === 'class') noeud.className = val;
    else if (cle === 'text') noeud.textContent = String(val);
    else noeud.setAttribute(cle, val === true ? '' : String(val));
  }
  noeud.append(...enfants.filter(Boolean));
  return noeud;
}

const mouvementReduit = () =>
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Extrait les infos d'une carte `.carte` de la frise sans divulguer le contenu si elle est verrouillée. */
function lireInfosCarte(carte) {
  if (!carte) return {};
  const anneeAttr = carte.querySelector('h2[id^="carte-"]')?.id.slice(6);
  const anneeTxt = carte.querySelector('.carte__annee')?.textContent ?? anneeAttr ?? '';
  const annee = Number(anneeTxt);
  const verrouillee = Boolean(
    carte.closest?.('.etape--verrouillee')
    || carte.querySelector('.verrou')
    || carte.querySelector('.carte__contenu')?.getAttribute('aria-hidden') === 'true',
  );
  if (verrouillee) {
    return {
      annee: Number.isFinite(annee) && annee > 0 ? annee : undefined,
      verrouillee: true,
    };
  }
  const titre = carte.querySelector('h2')?.textContent?.trim() ?? '';
  const texte = carte.querySelector('.carte__texte')?.textContent?.trim() ?? '';
  const fiction = Boolean(carte.querySelector('.carte__fiction'));
  return {
    annee: Number.isFinite(annee) && annee > 0 ? annee : undefined,
    titre,
    texte,
    fiction,
    verrouillee: false,
  };
}

/**
 * Monte la mascotte Pete dans `conteneur`.
 * @param {HTMLElement} [conteneur]
 * @param {{ frise?: HTMLElement|null, stockage?: Storage, delaiInactivite?: number, now?: () => number }} [options]
 */
export function monterMascotte(
  conteneur = document.body,
  {
    frise = document.getElementById('frise'),
    stockage = globalThis.localStorage,
    delaiInactivite = DELAI_INACTIVITE_DEFAUT,
    now = () => Date.now(),
  } = {},
) {
  const controleur = new AbortController();
  const { signal } = controleur;

  const prefsInitiales = chargerPrefs(stockage);
  const machine = creerEtatMascotte(prefsInitiales);

  let reglagesOuverts = false;
  let dernierMessageAnnonce = '';
  let timerInactivite = null;
  let dernierResetActivite = 0;
  let observateurFin = null;
  let finFriseSignalee = false;
  let carteCourante = null;
  let derniereCibleErreur = null;
  let dernierTargetClic = null;
  let historiqueClics = [];

  // --- Construction du DOM (zéro innerHTML) ---
  const racine = creerEl('aside', {
    class: 'mascotte',
    'aria-label': 'Pete, mascotte interactive du musée',
  });

  const avatarPastille = creerEl('span', { class: 'mascotte__pastille-avatar', 'aria-hidden': 'true' });
  const badgeNotif = creerEl('span', { class: 'mascotte__badge', hidden: true, text: '!' });
  const textePastille = creerEl('span', { class: 'mascotte__pastille-texte', text: 'Pete' });
  const pastille = creerEl(
    'button',
    {
      type: 'button',
      class: 'mascotte__pastille',
      'aria-expanded': 'false',
      'aria-controls': 'mascotte-panneau',
      'aria-label': 'Rappeler Pete, la mascotte du musée',
    },
    avatarPastille,
    textePastille,
    badgeNotif,
  );

  const panneau = creerEl('section', {
    id: 'mascotte-panneau',
    class: 'mascotte__panneau',
    'aria-label': 'Boîte de dialogue de Pete',
    hidden: true,
  });

  const avatarZone = creerEl('div', { class: 'mascotte__avatar-zone' });
  const nom = creerEl('p', { class: 'mascotte__nom', text: 'Pete · Guide temporel' });
  const humeur = creerEl('p', { class: 'mascotte__humeur', text: '' });
  const identite = creerEl('div', { class: 'mascotte__identite' }, nom, humeur);

  const btnReglages = creerEl('button', {
    type: 'button',
    class: 'mascotte__ctrl',
    'aria-expanded': 'false',
    'aria-controls': 'mascotte-reglages',
    text: 'Réglages',
  });
  const btnTaire = creerEl('button', {
    type: 'button',
    class: 'mascotte__ctrl',
    'aria-label': 'Faire taire Pete',
    text: 'Faire taire',
  });
  const btnReduire = creerEl('button', {
    type: 'button',
    class: 'mascotte__ctrl mascotte__ctrl--reduire',
    'aria-label': 'Réduire Pete en pastille',
    text: 'Réduire',
  });
  const enteteActions = creerEl('div', { class: 'mascotte__ctrls' }, btnReglages, btnTaire, btnReduire);
  const entete = creerEl('header', { class: 'mascotte__entete' }, avatarZone, identite, enteteActions);

  // Zone live : mise à jour uniquement quand le message change réellement.
  const bulleTitre = creerEl('h2', { class: 'mascotte__titre' });
  const bulleTexte = creerEl('p', { class: 'mascotte__texte' });
  const zoneLive = creerEl(
    'div',
    {
      class: 'mascotte__bulle',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      tabindex: '0',
      'aria-label': 'Message de Pete',
    },
    bulleTitre,
    bulleTexte,
  );

  const btnAction1 = creerEl('button', { type: 'button', class: 'mascotte__action mascotte__action--primaire', hidden: true });
  const btnAction2 = creerEl('button', { type: 'button', class: 'mascotte__action mascotte__action--secondaire', hidden: true });
  const barreActions = creerEl('div', { class: 'mascotte__actions' }, btnAction1, btnAction2);

  // Panneau de réglages (curseur Discrète <-> Bavarde + Mode Clippy)
  const labelNiveau = creerEl('label', { for: 'mascotte-intrusion', class: 'mascotte__reglage-label' });
  const valeurNiveau = creerEl('strong', { class: 'mascotte__niveau-valeur' });
  labelNiveau.append(document.createTextNode('Présence de Pete : '), valeurNiveau);

  const curseur = creerEl('input', {
    id: 'mascotte-intrusion',
    class: 'mascotte__curseur',
    type: 'range',
    min: '0',
    max: '3',
    step: '1',
  });
  const echelle = creerEl(
    'div',
    { class: 'mascotte__echelle', 'aria-hidden': 'true' },
    creerEl('span', { text: 'Silencieuse' }),
    creerEl('span', { text: 'Discrète' }),
    creerEl('span', { text: 'Équilibrée' }),
    creerEl('span', { text: 'Bavarde' }),
  );
  const descNiveau = creerEl('p', { class: 'mascotte__reglage-aide' });

  const checkboxClippy = creerEl('input', {
    id: 'mascotte-clippy',
    class: 'mascotte__checkbox',
    type: 'checkbox',
  });
  const labelClippy = creerEl(
    'label',
    { for: 'mascotte-clippy', class: 'mascotte__clippy-label' },
    checkboxClippy,
    creerEl('span', { text: 'Mode Clippy (1997) — insistant et parodique' }),
  );

  const btnSimulerVeille = creerEl('button', {
    type: 'button',
    class: 'mascotte__demo-btn',
    text: 'Tester sieste (30 s)',
  });
  const btnSimulerErreur = creerEl('button', {
    type: 'button',
    class: 'mascotte__demo-btn',
    text: 'Tester alerte erreur',
  });
  const demoZone = creerEl(
    'div',
    { class: 'mascotte__demo' },
    btnSimulerVeille,
    btnSimulerErreur,
  );

  const panneauReglages = creerEl(
    'div',
    { id: 'mascotte-reglages', class: 'mascotte__reglages', hidden: true },
    labelNiveau,
    curseur,
    echelle,
    descNiveau,
    labelClippy,
    demoZone,
  );

  panneau.append(entete, zoneLive, barreActions, panneauReglages);
  racine.append(panneau, pastille);
  conteneur.append(racine);

  // --- Rendu & synchronisation ---
  let actionCourante1 = null;
  let actionCourante2 = null;
  let dernierePoseRendue = null;

  function majBoutonAction(bouton, action) {
    if (!action) {
      bouton.hidden = true;
      bouton.textContent = '';
      return null;
    }
    bouton.hidden = false;
    bouton.textContent = action.label;
    return action;
  }

  function afficherDialogueDirect(titre, texte, action1 = null, action2 = null) {
    bulleTitre.textContent = titre;
    bulleTexte.textContent = texte;
    dernierMessageAnnonce = `${titre}|${texte}`;
    actionCourante1 = majBoutonAction(btnAction1, action1);
    actionCourante2 = majBoutonAction(btnAction2, action2);
  }

  function synchroniserUI({ annoncer = false } = {}) {
    const etat = machine.getEtat();
    const info = infosNiveau(etat.prefs.niveau);
    const ouvert = etat.panneauOuvert;

    sauvegarderPrefs(etat.prefs, stockage);

    panneau.hidden = !ouvert;
    pastille.setAttribute('aria-expanded', String(ouvert));
    pastille.textContent = '';
    avatarPastille.replaceChildren(creerAvatar(etat.pose, { taille: 40, decoratif: true }));
    textePastille.textContent = etat.silencieuse ? 'Rappeler Pete (muet)' : 'Pete';
    badgeNotif.hidden = !etat.badge;
    badgeNotif.textContent = etat.badge ? '1' : '';
    pastille.setAttribute(
      'aria-label',
      etat.badge
        ? 'Rappeler Pete (1 notification importante)'
        : ouvert
          ? 'Réduire Pete'
          : 'Rappeler Pete, la mascotte du musée',
    );
    pastille.append(avatarPastille, textePastille, badgeNotif);

    racine.classList.toggle('mascotte--clippy', etat.prefs.modeClippy);
    racine.classList.toggle('mascotte--muette', etat.silencieuse);

    if (dernierePoseRendue !== etat.pose) {
      avatarZone.replaceChildren(creerAvatar(etat.pose, { taille: 76 }));
      dernierePoseRendue = etat.pose;
    }

    humeur.textContent = etat.prefs.modeClippy
      ? 'Mode Clippy (1997) · Insistant'
      : `${info.libelle} · Pose : ${etat.pose}`;

    curseur.value = String(etat.prefs.niveau);
    valeurNiveau.textContent = info.libelle;
    descNiveau.textContent = info.description;
    checkboxClippy.checked = etat.prefs.modeClippy;

    panneauReglages.hidden = !reglagesOuverts;
    btnReglages.setAttribute('aria-expanded', String(reglagesOuverts));

    const r = etat.reaction;
    const signature = `${r.titre}|${r.message}`;
    if (annoncer || bulleTexte.textContent === '' || (!ouvert && etat.badge)) {
      if (signature !== dernierMessageAnnonce) {
        bulleTitre.textContent = r.titre;
        bulleTexte.textContent = r.message;
        zoneLive.scrollTop = 0;
        dernierMessageAnnonce = signature;
      }
      actionCourante1 = majBoutonAction(btnAction1, r.actionPrincipale);
      actionCourante2 = majBoutonAction(btnAction2, r.actionSecondaire);
    }
  }

  // --- Exécution des aides concrètes ---
  function allerEtapeSuivante() {
    const cartes = frise ? [...frise.querySelectorAll('.carte')] : [];
    if (cartes.length === 0) {
      globalThis.scrollTo?.({ top: 0, behavior: mouvementReduit() ? 'auto' : 'smooth' });
      return;
    }
    const indexActuel = carteCourante ? cartes.indexOf(carteCourante) : -1;
    const suivant = cartes[Math.min(cartes.length - 1, indexActuel + 1)];
    if (!suivant) return;
    carteCourante = suivant;
    suivant.focus({ preventScroll: true });
    suivant.scrollIntoView?.({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' });
  }

  function allerHautPage() {
    globalThis.scrollTo?.({ top: 0, behavior: mouvementReduit() ? 'auto' : 'smooth' });
    const cible =
      document.querySelector('#contenu h1')
      ?? document.querySelector('main')
      ?? document.querySelector('header.entete');
    if (cible) {
      if (!cible.hasAttribute('tabindex')) cible.tabIndex = -1;
      cible.focus({ preventScroll: true });
    }
  }

  function focusChampErreur() {
    let cible = derniereCibleErreur;
    if (typeof cible === 'string') cible = document.querySelector(cible);
    if (!cible || !document.contains(cible) || racine.contains(cible)) {
      const candidats = [...document.querySelectorAll(':invalid, input, textarea, select')];
      cible = candidats.find((el) => !racine.contains(el)) ?? null;
    }
    if (cible && typeof cible.focus === 'function') {
      cible.scrollIntoView?.({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' });
      cible.focus();
      return;
    }
    allerHautPage();
  }

  function reinitialiserErreur() {
    const form = derniereCibleErreur?.form ?? document.querySelector('form');
    if (form && typeof form.reset === 'function') {
      form.reset();
      afficherDialogueDirect(
        'Formulaire réinitialisé',
        'C’est tout propre ! Vous pouvez recommencer tranquillement.',
        { type: 'focus_champ', label: 'Aller au champ' },
        null,
      );
      return;
    }
    allerHautPage();
  }

  function allerCasino() {
    const cible = document.querySelector('.chibi, #avatar-pied, .casino-bandeau button, .casino-bandeau');
    if (cible) {
      cible.scrollIntoView?.({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' });
      if (typeof cible.focus === 'function') {
        if (!cible.hasAttribute('tabindex') && cible.tagName !== 'BUTTON') cible.tabIndex = -1;
        cible.focus({ preventScroll: true });
      }
      return;
    }
    allerHautPage();
  }

  function resumerEpoque() {
    const cible =
      carteCourante
      ?? frise?.querySelector('.etape:not(.etape--verrouillee) .carte')
      ?? frise?.querySelector('.carte');
    if (!cible) {
      afficherDialogueDirect(
        'Résumé du musée',
        'Le musée rassemble les réussites de l’Humanité de 2006 à 2046 : faits réels jusqu’en 2026, futur optimiste assumé ensuite.',
        { type: 'astuce', label: 'Une autre astuce' },
        null,
      );
      zoneLive.scrollTop = 0;
      return;
    }
    const infos = lireInfosCarte(cible);
    if (infos.verrouillee) {
      const anneeTxt = infos.annee ? ` ${infos.annee}` : '';
      afficherDialogueDirect(
        `Souvenir${anneeTxt} verrouillé`,
        `Motus et bouche cousue ! La carte${anneeTxt} est encore effacée. Réveillez le croupier en bas de page pour la gagner au casino, ou activez la « Visite libre » au-dessus de la frise.`,
        { type: 'aller_casino', label: 'Aller au casino' },
        { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
      );
      zoneLive.scrollTop = 0;
      return;
    }
    const prefixe = infos.annee ? `${infos.annee} — ` : '';
    const statut = infos.fiction ? ' (Fiction 2027–2046)' : ' (Fait réel)';
    const details = infos.texte ? ` : ${infos.texte}` : '';
    afficherDialogueDirect(
      `En bref · ${prefixe}${infos.titre}${statut}`,
      `${infos.titre || 'Cette étape'}${details}`,
      { type: 'etape_suivante', label: 'Aller à l’étape suivante' },
      null,
    );
    zoneLive.scrollTop = 0;
  }

  function executerAction(action) {
    if (!action) return;
    switch (action.type) {
      case 'etape_suivante':
        allerEtapeSuivante();
        break;
      case 'haut_page':
        allerHautPage();
        break;
      case 'aller_casino':
        allerCasino();
        break;
      case 'focus_champ':
        focusChampErreur();
        break;
      case 'reinitialiser':
        reinitialiserErreur();
        break;
      case 'resumer_epoque':
        resumerEpoque();
        break;
      case 'astuce':
        declencher('astuce', { force: true });
        break;
      case 'clippy_oui':
        allerEtapeSuivante();
        afficherDialogueDirect(
          'Mode Clippy · À vos ordres !',
          'Et voilà ! Je vous ai propulsé sur l’étape suivante. Voulez-vous encore plus d’aide non sollicitée ?',
          { type: 'resumer_epoque', label: 'Résumer cette époque' },
          { type: 'clippy_non', label: 'Non, laisse-moi tranquille' },
        );
        break;
      case 'clippy_non':
        machine.reduire();
        reglagesOuverts = false;
        synchroniserUI();
        pastille.focus();
        break;
      default:
        break;
    }
  }

  function declencher(situation, detail = {}) {
    if (situation === 'erreur' || situation === 'blocage') {
      derniereCibleErreur = detail.element ?? detail.selecteur ?? derniereCibleErreur;
    }
    const res = machine.recevoir(situation, detail, now());
    synchroniserUI({ annoncer: res.annonce || res.etat.badge });
    return res;
  }

  // --- Timer d'inactivité (~30 s configurable) ---
  function planifierInactivite() {
    clearTimeout(timerInactivite);
    if (delaiInactivite <= 0) return;
    if (machine.getEtat().silencieuse || document.hidden) return;
    timerInactivite = setTimeout(() => {
      declencher('inactivite');
    }, delaiInactivite);
  }

  function signalerActivite() {
    const t = now();
    if (t - dernierResetActivite < 250) return;
    dernierResetActivite = t;
    planifierInactivite();
  }

  // --- Écouteurs UI propres à Pete ---
  pastille.addEventListener(
    'click',
    () => {
      const etat = machine.getEtat();
      if (etat.panneauOuvert) {
        machine.reduire();
        reglagesOuverts = false;
      } else {
        if (etat.silencieuse) machine.definirNiveau(2);
        machine.rappeler();
      }
      synchroniserUI({ annoncer: true });
      if (machine.getEtat().panneauOuvert) btnReduire.focus();
    },
    { signal },
  );

  btnReduire.addEventListener(
    'click',
    () => {
      machine.reduire();
      reglagesOuverts = false;
      synchroniserUI();
      pastille.focus();
    },
    { signal },
  );

  btnTaire.addEventListener(
    'click',
    () => {
      machine.faireTaire();
      reglagesOuverts = false;
      clearTimeout(timerInactivite);
      synchroniserUI();
      pastille.focus();
    },
    { signal },
  );

  btnReglages.addEventListener(
    'click',
    () => {
      reglagesOuverts = !reglagesOuverts;
      synchroniserUI();
      if (reglagesOuverts) curseur.focus();
    },
    { signal },
  );

  curseur.addEventListener(
    'input',
    () => {
      machine.definirNiveau(Number(curseur.value));
      synchroniserUI();
      planifierInactivite();
    },
    { signal },
  );

  checkboxClippy.addEventListener(
    'change',
    () => {
      machine.definirModeClippy(checkboxClippy.checked, now());
      synchroniserUI({ annoncer: true });
      planifierInactivite();
    },
    { signal },
  );

  btnAction1.addEventListener('click', () => executerAction(actionCourante1), { signal });
  btnAction2.addEventListener('click', () => executerAction(actionCourante2), { signal });
  btnSimulerVeille.addEventListener('click', () => declencher('inactivite', { force: true }), { signal });
  btnSimulerErreur.addEventListener('click', () => declencher('erreur', { force: true }), { signal });

  panneau.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key !== 'Escape') return;
      ev.stopPropagation();
      if (reglagesOuverts) {
        reglagesOuverts = false;
        synchroniserUI();
        btnReglages.focus();
        return;
      }
      machine.reduire();
      synchroniserUI();
      pastille.focus();
    },
    { signal },
  );

  // --- Déclencheurs globaux (Navigation, Inactivité, Erreur, Réussite, Bus) ---
  for (const evt of ['mousemove', 'keydown', 'scroll', 'pointerdown', 'touchstart']) {
    globalThis.addEventListener(evt, signalerActivite, { passive: true, signal });
  }

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) clearTimeout(timerInactivite);
      else planifierInactivite();
    },
    { signal },
  );

  // Navigation par hash / route inconnue
  globalThis.addEventListener(
    'hashchange',
    () => {
      const hash = globalThis.location?.hash ?? '';
      if (hash && hash.length > 1) {
        const id = hash.slice(1);
        const cible = document.getElementById(id);
        if (!cible) {
          declencher('erreur', { message: `Section « ${id} » introuvable dans cette faille temporelle !` });
          return;
        }
        declencher('navigation', { majeure: true, message: `Cap sur la section « ${id} » !` });
      }
    },
    { signal },
  );

  // Navigation dans la frise + détection de fin de parcours
  if (frise) {
    frise.addEventListener(
      'focusin',
      (ev) => {
        const carte = ev.target?.closest?.('.carte');
        if (!carte) return;
        carteCourante = carte;
        const infos = lireInfosCarte(carte);
        const cartes = [...frise.querySelectorAll('.carte')];
        if (cartes.length > 0 && carte === cartes[cartes.length - 1] && !infos.verrouillee && !finFriseSignalee) {
          finFriseSignalee = true;
          declencher('fin_frise');
          return;
        }
        declencher('navigation', infos);
      },
      { signal },
    );

    if (globalThis.IntersectionObserver) {
      const cartes = [...frise.querySelectorAll('.carte')];
      const derniere = cartes[cartes.length - 1];
      if (derniere) {
        observateurFin = new IntersectionObserver(
          (entrees) => {
            if (entrees.some((e) => e.isIntersecting) && !finFriseSignalee && !lireInfosCarte(derniere).verrouillee) {
              finFriseSignalee = true;
              carteCourante = derniere;
              declencher('fin_frise');
              observateurFin?.disconnect();
            }
          },
          { threshold: 0.6 },
        );
        observateurFin.observe(derniere);
      }
    }
  }

  // Erreur de saisie / validation HTML5 (capture: true car `invalid` ne remonte pas)
  document.addEventListener(
    'invalid',
    (ev) => {
      const champ = ev.target;
      const label = champ?.labels?.[0]?.textContent?.trim();
      declencher('erreur', {
        element: champ,
        message: label
          ? `Le champ « ${label} » attend une réponse valide avant de repartir en 2046 !`
          : 'Un champ demande votre attention avant de valider.',
      });
    },
    { capture: true, signal },
  );

  // Validation réussie ou soumission vide sur formulaire
  document.addEventListener(
    'submit',
    (ev) => {
      const form = ev.target;
      if (racine.contains(form)) return;
      const champsTexte = [...(form?.querySelectorAll?.('input, textarea') ?? [])];
      const toutVide = champsTexte.length > 0 && champsTexte.every((c) => !String(c.value ?? '').trim());
      if (toutVide) {
        declencher('blocage', {
          element: champsTexte[0],
          message: 'Ce champ est encore vide ! Écrivez quelque chose avant d’envoyer.',
        });
        return;
      }
      if (typeof form?.checkValidity === 'function' && form.checkValidity()) {
        declencher('reussite', { message: 'Envoi validé avec succès ! Bravo pour cette contribution.' });
      }
    },
    { signal },
  );

  // Clics frénétiques (hors panneau Pete)
  document.addEventListener(
    'click',
    (ev) => {
      if (racine.contains(ev.target)) return;
      if (ev.target !== dernierTargetClic) {
        dernierTargetClic = ev.target;
        historiqueClics = [now()];
        return;
      }
      const res = enregistrerClicFrenetique(historiqueClics, now());
      historiqueClics = res.historique;
      if (res.declenche) {
        declencher('clic_frenetique', { element: ev.target });
      }
    },
    { signal },
  );

  // Bus d'événements ouverts (avec et sans accent)
  globalThis.addEventListener(
    EVENEMENTS_MASCOTTE.BUS,
    (ev) => {
      const d = ev.detail ?? {};
      if (d.type) declencher(d.type, d);
    },
    { signal },
  );
  for (const evt of [EVENEMENTS_MASCOTTE.ERREUR, EVENEMENTS_MASCOTTE.ERREUR_ASCII]) {
    globalThis.addEventListener(evt, (ev) => declencher('erreur', ev.detail ?? {}), { signal });
  }
  for (const evt of [EVENEMENTS_MASCOTTE.REUSSITE, EVENEMENTS_MASCOTTE.REUSSITE_ASCII]) {
    globalThis.addEventListener(evt, (ev) => declencher('reussite', ev.detail ?? {}), { signal });
  }
  globalThis.addEventListener(
    EVENEMENTS_MASCOTTE.NAVIGATION,
    (ev) => declencher('navigation', ev.detail ?? {}),
    { signal },
  );
  globalThis.addEventListener(
    EVENEMENTS_MASCOTTE.ASTUCE,
    (ev) => declencher('astuce', ev.detail ?? {}),
    { signal },
  );

  // Initialisation : si l'utilisateur n'a pas réduit/muté Pete, il accueille à l'arrivée.
  if (!prefsInitiales.reduit && prefsInitiales.niveau >= 2) {
    machine.recevoir('accueil', { force: true }, now());
  }
  synchroniserUI({ annoncer: !prefsInitiales.reduit && prefsInitiales.niveau >= 2 });
  planifierInactivite();

  return {
    racine,
    pastille,
    panneau,
    notifier: declencher,
    getEtat: () => machine.getEtat(),
    detruire() {
      controleur.abort();
      clearTimeout(timerInactivite);
      observateurFin?.disconnect();
      racine.remove();
    },
  };
}

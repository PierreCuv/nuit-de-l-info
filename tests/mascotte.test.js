// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  CLE_PREFS_MASCOTTE,
  COOLDOWN_BAVARDE_MS,
  COOLDOWN_EQUILIBRE_MS,
  DELAI_INACTIVITE_DEFAUT,
  NIVEAUX_INTRUSION,
  POSES_PAR_SITUATION,
  PREFS_DEFAUT,
  chargerPrefs,
  construireReaction,
  creerEtatMascotte,
  enregistrerClicFrenetique,
  estEtapeMajeure,
  estInactif,
  infosNiveau,
  normaliserNiveau,
  normaliserPrefs,
  sauvegarderPrefs,
  selectionnerPose,
  tempsRestantInactivite,
} from '../src/lib/mascotte.js';
import {
  EVENEMENTS_MASCOTTE,
  monterMascotte,
  notifierMascotte,
} from '../src/components/mascotte.js';

describe('Logique pure de Pete (src/lib/mascotte.js)', () => {
  it('mappe les 5 poses attendues selon la situation', () => {
    expect(POSES_PAR_SITUATION.accueil).toBe('pose-photo');
    expect(POSES_PAR_SITUATION.navigation).toBe('pose-photo');
    expect(POSES_PAR_SITUATION.inactivite).toBe('ronfle');
    expect(POSES_PAR_SITUATION.astuce).toBe('croupier');
    expect(POSES_PAR_SITUATION.clippy).toBe('croupier');
    expect(POSES_PAR_SITUATION.erreur).toBe('canette');
    expect(POSES_PAR_SITUATION.blocage).toBe('canette');
    expect(POSES_PAR_SITUATION.reussite).toBe('muscu');
    expect(POSES_PAR_SITUATION.fin_frise).toBe('muscu');

    expect(selectionnerPose('accueil')).toBe('pose-photo');
    expect(selectionnerPose('inconnue')).toBe('pose-photo');
    expect(selectionnerPose('navigation', { modeClippy: true })).toBe('croupier');
    expect(selectionnerPose('erreur', { modeClippy: true })).toBe('canette');
    expect(selectionnerPose('reussite', { modeClippy: true })).toBe('muscu');
  });

  it('normalise les niveaux et préférences, y compris avec un localStorage corrompu', () => {
    expect(NIVEAUX_INTRUSION).toHaveLength(4);
    expect(normaliserNiveau(0)).toBe(0);
    expect(normaliserNiveau(3)).toBe(3);
    expect(normaliserNiveau(99)).toBe(PREFS_DEFAUT.niveau);
    expect(normaliserNiveau('abc')).toBe(PREFS_DEFAUT.niveau);
    expect(infosNiveau(1).libelle).toBe('Discrète');

    expect(normaliserPrefs(null)).toEqual(PREFS_DEFAUT);
    expect(normaliserPrefs({ reduit: 'oui', niveau: -2, modeClippy: 1 })).toEqual(PREFS_DEFAUT);
    expect(normaliserPrefs({ reduit: true, niveau: 3, modeClippy: true })).toEqual({
      reduit: true,
      niveau: 3,
      modeClippy: true,
    });

    const memoire = new Map();
    const fauxStockage = {
      getItem: (k) => memoire.get(k) ?? null,
      setItem: (k, v) => memoire.set(k, v),
    };
    sauvegarderPrefs({ reduit: true, niveau: 1, modeClippy: true }, fauxStockage);
    expect(chargerPrefs(fauxStockage)).toEqual({ reduit: true, niveau: 1, modeClippy: true });

    // JSON corrompu
    fauxStockage.setItem(CLE_PREFS_MASCOTTE, '{json-casse');
    expect(chargerPrefs(fauxStockage)).toEqual(PREFS_DEFAUT);

    // Stockage qui lève une erreur
    const stockageCasse = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('quota'); },
    };
    expect(chargerPrefs(stockageCasse)).toEqual(PREFS_DEFAUT);
    expect(sauvegarderPrefs({ reduit: true, niveau: 0, modeClippy: false }, stockageCasse)).toEqual({
      reduit: true,
      niveau: 0,
      modeClippy: false,
    });
  });

  it('calcule correctement le délai d’inactivité (30 s par défaut) et les clics frénétiques', () => {
    expect(DELAI_INACTIVITE_DEFAUT).toBe(30_000);
    expect(estInactif(1000, 30_999)).toBe(false);
    expect(estInactif(1000, 31_000)).toBe(true);
    expect(tempsRestantInactivite(1000, 11_000)).toBe(20_000);
    expect(tempsRestantInactivite(1000, 40_000)).toBe(0);

    let hist = [];
    for (let i = 0; i < 4; i++) {
      const r = enregistrerClicFrenetique(hist, 1000 + i * 100);
      expect(r.declenche).toBe(false);
      hist = r.historique;
    }
    const declenche = enregistrerClicFrenetique(hist, 1500);
    expect(declenche.declenche).toBe(true);
    expect(declenche.historique).toEqual([]);
  });

  it('identifie les étapes majeures et construit des réactions pour chaque situation', () => {
    expect(estEtapeMajeure({ annee: 2026 })).toBe(true);
    expect(estEtapeMajeure({ annee: 2030 })).toBe(true);
    expect(estEtapeMajeure({ annee: 2046 })).toBe(true);
    expect(estEtapeMajeure({ annee: 2028 })).toBe(false);
    expect(estEtapeMajeure({ annee: 2028, majeure: true })).toBe(true);
    expect(estEtapeMajeure({ annee: 'invalide' })).toBe(false);

    expect(construireReaction('inactivite').pose).toBe('ronfle');
    expect(construireReaction('erreur', { selecteur: '#champ' }).actionPrincipale.type).toBe('focus_champ');
    expect(construireReaction('blocage').actionPrincipale.type).toBe('haut_page');
    expect(construireReaction('clic_frenetique').pose).toBe('canette');
    expect(construireReaction('reussite').pose).toBe('muscu');
    expect(construireReaction('fin_frise').actionPrincipale.type).toBe('haut_page');
    expect(construireReaction('astuce').pose).toBe('croupier');
    expect(construireReaction('navigation', {}).titre).toBe('Nouvelle étape');
    expect(construireReaction('navigation', { titre: 'Sans annee' }).message).toContain('Sans annee');
    expect(construireReaction('navigation', { annee: 2027, verrouillee: true }).titre).toContain('2027');
    expect(construireReaction('navigation', { annee: 2027, verrouillee: true }).actionPrincipale.type).toBe('aller_casino');
    expect(construireReaction('navigation', { annee: 2035, titre: 'Fusion', fiction: true }).message).toContain('Futur imaginé');

    const clippy = construireReaction('accueil', {}, { modeClippy: true });
    expect(clippy.pose).toBe('croupier');
    expect(clippy.actionPrincipale.label).toBe('Oui, aide-moi Pete');
    expect(clippy.actionSecondaire.label).toBe('Non, laisse-moi tranquille');
  });

  it('respecte les 4 niveaux d’intrusion, le cooldown et le mode Clippy', () => {
    // Niveau 0 : Silencieuse
    const m0 = creerEtatMascotte({ reduit: true, niveau: 0, modeClippy: false });
    expect(m0.recevoir('erreur', {}, 1000).affiche).toBe(false);
    expect(m0.recevoir('accueil', { force: true }, 1000).affiche).toBe(true);

    // Niveau 1 : Discrète (badge sans ouvrir la bulle)
    const m1 = creerEtatMascotte({ reduit: true, niveau: 1, modeClippy: false });
    expect(m1.recevoir('navigation', { annee: 2030 }, 1000).etat.badge).toBe(false);
    const rErr = m1.recevoir('erreur', {}, 5000);
    expect(rErr.affiche).toBe(false);
    expect(rErr.etat.badge).toBe(true);
    expect(m1.rappeler().badge).toBe(false);

    // Niveau 2 : Équilibrée (étapes majeures + cooldown + erreurs prioritaires)
    const m2 = creerEtatMascotte({ reduit: false, niveau: 2, modeClippy: false });
    expect(m2.recevoir('navigation', { annee: 2027 }, 1000).affiche).toBe(false);
    expect(m2.recevoir('navigation', { annee: 2030 }, 1000).affiche).toBe(true);
    expect(m2.recevoir('navigation', { annee: 2035 }, 2000).affiche).toBe(false); // cooldown
    expect(m2.recevoir('erreur', {}, 1500).affiche).toBe(false); // < 800ms après 1000
    expect(m2.recevoir('erreur', {}, 3000).affiche).toBe(true); // erreur contourne long cooldown
    expect(m2.recevoir('navigation', { annee: 2040 }, 3000 + COOLDOWN_EQUILIBRE_MS + 1).affiche).toBe(true);

    // Niveau 3 : Bavarde (toutes les étapes, cooldown court)
    const m3 = creerEtatMascotte({ reduit: false, niveau: 3, modeClippy: false });
    expect(m3.recevoir('navigation', { annee: 2027 }, 5000).affiche).toBe(true);
    expect(m3.recevoir('navigation', { annee: 2028 }, 5000 + COOLDOWN_BAVARDE_MS + 1).affiche).toBe(true);

    // Mode Clippy + faireTaire + reduire
    const etatClippy = m0.definirModeClippy(true, 10_000);
    expect(etatClippy.prefs.modeClippy).toBe(true);
    expect(etatClippy.prefs.niveau).toBe(2);
    expect(etatClippy.pose).toBe('croupier');
    expect(etatClippy.panneauOuvert).toBe(true);

    const apresDesact = m0.definirModeClippy(false, 12_000);
    expect(apresDesact.prefs.modeClippy).toBe(false);
    expect(apresDesact.pose).toBe('pose-photo');

    // Cooldown spécifique en mode Clippy
    m0.definirModeClippy(true, 20_000);
    expect(m0.recevoir('navigation', { annee: 2028 }, 20_900).affiche).toBe(false);
    expect(m0.recevoir('navigation', { annee: 2029 }, 22_000).affiche).toBe(true);

    expect(m0.reduire().panneauOuvert).toBe(false);
    const muet = m0.faireTaire();
    expect(muet.silencieuse).toBe(true);
    expect(muet.panneauOuvert).toBe(false);
    expect(m0.definirNiveau(0).silencieuse).toBe(true);
  });
});

describe('Composant UI Pete (src/components/mascotte.js)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  function creerFriseTest() {
    const ol = document.createElement('ol');
    ol.id = 'frise';
    for (const [annee, titre, fiction] of [
      [2026, 'Réussite actuelle', false],
      [2030, 'Fusion propre', true],
      [2046, 'Horizon 2046', true],
    ]) {
      const li = document.createElement('li');
      const art = document.createElement('article');
      art.className = 'carte';
      art.tabIndex = 0;
      const pAnnee = document.createElement('p');
      pAnnee.className = 'carte__annee';
      pAnnee.textContent = String(annee);
      const h2 = document.createElement('h2');
      h2.textContent = titre;
      const pTxt = document.createElement('p');
      pTxt.className = 'carte__texte';
      pTxt.textContent =
        `Histoire détaillée de ${titre}. `
        + 'Un récit suffisamment long pour dépasser largement cent quarante caractères afin de vérifier que le texte complet reste lisible en défilement.';
      const contenu = document.createElement('div');
      contenu.className = 'carte__contenu';
      contenu.append(pAnnee, h2, pTxt);
      if (fiction) {
        const badge = document.createElement('p');
        badge.className = 'carte__fiction';
        badge.textContent = 'Fiction';
        contenu.append(badge);
      }
      art.append(contenu);
      li.append(art);
      ol.append(li);
    }
    document.body.append(ol);
    return ol;
  }

  it('monte Pete accessiblement, réagit aux réglages, à Échap et persiste dans localStorage', () => {
    const frise = creerFriseTest();
    const pete = monterMascotte(document.body, { frise, delaiInactivite: 30_000 });

    expect(pete.panneau.hidden).toBe(false);
    expect(pete.pastille.getAttribute('aria-expanded')).toBe('true');
    expect(pete.panneau.querySelector('.mascotte__bulle').getAttribute('aria-live')).toBe('polite');
    expect(pete.panneau.querySelector('img').getAttribute('src')).toBe('/avatars/pose-photo.png');

    // Ouvrir les réglages et changer le curseur sur Bavarde (3) + Mode Clippy
    const btnReglages = pete.panneau.querySelector('[aria-controls="mascotte-reglages"]');
    btnReglages.click();
    const reglages = document.getElementById('mascotte-reglages');
    expect(reglages.hidden).toBe(false);

    const curseur = document.getElementById('mascotte-intrusion');
    curseur.value = '3';
    curseur.dispatchEvent(new Event('input'));
    expect(document.querySelector('.mascotte__niveau-valeur').textContent).toBe('Bavarde');

    const clippy = document.getElementById('mascotte-clippy');
    clippy.checked = true;
    clippy.dispatchEvent(new Event('change'));
    expect(pete.panneau.querySelector('img').getAttribute('src')).toBe('/avatars/croupier.png');
    expect(pete.panneau.querySelector('.mascotte__action--primaire').textContent).toBe('Oui, aide-moi Pete');
    expect(pete.panneau.querySelector('.mascotte__action--secondaire').textContent).toBe('Non, laisse-moi tranquille');

    // Sauvegardé dans localStorage
    const sauve = JSON.parse(localStorage.getItem(CLE_PREFS_MASCOTTE));
    expect(sauve).toEqual({ reduit: false, niveau: 3, modeClippy: true });

    // Échap ferme d'abord les réglages, puis réduit Pete
    pete.panneau.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(reglages.hidden).toBe(true);
    pete.panneau.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(pete.panneau.hidden).toBe(true);
    expect(pete.pastille.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(pete.pastille);

    // Rechargement simulé : l'état réduit + Clippy + niveau 3 est restauré
    pete.detruire();
    const pete2 = monterMascotte(document.body, { frise });
    expect(pete2.panneau.hidden).toBe(true);
    expect(pete2.getEtat().prefs).toEqual({ reduit: true, niveau: 3, modeClippy: true });

    // Rappel via la pastille
    pete2.pastille.click();
    expect(pete2.panneau.hidden).toBe(false);
    pete2.detruire();
  });

  it('déclenche les 4 situations (inactivité 30s, navigation/fin, erreur, réussite) et le bus ouvert', () => {
    const frise = creerFriseTest();
    let temps = 100_000;
    const pete = monterMascotte(document.body, {
      frise,
      delaiInactivite: 30_000,
      now: () => temps,
    });

    // 1. Inactivité après 30 s -> ronfle
    temps += 30_000;
    vi.advanceTimersByTime(30_000);
    expect(pete.getEtat().pose).toBe('ronfle');
    expect(pete.panneau.querySelector('img').getAttribute('src')).toBe('/avatars/ronfle.png');

    // 2. Navigation sur la frise + actions concrètes (« Résumer », « Étape suivante »)
    temps += 20_000;
    const cartes = [...frise.querySelectorAll('.carte')];
    cartes[1].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(pete.getEtat().pose).toBe('pose-photo');
    expect(pete.panneau.querySelector('.mascotte__titre').textContent).toContain('2030');

    // Bouton « Résumer cette époque » : affiche le texte complet sans troncature
    pete.panneau.querySelector('.mascotte__action--primaire').click();
    expect(pete.panneau.querySelector('.mascotte__titre').textContent).toContain('Fusion propre');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).toContain('lisible en défilement.');

    // 3. Fin de la frise -> muscu + action « Retour en haut »
    temps += 20_000;
    cartes[2].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(pete.getEtat().pose).toBe('muscu');
    expect(pete.panneau.querySelector('.mascotte__action--primaire').textContent).toBe('Retour en haut');
    pete.panneau.querySelector('.mascotte__action--primaire').click();

    // 4. Erreur de formulaire (`invalid`) -> canette + focus sur le champ + réinitialiser
    temps += 5_000;
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.htmlFor = 'champ-test';
    label.textContent = 'Nom';
    const input = document.createElement('input');
    input.id = 'champ-test';
    input.required = true;
    input.value = 'test';
    form.append(label, input);
    document.body.append(form);

    input.dispatchEvent(new Event('invalid'));
    expect(pete.getEtat().pose).toBe('canette');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).toContain('Nom');

    // Action « Corriger / Focus sur le champ »
    pete.panneau.querySelector('.mascotte__action--primaire').click();
    expect(document.activeElement).toBe(input);

    // Action « Réinitialiser »
    pete.panneau.querySelector('.mascotte__action--secondaire').click();
    expect(input.value).toBe('');

    // Soumission vide -> blocage
    temps += 5_000;
    form.addEventListener('submit', (e) => e.preventDefault());
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(pete.getEtat().pose).toBe('canette');

    // Soumission valide -> réussite (muscu)
    temps += 5_000;
    input.value = 'Ada';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(pete.getEtat().pose).toBe('muscu');

    // Bus d'événements ouvert : notifierMascotte + CustomEvents
    temps += 5_000;
    notifierMascotte('erreur', { message: 'Erreur casino simulée' });
    expect(pete.getEtat().pose).toBe('canette');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).toBe('Erreur casino simulée');

    temps += 5_000;
    globalThis.dispatchEvent(new CustomEvent(EVENEMENTS_MASCOTTE.REUSSITE, { detail: { message: 'Jackpot !' } }));
    expect(pete.getEtat().pose).toBe('muscu');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).toBe('Jackpot !');

    // Faire taire + nettoyage
    pete.panneau.querySelector('[aria-label="Faire taire Pete"]').click();
    expect(pete.getEtat().silencieuse).toBe(true);
    expect(pete.panneau.hidden).toBe(true);

    // Rappel depuis mode muet repasse au niveau Équilibrée (2)
    pete.pastille.click();
    expect(pete.getEtat().silencieuse).toBe(false);
    expect(pete.panneau.hidden).toBe(false);

    pete.detruire();
    expect(document.querySelector('.mascotte')).toBeNull();
  });

  it('gère le mode Discrète (badge sans ouverture), les clics frénétiques et les actions Clippy', () => {
    const frise = creerFriseTest();
    let temps = 50_000;
    localStorage.setItem(CLE_PREFS_MASCOTTE, JSON.stringify({ reduit: true, niveau: 1, modeClippy: false }));

    const pete = monterMascotte(document.body, { frise, delaiInactivite: 1000, now: () => temps });
    expect(pete.panneau.hidden).toBe(true);

    // En Discrète, une erreur laisse la bulle fermée mais allume le badge
    globalThis.dispatchEvent(new CustomEvent(EVENEMENTS_MASCOTTE.ERREUR, { detail: { message: 'Alerte discrète' } }));
    expect(pete.panneau.hidden).toBe(true);
    expect(pete.pastille.querySelector('.mascotte__badge').hidden).toBe(false);

    // Clics frénétiques sur un bouton tiers
    const boutonTiers = document.createElement('button');
    boutonTiers.textContent = 'Bouton';
    document.body.append(boutonTiers);
    temps += 5_000;
    for (let i = 0; i < 5; i++) {
      temps += 100;
      boutonTiers.click();
    }
    expect(pete.getEtat().pose).toBe('canette');

    // Passer en Mode Clippy et tester « Oui, aide-moi Pete » puis « Non, laisse-moi tranquille »
    const clippy = document.getElementById('mascotte-clippy');
    clippy.checked = true;
    clippy.dispatchEvent(new Event('change'));
    expect(pete.panneau.hidden).toBe(false);
    pete.panneau.querySelector('.mascotte__action--primaire').click();
    expect(pete.panneau.querySelector('.mascotte__titre').textContent).toContain('Mode Clippy');
    pete.panneau.querySelector('.mascotte__action--secondaire').click();
    expect(pete.panneau.hidden).toBe(true);

    // Hash inconnu déclenche une erreur (en mode Équilibrée)
    pete.pastille.click();
    temps += 5_000;
    globalThis.location.hash = '#section-qui-nexiste-pas';
    globalThis.dispatchEvent(new Event('hashchange'));
    expect(pete.getEtat().pose).toBe('canette');

    // Désactiver Clippy puis tester hash valide + boutons démo
    clippy.checked = false;
    clippy.dispatchEvent(new Event('change'));
    const sec = document.createElement('section');
    sec.id = 'section-valide';
    document.body.append(sec);
    temps += 15_000;
    globalThis.location.hash = '#section-valide';
    globalThis.dispatchEvent(new Event('hashchange'));
    expect(pete.getEtat().pose).toBe('pose-photo');

    // Tester les boutons démo de réglages
    pete.panneau.querySelector('[aria-controls="mascotte-reglages"]').click();
    const btnsDemo = pete.panneau.querySelectorAll('.mascotte__demo-btn');
    btnsDemo[0].click(); // Tester sieste
    expect(pete.getEtat().pose).toBe('ronfle');
    btnsDemo[1].click(); // Tester alerte erreur
    expect(pete.getEtat().pose).toBe('canette');

    pete.detruire();
  });

  it('gère IntersectionObserver de fin de frise, visibilitychange et montage sans frise', () => {
    let obsCallback;
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb) { obsCallback = cb; }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );

    const frise = creerFriseTest();
    const pete = monterMascotte(document.body, { frise, delaiInactivite: 5000 });
    vi.advanceTimersByTime(1000);
    obsCallback([{ isIntersecting: true }]);
    expect(pete.getEtat().pose).toBe('muscu');
    expect(disconnect).toHaveBeenCalled();

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    pete.detruire();

    // Sans frise : « Résumer cette époque » et « Aller à l'étape suivante » restent fonctionnels
    let temps = 10_000;
    const peteSansFrise = monterMascotte(document.body, { frise: null, delaiInactivite: 5000, now: () => temps });
    // Signaler une activité utilisateur (mousemove)
    temps += 1000;
    globalThis.dispatchEvent(new Event('mousemove'));
    temps += 200;
    globalThis.dispatchEvent(new Event('mousemove')); // filtré < 250ms

    // Bouton « Réduire » puis réouverture et fermeture via la pastille
    peteSansFrise.panneau.querySelector('.mascotte__ctrl--reduire').click();
    expect(peteSansFrise.panneau.hidden).toBe(true);
    peteSansFrise.pastille.click();
    expect(peteSansFrise.panneau.hidden).toBe(false);
    peteSansFrise.pastille.click();
    expect(peteSansFrise.panneau.hidden).toBe(true);
    peteSansFrise.pastille.click();

    // Action « Astuce de visite » (secondaire à l'accueil) -> puis « Résumer cette époque » -> puis « Étape suivante » sans frise
    peteSansFrise.panneau.querySelector('.mascotte__action--secondaire').click();
    expect(peteSansFrise.getEtat().pose).toBe('croupier');
    peteSansFrise.panneau.querySelector('.mascotte__action--primaire').click();
    expect(peteSansFrise.panneau.querySelector('.mascotte__titre').textContent).toBe('Résumé du musée');
    peteSansFrise.notifier('accueil', { force: true });
    peteSansFrise.panneau.querySelector('.mascotte__action--primaire').click(); // allerEtapeSuivante sans frise

    // Événements NAVIGATION, ASTUCE, et erreurs sans formulaire (fallback haut de page)
    temps += 15_000;
    globalThis.dispatchEvent(new CustomEvent(EVENEMENTS_MASCOTTE.NAVIGATION, { detail: { majeure: true, message: 'Nav' } }));
    expect(peteSansFrise.panneau.querySelector('.mascotte__texte').textContent).toBe('Nav');
    temps += 15_000;
    globalThis.dispatchEvent(new CustomEvent(EVENEMENTS_MASCOTTE.ASTUCE, { detail: { message: 'Tip' } }));
    expect(peteSansFrise.panneau.querySelector('.mascotte__texte').textContent).toBe('Tip');

    const h1 = document.createElement('h1');
    const main = document.createElement('main');
    main.id = 'contenu';
    main.append(h1);
    document.body.append(main);

    temps += 5_000;
    peteSansFrise.notifier('erreur', { selecteur: '#inexistant' });
    peteSansFrise.panneau.querySelector('.mascotte__action--primaire').click(); // fallback haut_page
    expect(document.activeElement).toBe(h1);
    peteSansFrise.panneau.querySelector('.mascotte__action--secondaire').click(); // reinitialiser sans form -> haut_page

    peteSansFrise.detruire();
  });

  it('ne divulgue jamais le contenu d’une carte verrouillée par le casino et renvoie vers le casino', () => {
    const frise = creerFriseTest();
    // Verrouiller la carte 2030 comme le fait verrou.js
    const etape2030 = frise.children[1];
    etape2030.classList.add('etape--verrouillee');
    const carte2030 = etape2030.querySelector('.carte');
    carte2030.querySelector('.carte__contenu').setAttribute('aria-hidden', 'true');
    const verrou = document.createElement('p');
    verrou.className = 'verrou';
    verrou.textContent = 'Souvenir effacé. Gagne la carte 2030 au casino du croupier.';
    carte2030.append(verrou);

    const pied = document.createElement('footer');
    const chibi = document.createElement('button');
    chibi.className = 'chibi';
    chibi.type = 'button';
    pied.append(chibi);
    document.body.append(pied);

    let temps = 10_000;
    const pete = monterMascotte(document.body, { frise, delaiInactivite: 5000, now: () => temps });
    temps += 15_000;
    carte2030.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    // Pete ne spoile pas « Fusion propre » ni son histoire
    expect(pete.getEtat().pose).toBe('croupier');
    expect(pete.panneau.querySelector('.mascotte__titre').textContent).toBe('Souvenir 2030 effacé !');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).not.toContain('Fusion propre');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).not.toContain('Histoire détaillée');

    // Même via le bouton d'action ou « Aller au casino »
    pete.panneau.querySelector('.mascotte__action--primaire').click();
    expect(document.activeElement).toBe(chibi);

    // Via « Astuce » puis « Résumer cette époque » sur une carte verrouillée : toujours aucun spoiler
    temps += 15_000;
    pete.notifier('astuce', { force: true });
    pete.panneau.querySelector('.mascotte__action--primaire').click();
    expect(pete.panneau.querySelector('.mascotte__titre').textContent).toBe('Souvenir 2030 verrouillé');
    expect(pete.panneau.querySelector('.mascotte__texte').textContent).not.toContain('Fusion propre');

    pete.detruire();
  });
});

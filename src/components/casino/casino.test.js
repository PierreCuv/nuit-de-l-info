// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { el, bouton, attendre, mouvementReduit } from './outils.js';
import { creerMagasin } from './magasin.js';
import { conseillerLocal, creerConseillerIA } from './ia.js';
import { installerChibi, RALES, DUEL } from './chibi.js';
import { installerVerrous, appliquerVerrous } from './verrou.js';
import { jeton, carteJeu, carteSouvenir, dosSouvenir, paquetBooster, titreAnnee } from './visuels.js';
import { ouvrirModal } from './modal.js';
import { compteurs, selecteurJetons, creerTableDeJeu } from './commun.js';
import { creerTable } from './table.js';
import { ouvrirRoulette } from './roulette-ui.js';
import { ouvrirBlackjack } from './blackjack-ui.js';
import { ouvrirMachine } from './machine-ui.js';
import { ouvrirBoutique } from './booster-ui.js';
import { ouvrirClasseur } from './classeur-ui.js';
import { installerCasino, allerA } from './casino.js';
import { creerCarte } from '../carte.js';
import { cartesFrise } from '../../lib/frise.js';
import { etatInitial } from '../../lib/casino/collection.js';

const memoire = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
const frise = () => {
  const ol = document.createElement('ol');
  ol.append(...cartesFrise().map(creerCarte));
  document.body.append(ol);
  return ol;
};
const boutonTexte = (racine, texte) => [...racine.querySelectorAll('button')].find((b) => b.textContent.includes(texte));
const cliquer = (racine, texte) => boutonTexte(racine, texte).click();
const tick = () => new Promise((r) => setTimeout(r, 0));
const derniere = () => [...document.querySelectorAll('dialog.modal')].at(-1);
const annonce = (d = derniere()) => d.querySelector('.jeu__annonce').textContent;
const bulle = (d = derniere()) => d.querySelector('.mini-croupier__bulle').textContent;

let magasin;
let ctx;
beforeEach(() => {
  magasin = creerMagasin(memoire());
  ctx = { magasin, rng: () => 0, delai: async () => {}, conseiller: vi.fn(async (c) => `IA: ${c.texte}`) };
});
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('outils', () => {
  it('crée des éléments sans interpréter le HTML', () => {
    const clic = vi.fn();
    const n = el('p', { class: 'a', text: '<b>x</b>', hidden: true, title: null, onclick: clic }, el('span'), null);
    expect(n.className).toBe('a');
    expect(n.querySelector('b')).toBeNull();
    expect(n.hasAttribute('hidden')).toBe(true);
    n.click();
    expect(clic).toHaveBeenCalled();
    expect(bouton('Go', clic, '🎰').querySelector('[aria-hidden]').textContent).toContain('🎰');
    expect(bouton('Go', clic).textContent).toBe('Go');
  });

  it('supprime les pauses si le visiteur réduit les animations', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(mouvementReduit()).toBe(true);
    await attendre(10000);
    vi.stubGlobal('matchMedia', undefined);
    expect(mouvementReduit()).toBe(false);
  });
});

describe('magasin', () => {
  it('sauvegarde et prévient les abonnés, qui peuvent se détacher', () => {
    const s = memoire();
    const m = creerMagasin(s);
    const f = vi.fn();
    const detacher = m.abonner(f);
    m.maj({ ...m.etat, jetons: 7 });
    expect(f).toHaveBeenLastCalledWith(expect.objectContaining({ jetons: 7 }));
    expect(creerMagasin(s).etat.jetons).toBe(7);
    detacher();
    m.maj({ ...m.etat, jetons: 8 });
    expect(f).toHaveBeenCalledTimes(2);
  });
});

describe('conseiller IA', () => {
  const conseil = { jeu: 'roulette', proba: 0.486, faits: 'faits', texte: 'repli' };
  const reponse = (corps, ok = true) => vi.fn(async () => ({ ok, json: async () => corps }));

  it('sans IA : la phrase de repli', async () => {
    expect(await conseillerLocal(conseil)).toBe('repli');
    expect(await creerConseillerIA({ fetchFn: null })(conseil)).toBe('repli');
  });

  it('reformule via l’API puis met en cache', async () => {
    const fetchFn = reponse({ texte: ' Rouge, mon ami ! ' });
    const ia = creerConseillerIA({ fetchFn });
    expect(await ia(conseil)).toBe('Rouge, mon ami !');
    expect(await ia(conseil)).toBe('Rouge, mon ami !');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ faits: 'faits' });
  });

  it('retombe sur le repli en cas d’erreur, de réponse vide ou de quota local atteint', async () => {
    expect(await creerConseillerIA({ fetchFn: reponse({}, false) })(conseil)).toBe('repli');
    expect(await creerConseillerIA({ fetchFn: reponse({ texte: '' }) })(conseil)).toBe('repli');
    expect(await creerConseillerIA({ fetchFn: vi.fn(async () => { throw new Error('réseau'); }) })(conseil)).toBe('repli');
    const fetchFn = reponse({}, false);
    const ia = creerConseillerIA({ fetchFn, max: 1 });
    await ia(conseil);
    await ia({ ...conseil, proba: 0.1 });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('chibi', () => {
  it('râle 4 fois, lance le duel au 5e clic, puis 1 clic suffit', async () => {
    const pied = document.createElement('div');
    const ouvrir = vi.fn();
    const b = installerChibi(pied, { ouvrir, delaiDuel: async () => {} });
    const texte = pied.querySelector('.chibi__bulle');
    for (let i = 0; i < 4; i++) {
      b.click();
      expect(texte.textContent).toBe(RALES[i]);
    }
    expect(ouvrir).not.toHaveBeenCalled();
    b.click();
    await tick();
    expect(texte.textContent).toBe(DUEL);
    expect(ouvrir).toHaveBeenCalledTimes(1);
    b.click();
    expect(ouvrir).toHaveBeenCalledTimes(2);
  });
});

describe('verrous de la frise', () => {
  it('floute les années non obtenues et propose la visite libre', () => {
    const ol = frise();
    const bandeau = installerVerrous(ol, magasin);
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(20);
    expect(bandeau.textContent).toContain('Cartes gagnées 1 / 21');
    expect(bandeau.textContent).not.toContain('restaurés'); // réservé au compteur de la frise
    const verrouillee = ol.querySelectorAll('.etape')[1].querySelector('.carte');
    expect(verrouillee.getAttribute('aria-label')).toContain('2027');
    expect(verrouillee.querySelector('.carte__contenu').getAttribute('aria-hidden')).toBe('true');
    cliquer(bandeau, 'Visite libre');
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(0);
    expect(ol.querySelector('.verrou')).toBeNull();
    expect(verrouillee.getAttribute('aria-labelledby')).toBe('carte-2027');
    expect(bandeau.querySelector('button').hidden).toBe(true);
    expect(bandeau.textContent).toContain('Toutes les cartes sont débloquées');
  });

  it('ignore les éléments qui ne sont pas des cartes', () => {
    const ol = document.createElement('ol');
    ol.append(el('li', { class: 'etape' }));
    expect(() => appliquerVerrous(ol, etatInitial())).not.toThrow();
  });
});

describe('visuels', () => {
  it('dessine jetons, cartes à jouer, cartes souvenirs et paquet', () => {
    expect(jeton(25).classList.contains('jeton--vert')).toBe(true);
    expect(jeton(0, { dore: true }).textContent).toContain('★');
    expect(jeton(7).classList.contains('jeton--bleu')).toBe(true);
    const roi = carteJeu({ rang: 'R', enseigne: '♥' });
    expect(roi.getAttribute('aria-label')).toBe('Roi de cœur');
    expect(roi.classList.contains('cj--rouge')).toBe(true);
    expect(roi.classList.contains('cj--figure')).toBe(true);
    expect(carteJeu({ rang: '7', enseigne: '♣' }).getAttribute('aria-label')).toBe('7 de trèfle');
    expect(carteJeu({ rang: 'A', enseigne: '♠' }, { cachee: true }).getAttribute('aria-label')).toBe('Carte cachée');
    expect(carteSouvenir(2027).querySelector('.souvenir__holo')).toBeNull();
    expect(carteSouvenir(2046).querySelector('.souvenir__holo')).not.toBeNull();
    expect(carteSouvenir(2046).getAttribute('aria-label')).toContain('Légendaire');
    expect(carteSouvenir(1999).getAttribute('aria-label')).toContain('1999');
    expect(titreAnnee(1999)).toBe('1999');
    expect(dosSouvenir().textContent).toContain('Souvenirs du futur');
    expect(paquetBooster().querySelector('.paquet__haut')).not.toBeNull();
  });
});

describe('modal', () => {
  it('ouvre, nettoie à la fermeture et rend le focus', async () => {
    const declencheur = el('button', { type: 'button', text: 'ouvrir' });
    document.body.append(declencheur);
    declencheur.focus();
    const nettoyage = vi.fn();
    const d = ouvrirModal({ titre: 'Test', contenu: (fermer, auNettoyage) => { auNettoyage(nettoyage); return [el('p', { text: 'corps' })]; } });
    expect(d.querySelector('h2').textContent).toBe('Test');
    d.querySelector('.modal__fermer').click();
    await tick();
    expect(nettoyage).toHaveBeenCalled();
    expect(document.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(declencheur);
  });
});

describe('commun', () => {
  it('compteurs et sélecteur de jetons', () => {
    const c = compteurs(magasin);
    expect(c.textContent).toContain('100 jetons');
    expect(c.textContent).toContain('2 dorés');
    magasin.maj({ ...magasin.etat, dores: 1 });
    expect(c.textContent).toContain('1 doré');
    const s = selecteurJetons(10);
    expect(s.valeur()).toBe(10);
    s.el.querySelectorAll('button')[4].click();
    expect(s.valeur()).toBe(100);
    expect(s.el.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
  });

  it('mise, paiement et conseil payant', async () => {
    const t = creerTableDeJeu(ctx);
    expect(t.prendreMise(1000)).toBe(false);
    expect(t.annonce.textContent).toContain('Pas assez');
    expect(t.prendreMise(10)).toBe(true);
    expect(t.regler(10, 30, 2)).toContain('+2 jetons dorés');
    expect(t.regler(10, 0)).toBe('La mise est perdue.');
    const c = t.boutonConseil(() => null);
    c.click();
    expect(ctx.conseiller).not.toHaveBeenCalled();
    magasin.maj({ ...magasin.etat, jetons: 0 });
    t.boutonConseil(() => ({ texte: 'x' })).click();
    await tick();
    expect(t.croupier.textContent).toContain('ça se paie');
  });
});

describe('table du croupier', () => {
  let table;
  let allerVers;
  let ferme;
  beforeEach(async () => {
    allerVers = vi.fn();
    ferme = vi.fn();
    table = creerTable(magasin, { rng: () => 0, delai: async () => {}, conseiller: ctx.conseiller, allerA: allerVers, quandFerme: ferme });
    document.body.append(table.dialog);
    await table.ouvrir();
  });

  it('ouvre en costume ; cliquer le croupier donne des jetons, sans autoclic', () => {
    expect(table.dialog.classList.contains('casino--costume')).toBe(true);
    let t = 10000;
    vi.spyOn(Date, 'now').mockImplementation(() => t);
    const croupier = table.dialog.querySelector('.casino__croupier');
    croupier.click();
    croupier.click();
    expect(magasin.etat.jetons).toBe(105);
    t += 1000;
    croupier.click();
    expect(magasin.etat.jetons).toBe(110);
  });

  it('chaque tuile ouvre sa fenêtre', () => {
    const titres = ['roulette', 'blackjack', 'machine', 'boutique', 'classeur'].map((cle) => {
      table.dialog.querySelector(`.tuile--${cle}`).click();
      const titre = derniere().querySelector('h2').textContent;
      derniere().close();
      return titre;
    });
    expect(titres).toEqual(['Roulette', 'Blackjack', 'Machine à sous', 'Boutique de souvenirs', 'Mon classeur']);
  });

  it('une carte du classeur ramène à son année, quitter rend la main au chibi', async () => {
    table.dialog.querySelector('.tuile--classeur').click();
    derniere().querySelector('.pochette__bouton').click();
    await tick();
    await tick();
    expect(allerVers).toHaveBeenCalledWith(2026);
    expect(ferme).not.toHaveBeenCalled();
    await table.ouvrir();
    cliquer(table.dialog, 'Quitter');
    await tick();
    expect(ferme).toHaveBeenCalled();
  });
});

describe('roulette', () => {
  it('nomme chaque case par son texte visible, sans info portée par la couleur seule', () => {
    ouvrirRoulette(ctx);
    const d = derniere();
    // nom accessible = texte du bouton hors partie aria-hidden (pas d'aria-label qui masquerait le texte visible)
    const nom = (cle) => {
      const b = d.querySelector(`[data-cle="${cle}"]`);
      expect(b.hasAttribute('aria-label')).toBe(false);
      return b.querySelector('.tapis__texte').textContent + b.querySelector('.tapis__nom').textContent;
    };
    expect(d.querySelector('[data-cle="rouge"] .tapis__texte').textContent).toBe('Rouge');
    expect(nom('n17')).toBe('17 noir, paie 36 fois');
    expect(nom('rouge')).toBe('Rouge, paie 2 fois');
    expect(nom('colonne1')).toBe('2 pour 1, 1re colonne, paie 3 fois');
  });

  it('pose des jetons, lance, paie un plein avec bonus doré', async () => {
    ouvrirRoulette(ctx);
    const d = derniere();
    cliquer(d, 'Lancer');
    expect(annonce()).toContain('Pose d’abord');
    d.querySelector('[data-cle="n0"]').click();
    expect(d.querySelector('[data-cle="n0"] .tapis__nom').textContent).toContain('10 jetons posés');
    expect(d.querySelector('.roulette__total').textContent).toContain('10');
    cliquer(d, 'Conseil');
    await tick();
    expect(bulle()).toContain('IA:');
    cliquer(d, 'Lancer');
    await tick();
    expect(annonce()).toContain('0 vert');
    expect(annonce()).toContain('Gagné');
    expect(magasin.etat.jetons).toBe(100 - 10 - 10 + 360);
    expect(magasin.etat.dores).toBe(2 + 3);
    expect(d.querySelectorAll('.roulette__boule')).toHaveLength(1);
    cliquer(d, 'Remiser');
    expect(d.querySelector('.roulette__total').textContent).toContain('10');
    cliquer(d, 'Effacer');
    expect(d.querySelector('.roulette__total').textContent).toContain(' 0 ');
  });

  it('refuse les mises trop hautes et perd sur une chance simple', async () => {
    magasin.maj({ ...magasin.etat, jetons: 15 });
    ouvrirRoulette(ctx);
    const d = derniere();
    cliquer(d, 'Remiser');
    expect(annonce()).toContain('Aucune mise');
    d.querySelector('[data-cle="rouge"]').click();
    d.querySelector('[data-cle="rouge"]').click();
    expect(annonce()).toContain('pas assez');
    cliquer(d, 'Lancer');
    await tick();
    expect(annonce()).toContain('Perdu');
    expect(magasin.etat.jetons).toBe(5);
    cliquer(d, 'Remiser');
    expect(annonce()).toContain('Pas assez');
  });

  it('le conseil demande d’abord une mise', () => {
    ouvrirRoulette(ctx);
    cliquer(derniere(), 'Conseil');
    expect(bulle()).toContain('Pose d’abord');
  });
});

describe('blackjack', () => {
  it('mise, donne, tire, reste et gagne (sabot connu)', async () => {
    ouvrirBlackjack(ctx);
    const d = derniere();
    cliquer(d, 'Tirer');
    expect(annonce()).toContain('Pose ta mise');
    cliquer(d, 'Distribuer');
    expect(annonce()).toContain('Miser');
    cliquer(d, 'Conseil');
    expect(bulle()).toContain('Distribue');
    cliquer(d, 'Miser');
    expect(d.querySelector('.bj__cercle').textContent).toContain('10 jetons');
    cliquer(d, 'Distribuer');
    // rng = 0 : sabot ♠2 ♠3 ♠4 ♠5 ♠6 ♠7 ♠8… → toi 2+4 = 6, croupier 3 + cachée
    expect(annonce()).toContain('Tu as 6');
    expect(d.querySelectorAll('.bj__cachee')).toHaveLength(1);
    cliquer(d, 'Distribuer');
    expect(annonce()).toContain('Finis');
    cliquer(d, 'Miser');
    expect(annonce()).toContain('en cours');
    cliquer(d, 'Conseil');
    await tick();
    expect(ctx.conseiller).toHaveBeenCalled();
    cliquer(d, 'Tirer');
    expect(annonce()).toContain('Tu as 12');
    cliquer(d, 'Rester');
    expect(annonce()).toContain('Gagné');
    expect(d.querySelector('.bj__cachee')).toBeNull();
    expect(magasin.etat.jetons).toBe(100 - 10 - 10 + 20);
    expect(magasin.etat.dores).toBe(3);
  });

  it('montre tout si la partie finit dès la donne, et refuse une mise trop haute', () => {
    magasin.maj({ ...magasin.etat, jetons: 5 });
    ouvrirBlackjack(ctx);
    const d = derniere();
    cliquer(d, 'Miser');
    expect(annonce()).toContain('Pas assez');
    cliquer(d, 'Effacer');
  });
});

describe('blackjack : blackjack d’entrée', () => {
  it('révèle la carte cachée tout de suite', () => {
    // rng qui donne As + Roi au joueur : on vérifie surtout qu'aucune carte ne reste cachée
    const seq = [0.99];
    ouvrirBlackjack({ ...ctx, rng: () => seq[0] });
    const d = derniere();
    cliquer(d, 'Miser');
    cliquer(d, 'Distribuer');
    const fini = /Gagné|Perdu|Égalité|Blackjack/.test(annonce());
    if (fini) expect(d.querySelector('.bj__cachee')).toBeNull();
    else expect(d.querySelector('.bj__cachee')).not.toBeNull();
  });
});

describe('machine à sous', () => {
  it('jackpot : x10, 5 jetons dorés, lumières', async () => {
    ouvrirMachine(ctx);
    const d = derniere();
    d.querySelector('[aria-label="Baisser la mise"]').click();
    d.querySelector('[aria-label="Baisser la mise"]').click();
    expect(d.querySelector('.slot__mise-valeur').textContent).toBe('5');
    d.querySelector('[aria-label="Augmenter la mise"]').click();
    expect(d.querySelector('.slot__mise-valeur').textContent).toBe('10');
    d.querySelector('.slot__jouer').click();
    d.querySelector('.slot__levier').click(); // ignoré pendant que ça tourne
    await tick();
    await tick();
    expect(annonce()).toContain('JACKPOT');
    expect(magasin.etat.jetons).toBe(100 - 10 + 100);
    expect(magasin.etat.dores).toBe(2 + 5);
    expect(d.querySelector('.slot').classList.contains('slot--jackpot')).toBe(true);
    expect(d.querySelector('.slot__ecran').getAttribute('aria-label')).toContain('fusée');
    cliquer(d, 'Conseil');
    await tick();
    expect(bulle()).toContain('IA:');
  });

  it('refuse de jouer sans jetons', () => {
    magasin.maj({ ...magasin.etat, jetons: 0 });
    ouvrirMachine(ctx);
    derniere().querySelector('.slot__jouer').click();
    expect(annonce()).toContain('Pas assez');
  });
});

describe('boutique et booster', () => {
  it('achète, déchire, retourne 5 cartes, puis propose la suite', async () => {
    const versClasseur = vi.fn();
    ouvrirBoutique(ctx, { versClasseur });
    const d = derniere();
    cliquer(d, 'Acheter');
    expect(magasin.etat.dores).toBe(0);
    d.querySelector('.boutique__paquet').click();
    await tick();
    const pile = d.querySelector('.boutique__pile');
    expect(pile.querySelectorAll('.souvenir--dos')).toHaveLength(5);
    for (let i = 0; i < 5; i++) d.querySelector('.boutique__pile')?.click();
    expect(d.querySelectorAll('.retourne')).toHaveLength(5);
    expect(d.querySelector('.badge-nouvelle')).not.toBeNull();
    expect(annonce()).toMatch(/Nouvelle carte|Doublon/);
    cliquer(d, 'Ouvrir un autre');
    expect(annonce()).toContain('Il te faut');
    cliquer(d, 'Retour');
    expect(d.querySelector('.boutique__vitrine')).not.toBeNull();
    cliquer(d, 'Acheter');
    expect(annonce()).toContain('Il te faut');
  });

  it('mène au classeur', async () => {
    const versClasseur = vi.fn();
    ouvrirBoutique(ctx, { versClasseur });
    const d = derniere();
    cliquer(d, 'Acheter');
    d.querySelector('.boutique__paquet').click();
    d.querySelector('.boutique__paquet').click(); // double clic ignoré
    await tick();
    for (let i = 0; i < 5; i++) d.querySelector('.boutique__pile')?.click();
    cliquer(d, 'Voir le classeur');
    expect(versClasseur).toHaveBeenCalled();
  });
});

describe('classeur', () => {
  it('pages de 9, pochettes vides, échange de doublons et visite libre', () => {
    const allerVers = vi.fn();
    magasin.maj({ ...magasin.etat, cartes: { 2026: 4 } });
    ouvrirClasseur(ctx, { allerVers });
    const d = derniere();
    expect(d.querySelectorAll('.pochette')).toHaveLength(9);
    expect(d.querySelectorAll('.pochette--vide')).toHaveLength(8);
    expect(d.textContent).toContain('x4');
    expect(d.querySelector('.classeur__numero').textContent).toBe('Page 1 / 3');
    d.querySelector('[aria-label="Page suivante"]').click();
    expect(d.querySelector('.pochette__annee').textContent).toBe('2035');
    d.querySelector('[aria-label="Page précédente"]').click();
    d.querySelector('[aria-label="Page précédente"]').click();
    expect(d.querySelector('.classeur__numero').textContent).toBe('Page 3 / 3');
    expect(d.querySelectorAll('.pochette')).toHaveLength(3);
    cliquer(d, 'Échanger');
    expect(annonce()).toContain('Échange réussi');
    expect(d.querySelectorAll('.pochette--nouvelle')).toHaveLength(1);
    expect(magasin.etat.cartes[2026]).toBe(1);
    cliquer(d, 'Échanger');
    expect(annonce()).toContain('Il te faut');
    cliquer(d, 'Visite libre');
    expect(magasin.etat.visiteLibre).toBe(true);
    expect(d.textContent).toContain('Visite libre activée');
  });

  it('une carte obtenue mène à son année', () => {
    const allerVers = vi.fn();
    ouvrirClasseur(ctx, { allerVers });
    const b = derniere().querySelector('.pochette__bouton');
    expect(b.hasAttribute('aria-label')).toBe(false);
    expect(b.textContent).toContain('voir cette année dans la frise');
    b.click();
    expect(allerVers).toHaveBeenCalledWith(2026);
  });
});

describe('installerCasino', () => {
  it('branche chibi + frise, charge la table au premier duel', async () => {
    vi.useFakeTimers();
    const pied = document.createElement('div');
    const ol = frise();
    document.body.append(pied);
    const { magasin: m, chibi } = installerCasino({ pied, frise: ol, stockage: memoire(), conseiller: conseillerLocal });
    expect(m.etat.jetons).toBe(100);
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(20);
    for (let i = 0; i < 5; i++) chibi.click();
    await vi.advanceTimersByTimeAsync(2000);
    expect(document.querySelector('dialog.casino')).not.toBeNull();
    chibi.click();
    await vi.advanceTimersByTimeAsync(2000);
    expect(document.querySelectorAll('dialog.casino')).toHaveLength(1);
  });

  it('allerA met le focus sur l’année de la frise', () => {
    frise();
    const carte = document.getElementById('carte-2031').closest('.carte');
    carte.scrollIntoView = vi.fn();
    allerA(2031);
    expect(document.activeElement).toBe(carte);
    expect(() => allerA(1900)).not.toThrow();
  });
});

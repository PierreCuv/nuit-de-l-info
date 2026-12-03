// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { el, bouton, attendre, mouvementReduit } from './outils.js';
import { creerMagasin } from './magasin.js';
import { conseillerLocal, creerConseillerIA } from './ia.js';
import { installerChibi, RALES, DUEL } from './chibi.js';
import { installerVerrous, appliquerVerrous } from './verrou.js';
import { creerTable } from './table.js';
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
const cliquer = (racine, texte) =>
  [...racine.querySelectorAll('button')].find((b) => b.textContent.includes(texte)).click();
const tick = () => new Promise((r) => setTimeout(r, 0));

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
    await attendre(10000); // ne bloque pas
    vi.stubGlobal('matchMedia', undefined);
    expect(mouvementReduit()).toBe(false);
  });
});

describe('magasin', () => {
  it('sauvegarde et prévient les abonnés', () => {
    const s = memoire();
    const m = creerMagasin(s);
    const f = vi.fn();
    m.abonner(f);
    m.maj({ ...m.etat, jetons: 7 });
    expect(f).toHaveBeenLastCalledWith(expect.objectContaining({ jetons: 7 }));
    expect(creerMagasin(s).etat.jetons).toBe(7);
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
    const bulle = pied.querySelector('.chibi__bulle');
    for (let i = 0; i < 4; i++) {
      b.click();
      expect(bulle.textContent).toBe(RALES[i]);
    }
    expect(ouvrir).not.toHaveBeenCalled();
    b.click();
    await tick();
    expect(bulle.textContent).toBe(DUEL);
    expect(ouvrir).toHaveBeenCalledTimes(1);
    b.click();
    expect(ouvrir).toHaveBeenCalledTimes(2);
  });
});

describe('verrous de la frise', () => {
  it('floute les années non obtenues et propose la visite libre', () => {
    const ol = frise();
    const m = creerMagasin(memoire());
    const bandeau = installerVerrous(ol, m);
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(20);
    expect(bandeau.textContent).toContain('1/21');
    const verrouillee = ol.querySelectorAll('.etape')[1].querySelector('.carte');
    expect(verrouillee.getAttribute('aria-label')).toContain('2027');
    expect(verrouillee.querySelector('.carte__contenu').getAttribute('aria-hidden')).toBe('true');

    cliquer(bandeau, 'Visite libre');
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(0);
    expect(ol.querySelector('.verrou')).toBeNull();
    expect(verrouillee.getAttribute('aria-labelledby')).toBe('carte-2027');
    expect(bandeau.querySelector('button').hidden).toBe(true);
    expect(bandeau.textContent).toContain('restaurés');
  });

  it('ignore les éléments qui ne sont pas des cartes', () => {
    const ol = document.createElement('ol');
    ol.append(el('li', { class: 'etape' }));
    expect(() => appliquerVerrous(ol, etatInitial())).not.toThrow();
  });
});

describe('table du croupier', () => {
  let m;
  let table;
  let conseiller;
  let allerVers;
  let ferme;
  const zone = () => table.dialog.querySelector('.casino__zone');
  const annonce = () => table.dialog.querySelector('.casino__annonce').textContent;
  const bulle = () => table.dialog.querySelector('.casino__bulle').textContent;

  beforeEach(async () => {
    m = creerMagasin(memoire());
    conseiller = vi.fn(async (c) => `IA: ${c.texte}`);
    allerVers = vi.fn();
    ferme = vi.fn();
    table = creerTable(m, { rng: () => 0, delai: async () => {}, conseiller, allerA: allerVers, quandFerme: ferme });
    document.body.append(table.dialog);
    await table.ouvrir();
  });

  it('ouvre en costume et affiche le solde', () => {
    expect(table.dialog.open || table.dialog.hasAttribute('open')).toBe(true);
    expect(table.dialog.classList.contains('casino--costume')).toBe(true);
    expect(table.dialog.querySelector('.casino__solde').textContent).toContain('100 jetons');
    expect(document.activeElement.id).toBe('casino-vue');
  });

  it('cliquer le croupier donne des jetons, sans autoclic', () => {
    let t = 10000;
    vi.spyOn(Date, 'now').mockImplementation(() => t);
    const croupier = table.dialog.querySelector('.casino__croupier');
    croupier.click();
    croupier.click(); // trop rapide : ignoré
    expect(m.etat.jetons).toBe(105);
    t += 1000;
    croupier.click();
    expect(m.etat.jetons).toBe(110);
    expect(bulle()).toContain('+5 jetons');
  });

  it('roulette : mise, résultat annoncé, numéro invalide refusé', async () => {
    table.vue('roulette');
    cliquer(zone(), 'Lancer la bille');
    await tick();
    expect(annonce()).toContain('tombe sur le 0 vert');
    expect(m.etat.jetons).toBe(90);
    zone().querySelector('select').value = 'numero';
    zone().querySelector('input').value = '99';
    cliquer(zone(), 'Lancer la bille');
    expect(annonce()).toContain('entre 0 et 36');
    zone().querySelector('input').value = '0';
    cliquer(zone(), 'Lancer la bille');
    await tick();
    expect(annonce()).toContain('Gagné');
    expect(m.etat.jetons).toBe(90 - 10 + 360);
  });

  it('refuse une mise trop haute', () => {
    m.maj({ ...m.etat, jetons: 5 });
    table.vue('machine');
    cliquer(zone(), 'Tirer le levier');
    expect(annonce()).toContain('Pas assez de jetons');
  });

  it('machine : jackpot = gain x10 et booster', async () => {
    table.vue('machine');
    cliquer(zone(), 'Tirer le levier');
    await tick();
    expect(annonce()).toContain('JACKPOT');
    expect(m.etat.jetons).toBe(100 - 10 + 100);
    expect(m.etat.boosters).toBe(1);
    expect(zone().querySelector('.casino__rouleaux').getAttribute('aria-label')).toContain('fusée');
  });

  it('blackjack : il faut distribuer, puis jouer jusqu’au bout', () => {
    table.vue('blackjack');
    cliquer(zone(), 'Tirer une carte');
    expect(annonce()).toContain('Distribue');
    cliquer(zone(), 'Distribuer');
    expect(zone().textContent).toContain('Ta main');
    if (!annonce().match(/Gagné|Perdu|Égalité|Blackjack/)) {
      cliquer(zone(), 'Distribuer');
      expect(annonce()).toContain('Finis');
      cliquer(zone(), 'Rester');
    }
    expect(annonce()).toMatch(/Gagné|Perdu|Égalité|Blackjack/);
    expect(zone().textContent).not.toContain('carte cachée');
  });

  it('conseil : coûte des jetons et passe par le conseiller', async () => {
    table.vue('machine');
    cliquer(zone(), 'Conseil');
    await tick();
    expect(conseiller).toHaveBeenCalled();
    expect(bulle()).toContain('IA:');
    expect(m.etat.jetons).toBe(90);
    table.vue('blackjack');
    cliquer(zone(), 'Conseil');
    expect(bulle()).toContain('Distribue');
    cliquer(zone(), 'Distribuer');
    cliquer(zone(), 'Conseil');
    await tick();
    expect(conseiller).toHaveBeenCalledTimes(2);
    table.vue('roulette');
    cliquer(zone(), 'Conseil');
    await tick();
    expect(conseiller).toHaveBeenCalledTimes(3);
  });

  it('shop : achat, ouverture, échange de doublons', () => {
    table.vue('shop');
    cliquer(zone(), 'Acheter');
    expect(annonce()).toContain('Il te faut');
    cliquer(zone(), 'Ouvrir');
    expect(annonce()).toContain('Aucun booster');
    cliquer(zone(), 'Échanger');
    expect(annonce()).toContain('doublons');
    m.maj({ ...m.etat, jetons: 500 });
    cliquer(zone(), 'Acheter');
    expect(m.etat.boosters).toBe(1);
    cliquer(zone(), 'Ouvrir');
    expect(zone().querySelectorAll('.casino__carte')).toHaveLength(3);
    expect(annonce()).toContain('Booster ouvert');
    m.maj({ ...m.etat, cartes: { 2026: 4 } });
    cliquer(zone(), 'Échanger');
    expect(annonce()).toContain('Échange réussi');
    expect(Object.keys(m.etat.cartes)).toHaveLength(2);
  });

  it('classeur : cases grisées, carte obtenue = lien vers la frise, visite libre', async () => {
    table.vue('classeur');
    expect(zone().querySelectorAll('.casino__case')).toHaveLength(21);
    expect(zone().querySelectorAll('.casino__case--vide')).toHaveLength(20);
    m.maj({ ...m.etat, cartes: { 2026: 2 } });
    table.vue('classeur');
    expect(zone().textContent).toContain('x2');
    cliquer(zone(), 'Visite libre');
    expect(m.etat.visiteLibre).toBe(true);
    expect(zone().textContent).toContain('Visite libre activée');
    zone().querySelector('.casino__case button').click();
    await tick();
    expect(allerVers).toHaveBeenCalledWith(2026);
    expect(ferme).not.toHaveBeenCalled();
  });

  it('quitter la table rend le focus au chibi', async () => {
    cliquer(table.dialog, 'Quitter');
    await tick();
    expect(ferme).toHaveBeenCalled();
  });
});

describe('installerCasino', () => {
  it('branche chibi + frise, charge la table au premier duel', async () => {
    vi.useFakeTimers();
    const pied = document.createElement('div');
    const ol = frise();
    document.body.append(pied);
    const { magasin, chibi } = installerCasino({ pied, frise: ol, stockage: memoire(), conseiller: conseillerLocal });
    expect(magasin.etat.jetons).toBe(100);
    expect(ol.querySelectorAll('.etape--verrouillee')).toHaveLength(20);
    for (let i = 0; i < 5; i++) chibi.click();
    await vi.advanceTimersByTimeAsync(2000);
    expect(document.querySelector('dialog.casino')).not.toBeNull();
    chibi.click(); // réouverture : même table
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

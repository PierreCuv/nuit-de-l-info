// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { creerMagasin } from './magasin.js';
import { creerSons, boutonSons } from './sons.js';
import { installerBonus } from './bonus.js';
import { appliquerVerrous } from './verrou.js';
import { ouvrirRoulette } from './roulette-ui.js';
import { creerTable } from './table.js';
import { creerCarte } from '../carte.js';
import { cartesFrise } from '../../lib/frise.js';
import { etatInitial } from '../../lib/casino/collection.js';

const memoire = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
/** Faux AudioContext : compte les notes jouées. */
function FauxAudio() {
  FauxAudio.notes = FauxAudio.notes ?? [];
  this.currentTime = 0;
  this.destination = {};
  this.close = vi.fn();
  FauxAudio.dernier = this;
  this.createGain = () => ({ gain: {}, connect() {} });
  this.createOscillator = () => ({ frequency: {}, connect() {}, start: (t) => FauxAudio.notes.push(t), stop() {} });
}
const touches = (...ks) => ks.forEach((key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
const boutonTexte = (racine, texte) => [...racine.querySelectorAll('button')].find((b) => b.textContent.includes(texte));

let magasin;
beforeEach(() => {
  magasin = creerMagasin(memoire());
  FauxAudio.notes = [];
});
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('sons', () => {
  it('coupés par défaut, aucun AudioContext créé tant qu’on ne les active pas', () => {
    const Contexte = vi.fn(FauxAudio);
    const s = creerSons(Contexte);
    s.jouer('gagne');
    expect(Contexte).not.toHaveBeenCalled();
    expect(s.basculer()).toBe(true);
    s.jouer('gagne');
    s.jouer('jeton');
    expect(Contexte).toHaveBeenCalledTimes(1);
    expect(FauxAudio.notes).toHaveLength(5);
    s.basculer();
    expect(FauxAudio.dernier.close).toHaveBeenCalled();
  });
  it('sans Web Audio, ne fait rien', () => {
    const s = creerSons(undefined);
    s.basculer();
    expect(() => s.jouer('gagne')).not.toThrow();
  });
  it('bouton à bascule synchronisé (aria-pressed)', () => {
    const s = creerSons(FauxAudio);
    const a = boutonSons(s);
    const b = boutonSons(s);
    expect(a.getAttribute('aria-pressed')).toBe('false');
    a.click();
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(b.textContent).toContain('🔊');
    const f = vi.fn();
    s.abonner(f)();
    a.click();
    expect(f).not.toHaveBeenCalled();
  });
});

describe('bonus autour de la frise', () => {
  const installer = (opts = {}) => {
    const bandeau = document.createElement('div');
    const marque = document.createElement('a');
    document.body.append(bandeau, marque);
    const allerA = vi.fn();
    const sons = creerSons(FauxAudio);
    const bonus = installerBonus({ bandeau, magasin, allerA, marque, sons, rng: () => 0, ...opts });
    return { bandeau, marque, allerA, sons, bonus };
  };

  it('« Faites vos jeux » emmène vers une autre année et l’annonce', () => {
    const { bandeau, allerA, bonus } = installer();
    const carte = creerCarte({ annee: 2026, titre: 'T', texte: 'x', image: '', alt: '' });
    document.body.append(carte);
    carte.querySelector('.carte').focus();
    boutonTexte(bandeau, 'Faites vos jeux').click();
    expect(allerA).toHaveBeenCalledWith(2027);
    expect(bonus.bulle.hidden).toBe(false);
    expect(bonus.bulle.getAttribute('role')).toBe('status');
    expect(bonus.bulle.textContent).toContain('2027');
  });

  it('code Konami : +77 jetons et son de jackpot si activé', () => {
    const { bonus, sons } = installer();
    sons.basculer();
    touches('ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a');
    expect(magasin.etat.jetons).toBe(etatInitial().jetons + 77);
    expect(bonus.bulle.textContent).toContain('JACKPOT');
    expect(FauxAudio.notes.length).toBeGreaterThan(0);
  });

  it('« allin » tapé : +1 jeton doré, mais pas dans un champ de saisie', () => {
    const { bonus } = installer();
    const champ = document.createElement('input');
    document.body.append(champ);
    [...'allin'].forEach((key) => champ.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
    expect(magasin.etat.dores).toBe(etatInitial().dores);
    touches(...'allin');
    expect(magasin.etat.dores).toBe(etatInitial().dores + 1);
    expect(bonus.bulle.textContent).toContain('All in');
  });

  it('logo cliqué 7 fois : +7 jetons ; la bulle se cache seule', () => {
    vi.useFakeTimers();
    const { marque, bonus } = installer();
    for (let i = 0; i < 6; i++) marque.click();
    expect(magasin.etat.jetons).toBe(etatInitial().jetons);
    marque.click();
    expect(magasin.etat.jetons).toBe(etatInitial().jetons + 7);
    vi.advanceTimersByTime(5000);
    expect(bonus.bulle.hidden).toBe(true);
  });

  it('onglet caché ou retrait : son coupé, écouteurs retirés', () => {
    const { marque, bonus, sons } = installer();
    sons.basculer();
    sons.jouer('jeton');
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(FauxAudio.dernier.close).toHaveBeenCalled();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    bonus.retirer();
    for (let i = 0; i < 7; i++) marque.click();
    touches(...'allin');
    expect(magasin.etat).toEqual(etatInitial());
    expect(bonus.bulle.isConnected).toBe(false);
  });

  it('fonctionne sans bandeau ni logo', () => {
    expect(() => installerBonus({ magasin, allerA: () => {} }).retirer()).not.toThrow();
  });
});

describe('mineurs de la relecture #42', () => {
  it('roulette : le conseil refuse de manger les jetons déjà posés', async () => {
    magasin.maj({ ...magasin.etat, jetons: 100 });
    const conseiller = vi.fn(async (c) => c.texte);
    ouvrirRoulette({ magasin, rng: () => 0, delai: async () => {}, conseiller });
    const d = document.querySelector('dialog.modal');
    for (let i = 0; i < 10; i++) d.querySelector('[data-cle="rouge"]').click(); // 10 × 10 = 100 jetons posés
    boutonTexte(d, 'Conseil').click();
    await Promise.resolve();
    expect(conseiller).not.toHaveBeenCalled();
    expect(magasin.etat.jetons).toBe(100);
    expect(d.querySelector('.mini-croupier__bulle').textContent).toContain('Garde tes jetons');
  });

  it('carte verrouillée : son image est cachée aux lecteurs d’écran, rendue au déverrouillage', () => {
    const ol = document.createElement('ol');
    ol.append(...cartesFrise().map(creerCarte));
    const img = () => ol.querySelectorAll('.carte__image')[1];
    appliquerVerrous(ol, etatInitial());
    expect(img().getAttribute('aria-hidden')).toBe('true');
    appliquerVerrous(ol, { ...etatInitial(), visiteLibre: true });
    expect(img().hasAttribute('aria-hidden')).toBe(false);
  });

  it('la table affiche « Jeu sans argent réel — jetons fictifs »', () => {
    const { dialog } = creerTable(magasin);
    expect(dialog.querySelector('.casino__mention').textContent).toContain('Jeu sans argent réel — jetons fictifs');
    expect(boutonTexte(dialog, 'Sons du casino')).toBeTruthy();
  });
});

describe('répliques du croupier', () => {
  it('le croupier dit toutes ses répliques à tour de rôle, dont la nouvelle', async () => {
    const { MERCIS } = await import('./table.js');
    expect(MERCIS).toContain("Il n'y a pas de perdants, seulement des personnes qui ont arrêté trop tôt.");
    vi.useFakeTimers();
    const { dialog } = creerTable(magasin);
    const dites = new Set();
    for (let i = 0; i < MERCIS.length; i++) {
      vi.advanceTimersByTime(300); // anti-autoclic
      dialog.querySelector('.casino__croupier').click();
      dites.add(dialog.querySelector('.casino__bulle').textContent.replace(/ \+\d+ jetons\.$/, ''));
    }
    expect([...dites].sort()).toEqual([...MERCIS].sort());
  });
});

describe('prévention à 0 jeton', () => {
  const ruiner = async () => {
    magasin.maj({ ...magasin.etat, jetons: 10 });
    const ctx = { magasin, rng: () => 0.01, delai: async () => {}, conseiller: async (c) => c.texte };
    ouvrirRoulette(ctx);
    const jeu = document.querySelector('dialog.modal');
    jeu.querySelector('[data-cle="n36"]').click(); // 10 jetons sur le 36 ; rng 0.01 → la bille tombe sur 0
    boutonTexte(jeu, 'Lancer la bille').click();
    await new Promise((r) => setTimeout(r, 0));
    return { ctx, jeu };
  };

  it('s’ouvre une fois quand une partie met le solde à 0, prend le pas sur le croupier', async () => {
    const { ctx, jeu } = await ruiner();
    expect(magasin.etat.jetons).toBe(0);
    const fenetres = document.querySelectorAll('dialog.modal--prevention');
    expect(fenetres).toHaveLength(1);
    const d = fenetres[0];
    expect(d.querySelector(`#${d.getAttribute('aria-labelledby')}`).textContent).toContain('ici les jetons sont fictifs');
    expect(d.textContent).toContain('Les jeux d’argent et de hasard peuvent être dangereux');
    const lien = d.querySelector('a');
    expect(lien.href).toContain('https://www.joueurs-info-service.fr');
    expect(lien.target).toBe('_blank');
    expect(lien.rel).toBe('noopener');
    expect(lien.textContent).toContain('nouvel onglet');
    expect(jeu.querySelector('.mini-croupier__bulle').textContent).not.toContain('La maison gagne');
    expect(ctx.apresRuine).toBe(true);
    boutonTexte(d, 'Recharger').click();
    expect(magasin.etat.jetons).toBe(etatInitial().jetons);
    expect(d.isConnected).toBe(false);
  });

  it('« Retour au musée » ferme toutes les fenêtres du casino', async () => {
    await ruiner();
    boutonTexte(document.querySelector('dialog.modal--prevention'), 'Retour au musée').click();
    expect(document.querySelectorAll('dialog[open]')).toHaveLength(0);
  });

  it('pas de prévention si la partie laisse des jetons', async () => {
    magasin.maj({ ...magasin.etat, jetons: 20 });
    ouvrirRoulette({ magasin, rng: () => 0.01, delai: async () => {}, conseiller: async (c) => c.texte });
    const jeu = document.querySelector('dialog.modal');
    jeu.querySelector('[data-cle="n36"]').click();
    boutonTexte(jeu, 'Lancer la bille').click();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector('dialog.modal--prevention')).toBeNull();
  });
});

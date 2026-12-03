import { describe, it, expect } from 'vitest';
import {
  REGLES, ANNEES, rarete, etatInitial, possede, estDebloquee, nbObtenues, nbDoublons, crediter, miser,
  payer, tirerCarte, ouvrirBooster, peutReroll, reroll, activerVisiteLibre,
} from './collection.js';
import { charger, sauver } from './sauvegarde.js';
import { pourcent, conseilRoulette, conseilBlackjack, conseilMachine } from './conseil.js';
import { nouvellePartie } from './blackjack.js';

const suite = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('collection', () => {
  it('21 années, des raretés variées', () => {
    expect(ANNEES).toHaveLength(21);
    expect(rarete(2046)).toBe('legendaire');
    expect(rarete(2028)).toBe('rare');
    expect(rarete(2027)).toBe('commune');
  });

  it('démarre avec des jetons et la carte 2026', () => {
    const e = etatInitial();
    expect(e.jetons).toBe(REGLES.jetonsDepart);
    expect(possede(e, 2026)).toBe(true);
    expect(estDebloquee(e, 2031)).toBe(false);
    expect(nbObtenues(e)).toBe(1);
  });

  it('mise : refuse les mises invalides', () => {
    const e = etatInitial();
    expect(miser(e, 0)).toBeNull();
    expect(miser(e, 1.5)).toBeNull();
    expect(miser(e, 1000)).toBeNull();
    expect(miser(e, 30).jetons).toBe(70);
    expect(crediter(e, 5).jetons).toBe(105);
  });

  it('paie les gains, et des jetons dorés seulement en cas de victoire', () => {
    const e = etatInitial();
    expect(payer(e, 10, 0)).toMatchObject({ gain: 0, dores: 0 });
    expect(payer(e, 10, 10).dores).toBe(0); // mise rendue = pas une victoire
    const gagne = payer(e, 10, 20);
    expect(gagne.gain).toBe(20);
    expect(gagne.etat.dores).toBe(e.dores + 1);
    expect(payer(e, 10, 100, 5).dores).toBe(5);
    expect(payer(e, 10, 25.5).gain).toBe(25);
  });

  it('tire les cartes selon la rareté', () => {
    expect(tirerCarte(ANNEES, () => 0)).toBe(2026);
    expect(tirerCarte(ANNEES, () => 0.9999)).toBe(2046);
    expect(tirerCarte([2030], () => 0.5)).toBe(2030);
    expect(tirerCarte()).toBeGreaterThanOrEqual(2026);
  });

  it('ouvre un booster contre des jetons dorés', () => {
    expect(ouvrirBooster({ ...etatInitial(), dores: 1 })).toBeNull();
    const { etat, tirage } = ouvrirBooster(etatInitial(), [2026, 2027], suite(0.99, 0.99, 0, 0, 0));
    expect(tirage.map((t) => t.annee)).toEqual([2027, 2027, 2026, 2026, 2026]);
    expect(tirage.map((t) => t.nouvelle)).toEqual([true, false, false, false, false]);
    expect(etat.dores).toBe(0);
    expect(etat.cartes).toEqual({ 2026: 4, 2027: 2 });
    expect(nbDoublons(etat)).toBe(4);
  });

  it('garantit une carte nouvelle tant qu’il en manque', () => {
    const { tirage } = ouvrirBooster(etatInitial(), [2026, 2027], suite(0, 0, 0, 0, 0, 0.9));
    expect(tirage.at(-1)).toEqual({ annee: 2027, nouvelle: true });
    const complet = { ...etatInitial(), cartes: { 2026: 1 } };
    expect(ouvrirBooster(complet, [2026], () => 0).tirage.every((t) => !t.nouvelle)).toBe(true);
  });

  it('reroll : 3 doublons → une carte manquante garantie', () => {
    const e = { ...etatInitial(), cartes: { 2026: 3, 2027: 2 } };
    expect(peutReroll(e, [2026, 2027, 2028])).toBe(true);
    const { etat, annee } = reroll(e, [2026, 2027, 2028], () => 0);
    expect(annee).toBe(2028);
    expect(etat.cartes).toEqual({ 2026: 1, 2027: 1, 2028: 1 });
    expect(reroll(etat, [2026, 2027, 2028])).toBeNull();
    // tout obtenu : pas de reroll possible
    expect(peutReroll({ ...e, cartes: { 2026: 5 } }, [2026])).toBe(false);
  });

  it('visite libre débloque tout', () => {
    expect(estDebloquee(activerVisiteLibre(etatInitial()), 2040)).toBe(true);
  });
});

describe('sauvegarde', () => {
  const memoire = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };

  it('sauve puis recharge', () => {
    const s = memoire();
    const e = { ...etatInitial(), jetons: 42, cartes: { 2026: 1, 2031: 2 }, visiteLibre: true };
    sauver(e, s);
    expect(charger(s)).toEqual(e);
  });

  it('retombe sur l’état de départ si vide, corrompu ou bloqué', () => {
    expect(charger(memoire())).toEqual(etatInitial());
    expect(charger({ getItem: () => '{pas du json' })).toEqual(etatInitial());
    expect(charger({ getItem: () => { throw new Error('bloqué'); } })).toEqual(etatInitial());
    expect(charger({ getItem: () => 'null' })).toEqual(etatInitial());
    expect(charger(undefined)).toEqual(etatInitial());
    expect(() => sauver(etatInitial(), { setItem: () => { throw new Error('quota'); } })).not.toThrow();
  });

  it('ignore les valeurs invalides', () => {
    const s = { getItem: () => JSON.stringify({ jetons: -5, cartes: { 2030: 'x', 2031: 2 }, dores: 1.5 }) };
    expect(charger(s)).toEqual({ ...etatInitial(), cartes: { 2031: 2 } });
    const sansCartes = { getItem: () => JSON.stringify({ jetons: 10, cartes: 'non' }) };
    expect(charger(sansCartes).cartes).toEqual(etatInitial().cartes);
  });
});

describe('conseil du croupier', () => {
  it('formate les pourcentages à la française', () => {
    expect(pourcent(18 / 37)).toBe('48,6 %');
    expect(pourcent(0.5)).toBe('50 %');
  });

  it('roulette : chiffre exact selon les numéros couverts', () => {
    const r = conseilRoulette({ rouge: 10 });
    expect(r.texte).toContain('48,6 %');
    expect(r.faits).toContain('Rouge (x2)');
    expect(conseilRoulette({ n7: 10 }).texte).toContain('36 fois');
    expect(conseilRoulette({ douzaine1: 5 }).texte).toContain('12 numéros');
    expect(conseilRoulette({ rouge: 5, n2: 5 }).texte).toContain('19 numéros');
  });

  it('blackjack : conseille de rester quand le risque est fort', () => {
    const c = (rang) => ({ rang, enseigne: '♠' });
    const risque = conseilBlackjack(nouvellePartie(null, [c('10'), c('9'), c('8'), c('7'), c('R'), c('D')]));
    expect(risque.texte).toContain('je resterais');
    const sur = conseilBlackjack(nouvellePartie(null, [c('2'), c('9'), c('3'), c('7'), c('4'), c('5')]));
    expect(sur.texte).toContain('tire');
    expect(sur.proba).toBe(0);
  });

  it('machine : 1 chance sur 36', () => {
    expect(conseilMachine().texte).toContain('1 chance sur 36');
  });
});

import { describe, it, expect } from 'vitest';
import { entier, choisir, melanger } from './hasard.js';
import { couleur, lancerRoulette, couverture, multiplicateur, libellePari, gainRoulette, pleinGagnant, probaRoulette, ORDRE_ROUE, PARIS } from './roulette.js';
import { tirerRouleaux, resultatMachine, symbole, PROBA_JACKPOT, PROBA_PAIRE, SYMBOLES } from './machine.js';
import { creerSabot, valeurMain, nouvellePartie, tirer, rester, probaDepasser, nomCarte } from './blackjack.js';

/** rng qui rend les valeurs données dans l'ordre, en boucle. */
export const suite = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const c = (rang, enseigne = '♠') => ({ rang, enseigne });

describe('hasard', () => {
  it('entier, choisir et melanger restent dans les bornes', () => {
    expect(entier(37, () => 0.999)).toBe(36);
    expect(choisir(['a', 'b'], () => 0.6)).toBe('b');
    const m = melanger([1, 2, 3, 4], suite(0.1, 0.9, 0.5));
    expect([...m].sort()).toEqual([1, 2, 3, 4]);
    expect(entier(10)).toBeLessThan(10); // Math.random par défaut
  });
});

describe('roulette', () => {
  it('connaît les couleurs et l’ordre de la roue', () => {
    expect(couleur(0)).toBe('vert');
    expect(couleur(1)).toBe('rouge');
    expect(couleur(2)).toBe('noir');
    expect([...ORDRE_ROUE].sort((a, b) => a - b)).toEqual(Array.from({ length: 37 }, (_, i) => i));
  });
  it('tire entre 0 et 36', () => {
    expect(lancerRoulette(() => 0)).toBe(0);
    expect(lancerRoulette(() => 0.9999)).toBe(36);
  });
  it('couvre les bons numéros pour chaque pari', () => {
    expect(couverture('n17')).toEqual([17]);
    for (const cle of ['rouge', 'noir', 'pair', 'impair', 'manque', 'passe']) expect(couverture(cle)).toHaveLength(18);
    for (const cle of ['douzaine1', 'douzaine2', 'douzaine3', 'colonne1', 'colonne2', 'colonne3']) expect(couverture(cle)).toHaveLength(12);
    expect(couverture('colonne1')).toContain(34);
    expect(couverture('pair')).not.toContain(0);
    expect(() => couverture('triche')).toThrow('inconnu');
    expect(Object.keys(PARIS)).toHaveLength(12);
  });
  it('paie plusieurs mises d’un coup', () => {
    const mises = { n17: 10, noir: 20, douzaine1: 5 };
    expect(gainRoulette(mises, 17)).toBe(360 + 40);
    expect(gainRoulette(mises, 4)).toBe(40 + 15);
    expect(gainRoulette(mises, 0)).toBe(0);
    expect(pleinGagnant(mises, 17)).toBe(true);
    expect(pleinGagnant(mises, 4)).toBe(false);
    expect(multiplicateur('n3')).toBe(36);
    expect(libellePari('n3')).toBe('Numéro 3');
    expect(libellePari('rouge')).toBe('Rouge');
  });
  it('calcule la probabilité sur les numéros couverts', () => {
    expect(probaRoulette({ rouge: 10 })).toBeCloseTo(18 / 37);
    expect(probaRoulette({ rouge: 10, n1: 5 })).toBeCloseTo(18 / 37); // le 1 est déjà rouge
    expect(probaRoulette({})).toBe(0);
  });
});

describe('machine à sous', () => {
  it('tire 3 symboles connus', () => {
    const r = tirerRouleaux(suite(0, 0.5, 0.99));
    expect(r).toEqual(['fusee', 'planete', 'pousse']);
    expect(symbole('adn').emoji).toBe('🧬');
  });
  it('détecte jackpot, paire et perte', () => {
    expect(resultatMachine(['adn', 'adn', 'adn'])).toEqual({ type: 'jackpot', mult: 10 });
    expect(resultatMachine(['adn', 'fusee', 'adn']).type).toBe('paire');
    expect(resultatMachine(['adn', 'fusee', 'pousse']).mult).toBe(0);
  });
  it('a des probabilités cohérentes avec 6 symboles', () => {
    expect(SYMBOLES).toHaveLength(6);
    expect(PROBA_JACKPOT).toBeCloseTo(1 / 36);
    expect(PROBA_JACKPOT + PROBA_PAIRE).toBeLessThan(1);
  });
});

describe('blackjack', () => {
  it('crée un sabot de 52 cartes', () => {
    expect(creerSabot(() => 0.3)).toHaveLength(52);
  });
  it('compte les as à 11 ou 1', () => {
    expect(valeurMain([c('A'), c('R')])).toBe(21);
    expect(valeurMain([c('A'), c('A'), c('9')])).toBe(21);
    expect(valeurMain([c('A'), c('9'), c('5')])).toBe(15);
  });
  it('donne 2 cartes chacun dans l’ordre joueur/croupier', () => {
    const p = nouvellePartie(null, [c('9'), c('10'), c('5'), c('7'), c('2'), c('3')]);
    expect(p.joueur.map(nomCarte)).toEqual(['9♠', '5♠']);
    expect(p.croupier.map(nomCarte)).toEqual(['10♠', '7♠']);
    expect(p.fini).toBe(false);
  });
  it('gère les blackjacks d’entrée', () => {
    expect(nouvellePartie(null, [c('A'), c('9'), c('R'), c('7')]).issue).toBe('blackjack');
    expect(nouvellePartie(null, [c('9'), c('A'), c('7'), c('R')]).issue).toBe('perdu');
    expect(nouvellePartie(null, [c('A'), c('A'), c('R'), c('R')]).issue).toBe('egalite');
  });
  it('perd en dépassant 21', () => {
    const p = tirer(nouvellePartie(null, [c('10'), c('9'), c('8'), c('7'), c('5')]));
    expect(p.fini).toBe(true);
    expect(p.issue).toBe('perdu');
    expect(tirer(p)).toBe(p); // partie finie : rien ne bouge
    expect(rester(p)).toBe(p);
  });
  it('conclut seul à 21', () => {
    const p = tirer(nouvellePartie(null, [c('10'), c('10'), c('8'), c('7'), c('3')]));
    expect(p.issue).toBe('gagne');
  });
  it('le croupier tire jusqu’à 17 puis on compare', () => {
    // joueur 10+9=19 ; croupier 10+4=14, tire 5 → 19 : égalité
    expect(rester(nouvellePartie(null, [c('10'), c('10'), c('9'), c('4'), c('5')])).issue).toBe('egalite');
    // croupier 10+6, tire R → saute : gagné
    expect(rester(nouvellePartie(null, [c('10'), c('10'), c('9'), c('6'), c('R')])).issue).toBe('gagne');
    // croupier 10+9 = 19 contre 18 : perdu
    expect(rester(nouvellePartie(null, [c('10'), c('10'), c('8'), c('9')])).issue).toBe('perdu');
  });
  it('tire sans finir sous 21', () => {
    const p = tirer(nouvellePartie(null, [c('2'), c('10'), c('3'), c('9'), c('4')]));
    expect(p.fini).toBe(false);
    expect(valeurMain(p.joueur)).toBe(9);
  });
  it('calcule la probabilité de dépasser 21 sur les cartes inconnues', () => {
    // joueur 10+6=16 ; inconnues : sabot [5, R] + carte cachée du croupier (4) → seul R fait sauter
    const p = nouvellePartie(null, [c('10'), c('9'), c('6'), c('4'), c('5'), c('R')]);
    expect(probaDepasser(p)).toBeCloseTo(1 / 3);
  });
});

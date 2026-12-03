import { describe, it, expect } from 'vitest';
import { creerMonde, decouper, frapper, restaurer, toutRestaurer, avancer, ecarterVides, CADENCE } from './casse-site.js';

const fixe = () => 0.3; // hasard prévisible
const avancerN = (monde, n) => {
  const repares = [];
  for (let i = 0; i < n; i++) repares.push(...avancer(monde));
  return repares;
};
const posees = (monde) => monde.briques.filter((b) => b.etat === 'pose');

describe('casse-site : découpe', () => {
  it('découpe un élément en briques qui couvrent tout son rectangle', () => {
    const monde = creerMonde(40, 40, fixe);
    const n = decouper(monde, 'titre', { x: 2, y: 2, l: 16, h: 8 }, { l: 8, h: 4 });
    expect(n).toBe(5); // rangée pleine (2) + rangée décalée (3)
    const surface = monde.briques.reduce((s, b) => s + b.l * b.h, 0);
    expect(surface).toBe(16 * 8);
    expect(monde.briques.every((b) => b.etat === 'attente')).toBe(true);
  });

  it('coupe ce qui dépasse du monde', () => {
    const monde = creerMonde(10, 10, fixe);
    expect(decouper(monde, 'a', { x: -4, y: -4, l: 8, h: 8 }, { l: 4, h: 4 })).toBe(1);
    expect(decouper(monde, 'b', { x: 20, y: 20, l: 4, h: 4 })).toBe(0);
  });
});

describe('casse-site : chute', () => {
  it('les briques se détachent une par une', () => {
    const monde = creerMonde(40, 40, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 24, h: 4 }, { l: 8, h: 4 });
    avancer(monde);
    expect(monde.briques.filter((b) => b.etat === 'attente')).toHaveLength(2);
    avancerN(monde, CADENCE * 2);
    expect(monde.briques.filter((b) => b.etat === 'attente')).toHaveLength(0);
  });

  it('une brique tombe jusqu\'au sol', () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 8, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 60);
    expect(monde.briques[0]).toMatchObject({ etat: 'pose', y: 26 });
  });

  it('les briques s\'empilent', () => {
    const monde = creerMonde(8, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 8, h: 8 }, { l: 8, h: 4 });
    avancerN(monde, 80);
    expect(posees(monde)).toHaveLength(3); // 1 brique pleine + 2 demi-briques (quinconce)
    expect(posees(monde).map((b) => b.y).sort()).toEqual([22, 26, 26]);
    // aucune brique ne se chevauche
    expect(monde.grille.filter((c) => c < 0)).toHaveLength(8 * 8);
  });
});

describe('casse-site : marteau et sable', () => {
  it('frapper une brique la change en sable, un grain par cellule', () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 8, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 60);
    expect(frapper(monde, 3, 27)).toBe(true);
    expect(monde.briques[0].etat).toBe('brisee');
    expect(monde.grains).toHaveLength(32);
  });

  it('les cellules transparentes ne donnent pas de sable', () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 4, h: 2 }, { l: 4, h: 2 });
    frapper(monde, 1, 1, (id, sx) => id === 'a' && sx < 2); // seule la moitié gauche est dessinée
    expect(monde.grains).toHaveLength(4);
    expect(monde.grains.every((g) => g.sx < 2)).toBe(true);
  });

  it("les briques sans pixel visible sont écartées et l'élément reste réparable", () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 8, h: 2 }, { l: 4, h: 2 });
    expect(ecarterVides(monde, 'a', (id, sx) => sx < 4)).toBe(1);
    avancerN(monde, 60);
    expect(posees(monde)).toHaveLength(1);
    toutRestaurer(monde);
    expect(avancerN(monde, 60)).toEqual(['a']);
  });

  it('frapper dans le vide ne casse rien', () => {
    const monde = creerMonde(20, 30, fixe);
    expect(frapper(monde, 5, 5)).toBe(false);
  });

  it('on peut casser une brique encore dans le mur', () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 4, h: 2 }, { l: 4, h: 2 });
    expect(frapper(monde, 1, 1)).toBe(true);
    expect(monde.grains).toHaveLength(8);
  });

  it('le sable tombe et s\'étale au sol', () => {
    const monde = creerMonde(20, 20, fixe);
    decouper(monde, 'a', { x: 8, y: 0, l: 4, h: 4 }, { l: 4, h: 4 });
    frapper(monde, 9, 1);
    avancerN(monde, 60);
    const ys = monde.grains.map((g) => g.y);
    expect(Math.max(...ys)).toBe(19);
    expect(Math.min(...ys)).toBeGreaterThan(14); // tas, pas une colonne
    expect(new Set(monde.grains.map((g) => `${g.x},${g.y}`)).size).toBe(16); // jamais deux grains sur une case
  });

  it('le sable s\'arrête sur une brique posée', () => {
    const monde = creerMonde(4, 20, fixe);
    decouper(monde, 'bas', { x: 0, y: 0, l: 4, h: 2 }, { l: 4, h: 2 });
    avancerN(monde, 40);
    decouper(monde, 'haut', { x: 0, y: 0, l: 4, h: 1 }, { l: 4, h: 1 });
    frapper(monde, 0, 0);
    avancerN(monde, 40);
    expect(monde.grains.every((g) => g.y === 17)).toBe(true);
  });
});

describe('casse-site : restaurer', () => {
  it('les pièces cliquées reviennent à leur place et l\'élément est réparé', () => {
    const monde = creerMonde(20, 30, fixe);
    decouper(monde, 'titre', { x: 0, y: 0, l: 8, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 60);
    frapper(monde, 2, 27);
    avancerN(monde, 30);
    expect(restaurer(monde, 4, 28, 10)).toBe(32);
    expect(avancerN(monde, 40)).toEqual(['titre']);
    expect(monde.grains).toHaveLength(0);
    expect(monde.grille.every((c) => c === 0)).toBe(true);
  });

  it('une restauration partielle ne répare pas l\'élément', () => {
    const monde = creerMonde(40, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 16, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 60);
    const n = restaurer(monde, monde.briques[0].x + 4, 28, 1);
    expect(n).toBe(1);
    expect(avancerN(monde, 40)).toEqual([]);
  });

  it('tout réparer ramène même les briques encore dans le mur', () => {
    const monde = creerMonde(40, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 24, h: 8 }, { l: 8, h: 4 });
    decouper(monde, 'b', { x: 0, y: 10, l: 8, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 4);
    frapper(monde, monde.briques.find((b) => b.etat !== 'attente').x, 1);
    toutRestaurer(monde);
    expect(avancerN(monde, 60).sort()).toEqual(['a', 'b']);
    expect(monde.briques).toHaveLength(0);
  });

  it('un autre élément reste en place quand on en répare un', () => {
    const monde = creerMonde(40, 30, fixe);
    decouper(monde, 'a', { x: 0, y: 0, l: 8, h: 4 }, { l: 8, h: 4 });
    decouper(monde, 'b', { x: 20, y: 0, l: 8, h: 4 }, { l: 8, h: 4 });
    avancerN(monde, 60);
    frapper(monde, 22, 27);
    restaurer(monde, 2, 27, 3);
    avancerN(monde, 40);
    expect(monde.briques).toHaveLength(1);
    expect(monde.grains).toHaveLength(32);
    expect(monde.grille.filter((c) => c > 0)).toHaveLength(32);
  });
});

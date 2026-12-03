import { describe, it, expect } from 'vitest';
import { creerMonde, desintegrer, frapper, restaurer, toutRestaurer, avancer, definirSol, recasser, charge, enfoncement, ONDE, SEUIL_POIDS } from './casse-site.js';

const fixe = () => 0.5; // hasard prévisible
/** Avance n pas et cumule les événements. */
function avancerN(monde, n) {
  const total = { partis: [], arrives: [], repares: [] };
  for (let i = 0; i < n; i++) {
    const e = avancer(monde);
    total.partis.push(...e.partis);
    total.arrives.push(...e.arrives);
    total.repares.push(...e.repares);
  }
  return total;
}
const etats = (monde) => monde.grains.map((g) => g.etat);
/** Vérifie que la grille et les compteurs de lignes correspondent exactement au sable. */
function grilleCoherente(monde) {
  const sable = monde.grains.filter((g) => g.etat === 'sable');
  const occupees = monde.grille.reduce((n, c) => n + (c !== 0), 0);
  const parLigne = monde.lignes.reduce((n, c) => n + c, 0);
  const bienPlaces = sable.every((g) => monde.grains[monde.grille[g.y * monde.largeur + g.x] - 1] === g);
  return occupees === sable.length && parLigne === sable.length && bienPlaces;
}

describe('casse-site : désintégration', () => {
  it('crée une particule par cellule visible', () => {
    const monde = creerMonde(40, 40, fixe);
    expect(desintegrer(monde, 'titre', { x: 2, y: 2, l: 10, h: 4 }, { x: 2, y: 2 })).toBe(40);
    expect(desintegrer(monde, 'img', { x: 2, y: 10, l: 10, h: 4 }, { x: 2, y: 10 }, (sx) => sx < 3)).toBe(12);
    expect(etats(monde).every((e) => e === 'attente')).toBe(true);
    expect(monde.restants.get('titre')).toBe(40);
  });

  it('ignore ce qui dépasse de l\'écran', () => {
    const monde = creerMonde(10, 10, fixe);
    expect(desintegrer(monde, 'a', { x: -5, y: -5, l: 10, h: 10 }, { x: 0, y: 0 })).toBe(25);
    expect(desintegrer(monde, 'b', { x: 20, y: 20, l: 4, h: 4 }, { x: 20, y: 20 })).toBe(0);
    expect(monde.restants.has('b')).toBe(false);
  });

  it('se désintègre en onde : le point d\'impact part en premier', () => {
    const monde = creerMonde(100, 40, fixe);
    desintegrer(monde, 'a', { x: 0, y: 0, l: 60, h: 1 }, { x: 0, y: 0 });
    const { partis } = avancerN(monde, 5);
    expect(partis.length).toBeGreaterThan(0);
    expect(Math.max(...partis.map((g) => g.hx))).toBeLessThan(60);
    expect(avancerN(monde, Math.ceil(60 * ONDE)).partis.length + partis.length).toBe(60);
  });

  it('les particules retombent en sable au sol, sans jamais se superposer', () => {
    const monde = creerMonde(30, 30, fixe);
    desintegrer(monde, 'a', { x: 10, y: 2, l: 6, h: 6 }, { x: 13, y: 5 });
    avancerN(monde, 300);
    expect(etats(monde).every((e) => e === 'sable')).toBe(true);
    expect(Math.max(...monde.grains.map((g) => g.y))).toBe(29);
    expect(new Set(monde.grains.map((g) => `${g.x},${g.y}`)).size).toBe(36);
    expect(grilleCoherente(monde)).toBe(true);
  });

  it('une particule qui sort par le côté rebondit sur le bord', () => {
    const monde = creerMonde(10, 30, () => 0.99);
    desintegrer(monde, 'a', { x: 8, y: 0, l: 2, h: 1 }, { x: 0, y: 0 });
    avancerN(monde, 200);
    expect(monde.grains.every((g) => g.x >= 0 && g.x <= 9 && g.etat === 'sable')).toBe(true);
  });

  it('quand l\'écran est plein, la particule rentre chez elle', () => {
    const monde = creerMonde(1, 3, fixe);
    desintegrer(monde, 'plein', { x: 0, y: 0, l: 1, h: 3 }, { x: 0, y: 0 });
    avancerN(monde, 50);
    desintegrer(monde, 'trop', { x: 0, y: 0, l: 1, h: 1 }, { x: 0, y: 0 });
    const { repares } = avancerN(monde, 50);
    expect(repares).toEqual(['trop']);
  });
});

describe('casse-site : marteau', () => {
  it('détache tout de suite les particules proches du coup', () => {
    const monde = creerMonde(100, 40, fixe);
    desintegrer(monde, 'a', { x: 0, y: 0, l: 80, h: 1 }, { x: 0, y: 0 });
    expect(frapper(monde, 70, 0, 3)).toBe(7); // cellules 67 à 73
    const { partis } = avancer(monde);
    expect(partis.some((g) => g.hx === 70)).toBe(true);
  });

  it('souffle le sable en l\'air', () => {
    const monde = creerMonde(20, 20, fixe);
    desintegrer(monde, 'a', { x: 8, y: 0, l: 4, h: 4 }, { x: 10, y: 2 });
    avancerN(monde, 200);
    expect(frapper(monde, 10, 19, 3)).toBeGreaterThan(0);
    expect(etats(monde)).toContain('vol');
    expect(grilleCoherente(monde)).toBe(true);
    avancerN(monde, 200);
    expect(etats(monde).every((e) => e === 'sable')).toBe(true);
  });

  it('un coup dans le vide ne touche rien', () => {
    expect(frapper(creerMonde(20, 20, fixe), 5, 5, 3)).toBe(0);
  });
});

describe('casse-site : restaurer', () => {
  it('les particules cliquées reviennent à leur place, puis l\'élément est réparé', () => {
    const monde = creerMonde(30, 30, fixe);
    desintegrer(monde, 'titre', { x: 10, y: 2, l: 4, h: 2 }, { x: 10, y: 2 });
    avancerN(monde, 200);
    expect(restaurer(monde, 15, 29, 30)).toBe(8);
    expect(grilleCoherente(monde)).toBe(true);
    const { arrives, repares } = avancerN(monde, 100);
    expect(arrives).toHaveLength(8);
    expect(repares).toEqual(['titre']);
    expect(monde.grains).toHaveLength(0);
    expect(monde.restants.size).toBe(0);
  });

  it('une restauration partielle ne répare pas l\'élément', () => {
    const monde = creerMonde(60, 30, fixe);
    desintegrer(monde, 'a', { x: 0, y: 0, l: 60, h: 1 }, { x: 0, y: 0 });
    avancerN(monde, 300);
    const n = restaurer(monde, 0, 29, 3);
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(60);
    expect(avancerN(monde, 100).repares).toEqual([]);
    expect(monde.restants.get('a')).toBe(60 - n);
  });

  it('on peut rattraper une particule en plein vol', () => {
    const monde = creerMonde(30, 60, fixe);
    desintegrer(monde, 'a', { x: 10, y: 0, l: 1, h: 1 }, { x: 10, y: 0 });
    avancerN(monde, 1);
    const g = monde.grains[0];
    expect(g.etat).toBe('vol');
    expect(restaurer(monde, g.x, g.y, 2)).toBe(1);
    expect(avancerN(monde, 60).repares).toEqual(['a']);
  });

  it('tout réparer ramène aussi les particules encore accrochées', () => {
    const monde = creerMonde(100, 30, fixe);
    desintegrer(monde, 'a', { x: 0, y: 0, l: 90, h: 2 }, { x: 0, y: 0 });
    desintegrer(monde, 'b', { x: 0, y: 10, l: 5, h: 2 }, { x: 0, y: 10 });
    avancerN(monde, 1);
    expect(etats(monde)).toContain('attente');
    toutRestaurer(monde);
    expect(avancerN(monde, 150).repares.sort()).toEqual(['a', 'b']);
    expect(monde.grains).toHaveLength(0);
  });

  it("réparer un élément pendant que d'autres volent ou attendent encore l'onde ne les perd pas", () => {
    const monde = creerMonde(80, 60, fixe);
    desintegrer(monde, 'petit', { x: 2, y: 2, l: 3, h: 2 }, { x: 2, y: 2 });
    desintegrer(monde, 'vole', { x: 20, y: 2, l: 4, h: 2 }, { x: 20, y: 2 });
    desintegrer(monde, 'loin', { x: 60, y: 2, l: 4, h: 2 }, { x: -300, y: 2 }); // onde partie de loin : part tard
    avancerN(monde, 2);
    // On rattrape les 6 particules de « petit » en plein vol, chacune là où elle est.
    const petit = monde.grains.filter((g) => g.id === 'petit');
    expect(petit.every((g) => g.etat === 'vol')).toBe(true);
    for (const g of petit) restaurer(monde, g.x, g.y, 0.1);
    const { repares } = avancerN(monde, 8);
    expect(repares).toEqual(['petit']); // réparé et retiré : les indices des autres ont changé
    expect(etats(monde).some((e) => e === 'attente')).toBe(true); // « loin » n'est pas encore parti
    avancerN(monde, 300);
    expect(etats(monde).every((e) => e === 'sable')).toBe(true);
    expect(monde.grains).toHaveLength(16);
    expect(grilleCoherente(monde)).toBe(true);
    expect(charge(monde)).toBe(16);
  });

  it('réparer un élément ne dérange pas le sable des autres', () => {
    const monde = creerMonde(40, 30, fixe);
    desintegrer(monde, 'a', { x: 2, y: 0, l: 4, h: 2 }, { x: 2, y: 0 });
    desintegrer(monde, 'b', { x: 30, y: 0, l: 4, h: 2 }, { x: 30, y: 0 });
    avancerN(monde, 200);
    for (const g of monde.grains.filter((p) => p.id === 'a')) restaurer(monde, g.x, g.y, 0);
    expect(avancerN(monde, 100).repares).toEqual(['a']);
    expect(monde.grains).toHaveLength(8);
    expect(grilleCoherente(monde)).toBe(true);
  });
});

describe('casse-site : recasser un élément à moitié restauré', () => {
  function moitieRestauree() {
    const monde = creerMonde(40, 40, fixe);
    desintegrer(monde, 'a', { x: 10, y: 5, l: 10, h: 2 }, { x: 10, y: 5 });
    avancerN(monde, 100);
    // On ne ramène que la moitié gauche du tas : l'élément reste incomplet.
    const gauche = monde.grains.filter((g) => g.x < 15);
    for (const g of gauche) restaurer(monde, g.x, g.y, 0);
    avancerN(monde, 60);
    expect(etats(monde).filter((e) => e === 'place')).toHaveLength(gauche.length);
    return monde;
  }

  it('« Tout casser » détache de nouveau les particules revenues à leur place', () => {
    const monde = moitieRestauree();
    const revenues = monde.grains.filter((g) => g.etat === 'place').length;
    expect(recasser(monde, 'a', { x: 0, y: 0 })).toBe(revenues);
    expect(monde.restants.get('a')).toBe(20);
    const { partis } = avancerN(monde, 100);
    expect(partis).toHaveLength(revenues);
    expect(etats(monde).every((e) => e === 'sable')).toBe(true);
    expect(grilleCoherente(monde)).toBe(true);
    expect(recasser(monde, 'a', { x: 0, y: 0 })).toBe(0); // plus rien en place
  });

  it('le marteau aussi détache une partie déjà restaurée', () => {
    const monde = moitieRestauree();
    const avant = monde.restants.get('a');
    expect(frapper(monde, 11, 5, 2)).toBeGreaterThan(0);
    expect(monde.restants.get('a')).toBeGreaterThan(avant);
    avancerN(monde, 100);
    expect(grilleCoherente(monde)).toBe(true);
    expect(monde.restants.get('a')).toBe(monde.grains.filter((g) => g.etat !== 'place').length);
  });
});

describe('casse-site : sol qui suit le défilement', () => {
  it("les particules tombent jusqu'au bas de l'écran, pas jusqu'au bas de la page", () => {
    const monde = creerMonde(30, 200, fixe); // page 4 fois plus haute que l'écran
    definirSol(monde, 50);
    desintegrer(monde, 'a', { x: 10, y: 2, l: 4, h: 2 }, { x: 12, y: 3 });
    avancerN(monde, 100);
    expect(Math.max(...monde.grains.map((g) => g.y))).toBe(49);
    expect(grilleCoherente(monde)).toBe(true);
  });

  it("en descendant dans la page, le tas retombe jusqu'au nouveau bas de l'écran", () => {
    const monde = creerMonde(30, 200, fixe);
    definirSol(monde, 50);
    desintegrer(monde, 'a', { x: 10, y: 2, l: 4, h: 2 }, { x: 12, y: 3 });
    avancerN(monde, 100);
    definirSol(monde, 120);
    avancerN(monde, 200);
    expect(Math.max(...monde.grains.map((g) => g.y))).toBe(119);
  });

  it('en remontant, le sable resté plus bas dans la page ne bouge plus', () => {
    const monde = creerMonde(30, 200, fixe);
    definirSol(monde, 120);
    desintegrer(monde, 'a', { x: 10, y: 2, l: 4, h: 2 }, { x: 12, y: 3 });
    avancerN(monde, 100);
    const position = (g) => `${g.x},${g.y}`;
    const avant = monde.grains.map(position).join(' ');
    definirSol(monde, 50);
    avancerN(monde, 100);
    expect(monde.grains.map(position).join(' ')).toBe(avant);
  });

  it('une particule en vol sous le nouveau sol se pose là où elle est', () => {
    const monde = creerMonde(30, 200, fixe);
    desintegrer(monde, 'a', { x: 10, y: 100, l: 1, h: 1 }, { x: 10, y: 100 });
    avancerN(monde, 2);
    definirSol(monde, 50);
    avancer(monde);
    expect(monde.grains[0].etat).toBe('sable');
    expect(monde.grains[0].y).toBeGreaterThan(50);
  });

  it('le sol reste dans la page', () => {
    const monde = creerMonde(10, 100, fixe);
    definirSol(monde, 500);
    expect(monde.sol).toBe(100);
    definirSol(monde, -3);
    expect(monde.sol).toBe(1);
  });

  it("quand le sol descend, le tas s'éboule en chute libre, chaque grain à sa vitesse (pas en bloc)", () => {
    const monde = creerMonde(40, 200, Math.random);
    definirSol(monde, 50);
    desintegrer(monde, 'a', { x: 10, y: 2, l: 20, h: 10 }, { x: 20, y: 5 });
    avancerN(monde, 200);
    definirSol(monde, 190);
    avancerN(monde, 1);
    // Tout le tas part dans le même pas : rien ne reste suspendu à l'ancienne hauteur (pas de falaise).
    expect(etats(monde).every((e) => e === 'vol')).toBe(true);
    avancerN(monde, 11);
    const enChute = monde.grains.filter((g) => g.etat === 'vol');
    expect(enChute.length).toBeGreaterThan(10);
    expect(new Set(enChute.map((g) => g.vy)).size).toBeGreaterThan(3); // chacun accélère à son rythme
    expect(grilleCoherente(monde)).toBe(true);
    avancerN(monde, 300);
    expect(monde.grains.every((g) => g.etat === 'sable' && g.y > 150)).toBe(true);
  });
});

describe('casse-site : forme du tas', () => {
  it('après un éboulement, le tas retombe en pente douce, sans colonne ni falaise', () => {
    let graine = 7;
    const alea = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
    const monde = creerMonde(120, 400, alea);
    definirSol(monde, 100);
    desintegrer(monde, 'gros', { x: 40, y: 10, l: 40, h: 50 }, { x: 60, y: 30 }); // un gros bloc au milieu
    avancerN(monde, 300);
    definirSol(monde, 380); // on défile vers le bas
    avancerN(monde, 120);
    expect(etats(monde).every((e) => e === 'sable')).toBe(true);
    expect(grilleCoherente(monde)).toBe(true);
    const hauteurs = new Array(monde.largeur).fill(0);
    for (const g of monde.grains) hauteurs[g.x] = Math.max(hauteurs[g.x], monde.sol - g.y);
    const marches = hauteurs.slice(1).map((h, x) => Math.abs(h - hauteurs[x]));
    expect(Math.max(...marches)).toBeLessThanOrEqual(2); // d'une colonne à l'autre, jamais de mur
  });

  it('un trou creusé dans le tas est comblé : le sable voisin glisse en diagonale', () => {
    let graine = 3;
    const alea = () => ((graine = (graine * 1103515245 + 12345) % 2147483648) / 2147483648);
    const monde = creerMonde(80, 60, alea);
    desintegrer(monde, 'tas', { x: 20, y: 30, l: 40, h: 20 }, { x: 40, y: 59 });
    avancerN(monde, 200);
    const avant = new Map(monde.grains.map((g) => [g, g.x]));
    restaurer(monde, 40, 58, 4); // on retire les grains au fond du tas
    avancerN(monde, 60);
    const restes = monde.grains.filter((g) => g.etat === 'sable');
    expect(restes.some((g) => g.x !== avant.get(g))).toBe(true); // des grains ont glissé de côté
    expect(grilleCoherente(monde)).toBe(true);
    expect(restes.every((g) => g.y + 1 >= monde.sol || monde.grille[(g.y + 1) * monde.largeur + g.x] !== 0)).toBe(true);
  });
});

describe('casse-site : poids des débris', () => {
  it('le poids compte les particules cassées, pas celles encore en place', () => {
    const monde = creerMonde(40, 40, fixe);
    desintegrer(monde, 'a', { x: 0, y: 0, l: 10, h: 2 }, { x: 0, y: 0 });
    expect(charge(monde)).toBe(0); // rien n'est encore parti
    avancerN(monde, 100);
    expect(charge(monde)).toBe(20);
    toutRestaurer(monde);
    avancerN(monde, 100);
    expect(charge(monde)).toBe(0); // réparé : plus de poids
  });

  it("peu de débris : la page ne bouge pas ; au-delà du seuil, elle s'enfonce de plus en plus vite", () => {
    const ecran = 1000;
    expect(enfoncement(0, ecran)).toBe(0);
    expect(enfoncement(SEUIL_POIDS * ecran, ecran)).toBe(0);
    const unPeu = enfoncement(0.12 * ecran, ecran);
    const beaucoup = enfoncement(0.2 * ecran, ecran);
    expect(unPeu).toBeCloseTo(1); // 4 % de trop : un écran plus bas
    expect(beaucoup).toBeGreaterThan(unPeu * 5);
    expect(enfoncement(0.28 * ecran, ecran)).toBeGreaterThan(20); // « Tout casser » : tout en bas
  });
});

/**
 * Casse-site (défi Capgemini) : logique pure, sans DOM.
 *
 * Le monde est une grille de cellules (1 cellule = 2 px à l'écran). Un élément frappé se désintègre
 * en particules, une par cellule visible, en partant du point d'impact comme une onde. Les particules
 * sont projetées, retombent, puis se comportent comme du sable. L'outil « restaurer » les renvoie à
 * leur place ; quand toutes les particules d'un élément sont revenues, l'élément est réparé.
 *
 * Cycle d'une particule : attente (encore dans l'élément) → vol → sable ⇄ vol (souffle du marteau)
 *                         sable | vol → retour → place.
 */

/** Réglée pour que la chute dure à peu près autant que la remise en place (~0,7 s pour un écran). */
export const GRAVITE = 1;
export const VITESSE_MAX = 14;
/** Délai (en pas) par cellule de distance à l'impact : vitesse de l'onde de désintégration. */
export const ONDE = 0.05;
/** Nombre de cellules qu'un grain peut dévaler en se posant : le tas garde une pente naturelle (~45°). */
export const ROULADE = 32;
/**
 * Poids : la page s'enfonce sous les débris comme le plateau d'une balance. Rien ne bouge tant que
 * les particules cassées couvrent moins de SEUIL_POIDS de l'écran ; au-delà, l'enfoncement (en écrans)
 * croît comme le carré de l'excès : un peu de casse = la page plonge un peu, tout casser = tout en bas.
 */
export const SEUIL_POIDS = 0.08;
export const POIDS_ECRAN = 0.04;

/**
 * @param {number} largeur en cellules
 * @param {number} hauteur en cellules
 * @param {() => number} [alea] remplaçable dans les tests
 */
export function creerMonde(largeur, hauteur, alea = Math.random) {
  return {
    largeur,
    hauteur,
    alea,
    temps: 0,
    /** 0 = vide, k > 0 = particule de sable d'indice k-1. */
    grille: new Int32Array(largeur * hauteur),
    /** Nombre de grains par ligne : on saute les lignes vides. */
    lignes: new Int32Array(hauteur),
    grains: [],
    /** Première ligne du sol : le bas de l'écran visible, qui suit le défilement. */
    sol: hauteur,
    /** Plus haute ligne de sable (recalculée à chaque pas). */
    haut: hauteur,
    /** id d'élément → nombre de particules pas encore revenues à leur place. */
    restants: new Map(),
  };
}

/**
 * Place le sol (en lignes) : le bas de l'écran visible. Le sable au-dessus y tombe ;
 * celui qui est plus bas dans la page reste figé jusqu'à ce qu'on y redescende.
 */
export function definirSol(monde, ligne) {
  monde.sol = Math.max(1, Math.min(monde.hauteur, Math.round(ligne)));
}

/**
 * Désintègre un élément : une particule par cellule visible de son rectangle.
 * @param {{ x: number, y: number, l: number, h: number }} rect en cellules
 * @param {{ x: number, y: number }} impact point frappé, en cellules
 * @param {(sx: number, sy: number) => boolean} [visible] la cellule (sx, sy) de l'élément a-t-elle de la matière ?
 * @returns {number} nombre de particules créées
 */
export function desintegrer(monde, id, rect, impact, visible = () => true) {
  let n = 0;
  for (let y = Math.max(0, rect.y); y < Math.min(monde.hauteur, rect.y + rect.h); y++) {
    for (let x = Math.max(0, rect.x); x < Math.min(monde.largeur, rect.x + rect.l); x++) {
      const sx = x - rect.x;
      const sy = y - rect.y;
      if (!visible(sx, sy)) continue;
      const grain = { id, x, y, hx: x, hy: y, sx, sy, vx: 0, vy: 0, etat: 'attente', delai: 0 };
      grain.delai = monde.temps + Math.floor(Math.hypot(x - impact.x, y - impact.y) * ONDE);
      propulser(grain, impact, 1 + monde.alea() * 3, monde.alea);
      monde.grains.push(grain);
      n++;
    }
  }
  if (n) monde.restants.set(id, (monde.restants.get(id) ?? 0) + n);
  return n;
}

/**
 * Recasse un élément à moitié restauré : ses particules revenues à leur place repartent en onde.
 * @returns {number} nombre de particules détachées
 */
export function recasser(monde, id, impact) {
  let n = 0;
  for (const g of monde.grains) {
    if (g.id !== id || g.etat !== 'place') continue;
    g.etat = 'attente';
    g.delai = monde.temps + Math.floor(Math.hypot(g.x - impact.x, g.y - impact.y) * ONDE);
    propulser(g, impact, 1 + monde.alea() * 3, monde.alea);
    n++;
  }
  if (n) monde.restants.set(id, monde.restants.get(id) + n);
  return n;
}

/** Donne à la particule une vitesse qui l'éloigne du point `depuis`, un peu vers le haut. */
function propulser(g, depuis, force, alea) {
  const dx = g.x - depuis.x;
  const dy = g.y - depuis.y;
  const d = Math.hypot(dx, dy) || 1;
  g.vx = (dx / d) * force + (alea() - 0.5) * 1.5;
  g.vy = (dy / d) * force - alea() * 3;
}

const dans = (g, cx, cy, rayon) => (g.x - cx) ** 2 + (g.y - cy) ** 2 <= rayon ** 2;

/**
 * Coup de marteau : les particules proches encore accrochées (ou déjà restaurées) se détachent tout de suite,
 * le sable proche est soufflé en l'air.
 * @returns {number} nombre de particules touchées (0 = coup dans le vide)
 */
export function frapper(monde, cx, cy, rayon) {
  let n = 0;
  monde.grains.forEach((g, k) => {
    if (g.etat === 'vol' || g.etat === 'retour' || !dans(g, cx, cy, rayon)) return;
    if (g.etat === 'sable') {
      enlever(monde, k);
      g.etat = 'vol';
    } else {
      if (g.etat === 'place') { // déjà restaurée : elle se détache de nouveau
        g.etat = 'attente';
        monde.restants.set(g.id, monde.restants.get(g.id) + 1);
      }
      g.delai = monde.temps;
    }
    propulser(g, { x: cx, y: cy }, 2 + monde.alea() * 4, monde.alea);
    n++;
  });
  return n;
}

/**
 * Outil « restaurer » : les particules dans le rayon repartent vers leur place.
 * @returns {number} nombre de particules renvoyées
 */
export function restaurer(monde, cx, cy, rayon) {
  let n = 0;
  monde.grains.forEach((g, k) => {
    if ((g.etat !== 'sable' && g.etat !== 'vol') || !dans(g, cx, cy, rayon)) return;
    if (g.etat === 'sable') enlever(monde, k);
    g.etat = 'retour';
    n++;
  });
  return n;
}

/** Poids des débris : nombre de particules cassées (au sol ou en vol), qu'elles soient à l'écran ou non. */
export function charge(monde) {
  let n = 0;
  for (const g of monde.grains) if (g.etat === 'sable' || g.etat === 'vol') n++;
  return n;
}

/**
 * De combien d'écrans la page s'enfonce sous ce poids.
 * @param {number} poids nombre de particules cassées
 * @param {number} capacite nombre de cellules d'un écran
 */
export function enfoncement(poids, capacite) {
  const exces = Math.max(0, poids / capacite - SEUIL_POIDS);
  return (exces / POIDS_ECRAN) ** 2;
}

/** Bouton « tout réparer » : toutes les particules rentrent. */
export function toutRestaurer(monde) {
  for (const g of monde.grains) if (g.etat === 'attente') arriver(monde, g, null);
  return restaurer(monde, 0, 0, Infinity);
}

/**
 * Avance le monde d'un pas.
 * @returns {{ partis: object[], arrives: object[], repares: string[] }} particules qui ont quitté /
 *   retrouvé leur place pendant ce pas, et éléments entièrement réparés (déjà retirés du monde)
 */
export function avancer(monde) {
  monde.temps++;
  const evenements = { partis: [], arrives: [], repares: [] };
  // Plus haute ligne occupée par du sable : au-dessus, une particule vole sans rien heurter.
  monde.haut = 0;
  while (monde.haut < monde.hauteur && monde.lignes[monde.haut] === 0) monde.haut++;
  for (let k = 0; k < monde.grains.length; k++) {
    const g = monde.grains[k];
    if (g.etat === 'attente' && g.delai <= monde.temps) {
      g.etat = 'vol';
      evenements.partis.push(g);
    }
    if (g.etat === 'vol') voler(monde, g, k);
    else if (g.etat === 'retour') rentrer(monde, g, evenements.arrives);
  }
  coulerSable(monde);
  for (const [id, reste] of monde.restants) if (reste === 0) evenements.repares.push(id);
  if (evenements.repares.length) retirer(monde, new Set(evenements.repares));
  return evenements;
}

function voler(monde, g, k) {
  const { largeur, grille, sol } = monde;
  if (g.y >= sol) return atterrir(monde, g, k); // sous le sol (on a remonté la page) : elle se pose là
  g.vy = Math.min(g.vy + GRAVITE, VITESSE_MAX);
  const cibleX = g.x + g.vx;
  if (cibleX < 0 || cibleX > largeur - 1) g.vx *= -0.5; // rebond sur le bord de l'écran
  // Voie libre (tout le trajet au-dessus du sable et du sol) : un seul saut, sans détection.
  if (Math.round(Math.max(g.y, g.y + g.vy)) + 1 < Math.min(monde.haut, sol)) {
    g.x = Math.min(Math.max(cibleX, 0), largeur - 1);
    g.y = Math.max(0, g.y + g.vy);
    return;
  }
  // Sinon, pas d'une cellule au plus : une particule rapide ne traverse pas le sable.
  const pas = Math.max(1, Math.ceil(Math.max(Math.abs(g.vx), Math.abs(g.vy))));
  for (let i = 0; i < pas; i++) {
    let x = Math.min(Math.max(g.x + g.vx / pas, 0), largeur - 1);
    const y = Math.max(0, g.y + g.vy / pas);
    const cy = Math.round(y);
    if (cy >= sol) break;
    if (grille[cy * largeur + Math.round(x)] !== 0) {
      // Choc de côté contre du sable : la particule perd sa vitesse horizontale et glisse le long.
      if (g.vx === 0) break;
      g.vx = 0;
      x = g.x;
      if (grille[cy * largeur + Math.round(x)] !== 0) break;
    }
    g.x = x;
    g.y = y;
  }
  const cx = Math.round(g.x);
  const cy = Math.round(g.y);
  const appui = cy + 1 >= sol || grille[(cy + 1) * largeur + cx] !== 0;
  if (g.vy >= 0 && appui) atterrir(monde, g, k);
}

/** La particule se pose dans la grille, sur la première case libre en remontant, puis dévale la pente. */
function atterrir(monde, g, k) {
  const x = Math.round(g.x);
  for (let y = Math.min(Math.round(g.y), monde.hauteur - 1); y >= 0; y--) {
    if (monde.grille[y * monde.largeur + x] !== 0) continue;
    Object.assign(g, { ...rouler(monde, x, y), vx: 0, vy: 0, etat: 'sable' });
    poser(monde, k, g.x, g.y);
    return;
  }
  g.etat = 'retour'; // plus de place sur l'écran : elle rentre chez elle
}

/**
 * Un grain qui tombe sur une pente ne s'arrête pas net : il roule en diagonale tant qu'il y a de la place.
 * Sans ça, une pluie dense s'empile en colonnes à bords verticaux (pas réaliste).
 */
function rouler(monde, x, y) {
  const { largeur, grille, sol, alea } = monde;
  for (let i = 0; i < ROULADE && y + 1 < sol; i++) {
    const dessous = (y + 1) * largeur;
    if (grille[dessous + x] === 0) break; // dans le vide : le sable le fera tomber au pas suivant
    const libre = (nx) => nx >= 0 && nx < largeur && grille[dessous + nx] === 0 && grille[y * largeur + nx] === 0;
    const [gauche, droite] = [libre(x - 1), libre(x + 1)];
    if (!gauche && !droite) break;
    x += gauche && droite ? (alea() < 0.5 ? -1 : 1) : gauche ? -1 : 1;
    y++;
  }
  return { x, y };
}

function poser(monde, k, x, y) {
  monde.grille[y * monde.largeur + x] = k + 1;
  monde.lignes[y]++;
  if (y < monde.haut) monde.haut = y;
}

function enlever(monde, k) {
  const g = monde.grains[k];
  monde.grille[g.y * monde.largeur + g.x] = 0;
  monde.lignes[g.y]--;
}

function coulerSable(monde) {
  const { largeur, grille, lignes, grains, alea } = monde;
  const versDroite = monde.temps % 2 === 0; // alterner évite que le sable penche toujours du même côté
  // Le sable sous le sol (partie de la page au-dessous de l'écran) reste figé.
  for (let y = Math.min(monde.sol, monde.hauteur) - 2; y >= 0; y--) {
    if (lignes[y] === 0) continue;
    const ligne = y * largeur;
    const dessous = ligne + largeur;
    for (let n = 0; n < largeur; n++) {
      const x = versDroite ? n : largeur - 1 - n;
      const k = grille[ligne + x];
      if (k === 0) continue;
      if (grille[dessous + x] === 0) {
        // Plus rien dessous (ex. le sol est descendu) : le grain tombe en chute libre. Les lignes vont du bas
        // vers le haut, donc toute la colonne part dans le même pas (sinon le tas se vide par le dessous
        // et reste suspendu en falaise) ; chaque grain a sa propre vitesse : le tas se disperse en tombant.
        grille[ligne + x] = 0;
        lignes[y]--;
        Object.assign(grains[k - 1], { etat: 'vol', vx: (alea() - 0.5) * 0.8, vy: alea() * 2 });
        continue;
      }
      const gauche = x > 0 && grille[dessous + x - 1] === 0;
      const droite = x < largeur - 1 && grille[dessous + x + 1] === 0;
      if (!gauche && !droite) continue; // grain stable : rien à calculer
      const nx = gauche && droite ? x + (alea() < 0.5 ? -1 : 1) : x + (gauche ? -1 : 1);
      grille[dessous + nx] = k;
      grille[ligne + x] = 0;
      lignes[y]--;
      lignes[y + 1]++;
      grains[k - 1].x = nx;
      grains[k - 1].y = y + 1;
    }
  }
}

function rentrer(monde, g, arrives) {
  for (const [a, cible] of [['x', 'hx'], ['y', 'hy']]) {
    const d = g[cible] - g[a];
    g[a] = Math.abs(d) <= 1 ? g[cible] : g[a] + Math.sign(d) * Math.max(1, Math.abs(d) * 0.15);
  }
  if (g.x === g.hx && g.y === g.hy) arriver(monde, g, arrives);
}

function arriver(monde, g, arrives) {
  g.etat = 'place';
  monde.restants.set(g.id, monde.restants.get(g.id) - 1);
  arrives?.push(g);
}

/** Retire les éléments réparés ; les indices changent, donc on refait la grille. */
function retirer(monde, ids) {
  for (const id of ids) monde.restants.delete(id);
  monde.grains = monde.grains.filter((g) => !ids.has(g.id));
  monde.grille.fill(0);
  monde.lignes.fill(0);
  monde.grains.forEach((g, k) => {
    if (g.etat === 'sable') poser(monde, k, g.x, g.y);
  });
}

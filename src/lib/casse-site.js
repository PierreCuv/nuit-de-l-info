/**
 * Casse-site (défi Capgemini) : logique pure, sans DOM.
 * Le monde est une grille de cellules (1 cellule = quelques pixels à l'écran).
 * - Un élément du site est découpé en briques qui tombent une par une.
 * - Une brique frappée devient du sable (1 grain par cellule) qui coule et s'entasse.
 * - L'outil « restaurer » renvoie briques et grains à leur place d'origine ;
 *   quand toutes les pièces d'un élément sont revenues, l'élément est réparé.
 *
 * États d'une brique : attente (encore dans le mur) → chute ⇄ pose → brisee | retour → place.
 * États d'un grain : sable → retour → place.
 */

export const GRAVITE = 0.25;
export const VITESSE_MAX = 4;
/** Images entre deux briques qui se détachent du mur. */
export const CADENCE = 3;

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
    // 0 = vide, k > 0 : grain d'indice k-1, k < 0 : brique d'indice -k-1.
    grille: new Int32Array(largeur * hauteur),
    briques: [],
    grains: [],
  };
}

/**
 * Découpe le rectangle d'un élément (en cellules) en briques, qui se détachent une par une.
 * @returns {number} nombre de briques créées (0 si le rectangle est hors du monde)
 */
export function decouper(monde, id, rect, taille = { l: 8, h: 4 }) {
  const x0 = Math.max(0, rect.x);
  const y0 = Math.max(0, rect.y);
  const x1 = Math.min(monde.largeur, rect.x + rect.l);
  const y1 = Math.min(monde.hauteur, rect.y + rect.h);
  const nouvelles = [];
  for (let y = y0; y < y1; y += taille.h) {
    // Décalage d'une demi-brique une rangée sur deux : un vrai mur.
    const decalage = ((y - y0) / taille.h) % 2 ? taille.l / 2 : 0;
    for (let x = x0 - decalage; x < x1; x += taille.l) {
      const gauche = Math.max(x, x0);
      const l = Math.min(x + taille.l, x1) - gauche;
      const h = Math.min(taille.h, y1 - y);
      if (l <= 0) continue;
      nouvelles.push({
        id, x: gauche, y, l, h,
        hx: gauche, hy: y, // place d'origine
        sx: gauche - rect.x, sy: y - rect.y, // position dans l'image de l'élément
        vy: 0, reste: 0, etat: 'attente', delai: 0,
      });
    }
  }
  melanger(nouvelles, monde.alea);
  nouvelles.forEach((b, i) => { b.delai = monde.temps + i * CADENCE; });
  monde.briques.push(...nouvelles);
  return nouvelles.length;
}

function melanger(tableau, alea) {
  for (let i = tableau.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [tableau[i], tableau[j]] = [tableau[j], tableau[i]];
  }
}

const contient = (b, cx, cy) => cx >= b.x && cx < b.x + b.l && cy >= b.y && cy < b.y + b.h;
const enJeu = (b) => b.etat === 'attente' || b.etat === 'chute' || b.etat === 'pose';

/**
 * Coup de marteau en (cx, cy) : la brique touchée part en sable.
 * @param {(id: string, sx: number, sy: number) => boolean} [garder] cellules qui donnent un grain
 *   (ex. on ignore les pixels transparents de l'élément)
 * @returns {boolean} vrai si une brique a été cassée
 */
export function frapper(monde, cx, cy, garder = () => true) {
  const i = monde.briques.findIndex((b) => enJeu(b) && contient(b, Math.floor(cx), Math.floor(cy)));
  if (i < 0) return false;
  briser(monde, i, garder);
  return true;
}

function briser(monde, i, garder) {
  const b = monde.briques[i];
  effacerBrique(monde, i);
  b.etat = 'brisee';
  const y0 = Math.round(b.y);
  for (let dy = 0; dy < b.h; dy++) {
    for (let dx = 0; dx < b.l; dx++) {
      if (!garder(b.id, b.sx + dx, b.sy + dy)) continue;
      const grain = {
        id: b.id, x: b.x + dx, y: y0 + dy,
        hx: b.hx + dx, hy: b.hy + dy, sx: b.sx + dx, sy: b.sy + dy, etat: 'sable',
      };
      monde.grains.push(grain);
      if (!poserGrain(monde, monde.grains.length - 1)) grain.etat = 'retour'; // hors du monde : il rentre
    }
  }
}

/** Place le grain dans la grille ; s'il tombe sur une case prise, il remonte jusqu'à une case libre. */
function poserGrain(monde, k) {
  const g = monde.grains[k];
  if (g.x < 0 || g.x >= monde.largeur) return false;
  for (let y = Math.min(g.y, monde.hauteur - 1); y >= 0; y--) {
    const c = y * monde.largeur + g.x;
    if (monde.grille[c] === 0) {
      g.y = y;
      monde.grille[c] = k + 1;
      return true;
    }
  }
  return false;
}

function effacerBrique(monde, i) {
  const b = monde.briques[i];
  for (let y = Math.max(0, b.y); y < Math.min(monde.hauteur, b.y + b.h); y++) {
    for (let x = b.x; x < b.x + b.l; x++) {
      const c = y * monde.largeur + x;
      if (monde.grille[c] === -i - 1) monde.grille[c] = 0;
    }
  }
}

/**
 * Outil « restaurer » : briques et grains dans le rayon repartent vers leur place.
 * @returns {number} nombre de pièces renvoyées
 */
export function restaurer(monde, cx, cy, rayon) {
  let n = 0;
  for (const g of monde.grains) {
    if (g.etat !== 'sable' || (g.x - cx) ** 2 + (g.y - cy) ** 2 > rayon ** 2) continue;
    monde.grille[g.y * monde.largeur + g.x] = 0;
    g.etat = 'retour';
    n++;
  }
  monde.briques.forEach((b, i) => {
    if (b.etat !== 'chute' && b.etat !== 'pose') return;
    const px = Math.max(b.x, Math.min(cx, b.x + b.l - 1));
    const py = Math.max(b.y, Math.min(cy, b.y + b.h - 1));
    if ((px - cx) ** 2 + (py - cy) ** 2 > rayon ** 2) return;
    effacerBrique(monde, i);
    b.etat = 'retour';
    n++;
  });
  return n;
}

/** Bouton « tout réparer » : toutes les pièces rentrent. */
export function toutRestaurer(monde) {
  for (const b of monde.briques) if (b.etat === 'attente') b.etat = 'place';
  return restaurer(monde, 0, 0, Infinity);
}

/**
 * Avance le monde d'une image.
 * @returns {string[]} ids des éléments entièrement réparés pendant cette image
 */
export function avancer(monde) {
  monde.temps++;
  avancerBriques(monde);
  avancerSable(monde);
  avancerRetours(monde);
  return retirerRepares(monde);
}

function avancerBriques(monde) {
  const ordre = [];
  monde.briques.forEach((b, i) => {
    if (b.etat === 'attente' && b.delai <= monde.temps) b.etat = 'chute';
    if (b.etat === 'chute' || b.etat === 'pose') ordre.push(i);
  });
  // Les plus basses d'abord : elles servent d'appui aux autres.
  ordre.sort((a, b) => monde.briques[b].y + monde.briques[b].h - monde.briques[a].y - monde.briques[a].h);
  for (const i of ordre) {
    const b = monde.briques[i];
    effacerBrique(monde, i);
    if (b.etat === 'pose' && libreDessous(monde, b)) b.etat = 'chute';
    if (b.etat === 'chute') {
      b.vy = Math.min(b.vy + GRAVITE, VITESSE_MAX);
      b.reste += b.vy;
      let pas = Math.floor(b.reste);
      b.reste -= pas;
      while (pas-- > 0) {
        if (!libreDessous(monde, b)) {
          b.etat = 'pose';
          b.vy = 0;
          b.reste = 0;
          break;
        }
        b.y++;
      }
      if (b.etat === 'chute' && !libreDessous(monde, b)) b.etat = 'pose';
    }
    marquerBrique(monde, b, -i - 1);
  }
}

function libreDessous(monde, b) {
  const ligne = b.y + b.h;
  if (ligne >= monde.hauteur) return false;
  for (let x = b.x; x < b.x + b.l; x++) if (monde.grille[ligne * monde.largeur + x] !== 0) return false;
  return true;
}

function marquerBrique(monde, b, valeur) {
  for (let y = b.y; y < b.y + b.h; y++) {
    if (y < 0 || y >= monde.hauteur) continue;
    for (let x = b.x; x < b.x + b.l; x++) {
      const c = y * monde.largeur + x;
      if (monde.grille[c] === 0) monde.grille[c] = valeur;
    }
  }
}

function avancerSable(monde) {
  const { largeur, hauteur, grille, grains, alea } = monde;
  const versDroite = monde.temps % 2 === 0; // alterner évite que le sable penche toujours du même côté
  for (let y = hauteur - 2; y >= 0; y--) {
    for (let n = 0; n < largeur; n++) {
      const x = versDroite ? n : largeur - 1 - n;
      const k = grille[y * largeur + x];
      if (k <= 0) continue;
      const cote = alea() < 0.5 ? -1 : 1;
      for (const dx of [0, cote, -cote]) {
        const nx = x + dx;
        if (nx < 0 || nx >= largeur) continue;
        const cible = (y + 1) * largeur + nx;
        if (grille[cible] !== 0) continue;
        grille[cible] = k;
        grille[y * largeur + x] = 0;
        grains[k - 1].x = nx;
        grains[k - 1].y = y + 1;
        break;
      }
    }
  }
}

function rapprocher(p) {
  for (const [a, cible] of [['x', 'hx'], ['y', 'hy']]) {
    const d = p[cible] - p[a];
    p[a] = Math.abs(d) <= 1 ? p[cible] : p[a] + Math.sign(d) * Math.max(1, Math.abs(d) * 0.2);
  }
  if (p.x === p.hx && p.y === p.hy) p.etat = 'place';
}

function avancerRetours(monde) {
  for (const g of monde.grains) if (g.etat === 'retour') rapprocher(g);
  for (const b of monde.briques) if (b.etat === 'retour') rapprocher(b);
}

function retirerRepares(monde) {
  const termines = new Set(monde.briques.map((b) => b.id));
  for (const b of monde.briques) if (b.etat !== 'place' && b.etat !== 'brisee') termines.delete(b.id);
  for (const g of monde.grains) if (g.etat !== 'place') termines.delete(g.id);
  if (termines.size === 0) return [];
  monde.briques = monde.briques.filter((b) => !termines.has(b.id));
  monde.grains = monde.grains.filter((g) => !termines.has(g.id));
  reconstruireGrille(monde);
  return [...termines];
}

/** Les indices changent après un retrait : on refait la grille. */
function reconstruireGrille(monde) {
  monde.grille.fill(0);
  monde.grains.forEach((g, k) => {
    if (g.etat === 'sable') monde.grille[g.y * monde.largeur + g.x] = k + 1;
  });
  monde.briques.forEach((b, i) => {
    if (b.etat === 'chute' || b.etat === 'pose') marquerBrique(monde, b, -i - 1);
  });
}

/**
 * Écarte les briques d'un élément qui n'ont aucune cellule visible (ex. vide autour d'un titre) :
 * elles ne tombent pas et comptent comme cassées.
 * @returns {number} nombre de briques écartées
 */
export function ecarterVides(monde, id, garder) {
  let n = 0;
  for (const b of monde.briques) {
    if (b.id !== id || b.etat !== 'attente') continue;
    let vide = true;
    for (let dy = 0; dy < b.h && vide; dy++) for (let dx = 0; dx < b.l && vide; dx++) vide = !garder(id, b.sx + dx, b.sy + dy);
    if (vide) {
      b.etat = 'brisee';
      n++;
    }
  }
  return n;
}

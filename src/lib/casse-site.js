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
 *
 * Performance (des centaines de milliers de particules) :
 * - les données qui bougent (position, vitesse, état…) sont dans des tableaux typés contigus, indexés
 *   par le numéro de la particule ; `monde.grains[k]` n'est qu'une vue pratique (getters) sur ces tableaux ;
 * - un pas ne touche que ce qui bouge : `actifs` (en vol ou en retour), `file` (l'onde : qui part à quel pas),
 *   `remue` (lignes de sable où quelque chose a pu bouger) ;
 * - `teinte` : la couleur de chaque cellule de sable, prête à être recopiée telle quelle à l'écran ;
 * - `casses` : le poids, tenu à jour à chaque changement d'état.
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

const [ATTENTE, VOL, SABLE, RETOUR, PLACE] = [0, 1, 2, 3, 4];
/** Codes d'état dans `monde.ETAT` des particules qui bougent (à dessiner une par une). */
export const ETAT_VOL = VOL;
export const ETAT_RETOUR = RETOUR;
const ETATS = ['attente', 'vol', 'sable', 'retour', 'place'];
/** Tableaux typés d'une particule : nom → type. */
const CHAMPS = { X: Float32Array, Y: Float32Array, VX: Float32Array, VY: Float32Array, HX: Int32Array, HY: Int32Array, DELAI: Int32Array, ETAT: Uint8Array, COULEUR: Uint32Array };

/** Vue d'une particule sur les tableaux du monde (pour les tests et l'affichage, pas pour les boucles chaudes). */
class Particule {
  constructor(monde, k, id, sx, sy) {
    Object.assign(this, { monde, k, id, sx, sy });
  }

  get x() { return this.monde.X[this.k]; }
  get y() { return this.monde.Y[this.k]; }
  get vy() { return this.monde.VY[this.k]; }
  get hx() { return this.monde.HX[this.k]; }
  get delai() { return this.monde.DELAI[this.k]; }
  get etat() { return ETATS[this.monde.ETAT[this.k]]; }
}

/**
 * @param {number} largeur en cellules
 * @param {number} hauteur en cellules
 * @param {() => number} [alea] remplaçable dans les tests
 */
export function creerMonde(largeur, hauteur, alea = Math.random) {
  const monde = {
    largeur,
    hauteur,
    alea,
    temps: 0,
    /** 0 = vide, k > 0 = particule de sable d'indice k-1. */
    grille: new Int32Array(largeur * hauteur),
    /** Couleur du sable de chaque cellule (0 = vide). */
    teinte: new Uint32Array(largeur * hauteur),
    /** Nombre de grains par ligne : on saute les lignes vides. */
    lignes: new Int32Array(hauteur),
    /** 1 = une ligne de sable à vérifier au prochain pas. */
    remue: new Uint8Array(hauteur),
    /** Vues des particules (même ordre que les tableaux typés). */
    grains: [],
    /** Indices des particules en vol ou en retour. */
    actifs: [],
    /** Presque tout bouge : chaque pas parcourt toutes les particules au lieu de la liste `actifs`. */
    balayage: false,
    /** pas → indices des particules en attente qui partent à ce pas. */
    file: new Map(),
    /** Poids : nombre de particules cassées (sable + vol). */
    casses: 0,
    /** Première ligne du sol : le bas de l'écran visible, qui suit le défilement. */
    sol: hauteur,
    /** Plus haute ligne de sable de chaque colonne (hauteur = colonne vide) : au-dessus, on vole sans rien heurter. */
    sommet: new Int32Array(largeur).fill(hauteur),
    /** Plus haute ligne de sable de tout le monde (test rapide avant de regarder colonne par colonne). */
    haut: hauteur,
    /** id d'élément → nombre de particules pas encore revenues à leur place. */
    restants: new Map(),
    capacite: 0,
  };
  agrandir(monde, 1024);
  return monde;
}

/** Fait de la place dans les tableaux typés (taille doublée, contenu recopié). */
function agrandir(monde, besoin) {
  if (besoin <= monde.capacite) return;
  const capacite = Math.max(besoin, monde.capacite * 2);
  for (const [nom, Type] of Object.entries(CHAMPS)) {
    const t = new Type(capacite);
    if (monde[nom]) t.set(monde[nom]);
    monde[nom] = t;
  }
  monde.capacite = capacite;
}

/**
 * Place le sol (en lignes) : le bas de l'écran visible. Le sable au-dessus y tombe ;
 * celui qui est plus bas dans la page reste figé jusqu'à ce qu'on y redescende.
 */
export function definirSol(monde, ligne) {
  const ancien = monde.sol;
  monde.sol = Math.max(1, Math.min(monde.hauteur, Math.round(ligne)));
  // Le sol descend : le sable des lignes qui étaient au sol (ou dessous, figé) doit être revérifié.
  for (let y = Math.max(0, ancien - 1); y < monde.sol; y++) if (monde.lignes[y]) monde.remue[y] = 1;
}

/** Range une particule en attente dans la file, au pas où elle doit partir. */
function programmer(monde, k) {
  const pas = Math.max(monde.DELAI[k], monde.temps + 1);
  const groupe = monde.file.get(pas);
  if (groupe) groupe.push(k);
  else monde.file.set(pas, [k]);
}

/** Donne à la particule une vitesse qui l'éloigne du point `depuis`, un peu vers le haut. */
function propulser(monde, k, depuis, force) {
  const { alea } = monde;
  const dx = monde.X[k] - depuis.x;
  const dy = monde.Y[k] - depuis.y;
  const d = Math.hypot(dx, dy) || 1;
  monde.VX[k] = (dx / d) * force + (alea() - 0.5) * 1.5;
  monde.VY[k] = (dy / d) * force - alea() * 3;
}

/** Programme le départ en onde depuis `impact`. */
function lancerOnde(monde, k, impact) {
  monde.ETAT[k] = ATTENTE;
  monde.DELAI[k] = monde.temps + Math.floor(Math.hypot(monde.X[k] - impact.x, monde.Y[k] - impact.y) * ONDE);
  propulser(monde, k, impact, 1 + monde.alea() * 3);
  programmer(monde, k);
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
  agrandir(monde, monde.grains.length + Math.max(0, rect.l * rect.h));
  for (let y = Math.max(0, rect.y); y < Math.min(monde.hauteur, rect.y + rect.h); y++) {
    for (let x = Math.max(0, rect.x); x < Math.min(monde.largeur, rect.x + rect.l); x++) {
      const sx = x - rect.x;
      const sy = y - rect.y;
      if (!visible(sx, sy)) continue;
      const k = monde.grains.length;
      monde.grains.push(new Particule(monde, k, id, sx, sy));
      monde.X[k] = monde.HX[k] = x;
      monde.Y[k] = monde.HY[k] = y;
      monde.COULEUR[k] = 0;
      lancerOnde(monde, k, impact);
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
    if (g.id !== id || monde.ETAT[g.k] !== PLACE) continue;
    lancerOnde(monde, g.k, impact);
    n++;
  }
  if (n) monde.restants.set(id, monde.restants.get(id) + n);
  return n;
}

const dans = (monde, k, cx, cy, rayon) => (monde.X[k] - cx) ** 2 + (monde.Y[k] - cy) ** 2 <= rayon ** 2;

/**
 * Coup de marteau : les particules proches encore accrochées (ou déjà restaurées) se détachent tout de suite,
 * le sable proche est soufflé en l'air.
 * @returns {number} nombre de particules touchées (0 = coup dans le vide)
 */
export function frapper(monde, cx, cy, rayon) {
  const { ETAT } = monde;
  let n = 0;
  for (let k = 0; k < monde.grains.length; k++) {
    const etat = ETAT[k];
    if (etat === VOL || etat === RETOUR || !dans(monde, k, cx, cy, rayon)) continue;
    if (etat === SABLE) {
      enlever(monde, k);
      ETAT[k] = VOL;
      monde.actifs.push(k);
    } else {
      if (etat === PLACE) { // déjà restaurée : elle se détache de nouveau
        ETAT[k] = ATTENTE;
        const id = monde.grains[k].id;
        monde.restants.set(id, monde.restants.get(id) + 1);
      }
      monde.DELAI[k] = monde.temps;
      programmer(monde, k);
    }
    propulser(monde, k, { x: cx, y: cy }, 2 + monde.alea() * 4);
    n++;
  }
  return n;
}

/** Renvoie une particule (sable ou vol) vers sa place. */
function renvoyer(monde, k) {
  if (monde.ETAT[k] === SABLE) {
    enlever(monde, k);
    monde.actifs.push(k);
  }
  monde.ETAT[k] = RETOUR;
  monde.casses--;
}

/**
 * Outil « restaurer » : les particules dans le rayon repartent vers leur place.
 * @returns {number} nombre de particules renvoyées
 */
export function restaurer(monde, cx, cy, rayon) {
  const { ETAT } = monde;
  let n = 0;
  if (!Number.isFinite(rayon)) {
    for (let k = 0; k < monde.grains.length; k++) {
      if (ETAT[k] !== SABLE && ETAT[k] !== VOL) continue;
      renvoyer(monde, k);
      n++;
    }
    return n;
  }
  // Pinceau : seulement les cellules du disque (le sable) et les particules en vol.
  const { largeur, hauteur, grille } = monde;
  for (let y = Math.max(0, Math.ceil(cy - rayon)); y <= Math.min(hauteur - 1, Math.floor(cy + rayon)); y++) {
    for (let x = Math.max(0, Math.ceil(cx - rayon)); x <= Math.min(largeur - 1, Math.floor(cx + rayon)); x++) {
      const k = grille[y * largeur + x] - 1;
      if (k < 0 || !dans(monde, k, cx, cy, rayon)) continue;
      renvoyer(monde, k);
      n++;
    }
  }
  const enVol = monde.balayage ? monde.grains.keys() : monde.actifs;
  for (const k of enVol) {
    if (ETAT[k] !== VOL || !dans(monde, k, cx, cy, rayon)) continue;
    renvoyer(monde, k);
    n++;
  }
  return n;
}

/** Poids des débris : nombre de particules cassées (au sol ou en vol), qu'elles soient à l'écran ou non. */
export function charge(monde) {
  return monde.casses;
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
  for (let k = 0; k < monde.grains.length; k++) if (monde.ETAT[k] === ATTENTE) arriver(monde, k, null);
  return restaurer(monde, 0, 0, Infinity);
}

/**
 * Avance le monde d'un pas.
 * @returns {{ partis: object[], arrives: object[], repares: string[] }} particules qui ont quitté /
 *   retrouvé leur place pendant ce pas, et éléments entièrement réparés (déjà retirés du monde)
 */
export function avancer(monde) {
  monde.temps++;
  const { ETAT, grains } = monde;
  const evenements = { partis: [], arrives: [], repares: [] };
  monde.haut = monde.sommet.reduce((a, b) => Math.min(a, b), monde.hauteur);
  // L'onde : les particules dont c'est le tour se détachent.
  const depart = monde.file.get(monde.temps);
  if (depart) {
    monde.file.delete(monde.temps);
    for (const k of depart) {
      if (ETAT[k] !== ATTENTE || monde.DELAI[k] > monde.temps) continue; // rentrée ou reprogrammée entre-temps
      ETAT[k] = VOL;
      monde.casses++;
      monde.actifs.push(k);
      evenements.partis.push(grains[k]);
    }
  }
  const actifs = monde.actifs;
  monde.actifs = [];
  if (monde.balayage || actifs.length > grains.length / 4) {
    // Presque tout bouge (Tout casser) : on parcourt les tableaux dans l'ordre, sans tenir de liste…
    const encore = balayer(monde, evenements.arrives);
    monde.balayage = encore > grains.length / 4;
    // … et on ne refait la liste des actives que quand il en reste peu.
    if (!monde.balayage) for (let k = 0; k < grains.length; k++) if (ETAT[k] === VOL || ETAT[k] === RETOUR) monde.actifs.push(k);
  } else {
    for (const k of actifs) if (bouger(monde, k, evenements.arrives)) monde.actifs.push(k);
  }
  coulerSable(monde);
  for (const [id, reste] of monde.restants) if (reste === 0) evenements.repares.push(id);
  if (evenements.repares.length) retirer(monde, new Set(evenements.repares));
  return evenements;
}

/**
 * Fait bouger toutes les particules. La chute libre (le cas de loin le plus courant) est faite ici même,
 * sans appel de fonction ; le reste passe par `bouger`. Renvoie le nombre de particules qui bougent encore.
 */
function balayer(monde, arrives) {
  const { ETAT, X, Y, VX, VY, sol } = monde;
  const n = monde.grains.length;
  const bord = monde.largeur - 1;
  let encore = 0;
  for (let k = 0; k < n; k++) {
    const etat = ETAT[k];
    if (etat === VOL) {
      const y = Y[k];
      const vy = Math.min(VY[k] + GRAVITE, VITESSE_MAX);
      const x = X[k] + VX[k];
      // Même test que la voie libre de `voler` : rien à heurter sur tout le trajet.
      const ligne = Math.round(vy > 0 ? y + vy : y) + 1;
      if (y < sol && x >= 0 && x <= bord && (ligne < monde.haut ? ligne < sol : voieLibre(monde, X[k], x, ligne))) {
        VY[k] = vy;
        X[k] = x;
        Y[k] = y + vy < 0 ? 0 : y + vy;
        encore++;
        continue;
      }
    } else if (etat !== RETOUR) continue;
    encore += bouger(monde, k, arrives);
  }
  return encore;
}

/** Fait bouger une particule ; renvoie 1 si elle bouge encore après ce pas. */
function bouger(monde, k, arrives) {
  const etat = monde.ETAT[k];
  if (etat === VOL) voler(monde, k);
  else if (etat === RETOUR) rentrer(monde, k, arrives);
  else return 0;
  const apres = monde.ETAT[k];
  return apres === VOL || apres === RETOUR ? 1 : 0;
}

/** Rien à heurter jusqu'à la ligne `ligne` dans les colonnes parcourues de x0 à x1 (ni sable, ni sol) ? */
function voieLibre(monde, x0, x1, ligne) {
  if (ligne >= monde.sol) return false;
  if (ligne < monde.haut) return true; // au-dessus de tout le sable
  const { sommet } = monde;
  const fin = Math.round(Math.max(x0, x1));
  for (let c = Math.round(Math.min(x0, x1)); c <= fin; c++) if (ligne >= sommet[c]) return false;
  return true;
}

function voler(monde, k) {
  const { largeur, grille, sol, X, Y, VX, VY } = monde;
  if (Y[k] >= sol) return atterrir(monde, k); // sous le sol (on a remonté la page) : elle se pose là
  const vy = (VY[k] = Math.min(VY[k] + GRAVITE, VITESSE_MAX));
  const cibleX = X[k] + VX[k];
  if (cibleX < 0 || cibleX > largeur - 1) VX[k] *= -0.5; // rebond sur le bord de l'écran
  // Voie libre (tout le trajet au-dessus du sable et du sol) : un seul saut, sans détection.
  if (voieLibre(monde, X[k], Math.min(Math.max(cibleX, 0), largeur - 1), Math.round(Math.max(Y[k], Y[k] + vy)) + 1)) {
    X[k] = Math.min(Math.max(cibleX, 0), largeur - 1);
    Y[k] = Math.max(0, Y[k] + vy);
    return;
  }
  // Sinon, pas d'une cellule au plus : une particule rapide ne traverse pas le sable.
  const pas = Math.max(1, Math.ceil(Math.max(Math.abs(VX[k]), Math.abs(vy))));
  for (let i = 0; i < pas; i++) {
    let x = Math.min(Math.max(X[k] + VX[k] / pas, 0), largeur - 1);
    const y = Math.max(0, Y[k] + vy / pas);
    const cy = Math.round(y);
    if (cy >= sol) break;
    if (grille[cy * largeur + Math.round(x)] !== 0) {
      // Choc de côté contre du sable : la particule perd sa vitesse horizontale et glisse le long.
      if (VX[k] === 0) break;
      VX[k] = 0;
      x = X[k];
      if (grille[cy * largeur + Math.round(x)] !== 0) break;
    }
    X[k] = x;
    Y[k] = y;
  }
  const cx = Math.round(X[k]);
  const cy = Math.round(Y[k]);
  const appui = cy + 1 >= sol || grille[(cy + 1) * largeur + cx] !== 0;
  if (vy >= 0 && appui) atterrir(monde, k);
}

/** La particule se pose dans la grille (case occupée : sur le haut de la colonne), puis dévale la pente. */
function atterrir(monde, k) {
  const x = Math.round(monde.X[k]);
  let y = Math.min(Math.round(monde.Y[k]), monde.hauteur - 1);
  if (monde.grille[y * monde.largeur + x] !== 0) y = monde.sommet[x] - 1;
  if (y < 0) {
    monde.ETAT[k] = RETOUR; // plus de place sur l'écran : elle rentre chez elle
    monde.casses--;
    return;
  }
  rouler(monde, k, x, y);
  monde.VX[k] = 0;
  monde.VY[k] = 0;
  monde.ETAT[k] = SABLE;
  poser(monde, k);
}

/**
 * Un grain qui tombe sur une pente ne s'arrête pas net : il roule en diagonale tant qu'il y a de la place.
 * Sans ça, une pluie dense s'empile en colonnes à bords verticaux (pas réaliste). Place le grain en (x, y) final.
 */
function rouler(monde, k, x, y) {
  const { largeur, grille, sol, alea } = monde;
  for (let i = 0; i < ROULADE && y + 1 < sol; i++) {
    const dessous = (y + 1) * largeur;
    if (grille[dessous + x] === 0) break; // dans le vide : le sable le fera tomber au pas suivant
    const gauche = x > 0 && grille[dessous + x - 1] === 0 && grille[y * largeur + x - 1] === 0;
    const droite = x < largeur - 1 && grille[dessous + x + 1] === 0 && grille[y * largeur + x + 1] === 0;
    if (!gauche && !droite) break;
    x += gauche && droite ? (alea() < 0.5 ? -1 : 1) : gauche ? -1 : 1;
    y++;
  }
  monde.X[k] = x;
  monde.Y[k] = y;
}

function poser(monde, k) {
  const y = monde.Y[k];
  const i = y * monde.largeur + monde.X[k];
  monde.grille[i] = k + 1;
  monde.teinte[i] = monde.COULEUR[k];
  monde.lignes[y]++;
  monde.remue[y] = 1;
  if (y < monde.sommet[monde.X[k]]) monde.sommet[monde.X[k]] = y;
  if (y < monde.haut) monde.haut = y;
}

/** La cellule (x, y) vient d'être vidée : si c'était le haut de la colonne, on cherche le nouveau haut. */
function vider(monde, x, y) {
  const { sommet, grille, largeur, hauteur } = monde;
  if (sommet[x] !== y) return;
  let h = y + 1;
  while (h < hauteur && grille[h * largeur + x] === 0) h++;
  sommet[x] = h;
}

function enlever(monde, k) {
  const y = monde.Y[k];
  const i = y * monde.largeur + monde.X[k];
  monde.grille[i] = 0;
  monde.teinte[i] = 0;
  monde.lignes[y]--;
  vider(monde, monde.X[k], y);
  if (y > 0) monde.remue[y - 1] = 1; // le sable du dessus a peut-être perdu son appui
}

function coulerSable(monde) {
  const { largeur, grille, teinte, lignes, remue, alea, X, Y, VX, VY, ETAT, actifs } = monde;
  const versDroite = monde.temps % 2 === 0; // alterner évite que le sable penche toujours du même côté
  // Le sable sous le sol (partie de la page au-dessous de l'écran) reste figé.
  for (let y = Math.min(monde.sol, monde.hauteur) - 2; y >= 0; y--) {
    if (remue[y] === 0) continue; // rien n'a bougé autour : ligne stable
    remue[y] = 0;
    if (lignes[y] === 0) continue;
    const ligne = y * largeur;
    const dessous = ligne + largeur;
    let bouge = false;
    for (let n = 0; n < largeur; n++) {
      const x = versDroite ? n : largeur - 1 - n;
      const k = grille[ligne + x] - 1;
      if (k < 0) continue;
      if (grille[dessous + x] === 0) {
        // Plus rien dessous (ex. le sol est descendu) : le grain tombe en chute libre. Les lignes vont du bas
        // vers le haut, donc toute la colonne part dans le même pas (sinon le tas se vide par le dessous
        // et reste suspendu en falaise) ; chaque grain a sa propre vitesse : le tas se disperse en tombant.
        grille[ligne + x] = 0;
        teinte[ligne + x] = 0;
        lignes[y]--;
        vider(monde, x, y);
        ETAT[k] = VOL;
        VX[k] = (alea() - 0.5) * 0.8;
        VY[k] = alea() * 2;
        actifs.push(k);
        bouge = true;
        continue;
      }
      const gauche = x > 0 && grille[dessous + x - 1] === 0;
      const droite = x < largeur - 1 && grille[dessous + x + 1] === 0;
      if (!gauche && !droite) continue; // grain stable : rien à calculer
      const nx = gauche && droite ? x + (alea() < 0.5 ? -1 : 1) : x + (gauche ? -1 : 1);
      grille[dessous + nx] = k + 1;
      teinte[dessous + nx] = teinte[ligne + x];
      grille[ligne + x] = 0;
      teinte[ligne + x] = 0;
      lignes[y]--;
      lignes[y + 1]++;
      if (y + 1 < monde.sommet[nx]) monde.sommet[nx] = y + 1; // (haut inchangé : y est déjà du sable)
      vider(monde, x, y);
      X[k] = nx;
      Y[k] = y + 1;
      bouge = true;
    }
    if (bouge) {
      remue[y + 1] = 1; // les grains arrivés dessous continuent peut-être de glisser
      if (y > 0) remue[y - 1] = 1; // ceux du dessus ont peut-être perdu leur appui
    }
  }
}

function rentrer(monde, k, arrives) {
  const { X, Y, HX, HY } = monde;
  const dx = HX[k] - X[k];
  const dy = HY[k] - Y[k];
  X[k] = Math.abs(dx) <= 1 ? HX[k] : X[k] + Math.sign(dx) * Math.max(1, Math.abs(dx) * 0.15);
  Y[k] = Math.abs(dy) <= 1 ? HY[k] : Y[k] + Math.sign(dy) * Math.max(1, Math.abs(dy) * 0.15);
  if (X[k] === HX[k] && Y[k] === HY[k]) arriver(monde, k, arrives);
}

function arriver(monde, k, arrives) {
  monde.ETAT[k] = PLACE;
  const g = monde.grains[k];
  monde.restants.set(g.id, monde.restants.get(g.id) - 1);
  arrives?.push(g);
}

/** Retire les éléments réparés : on tasse les tableaux (les indices changent), puis on refait la grille. */
function retirer(monde, ids) {
  for (const id of ids) monde.restants.delete(id);
  let j = 0;
  for (let k = 0; k < monde.grains.length; k++) {
    const g = monde.grains[k];
    if (ids.has(g.id)) continue;
    if (j !== k) for (const nom of Object.keys(CHAMPS)) monde[nom][j] = monde[nom][k];
    g.k = j;
    monde.grains[j++] = g;
  }
  monde.grains.length = j;
  monde.grille.fill(0);
  monde.teinte.fill(0);
  monde.lignes.fill(0);
  monde.sommet.fill(monde.hauteur);
  monde.actifs = [];
  monde.file = new Map();
  for (let k = 0; k < j; k++) {
    const etat = monde.ETAT[k];
    if (etat === SABLE) poser(monde, k);
    else if (etat === VOL || etat === RETOUR) monde.actifs.push(k);
    else if (etat === ATTENTE) programmer(monde, k);
  }
  monde.remue.fill(1);
}

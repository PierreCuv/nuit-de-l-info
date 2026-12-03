import { el } from '../lib/dom.js';
import { creerMonde, definirSol, desintegrer, recasser, frapper, restaurer, toutRestaurer, avancer, charge, enfoncement, ETAT_VOL, ETAT_RETOUR } from '../lib/casse-site.js';
import { photographier, photographierPseudo, boitePseudo, peint, couleursParCellule } from './casse-site-photo.js';
import '../styles/casse-site.css';

/** Taille d'une particule, en pixels CSS. */
const CELLULE = 2;
/** Rayons d'action des outils, en cellules. */
const RAYON_MARTEAU = 8;
const RAYON_RESTAURER = 14;
/** La physique avance à 60 pas par seconde, quelle que soit la fréquence de l'écran. */
const PAS_MS = 1000 / 60;
/** La page qui s'enfonce sous le poids accélère comme une chute (px par pas²), jusqu'à une vitesse max (px par pas). */
const ACCEL_POIDS = 2;
const VITESSE_POIDS_MAX = 160;
/**
 * Budget mémoire (défi Red Bull ≤ 300 Mo) : ~190 octets par particule (mesuré), donc 600 000 ≈ 115 Mo.
 * Au-delà, on ne casse plus rien tant qu'on n'a pas réparé un peu.
 */
const MAX_PARTICULES = 600_000;

const curseur = (emoji) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><text y='26' font-size='26'>${emoji}</text></svg>`)}") 6 6, crosshair`;

const NOMS = { H1: 'Le titre', H2: 'Le sous-titre', H3: 'Le sous-titre', P: 'Le paragraphe', IMG: "L'image", A: 'Le lien', BUTTON: 'Le bouton', LI: "L'étiquette" };

/**
 * Active le mode démolition par-dessus la page. On peut continuer à faire défiler la page :
 * les particules restent attachées à la page et le sol suit le bas de l'écran.
 * @param {{ retourFocus?: HTMLElement, maxParticules?: number }} [options]
 * @returns {() => void} quitte le mode : tout est réparé d'un coup
 */
export function activerCasseSite({ retourFocus, maxParticules = MAX_PARTICULES } = {}) {
  const densite = devicePixelRatio || 1;
  // Scène : la page, ou la fenêtre modale ouverte par-dessus (casino…), qui défile toute seule.
  const scene = fenetreOuverte();
  const racine = scene ?? document.body;
  const vueX = scene ? () => scene.scrollLeft : () => scrollX;
  const vueY = scene ? () => scene.scrollTop : () => scrollY;
  const defiler = (dy) => (scene ?? globalThis).scrollBy(0, dy);
  // Le monde couvre toute la scène (coordonnées de page, en cellules) ; l'écran n'en montre qu'une partie.
  const largeur = Math.ceil(innerWidth / CELLULE);
  const hauteur = Math.ceil((scene ? innerHeight + scene.scrollHeight : Math.max(document.documentElement.scrollHeight, innerHeight)) / CELLULE);
  const vueL = largeur;
  const vueH = Math.ceil(innerHeight / CELLULE) + 1;
  const monde = creerMonde(largeur, hauteur);
  /**
   * Éléments cassés, positions en px de page. `source` = photo intacte, `masque` = ce qui en reste
   * (on y efface chaque particule qui part, on la redessine quand elle revient).
   * `cote` = 'before' / 'after' pour un pseudo-élément cassé seul (ex. le trait de la frise).
   * @type {Map<string, { noeud: HTMLElement, cote?: string, x: number, y: number, source: HTMLCanvasElement, masque: HTMLCanvasElement, alpha: HTMLCanvasElement, ctxAlpha: CanvasRenderingContext2D, trous: ImageData, l: number, sale: boolean }>}
   */
  const elements = new Map();
  let outil = 'marteau';
  let suivant = 0;
  let boucle = 0;

  const toile = el('canvas', { class: 'casse-site-toile', 'aria-hidden': 'true' });
  toile.width = Math.round(innerWidth * densite);
  toile.height = Math.round(innerHeight * densite);
  const ctx = toile.getContext('2d');
  // Les particules visibles : 1 pixel par cellule, agrandi sans lissage au dessin.
  const calque = el('canvas');
  calque.width = vueL;
  calque.height = vueH;
  const ctxCalque = calque.getContext('2d');
  const imageCalque = ctxCalque.createImageData(vueL, vueH);
  const pixelsCalque = new Uint32Array(imageCalque.data.buffer);

  const annonce = el('p', { class: 'casse-site-annonce', 'aria-live': 'polite' }, 'Mode démolition : frappe le musée avec le marteau.');
  const boutons = {
    marteau: el('button', { type: 'button', 'aria-pressed': 'true' }, '🔨 Marteau'),
    restaurer: el('button', { type: 'button', 'aria-pressed': 'false' }, '✨ Restaurer'),
    hasard: el('button', { type: 'button' }, '🎲 Casser au hasard'),
    tout: el('button', { type: 'button' }, '💥 Tout casser'),
    reparer: el('button', { type: 'button' }, '🧱 Tout réparer'),
    quitter: el('button', { type: 'button' }, '✖ Quitter'),
  };
  const barre = el('div', { class: 'casse-site-barre', role: 'toolbar', 'aria-label': 'Outils de démolition' }, ...Object.values(boutons), annonce);
  // Dans une fenêtre modale, le jeu se met au-dessus d'elle (couche du dessus, en « popover »)
  // tout en restant dedans : le reste de la page est inerte, pas lui.
  const couche = scene ? el('div', { class: 'casse-site-couche', popover: 'manual' }, toile, barre) : null;

  /** Montre / cache un élément ou un pseudo-élément cassé ('' = rendu à la page tel quel). */
  const touches = new Map(); // nœud touché -> ses pseudo-éléments cachés
  function voir(noeud, cote, etat) {
    if (!touches.has(noeud)) touches.set(noeud, new Set());
    if (cote) {
      const caches = touches.get(noeud);
      if (etat === 'cache') caches.add(cote);
      else caches.delete(cote);
      const liste = [...caches].join(' ');
      if (liste) noeud.dataset.casseCache = liste;
      else delete noeud.dataset.casseCache;
    } else {
      // 'visible' explicite : un morceau réparé se voit même si son conteneur est encore cassé.
      noeud.style.visibility = { cache: 'hidden', vu: 'visible' }[etat] ?? '';
    }
  }
  function toutRendre() {
    for (const noeud of touches.keys()) {
      noeud.style.visibility = '';
      delete noeud.dataset.casseCache;
    }
    touches.clear();
  }

  function choisirOutil(nom) {
    outil = nom;
    boutons.marteau.setAttribute('aria-pressed', String(nom === 'marteau'));
    boutons.restaurer.setAttribute('aria-pressed', String(nom === 'restaurer'));
    toile.style.cursor = curseur(nom === 'marteau' ? '🔨' : '✨');
    // Au doigt : on peut défiler avec le marteau ; avec la baguette, glisser restaure.
    toile.style.touchAction = nom === 'marteau' ? 'pan-y' : 'none';
  }

  const ignore = (noeud) => noeud.closest('.casse-site-couche, .casse-site-barre, .casse-site-toile, [data-casse-site-ignorer]');
  const aLEcran = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const ecran = innerWidth * innerHeight;

  /** Cassable : visible, pas une pièce du jeu, et pas plus grand que `part` de l'écran (pas toute la page d'un bloc). */
  function cassable(noeud, part = 0.4) {
    if (!(noeud instanceof HTMLElement) || noeud === document.body || noeud === document.documentElement) return false;
    if (ignore(noeud) || getComputedStyle(noeud).visibility === 'hidden') return false;
    const r = noeud.getBoundingClientRect();
    return r.width >= CELLULE && r.height >= CELLULE && r.width * r.height < ecran * part;
  }

  /** Pseudo-élément peint encore visible (son hôte n'est pas déjà cassé). */
  function pseudoCassable(noeud, cote) {
    if (ignore(noeud) || touches.get(noeud)?.has(cote) || getComputedStyle(noeud).visibility === 'hidden') return null;
    return boitePseudo(noeud, cote);
  }

  /**
   * Désintègre un élément du DOM (ou un de ses pseudo-éléments) à partir du point d'impact (en cellules de page).
   * @param {'before' | 'after'} [cote]
   * @returns {number} nombre de particules créées
   */
  function casser(noeud, impact, cote) {
    if (monde.grains.length >= maxParticules) return 0;
    const r = cote ? boitePseudo(noeud, cote) : noeud.getBoundingClientRect();
    const [gauche, haut] = [r.left + vueX(), r.top + vueY()]; // coordonnées de page
    const rect = {
      x: Math.floor(gauche / CELLULE), y: Math.floor(haut / CELLULE),
      l: Math.ceil((gauche + r.width) / CELLULE) - Math.floor(gauche / CELLULE),
      h: Math.ceil((haut + r.height) / CELLULE) - Math.floor(haut / CELLULE),
    };
    const page = { x: rect.x * CELLULE, y: rect.y * CELLULE };
    const zone = { x: page.x - vueX(), y: page.y - vueY(), l: rect.l * CELLULE, h: rect.h * CELLULE };
    // La fenêtre du casino garde son fond (c'est sa « page ») ; ailleurs, un fond couleur de page ne fait pas de sable.
    const source = cote ? photographierPseudo(noeud, cote, zone, densite) : photographier(noeud, zone, densite, noeud === scene);
    const couleurs = couleursParCellule(source, rect.l, rect.h, CELLULE * densite);
    const id = `e${suivant++}`;
    const premier = monde.grains.length;
    const n = desintegrer(monde, id, rect, impact, (sx, sy) => couleurs[sy * rect.l + sx] !== 0);
    if (n === 0) return 0;
    // Chaque grain garde sa couleur : le dessin n'a plus à chercher son élément.
    for (let k = premier; k < monde.grains.length; k++) {
      const g = monde.grains[k];
      monde.COULEUR[k] = couleurs[g.sy * rect.l + g.sx];
    }
    // Masque à la résolution des cellules (1 octet par particule) : opaque = particule encore en place.
    const alpha = el('canvas');
    alpha.width = rect.l;
    alpha.height = rect.h;
    const ctxAlpha = alpha.getContext('2d');
    const trous = ctxAlpha.createImageData(rect.l, rect.h);
    // Seules les cellules qui ont une particule restent visibles : les pixels trop pâles pour en faire
    // une (bords anticrénelés, contours des lettres) disparaissent avec l'élément au lieu de traîner.
    for (let i = 0; i < rect.l * rect.h; i++) trous.data[i * 4 + 3] = couleurs[i] === 0 ? 0 : 255;
    const masque = el('canvas'); // image affichée = source découpée par le masque
    masque.width = source.width;
    masque.height = source.height;
    elements.set(id, { noeud, cote, ...page, source, masque, alpha, ctxAlpha, trous, l: rect.l, sale: true });
    voir(noeud, cote, 'cache');
    annonce.textContent = `${cote ? 'Le décor' : NOMS[noeud.tagName] ?? "L'élément"} part en poussière : ${n} particules !`;
    return n;
  }

  const enCellules = (ev) => ({ x: (ev.clientX + vueX()) / CELLULE, y: (ev.clientY + vueY()) / CELLULE });
  const centreEcran = () => ({ x: (vueX() + innerWidth / 2) / CELLULE, y: (vueY() + innerHeight / 2) / CELLULE });

  function coupDeMarteau(ev) {
    const p = enCellules(ev);
    if (frapper(monde, p.x, p.y, RAYON_MARTEAU)) return;
    const devant = couche ?? toile;
    devant.style.pointerEvents = 'none';
    const cible = document.elementFromPoint(ev.clientX, ev.clientY);
    devant.style.pointerEvents = '';
    if (cassable(cible)) return casser(cible, p);
    // Trop grand pour être cassé d'un bloc (ex. la frise) : on casse son décor peint sous le marteau (son trait).
    for (let n = cible; n instanceof HTMLElement; n = n.parentElement) {
      for (const cote of ['before', 'after']) {
        const b = pseudoCassable(n, cote);
        if (b && ev.clientX >= b.left - 4 && ev.clientX <= b.right + 4 && ev.clientY >= b.top && ev.clientY <= b.bottom) return casser(n, p, cote);
      }
    }
  }

  function coupDeBaguette(ev) {
    const p = enCellules(ev);
    const n = restaurer(monde, p.x, p.y, RAYON_RESTAURER);
    if (n) annonce.textContent = `${n} particules retournent à leur place.`;
  }

  function casserAuHasard() {
    const candidats = [...racine.querySelectorAll('*')].filter(
      (n) => !n.firstElementChild && cassable(n) && aLEcran(n.getBoundingClientRect()),
    );
    if (candidats.length === 0) {
      annonce.textContent = 'Plus rien à casser ici !';
      return;
    }
    const cible = candidats[Math.floor(Math.random() * candidats.length)];
    const r = cible.getBoundingClientRect();
    casser(cible, { x: (r.left + vueX() + r.width / 2) / CELLULE, y: (r.top + vueY() + r.height / 2) / CELLULE });
  }

  /** Les plus grands blocs cassables de toute la page (une carte entière plutôt que ses morceaux). */
  function blocsDeLaPage(noeud, blocs = []) {
    for (const enfant of noeud.children) {
      if (!(enfant instanceof HTMLElement) || ignore(enfant)) continue;
      if (cassable(enfant)) blocs.push(enfant);
      else blocsDeLaPage(enfant, blocs);
    }
    return blocs;
  }

  function toutCasser() {
    // Une seule onde, partie du centre de l'écran : ce qui est loin (bas de page) part en dernier.
    const impact = centreEcran();
    let n = 0;
    // Les éléments déjà cassés puis à moitié restaurés repartent aussi.
    for (const id of elements.keys()) n += recasser(monde, id, impact);
    // Du plus proche au plus loin : si le budget de particules est atteint, c'est le bas de page qui tient bon.
    const distance = (bloc) => Math.abs(bloc.getBoundingClientRect().top + vueY() - impact.y * CELLULE);
    const blocs = blocsDeLaPage(racine).sort((a, b) => distance(a) - distance(b));
    for (const bloc of blocs) n += casser(bloc, impact);
    // Puis le décor : pseudo-éléments peints (trait de la frise, pastilles…), et enfin les grands
    // conteneurs qui ont leur propre fond (sections, fenêtre du casino), du plus profond au plus large.
    const tous = [...racine.querySelectorAll('*'), ...(scene ? [scene] : [])];
    for (const noeud of tous) {
      for (const cote of ['before', 'after']) if (pseudoCassable(noeud, cote)) n += casser(noeud, impact, cote);
    }
    for (const noeud of tous.reverse()) {
      if (cassable(noeud, 3) && (noeud === scene || peint(getComputedStyle(noeud)))) n += casser(noeud, impact);
    }
    const plein = monde.grains.length >= maxParticules;
    annonce.textContent = !n ? 'Plus rien à casser ici !'
      : plein ? `${n} particules ! Le musée est saturé de poussière : répare un peu pour casser le reste.`
        : `Tout le musée part en poussière : ${n} particules !`;
  }

  /** Répercute sur les masques les particules parties ou revenues. */
  // Un octet par particule qui part ou arrive ; l'image n'est recomposée qu'une fois par image (dessiner).
  function marquer(g, opaque) {
    const e = elements.get(g.id);
    e.trous.data[(g.sy * e.l + g.sx) * 4 + 3] = opaque;
    e.sale = true;
  }

  function recomposer(e) {
    e.ctxAlpha.putImageData(e.trous, 0, 0);
    const c = e.masque.getContext('2d');
    c.globalCompositeOperation = 'copy';
    c.drawImage(e.source, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.imageSmoothingEnabled = false;
    c.drawImage(e.alpha, 0, 0, e.masque.width, e.masque.height);
    c.globalCompositeOperation = 'source-over';
    e.sale = false;
  }

  function mettreAJourMasques({ partis, arrives, repares }) {
    for (const g of partis) marquer(g, 0);
    for (const g of arrives) marquer(g, 255);
    for (const id of repares) {
      const { noeud, cote } = elements.get(id);
      voir(noeud, cote, 'vu');
      elements.delete(id);
      annonce.textContent = 'Un morceau du musée est réparé.';
    }
    if (repares.length && elements.size === 0) toutRendre(); // tout est réparé : la page redevient elle-même
  }

  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    // Éléments (ce qui reste accroché) : seulement ceux à l'écran, recomposés seulement s'ils ont changé.
    for (const e of elements.values()) {
      if (e.y > vueY() + innerHeight || e.y + e.masque.height / densite < vueY()) continue;
      if (e.sale) recomposer(e);
      ctx.drawImage(e.masque, Math.round((e.x - vueX()) * densite), Math.round((e.y - vueY()) * densite));
    }
    // Le sable de la partie visible : recopié d'un bloc depuis la grille des couleurs (le monde fait la
    // largeur de l'écran, donc les lignes visibles sont contiguës).
    const y0 = Math.floor(vueY() / CELLULE);
    const visible = monde.teinte.subarray(y0 * vueL, Math.min(monde.hauteur, y0 + vueH) * vueL);
    pixelsCalque.set(visible);
    pixelsCalque.fill(0, visible.length);
    // Puis les particules en mouvement, une par une.
    const { X, Y, ETAT, COULEUR } = monde;
    const point = (k) => {
      const x = Math.round(X[k]);
      const y = Math.round(Y[k]) - y0;
      if (x >= 0 && y >= 0 && x < vueL && y < vueH) pixelsCalque[y * vueL + x] = COULEUR[k];
    };
    if (monde.balayage) {
      for (let k = 0; k < monde.grains.length; k++) if (ETAT[k] === ETAT_VOL || ETAT[k] === ETAT_RETOUR) point(k);
    } else {
      for (const k of monde.actifs) point(k);
    }
    ctxCalque.putImageData(imageCalque, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const cote = CELLULE * densite;
    ctx.drawImage(calque, Math.round(-vueX() * densite), Math.round((y0 * CELLULE - vueY()) * densite), vueL * cote, vueH * cote);
  }

  // Poids des débris : la page descend jusqu'à l'enfoncement voulu. Elle ne remonte jamais toute seule
  // (réparer allège la page, mais c'est toi qui défiles) : sinon elle se bat contre ton défilement.
  const sansAnimation = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let enfonce = 0; // px déjà descendus à cause du poids (le défilement à la main reste libre)
  let vitesseChute = 0;
  let coule = false;

  function glisser(ecart) {
    if (ecart < 1) return (vitesseChute = 0);
    if (sansAnimation) return ecart;
    vitesseChute = Math.min(vitesseChute + ACCEL_POIDS, VITESSE_POIDS_MAX, ecart);
    return vitesseChute;
  }

  function peser() {
    const cible = enfoncement(charge(monde), vueL * vueH) * innerHeight;
    if (cible > 0 && !coule) annonce.textContent = "Trop de débris : la page s'enfonce sous leur poids !";
    coule = cible > 0;
    return cible;
  }

  let precedent = 0;
  let retard = 0;
  function image(maintenant) {
    retard = Math.min(retard + (precedent ? maintenant - precedent : PAS_MS), PAS_MS * 4);
    precedent = maintenant;
    definirSol(monde, (vueY() + innerHeight) / CELLULE); // le sol suit le bas de l'écran
    const cible = peser();
    enfonce = Math.min(enfonce, cible); // allégée : la prochaine casse la refait descendre à partir d'ici
    let deplacement = 0;
    for (; retard >= PAS_MS; retard -= PAS_MS) {
      mettreAJourMasques(avancer(monde));
      deplacement += glisser(cible - enfonce - deplacement);
    }
    if (deplacement) {
      enfonce += deplacement;
      defiler(deplacement);
    }
    dessiner();
    boucle = requestAnimationFrame(image);
  }

  // Économie d'énergie et de mémoire : la boucle s'arrête quand l'onglet est caché.
  function surVisibilite() {
    cancelAnimationFrame(boucle);
    precedent = 0;
    if (!document.hidden) boucle = requestAnimationFrame(image);
  }

  const arret = new AbortController();
  const { signal } = arret;

  function quitter() {
    arret.abort();
    cancelAnimationFrame(boucle);
    toutRendre();
    toile.remove();
    barre.remove();
    couche?.remove();
    retourFocus?.focus();
  }

  toile.addEventListener('pointerdown', (ev) => {
    if (outil === 'marteau') return coupDeMarteau(ev);
    toile.setPointerCapture?.(ev.pointerId);
    coupDeBaguette(ev);
  }, { signal });
  // La baguette « Restaurer » marche aussi en glissant, comme un pinceau.
  toile.addEventListener('pointermove', (ev) => {
    if (outil === 'restaurer' && ev.buttons & 1) coupDeBaguette(ev);
  }, { signal });
  boutons.marteau.addEventListener('click', () => choisirOutil('marteau'), { signal });
  boutons.restaurer.addEventListener('click', () => choisirOutil('restaurer'), { signal });
  boutons.hasard.addEventListener('click', casserAuHasard, { signal });
  boutons.tout.addEventListener('click', toutCasser, { signal });
  boutons.reparer.addEventListener('click', () => {
    toutRestaurer(monde);
    annonce.textContent = 'Tout le musée se reconstruit…';
  }, { signal });
  boutons.quitter.addEventListener('click', quitter, { signal });
  // Échap quitte le jeu sans fermer la fenêtre modale qui est dessous.
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); quitter(); } }, { signal });
  scene?.addEventListener('cancel', (ev) => ev.preventDefault(), { signal });
  // La molette au-dessus du jeu fait défiler la fenêtre modale (sinon elle ferait défiler la page dessous).
  if (scene) toile.addEventListener('wheel', (ev) => { ev.preventDefault(); scene.scrollBy(ev.deltaX, ev.deltaY); }, { signal, passive: false });
  // La grille dépend de la largeur de l'écran. (Sur mobile, défiler change la hauteur : on l'ignore.)
  addEventListener('resize', () => { if (Math.ceil(innerWidth / CELLULE) !== largeur) quitter(); }, { signal });
  document.addEventListener('visibilitychange', surVisibilite, { signal });

  if (couche) {
    scene.append(couche);
    couche.showPopover?.();
  } else document.body.append(toile, barre);
  choisirOutil('marteau');
  boutons.marteau.focus();
  boucle = requestAnimationFrame(image);
  return quitter;
}

/** La fenêtre modale ouverte la plus haute (casino, salle…), sinon null : le jeu casse alors la page. */
function fenetreOuverte() {
  const modale = (d) => {
    try {
      return d.matches(':modal');
    } catch {
      return true; // navigateur sans :modal : une fenêtre ouverte compte comme modale
    }
  };
  return [...document.querySelectorAll('dialog[open]')].filter(modale).at(-1) ?? null;
}

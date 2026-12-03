import { el } from '../lib/dom.js';
import { creerMonde, definirSol, desintegrer, recasser, frapper, restaurer, toutRestaurer, avancer, charge, enfoncement, ETAT_VOL, ETAT_RETOUR } from '../lib/casse-site.js';
import { photographier, couleursParCellule } from './casse-site-photo.js';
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
  // Le monde couvre toute la page (coordonnées de page, en cellules) ; l'écran n'en montre qu'une partie.
  const largeur = Math.ceil(innerWidth / CELLULE);
  const hauteur = Math.ceil(Math.max(document.documentElement.scrollHeight, innerHeight) / CELLULE);
  const vueL = largeur;
  const vueH = Math.ceil(innerHeight / CELLULE) + 1;
  const monde = creerMonde(largeur, hauteur);
  /**
   * Éléments cassés, positions en px de page. `source` = photo intacte, `masque` = ce qui en reste
   * (on y efface chaque particule qui part, on la redessine quand elle revient).
   * @type {Map<string, { noeud: HTMLElement, x: number, y: number, source: HTMLCanvasElement, masque: HTMLCanvasElement, alpha: HTMLCanvasElement, ctxAlpha: CanvasRenderingContext2D, trous: ImageData, l: number, sale: boolean }>}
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

  function choisirOutil(nom) {
    outil = nom;
    boutons.marteau.setAttribute('aria-pressed', String(nom === 'marteau'));
    boutons.restaurer.setAttribute('aria-pressed', String(nom === 'restaurer'));
    toile.style.cursor = curseur(nom === 'marteau' ? '🔨' : '✨');
    // Au doigt : on peut défiler avec le marteau ; avec la baguette, glisser restaure.
    toile.style.touchAction = nom === 'marteau' ? 'pan-y' : 'none';
  }

  const ignore = (noeud) => noeud.closest('.casse-site-barre, .casse-site-toile, [data-casse-site-ignorer]');
  const aLEcran = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

  /** Fixe ou collé à l'écran (barre de progression, bouton du chatbot…) : il flotte, il ne fait pas partie de la page. */
  const flotte = (noeud) => ['fixed', 'sticky'].includes(getComputedStyle(noeud).position);
  function flottant(noeud) {
    for (let n = noeud; n && n !== document.body; n = n.parentElement) if (flotte(n)) return true;
    return false;
  }

  /** Cassable : visible, pas trop grand (pas toute la page), pas flottant et pas une pièce du jeu. */
  function cassable(noeud) {
    if (!(noeud instanceof HTMLElement) || noeud === document.body || noeud === document.documentElement) return false;
    if (ignore(noeud) || getComputedStyle(noeud).visibility === 'hidden' || flottant(noeud)) return false;
    const r = noeud.getBoundingClientRect();
    return r.width >= CELLULE && r.height >= CELLULE && r.width * r.height < innerWidth * innerHeight * 0.4;
  }

  /**
   * Désintègre un élément du DOM à partir du point d'impact (en cellules de page).
   * @returns {number} nombre de particules créées
   */
  function casser(noeud, impact) {
    if (monde.grains.length >= maxParticules) return 0;
    const r = noeud.getBoundingClientRect();
    const [gauche, haut] = [r.left + scrollX, r.top + scrollY]; // coordonnées de page
    const rect = {
      x: Math.floor(gauche / CELLULE), y: Math.floor(haut / CELLULE),
      l: Math.ceil((gauche + r.width) / CELLULE) - Math.floor(gauche / CELLULE),
      h: Math.ceil((haut + r.height) / CELLULE) - Math.floor(haut / CELLULE),
    };
    const page = { x: rect.x * CELLULE, y: rect.y * CELLULE };
    const source = photographier(noeud, { x: page.x - scrollX, y: page.y - scrollY, l: rect.l * CELLULE, h: rect.h * CELLULE }, densite);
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
    elements.set(id, { noeud, ...page, source, masque, alpha, ctxAlpha, trous, l: rect.l, sale: true });
    noeud.style.visibility = 'hidden';
    annonce.textContent = `${NOMS[noeud.tagName] ?? "L'élément"} part en poussière : ${n} particules !`;
    return n;
  }

  const enCellules = (ev) => ({ x: (ev.clientX + scrollX) / CELLULE, y: (ev.clientY + scrollY) / CELLULE });
  const centreEcran = () => ({ x: (scrollX + innerWidth / 2) / CELLULE, y: (scrollY + innerHeight / 2) / CELLULE });

  function coupDeMarteau(ev) {
    const p = enCellules(ev);
    if (frapper(monde, p.x, p.y, RAYON_MARTEAU)) return;
    toile.style.pointerEvents = 'none';
    const cible = document.elementFromPoint(ev.clientX, ev.clientY);
    toile.style.pointerEvents = '';
    if (cassable(cible)) casser(cible, p);
  }

  function coupDeBaguette(ev) {
    const p = enCellules(ev);
    const n = restaurer(monde, p.x, p.y, RAYON_RESTAURER);
    if (n) annonce.textContent = `${n} particules retournent à leur place.`;
  }

  function casserAuHasard() {
    const candidats = [...document.body.querySelectorAll('*')].filter(
      (n) => !n.firstElementChild && cassable(n) && aLEcran(n.getBoundingClientRect()),
    );
    if (candidats.length === 0) {
      annonce.textContent = 'Plus rien à casser ici !';
      return;
    }
    const cible = candidats[Math.floor(Math.random() * candidats.length)];
    const r = cible.getBoundingClientRect();
    casser(cible, { x: (r.left + scrollX + r.width / 2) / CELLULE, y: (r.top + scrollY + r.height / 2) / CELLULE });
  }

  /** Les plus grands blocs cassables de toute la page (une carte entière plutôt que ses morceaux). */
  function blocsDeLaPage(noeud, blocs = []) {
    for (const enfant of noeud.children) {
      if (!(enfant instanceof HTMLElement) || ignore(enfant) || flotte(enfant)) continue;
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
    const distance = (bloc) => Math.abs(bloc.getBoundingClientRect().top + scrollY - impact.y * CELLULE);
    const blocs = blocsDeLaPage(document.body).sort((a, b) => distance(a) - distance(b));
    for (const bloc of blocs) n += casser(bloc, impact);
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
      elements.get(id).noeud.style.visibility = '';
      elements.delete(id);
      annonce.textContent = 'Un morceau du musée est réparé.';
    }
  }

  function dessiner() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, toile.width, toile.height);
    // Éléments (ce qui reste accroché) : seulement ceux à l'écran, recomposés seulement s'ils ont changé.
    for (const e of elements.values()) {
      if (e.y > scrollY + innerHeight || e.y + e.masque.height / densite < scrollY) continue;
      if (e.sale) recomposer(e);
      ctx.drawImage(e.masque, Math.round((e.x - scrollX) * densite), Math.round((e.y - scrollY) * densite));
    }
    // Le sable de la partie visible : recopié d'un bloc depuis la grille des couleurs (le monde fait la
    // largeur de l'écran, donc les lignes visibles sont contiguës).
    const y0 = Math.floor(scrollY / CELLULE);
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
    ctx.drawImage(calque, Math.round(-scrollX * densite), Math.round((y0 * CELLULE - scrollY) * densite), vueL * cote, vueH * cote);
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
    definirSol(monde, (scrollY + innerHeight) / CELLULE); // le sol suit le bas de l'écran
    const cible = peser();
    enfonce = Math.min(enfonce, cible); // allégée : la prochaine casse la refait descendre à partir d'ici
    let deplacement = 0;
    for (; retard >= PAS_MS; retard -= PAS_MS) {
      mettreAJourMasques(avancer(monde));
      deplacement += glisser(cible - enfonce - deplacement);
    }
    if (deplacement) {
      enfonce += deplacement;
      scrollBy(0, deplacement);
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
    for (const { noeud } of elements.values()) noeud.style.visibility = '';
    toile.remove();
    barre.remove();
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
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') quitter(); }, { signal });
  // La grille dépend de la largeur de l'écran. (Sur mobile, défiler change la hauteur : on l'ignore.)
  addEventListener('resize', () => { if (Math.ceil(innerWidth / CELLULE) !== largeur) quitter(); }, { signal });
  document.addEventListener('visibilitychange', surVisibilite, { signal });

  document.body.append(toile, barre);
  choisirOutil('marteau');
  boutons.marteau.focus();
  boucle = requestAnimationFrame(image);
  return quitter;
}

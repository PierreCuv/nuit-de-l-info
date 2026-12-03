import { el } from '../lib/dom.js';
import { creerMonde, decouper, frapper, restaurer, toutRestaurer, avancer, ecarterVides } from '../lib/casse-site.js';
import '../styles/casse-site.css';

/** Taille d'une cellule du monde, en pixels écran. */
const CELLULE = 4;
const RAYON_RESTAURER = 6; // en cellules
const PAS_MS = 1000 / 60;
const curseur = (emoji) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><text y='26' font-size='26'>${emoji}</text></svg>`)}") 6 6, crosshair`;

/**
 * Active le mode démolition par-dessus la page.
 * @param {{ retourFocus?: HTMLElement }} [options]
 * @returns {() => void} fonction qui quitte le mode et répare tout
 */
export function activerCasseSite({ retourFocus } = {}) {
  const largeur = Math.ceil(innerWidth / CELLULE);
  const hauteur = Math.ceil(innerHeight / CELLULE);
  const monde = creerMonde(largeur, hauteur);
  /** @type {Map<string, { noeud: HTMLElement, image: HTMLCanvasElement, couleurs: Uint32Array, l: number }>} */
  const elements = new Map();
  let outil = 'marteau';
  let suivant = 0;
  let boucle = 0;

  const toile = el('canvas', { class: 'casse-site-toile', 'aria-hidden': 'true' });
  toile.width = largeur * CELLULE;
  toile.height = hauteur * CELLULE;
  const ctx = toile.getContext('2d');
  // Le sable est dessiné à 1 pixel par cellule puis agrandi : très peu de calcul.
  const sable = el('canvas');
  sable.width = largeur;
  sable.height = hauteur;
  const ctxSable = sable.getContext('2d');
  const imageSable = ctxSable.createImageData(largeur, hauteur);
  const pixelsSable = new Uint32Array(imageSable.data.buffer);

  const annonce = el('p', { class: 'casse-site-annonce', 'aria-live': 'polite' }, 'Mode démolition : choisis le marteau et frappe le musée.');
  const boutons = {
    marteau: el('button', { type: 'button', 'aria-pressed': 'true' }, '🔨 Marteau'),
    restaurer: el('button', { type: 'button', 'aria-pressed': 'false' }, '✨ Restaurer'),
    hasard: el('button', { type: 'button' }, '🎲 Casser au hasard'),
    reparer: el('button', { type: 'button' }, '🧱 Tout réparer'),
    quitter: el('button', { type: 'button' }, '✖ Quitter'),
  };
  const barre = el('div', { class: 'casse-site-barre', role: 'toolbar', 'aria-label': 'Outils de démolition' }, ...Object.values(boutons), annonce);

  const arret = new AbortController();
  const { signal } = arret;

  function choisirOutil(nom) {
    outil = nom;
    boutons.marteau.setAttribute('aria-pressed', String(nom === 'marteau'));
    boutons.restaurer.setAttribute('aria-pressed', String(nom === 'restaurer'));
    toile.style.cursor = curseur(nom === 'marteau' ? '🔨' : '✨');
  }

  /** Un élément est cassable s'il est visible, pas trop grand et ne fait pas partie du jeu. */
  function cassable(noeud) {
    if (!(noeud instanceof HTMLElement) || noeud === document.body || noeud === document.documentElement) return false;
    if (noeud.closest('.casse-site-barre, [data-casse-site-ignorer]')) return false;
    const r = noeud.getBoundingClientRect();
    return r.width >= CELLULE && r.height >= CELLULE && r.width * r.height < innerWidth * innerHeight * 0.4;
  }

  function casserElement(noeud) {
    const r = noeud.getBoundingClientRect();
    const rect = {
      x: Math.floor(r.left / CELLULE), y: Math.floor(r.top / CELLULE),
      l: Math.ceil(r.width / CELLULE), h: Math.ceil(r.height / CELLULE),
    };
    const id = `e${suivant++}`;
    const n = decouper(monde, id, rect);
    if (n === 0) return;
    const image = photographier(noeud, rect.x * CELLULE, rect.y * CELLULE, rect.l * CELLULE, rect.h * CELLULE);
    elements.set(id, { noeud, image, couleurs: couleursParCellule(image, rect.l, rect.h), l: rect.l });
    const vides = ecarterVides(monde, id, visible);
    noeud.style.visibility = 'hidden';
    annonce.textContent = `${nomDe(noeud)} cassé en ${n - vides} briques !`;
  }

  function surClic(ev) {
    const x = ev.clientX / CELLULE;
    const y = ev.clientY / CELLULE;
    if (outil === 'restaurer') {
      const n = restaurer(monde, x, y, RAYON_RESTAURER);
      if (n) annonce.textContent = `${n} morceaux retournent à leur place.`;
      return;
    }
    if (frapper(monde, x, y, visible)) {
      annonce.textContent = 'Brique pulvérisée en sable !';
      return;
    }
    toile.style.pointerEvents = 'none';
    const cible = document.elementFromPoint(ev.clientX, ev.clientY);
    toile.style.pointerEvents = '';
    if (cassable(cible)) casserElement(cible);
  }

  /** Une cellule transparente ne donne pas de grain de sable. */
  function visible(id, sx, sy) {
    const { couleurs, l } = elements.get(id);
    return couleurs[sy * l + sx] !== 0;
  }

  function casserAuHasard() {
    const candidats = [...document.querySelectorAll('main *, header *, footer *')].filter(
      (n) => cassable(n) && getComputedStyle(n).visibility !== 'hidden' && !n.querySelector('*'),
    );
    if (candidats.length === 0) {
      annonce.textContent = 'Plus rien à casser !';
      return;
    }
    casserElement(candidats[Math.floor(Math.random() * candidats.length)]);
  }

  function dessiner() {
    ctx.clearRect(0, 0, toile.width, toile.height);
    for (const b of monde.briques) {
      if (b.etat === 'brisee') continue;
      const { image } = elements.get(b.id);
      const [x, y, l, h] = [b.x * CELLULE, b.y * CELLULE, b.l * CELLULE, b.h * CELLULE];
      ctx.drawImage(image, b.sx * CELLULE, b.sy * CELLULE, l, h, x, y, l, h);
      if (b.etat !== 'place') {
        ctx.strokeStyle = 'rgba(255, 255, 255, .35)';
        ctx.strokeRect(x + 0.5, y + 0.5, l - 1, h - 1);
      }
    }
    pixelsSable.fill(0);
    for (const g of monde.grains) {
      const x = Math.round(g.x);
      const y = Math.round(g.y);
      if (x < 0 || y < 0 || x >= largeur || y >= hauteur) continue;
      const { couleurs, l } = elements.get(g.id);
      pixelsSable[y * largeur + x] = couleurs[g.sy * l + g.sx];
    }
    ctxSable.putImageData(imageSable, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sable, 0, 0, toile.width, toile.height);
  }

  // La physique avance à 60 pas par seconde quel que soit l'écran (30, 60 ou 144 Hz).
  let precedent = 0;
  let retard = 0;
  function image(maintenant) {
    retard = Math.min(retard + (precedent ? maintenant - precedent : PAS_MS), PAS_MS * 4);
    precedent = maintenant;
    for (; retard >= PAS_MS; retard -= PAS_MS) {
      for (const id of avancer(monde)) {
        elements.get(id).noeud.style.visibility = '';
        elements.delete(id);
        annonce.textContent = 'Un morceau du musée est réparé.';
      }
    }
    dessiner();
    boucle = requestAnimationFrame(image);
  }

  // Budget mémoire / CPU : la boucle s'arrête quand l'onglet est caché.
  function surVisibilite() {
    cancelAnimationFrame(boucle);
    precedent = 0;
    if (!document.hidden) boucle = requestAnimationFrame(image);
  }

  function quitter() {
    arret.abort();
    cancelAnimationFrame(boucle);
    for (const { noeud } of elements.values()) noeud.style.visibility = '';
    toile.remove();
    barre.remove();
    document.documentElement.classList.remove('casse-site-actif');
    retourFocus?.focus();
  }

  toile.addEventListener('click', surClic, { signal });
  boutons.marteau.addEventListener('click', () => choisirOutil('marteau'), { signal });
  boutons.restaurer.addEventListener('click', () => choisirOutil('restaurer'), { signal });
  boutons.hasard.addEventListener('click', casserAuHasard, { signal });
  boutons.reparer.addEventListener('click', () => {
    toutRestaurer(monde);
    annonce.textContent = 'Tout le musée se reconstruit…';
  }, { signal });
  boutons.quitter.addEventListener('click', quitter, { signal });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') quitter(); }, { signal });
  addEventListener('resize', quitter, { signal }); // la grille dépend de la taille de l'écran
  document.addEventListener('visibilitychange', surVisibilite, { signal });

  document.documentElement.classList.add('casse-site-actif');
  document.body.append(toile, barre);
  choisirOutil('marteau');
  boutons.marteau.focus();
  boucle = requestAnimationFrame(image);
  return quitter;
}

function nomDe(noeud) {
  const noms = { H1: 'Le titre', H2: 'Le sous-titre', H3: 'Le sous-titre', P: 'Le paragraphe', IMG: "L'image", A: 'Le lien', BUTTON: 'Le bouton', LI: "L'élément de liste" };
  return noms[noeud.tagName] ?? "L'élément";
}

/**
 * Image approximative de l'élément, sans librairie de capture : fonds, bordure gauche, images,
 * et chaque mot du texte redessiné à sa vraie position (via Range).
 * @param {number} ox position à l'écran du coin haut-gauche de l'image (px)
 * @returns {HTMLCanvasElement}
 */
function photographier(noeud, ox, oy, l, h) {
  const image = document.createElement('canvas');
  image.width = l;
  image.height = h;
  const c = image.getContext('2d');
  c.textBaseline = 'top';
  dessinerElement(c, noeud, ox, oy);
  return image;
}

const transparent = (couleur) => /^transparent$|rgba\(.*,\s*0\)$/.test(couleur);

function dessinerElement(c, noeud, ox, oy) {
  const style = getComputedStyle(noeud);
  if (style.visibility === 'hidden' || style.display === 'none') return;
  const r = noeud.getBoundingClientRect();
  const [x, y] = [r.left - ox, r.top - oy];
  // Seul le fond propre de l'élément est dessiné : un titre sur un dégradé ne casse que ses lettres.
  if (!transparent(style.backgroundColor)) {
    c.fillStyle = style.backgroundColor;
    c.fillRect(x, y, r.width, r.height);
  }
  const bordure = parseFloat(style.borderLeftWidth);
  if (bordure && style.borderLeftStyle !== 'none') {
    c.fillStyle = style.borderLeftColor;
    c.fillRect(x, y, bordure, r.height);
  }
  if (noeud instanceof HTMLImageElement || noeud instanceof HTMLCanvasElement) {
    try { c.drawImage(noeud, x, y, r.width, r.height); } catch { /* image d'un autre site : ignorée */ }
    return;
  }
  for (const enfant of noeud.childNodes) {
    if (enfant.nodeType === Node.TEXT_NODE) dessinerTexte(c, enfant, style, ox, oy);
    else if (enfant instanceof HTMLElement) dessinerElement(c, enfant, ox, oy);
  }
}

function dessinerTexte(c, texte, style, ox, oy) {
  c.fillStyle = style.color;
  c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const taille = parseFloat(style.fontSize);
  const plage = document.createRange();
  for (const mot of texte.data.matchAll(/\S+/g)) {
    plage.setStart(texte, mot.index);
    plage.setEnd(texte, mot.index + mot[0].length);
    const r = plage.getBoundingClientRect();
    c.fillText(mot[0], r.left - ox, r.top - oy + (r.height - taille) / 2);
  }
}

/**
 * Une couleur par cellule (la plus opaque de ses pixels), au format de ImageData (Uint32).
 * 0 = cellule transparente.
 */
function couleursParCellule(image, l, h) {
  const pixels = new Uint32Array(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.buffer);
  const couleurs = new Uint32Array(l * h);
  for (let sy = 0; sy < h; sy++) {
    for (let sx = 0; sx < l; sx++) {
      let meilleure = 0;
      for (let dy = 0; dy < CELLULE; dy++) {
        for (let dx = 0; dx < CELLULE; dx++) {
          const p = pixels[(sy * CELLULE + dy) * image.width + sx * CELLULE + dx];
          if (p >>> 24 > meilleure >>> 24) meilleure = p;
        }
      }
      // Assez opaque pour se voir : le grain devient totalement opaque.
      couleurs[sy * l + sx] = meilleure >>> 24 > 60 ? (meilleure | 0xff000000) >>> 0 : 0;
    }
  }
  return couleurs;
}

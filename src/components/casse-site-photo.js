/**
 * « Photo » d'un élément du DOM dans un canvas, sans librairie de capture :
 * fonds propres (couleur ou dégradé approché), bordure gauche, images, pseudo-éléments peints
 * (::before / ::after positionnés : traits, pastilles) et chaque mot redessiné à sa vraie position (via Range).
 * Le rendu est approximatif (pas d'ombres) mais très léger. L'opacité est ignorée :
 * une carte pas encore apparue (fondu au défilement) se casse comme si elle était là.
 */

const transparent = (couleur) => /^transparent$|rgba\(.*,\s*0\)$/.test(couleur);
const DIRECTIONS = { top: 0, right: 90, bottom: 180, left: 270 };

const DEGRADE = /^linear-gradient/; // les autres (radial : ciel étoilé…) ne sont pas approchés
const rgba = (c) => {
  const [r = 0, v = 0, b = 0, a = 1] = (c.match(/[\d.]+/g) ?? []).map(Number);
  return [r, v, b, c.startsWith('rgba') ? a : 1];
};
/** Couleur du fond de la page (celui du body, sinon de html). */
function fondPage() {
  const body = getComputedStyle(document.body).backgroundColor;
  return rgba(transparent(body) ? getComputedStyle(document.documentElement).backgroundColor : body);
}
/** Couleur qui se fond dans la page (posée dessus, à peine différente) : pas de sable invisible. */
function seFond(couleur, page) {
  const [r, v, b, a] = rgba(couleur);
  return Math.abs(r - page[0]) * a + Math.abs(v - page[1]) * a + Math.abs(b - page[2]) * a < 60;
}

/**
 * Le style a-t-il un fond à dessiner (couleur ou dégradé linéaire) qui se voit sur la page ?
 * `partout` : même s'il se fond dans la page (le fond d'une fenêtre, qui est sa « page »).
 */
export function peint(style, partout = false) {
  const page = partout ? [-999, -999, -999] : fondPage();
  const fond = style.backgroundImage || '';
  const couleurs = DEGRADE.test(fond) ? fond.match(/rgba?\([^)]*\)/g) ?? [] : [];
  if (!transparent(style.backgroundColor)) couleurs.push(style.backgroundColor);
  return couleurs.some((c) => !seFond(c, page));
}

function canvasPour(zone, densite) {
  const image = document.createElement('canvas');
  image.width = Math.ceil(zone.l * densite);
  image.height = Math.ceil(zone.h * densite);
  const c = image.getContext('2d');
  c.scale(densite, densite);
  c.translate(-zone.x, -zone.y);
  c.textBaseline = 'top';
  return [image, c];
}

/**
 * @param {HTMLElement} noeud
 * @param {{ x: number, y: number, l: number, h: number }} zone zone de l'écran à photographier (px CSS)
 * @param {number} densite pixels du canvas par pixel CSS (devicePixelRatio) : texte net sur écran HD
 * @param {boolean} [fondForce] dessiner son propre fond même s'il se fond dans la page (fenêtre du casino)
 * @returns {HTMLCanvasElement}
 */
export function photographier(noeud, zone, densite, fondForce = false) {
  const [image, c] = canvasPour(zone, densite);
  dessinerElement(c, noeud, fondForce);
  return image;
}

/** Photo d'un pseudo-élément seul (même contrat que `photographier`). */
export function photographierPseudo(hote, cote, zone, densite) {
  const [image, c] = canvasPour(zone, densite);
  dessinerPseudo(c, hote, cote);
  return image;
}

/**
 * Boîte à l'écran d'un pseudo-élément peint et positionné en absolu (ex. le trait de la frise), sinon null.
 * @param {HTMLElement} hote
 * @param {'before' | 'after'} cote
 */
export function boitePseudo(hote, cote) {
  const s = getComputedStyle(hote, `::${cote}`);
  if (!s || !s.content || s.content === 'none' || s.display === 'none' || s.visibility === 'hidden') return null;
  if (s.position !== 'absolute' || !peint(s)) return null;
  const hs = getComputedStyle(hote);
  if (hs.position === 'static') return null; // placé par rapport à un autre ancêtre : on ne sait pas où
  const [l, h] = [parseFloat(s.width), parseFloat(s.height)];
  if (!(l >= 1 && h >= 1)) return null;
  const r = hote.getBoundingClientRect();
  // translate(-50%, …) fréquent pour centrer : matrix(a, b, c, d, tx, ty)
  const m = s.transform && s.transform !== 'none' ? s.transform.match(/-?[\d.]+(e-?\d+)?/g).map(Number) : [];
  const left = r.left + (parseFloat(hs.borderLeftWidth) || 0) + (parseFloat(s.left) || 0) + (m[4] || 0);
  const top = r.top + (parseFloat(hs.borderTopWidth) || 0) + (parseFloat(s.top) || 0) + (m[5] || 0);
  return { left, top, width: l, height: h, right: left + l, bottom: top + h };
}

/**
 * Une couleur par cellule (la plus opaque de ses pixels), au format d'un pixel ImageData (Uint32).
 * 0 = cellule sans matière : elle ne donnera pas de particule.
 * @param {number} cote taille d'une cellule en pixels du canvas
 */
export function couleursParCellule(image, l, h, cote) {
  const pixels = new Uint32Array(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.buffer);
  const couleurs = new Uint32Array(l * h);
  for (let sy = 0; sy < h; sy++) {
    for (let sx = 0; sx < l; sx++) {
      let meilleure = 0;
      const [x0, x1] = [Math.floor(sx * cote), Math.min(image.width, Math.floor((sx + 1) * cote))];
      const [y0, y1] = [Math.floor(sy * cote), Math.min(image.height, Math.floor((sy + 1) * cote))];
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = pixels[y * image.width + x];
          if (p >>> 24 > meilleure >>> 24) meilleure = p;
        }
      }
      // Assez opaque pour se voir : la particule devient totalement opaque.
      couleurs[sy * l + sx] = meilleure >>> 24 > 60 ? (meilleure | 0xff000000) >>> 0 : 0;
    }
  }
  return couleurs;
}

/** Remplissage du fond : couleur, ou dégradé approché (ses couleurs réparties le long de son angle). */
function remplissage(c, style, r) {
  const fond = style.backgroundImage || '';
  const couleurs = DEGRADE.test(fond) ? fond.match(/rgba?\([^)]*\)/g) ?? [] : [];
  if (couleurs.length < 2) return transparent(style.backgroundColor) ? couleurs[0] : style.backgroundColor;
  const mot = fond.match(/to (top|right|bottom|left)/);
  const angle = (Number(fond.match(/(-?[\d.]+)deg/)?.[1] ?? DIRECTIONS[mot?.[1] ?? 'bottom']) * Math.PI) / 180;
  const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
  const demi = (Math.abs(r.width * dx) + Math.abs(r.height * dy)) / 2;
  const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
  const degrade = c.createLinearGradient(cx - dx * demi, cy - dy * demi, cx + dx * demi, cy + dy * demi);
  couleurs.forEach((couleur, i) => degrade.addColorStop(i / (couleurs.length - 1), couleur));
  return degrade;
}

function dessinerFond(c, style, r, partout) {
  if (!peint(style, partout)) return;
  c.fillStyle = remplissage(c, style, r);
  c.beginPath();
  c.roundRect(r.left, r.top, r.width, r.height, parseFloat(style.borderTopLeftRadius) || 0);
  c.fill();
}

function dessinerPseudo(c, noeud, cote) {
  const boite = boitePseudo(noeud, cote);
  if (boite && !noeud.dataset?.casseCache?.includes(cote)) dessinerFond(c, getComputedStyle(noeud, `::${cote}`), boite);
}

function dessinerElement(c, noeud, fondForce) {
  const style = getComputedStyle(noeud);
  if (style.visibility === 'hidden' || style.display === 'none') return;
  const r = noeud.getBoundingClientRect();
  // Seul le fond propre de l'élément est dessiné : un titre sur un dégradé ne casse que ses lettres.
  dessinerFond(c, style, r, fondForce);
  const bordure = parseFloat(style.borderLeftWidth);
  if (bordure && style.borderLeftStyle !== 'none') {
    c.fillStyle = style.borderLeftColor;
    c.fillRect(r.left, r.top, bordure, r.height);
  }
  if (noeud instanceof HTMLImageElement || noeud instanceof HTMLCanvasElement) {
    try {
      c.drawImage(noeud, r.left, r.top, r.width, r.height);
    } catch {
      // image d'un autre site sans CORS : on la laisse de côté
    }
    return;
  }
  dessinerPseudo(c, noeud, 'before');
  // Contenu rogné (overflow) : on rogne aussi la photo (ex. texte replié à hauteur 0 jusqu'au survol).
  const rogne = style.overflowX !== 'visible' || style.overflowY !== 'visible';
  if (rogne) {
    c.save();
    c.beginPath();
    c.rect(r.left, r.top, r.width, r.height);
    c.clip();
  }
  for (const enfant of noeud.childNodes) {
    if (enfant.nodeType === Node.TEXT_NODE) dessinerTexte(c, enfant, style);
    else if (enfant instanceof HTMLElement) dessinerElement(c, enfant);
  }
  if (rogne) c.restore();
  dessinerPseudo(c, noeud, 'after');
}

function dessinerTexte(c, texte, style) {
  c.fillStyle = style.color;
  c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const taille = parseFloat(style.fontSize);
  const plage = document.createRange();
  for (const mot of texte.data.matchAll(/\S+/g)) {
    plage.setStart(texte, mot.index);
    plage.setEnd(texte, mot.index + mot[0].length);
    const r = plage.getBoundingClientRect();
    c.fillText(mot[0], r.left, r.top + (r.height - taille) / 2);
  }
}

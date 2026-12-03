/**
 * « Photo » d'un élément du DOM dans un canvas, sans librairie de capture :
 * fonds propres, bordure gauche, images, et chaque mot redessiné à sa vraie position (via Range).
 * Le rendu est approximatif (pas d'ombres ni de coins arrondis) mais très léger. L'opacité est ignorée :
 * une carte pas encore apparue (fondu au défilement) se casse comme si elle était là.
 */

/**
 * @param {HTMLElement} noeud
 * @param {{ x: number, y: number, l: number, h: number }} zone zone de l'écran à photographier (px CSS)
 * @param {number} densite pixels du canvas par pixel CSS (devicePixelRatio) : texte net sur écran HD
 * @returns {HTMLCanvasElement}
 */
export function photographier(noeud, zone, densite) {
  const image = document.createElement('canvas');
  image.width = Math.ceil(zone.l * densite);
  image.height = Math.ceil(zone.h * densite);
  const c = image.getContext('2d');
  c.scale(densite, densite);
  c.translate(-zone.x, -zone.y);
  c.textBaseline = 'top';
  dessinerElement(c, noeud);
  return image;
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

const transparent = (couleur) => /^transparent$|rgba\(.*,\s*0\)$/.test(couleur);

function dessinerElement(c, noeud) {
  const style = getComputedStyle(noeud);
  if (style.visibility === 'hidden' || style.display === 'none') return;
  const r = noeud.getBoundingClientRect();
  // Seul le fond propre de l'élément est dessiné : un titre sur un dégradé ne casse que ses lettres.
  if (!transparent(style.backgroundColor)) {
    c.fillStyle = style.backgroundColor;
    c.beginPath();
    c.roundRect(r.left, r.top, r.width, r.height, parseFloat(style.borderTopLeftRadius) || 0);
    c.fill();
  }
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

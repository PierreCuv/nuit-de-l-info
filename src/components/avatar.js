/** Les 5 poses de l'avatar (images dans public/avatars/). */
export const AVATARS = {
  'pose-photo': 'L’avatar fait « chut », doigt sur la bouche, lunettes de soleil',
  canette: 'L’avatar boit une canette',
  croupier: 'L’avatar en croupier de casino, nœud papillon',
  ronfle: 'L’avatar dort et ronfle',
  muscu: 'L’avatar soulève une barre de musculation',
};

/**
 * Crée l'image d'une pose de l'avatar.
 * @param {keyof typeof AVATARS} pose ex. 'croupier'
 * @param {{ taille?: number, decoratif?: boolean }} [options] decoratif : alt vide (image ignorée par les lecteurs d'écran)
 * @returns {HTMLImageElement}
 */
export function creerAvatar(pose, { taille = 160, decoratif = false } = {}) {
  if (!(pose in AVATARS)) throw new Error(`Pose d'avatar inconnue : ${pose}`);
  const img = document.createElement('img');
  img.src = `${import.meta.env.BASE_URL}avatars/${pose}.webp`;
  img.alt = decoratif ? '' : AVATARS[pose];
  img.className = `avatar avatar--${pose}`;
  img.height = taille;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

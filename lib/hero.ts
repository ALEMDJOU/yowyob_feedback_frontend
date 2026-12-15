/**
 * Image de fond de l'accueil, pré-générée en AVIF et WebP (public/images/hero/).
 * Servie en fichiers statiques : aucun calcul côté serveur, contrairement à next/image
 * qui mettait jusqu'à 3-4 s à encoder la première fois chaque taille en AVIF.
 * Pour régénérer après un changement d'image : voir le README du dossier public/images/hero.
 */
const WIDTHS = [640, 960, 1280, 1920, 2560];

const srcSet = (ext: 'avif' | 'webp') =>
  WIDTHS.map((w) => `/images/hero/stage-${w}.${ext} ${w}w`).join(', ');

export const HERO_IMAGE = {
  avifSrcSet: srcSet('avif'),
  webpSrcSet: srcSet('webp'),
  fallback: '/images/hero/stage-1280.webp',
  sizes: '100vw',
};

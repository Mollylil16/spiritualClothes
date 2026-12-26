// Le site peut être servi ailleurs qu'à la racine (GitHub Pages : /spiritualClothes/).
// R('/images/x.webp') donne le bon chemin dans les deux cas.
export const BASE = import.meta.env.BASE_URL;
export const R = (p) => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') ? BASE + p.slice(1) : p);
// Version de présentation sans serveur (npm run demo)
export const DEMO = import.meta.env.VITE_DEMO === '1';

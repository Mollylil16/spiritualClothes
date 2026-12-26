// Thème sombre de la vitrine, tiré des couleurs de la marque : il suit le réglage du téléphone ou de l'ordinateur.
// Le dashboard n'est pas concerné : il garde toujours le thème clair.
import { useSyncExternalStore } from 'react';
import { melanger } from './outils.js';

const requete = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null;
const abonner = (f) => { requete?.addEventListener('change', f); return () => requete?.removeEventListener('change', f); };
export const useSombre = () => useSyncExternalStore(abonner, () => !!requete?.matches, () => false);

/** Nuit chaude : le brun de la marque devient le fond, le beige devient l'encre, le doré reste le doré. */
export const couleursSombres = (c) => ({
  fond: melanger(c.texte, '#000000', 0.32),
  surface: melanger(c.texte, c.fond, 0.07),
  texte: c.fond,
  moyen: melanger(c.accent, c.fond, 0.35),
  accent: c.accent,
});
export function useCouleurs(couleurs) { return useSombre() ? couleursSombres(couleurs) : couleurs; }

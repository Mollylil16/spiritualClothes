// Dit si une taille va à une carrure, à partir du guide des tailles (Dashboard > Réglages).
import { COUPES, MODELES_3D } from '../../config/marque.js';

// La marque ne vend que des hauts : seuls ces modèles sont proposés à l'essayage et dans le dashboard.
// (Le mannequin porte un pantalon neutre, jamais vendu : voir NEUTRE dans vitrine/composants/essayage.jsx.)
export const HAUTS = Object.fromEntries(Object.entries(MODELES_3D).filter(([, m]) => m.zone === 'haut'));

export function mesurer(article, taille, guide) {
  const g = guide?.[taille];
  if (!g || !HAUTS[article?.modele3d]) return null;
  const coupe = COUPES[article.coupe]?.cm || 0;
  return { zone: 'haut', tour: Number(g.poitrine) + coupe, longueur: Number(g.longueur) - 70 };
}
export function verdict(mesure, corps) {
  const cm = Math.round(mesure.tour - corps.poitrine), ou = 'à la poitrine';
  if (cm < 0) return { cm, niveau: 'non', titre: 'Trop serré', detail: `Il manque ${-cm} cm ${ou}. Prenez une taille au-dessus.` };
  if (cm < 4) return { cm, niveau: 'juste', titre: 'Près du corps', detail: `${cm} cm d’aisance ${ou}.` };
  if (cm <= 17) return { cm, niveau: 'oui', titre: 'À l’aise', detail: `${cm} cm d’aisance ${ou}.` };
  return { cm, niveau: 'ample', titre: 'Ample', detail: `${cm} cm d’aisance ${ou}, tombé large.` };
}

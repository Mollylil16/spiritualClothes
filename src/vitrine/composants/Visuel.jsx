import { R } from '../../lib/chemin.js';
// La photo d'un article. Sans photo, on montre la forme du vêtement dans sa couleur, avec « Photo à ajouter ».
export default function Visuel({ article, photo = article.photos?.[0], couleur, alt = article.nom, prioritaire, etiquette = true, className = '', ...p }) {
  if (photo) return <span className={`visuel ${className}`} {...p}><img src={photo} alt={alt} loading={prioritaire ? 'eager' : 'lazy'} decoding="async" /></span>;
  const c = couleur || article.couleurs?.[0]?.hex || article.teinte || '#E6D7BC', forme = article.modele3d;
  return (
    <span className={`visuel sans-photo ${className}`} role="img" aria-label={`${alt}, photo à ajouter`} {...p}>
      {forme && <i style={{ '--c': c, '--forme': `url(${R(`/images/formes/${forme}.webp`)})` }} />}
      {etiquette && <em>Photo à ajouter</em>}
    </span>
  );
}
